import jwt from "jsonwebtoken";
import { User, type IUser, type UserRole } from "./models/User";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "HttpError";
  }
}

function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice(7);
}

/**
 * Mirrors the original `authenticate` Express middleware: requires a valid
 * Bearer token and a User doc that still exists. Throws an HttpError with
 * `.status` set on failure (401).
 */
export async function requireAuth(request: Request): Promise<IUser> {
  const token = extractBearerToken(request);
  if (!token) {
    throw new HttpError(401, "Not authenticated");
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is not set");
    const payload = jwt.verify(token, secret) as { id: string };
    const user = await User.findById(payload.id);
    if (!user) {
      throw new HttpError(401, "User no longer exists");
    }
    return user;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(401, "Invalid or expired token");
  }
}

/**
 * Mirrors the original `optionalAuth` Express middleware: returns the user
 * if a valid Bearer token is present, otherwise returns null (never throws
 * for a missing/invalid/expired token).
 */
export async function optionalAuth(request: Request): Promise<IUser | null> {
  const token = extractBearerToken(request);
  if (!token) return null;

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is not set");
    const payload = jwt.verify(token, secret) as { id: string };
    const user = await User.findById(payload.id);
    return user ?? null;
  } catch {
    // Ignore invalid/expired tokens on optional auth routes.
    return null;
  }
}

/**
 * Mirrors the original `authorize(...roles)` Express middleware factory.
 * Throws a 403 HttpError if the user's role isn't in the allowed list.
 */
export function requireRole(user: IUser | null | undefined, ...roles: UserRole[]): void {
  if (!user || !roles.includes(user.role)) {
    throw new HttpError(403, "Forbidden");
  }
}
