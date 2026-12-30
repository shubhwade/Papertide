// In-memory stand-in for the Prisma client, so API routes can be tested without
// PostgreSQL. Import this file before any module that uses "@/lib/prisma":
// lib/prisma.ts reuses `globalThis.prisma` when it is already set.
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "test-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";

type Row = Record<string, any>;

function matches(row: Row, where: Row = {}): boolean {
  return Object.entries(where).every(([key, expected]) => {
    // Compound unique keys arrive nested: { userId_stockSymbol: { userId, stockSymbol } }
    if (expected !== null && typeof expected === "object") return matches(row, expected);
    return row[key] === expected;
  });
}

function applyData(row: Row, data: Row): Row {
  for (const [key, value] of Object.entries(data)) {
    if (value !== null && typeof value === "object" && "increment" in value) row[key] += value.increment;
    else if (value !== null && typeof value === "object" && "decrement" in value) row[key] -= value.decrement;
    else if (value !== null && typeof value === "object" && "set" in value) row[key] = value.set;
    else row[key] = value;
  }
  return row;
}

class Table {
  rows: Row[] = [];
  private nextId = 1;

  constructor(private relations: (row: Row) => Row = () => ({})) {}

  private find(where: Row) {
    return this.rows.find((row) => matches(row, where));
  }

  private mustFind(where: Row) {
    const row = this.find(where);
    if (!row) throw new Error(`Record not found: ${JSON.stringify(where)}`);
    return row;
  }

  async findUnique({ where, include }: Row) {
    const row = this.find(where);
    if (!row) return null;
    return { ...row, ...(include ? this.relations(row) : {}) };
  }

  async findMany({ where }: Row = {}) {
    return this.rows.filter((row) => matches(row, where)).map((row) => ({ ...row }));
  }

  async create({ data }: Row) {
    const row = { id: this.nextId++, ...data };
    this.rows.push(row);
    return { ...row };
  }

  async update({ where, data }: Row) {
    return { ...applyData(this.mustFind(where), data) };
  }

  async upsert({ where, create, update }: Row) {
    return this.find(where) ? this.update({ where, data: update }) : this.create({ data: create });
  }

  async delete({ where }: Row) {
    const row = this.mustFind(where);
    this.rows.splice(this.rows.indexOf(row), 1);
    return row;
  }
}

function createDb() {
  const stockTransaction = new Table();
  const holding = new Table();
  const completedLesson = new Table();
  const quizAttempt = new Table();
  const user = new Table((u) => ({
    stockTransactions: stockTransaction.rows.filter((r) => r.userId === u.id),
    holdings: holding.rows.filter((r) => r.userId === u.id),
    completedLessons: completedLesson.rows.filter((r) => r.userId === u.id),
    // The only caller asks for passed attempts.
    quizAttempts: quizAttempt.rows.filter((r) => r.userId === u.id && r.passed),
  }));
  return {
    user,
    holding,
    stockTransaction,
    completedLesson,
    quizAttempt,
    lesson: new Table(),
    quiz: new Table(),
    certificate: new Table(),
    challenge: new Table(),
    challengeProgress: new Table(),
    sIPSimulation: new Table(),
  };
}

export const db = createDb();

/** Empties every table. Call it in beforeEach. */
export function resetDb() {
  Object.assign(db, createDb());
}

(globalThis as any).prisma = new Proxy(
  {},
  {
    get: (_target, name: string) =>
      // The routes only use the array form, whose operations have already run here.
      name === "$transaction" ? (operations: Promise<unknown>[]) => Promise.all(operations) : (db as any)[name],
  }
);

export function addUser(data: Row = {}) {
  return db.user.create({
    data: { email: "asha@gmail.com", virtualBalance: 100000, portfolioValue: 0, totalPoints: 0, ...data },
  });
}

export function tokenFor(userId: number) {
  return jwt.sign({ userId }, process.env.JWT_SECRET!);
}

/** Builds a JSON POST request, signed in as `userId` when one is given. */
export function post(body: unknown, userId?: number) {
  return new Request("http://localhost/api", {
    method: "POST",
    headers: userId === undefined ? {} : { authorization: `Bearer ${tokenFor(userId)}` },
    body: JSON.stringify(body),
  });
}
