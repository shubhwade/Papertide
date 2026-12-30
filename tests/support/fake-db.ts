// In-memory stand-in for the Prisma client, so API routes can be tested without
// PostgreSQL. It supports only what the routes use; tests/smoke.mts covers the real
// database. Import this file before any module that uses "@/lib/prisma":
// lib/prisma.ts reuses `globalThis.prisma` when it is already set.
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "test-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;

type Row = Record<string, any>;

const isObject = (value: unknown): value is Row =>
  value !== null && typeof value === "object" && !(value instanceof Date);

function matchesValue(actual: any, expected: any): boolean {
  if (!isObject(expected)) return actual === expected;
  if ("equals" in expected) {
    return expected.mode === "insensitive"
      ? String(actual).toLowerCase() === String(expected.equals).toLowerCase()
      : actual === expected.equals;
  }
  if ("not" in expected) return actual !== expected.not;
  if ("gte" in expected) return actual >= expected.gte;
  if ("gt" in expected) return actual > expected.gt;
  if ("some" in expected) return actual.some((row: Row) => matches(row, expected.some));
  throw new Error(`fake-db does not support the filter ${JSON.stringify(expected)}`);
}

function matches(row: Row, where: Row = {}): boolean {
  return Object.entries(where).every(([key, expected]) =>
    // Compound unique keys arrive nested: { userId_stockSymbol: { userId, stockSymbol } }
    key.includes("_") ? matches(row, expected) : matchesValue(row[key], expected)
  );
}

function applyData(row: Row, data: Row) {
  for (const [key, value] of Object.entries(data)) {
    if (isObject(value) && "increment" in value) row[key] += value.increment;
    else if (isObject(value) && "decrement" in value) row[key] -= value.decrement;
    else row[key] = value;
  }
}

/** Keeps only the selected fields, as Prisma does, so tests notice leaked ones. */
function project(value: any, select?: Row): any {
  if (!select) return value;
  if (Array.isArray(value)) return value.map((item) => project(item, select));
  return Object.fromEntries(
    Object.entries(select)
      .filter(([, wanted]) => wanted)
      .map(([key, wanted]) => [key, project(value[key], isObject(wanted) ? wanted.select : undefined)])
  );
}

type Options = { defaults?: Row; unique?: string[]; relations?: (row: Row) => Row };

class Table {
  rows: Row[] = [];
  private nextId = 1;
  constructor(private options: Options = {}) {}

  private full = (row: Row): Row => ({ ...row, ...this.options.relations?.(row) });
  private select(where?: Row) {
    return this.rows.filter((row) => matches(this.full(row), where));
  }

  async findMany({ where, select, take, orderBy }: Row = {}) {
    let found = this.select(where).map(this.full);
    for (const order of [orderBy ?? []].flat().reverse()) {
      const [[key, direction]] = Object.entries(order);
      found = found.sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0) * (direction === "desc" ? -1 : 1));
    }
    return found.slice(0, take).map((row) => project(row, select));
  }
  async findFirst(args: Row) {
    return (await this.findMany(args))[0] ?? null;
  }
  async findUnique(args: Row) {
    return this.findFirst(args);
  }
  async count({ where }: Row = {}) {
    return this.select(where).length;
  }
  async create({ data }: Row) {
    const { unique } = this.options;
    if (unique && this.rows.some((row) => unique.every((key) => row[key] === data[key]))) {
      throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
    }
    const row = { id: this.nextId++, ...this.options.defaults, ...data };
    this.rows.push(row);
    return { ...row };
  }
  async updateMany({ where, data }: Row) {
    const found = this.select(where);
    found.forEach((row) => applyData(row, data));
    return { count: found.length };
  }
  async update({ where, data }: Row) {
    const [row] = this.select(where);
    if (!row) throw new Error(`Record not found: ${JSON.stringify(where)}`);
    applyData(row, data);
    return { ...row };
  }
  async upsert({ where, create, update }: Row) {
    return this.select(where).length ? this.update({ where, data: update }) : this.create({ data: create });
  }
  async deleteMany({ where }: Row) {
    const gone = this.select(where);
    this.rows = this.rows.filter((row) => !gone.includes(row));
    return { count: gone.length };
  }
}

function createDb() {
  const stockTransaction = new Table({ defaults: { timestamp: new Date() } });
  const holding = new Table({ unique: ["userId", "stockSymbol"] });
  return {
    stockTransaction,
    holding,
    user: new Table({
      unique: ["email"],
      defaults: { name: null, totalPoints: 0, virtualBalance: 100000, createdAt: new Date() },
      relations: (user) => ({
        holdings: holding.rows.filter((row) => row.userId === user.id),
        stockTransactions: stockTransaction.rows.filter((row) => row.userId === user.id),
      }),
    }),
    completedLesson: new Table({ unique: ["userId", "lessonId"] }),
    quizAttempt: new Table(),
    lesson: new Table(),
    quiz: new Table({ defaults: { category: "BEGINNER" } }),
    certificate: new Table(),
    challenge: new Table(),
    challengeProgress: new Table({ defaults: { progress: 0 }, unique: ["userId", "challengeId"] }),
    sIPSimulation: new Table(),
  };
}

export const db = createDb();

/** Empties every table. Call it in beforeEach. */
export function resetDb() {
  Object.assign(db, createDb());
}

/** Runs the callback, and puts every table back as it was if it throws. */
async function transaction(run: (tx: typeof db) => Promise<unknown>) {
  const before = Object.values(db).map((table) => [table, structuredClone(table.rows)] as const);
  try {
    return await run(db);
  } catch (error) {
    for (const [table, rows] of before) table.rows = rows;
    throw error;
  }
}

(globalThis as any).prisma = new Proxy(
  {},
  { get: (_target, name: string) => (name === "$transaction" ? transaction : (db as any)[name]) }
);

export const addUser = (data: Row = {}) => db.user.create({ data: { email: "asha@gmail.com", ...data } });

const tokenFor = (userId: number) => jwt.sign({ userId }, process.env.JWT_SECRET!);

/** Builds a GET request, signed in as `userId` when one is given. */
export function get(path = "/api", userId?: number) {
  return new Request(`http://localhost${path}`, {
    headers: userId === undefined ? {} : { authorization: `Bearer ${tokenFor(userId)}` },
  });
}

/** Builds a JSON POST request, signed in as `userId` when one is given. */
export function post(body: unknown, userId?: number) {
  return new Request("http://localhost/api", {
    method: "POST",
    headers: userId === undefined ? {} : { authorization: `Bearer ${tokenFor(userId)}` },
    body: JSON.stringify(body),
  });
}
