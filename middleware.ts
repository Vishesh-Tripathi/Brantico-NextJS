import { NextResponse, type NextRequest } from "next/server";
// lib/ratelimit.ts only touches @upstash/ratelimit + @upstash/redis (both
// HTTP-based and Edge-safe) — it does NOT import lib/db.ts, lib/mailer.ts,
// or anything using mongoose/bcrypt/nodemailer, so it's safe to use here.
import { ratelimit } from "./lib/ratelimit";

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/api/health") {
    return NextResponse.next();
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const { success, limit, remaining, reset } = await ratelimit.limit(ip);

  if (!success) {
    return NextResponse.json(
      { message: "Too many requests from this IP, please try again later." },
      {
        status: 429,
        headers: {
          "X-RateLimit-Limit": String(limit),
          "X-RateLimit-Remaining": String(remaining),
          "X-RateLimit-Reset": String(reset),
        },
      }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};
