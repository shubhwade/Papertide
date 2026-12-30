import { NextResponse } from "next/server";
import { z } from "zod";

/** Throw inside a route to answer with this status and message. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

/**
 * Wraps a route handler so every failure becomes a JSON error. Unexpected errors
 * are logged on the server and never described to the client.
 */
export function route<Args extends unknown[]>(handler: (request: Request, ...args: Args) => Promise<Response>) {
  return async (request: Request, ...args: Args): Promise<Response> => {
    try {
      return await handler(request, ...args);
    } catch (error) {
      if (error instanceof HttpError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      console.error(`${request.method} ${new URL(request.url).pathname} failed:`, error);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  };
}

/** Reads and validates a JSON body. Answers 400 with the first problem found. */
export async function readBody<Schema extends z.ZodType>(request: Request, schema: Schema): Promise<z.output<Schema>> {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message ?? "Invalid request");
  return result.data;
}

/** Parses a positive whole-number id from a URL, or answers 400. */
export function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) throw new HttpError(400, "Invalid id");
  return id;
}

/** True when a create failed because the row already exists. */
export function isDuplicate(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
