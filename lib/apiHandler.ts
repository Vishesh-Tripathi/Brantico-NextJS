import { NextResponse } from "next/server";
import { HttpError } from "./auth";

interface StatusError extends Error {
  status?: number;
}

type RouteContext<Params = any> = { params: Promise<Params> } | undefined;

type Handler<Params = any> = (
  request: Request,
  context: RouteContext<Params>
) => Promise<Response> | Response;

/**
 * Wraps a route handler in a try/catch, mirroring the original
 * `middleware/errorHandler.ts` response shape: `{ message }` with a status
 * code taken from a thrown error's `.status` (default 500).
 */
export function apiHandler<Params = any>(handler: Handler<Params>): Handler<Params> {
  return async (request: Request, context: RouteContext<Params>) => {
    try {
      return await handler(request, context);
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : "Internal server error";
      const status =
        err instanceof HttpError ? err.status : err instanceof Error ? (err as StatusError).status ?? 500 : 500;
      return NextResponse.json({ message }, { status });
    }
  };
}
