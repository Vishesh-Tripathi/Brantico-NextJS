import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import type { IUser } from "@/lib/models/User";

function sanitizeUser(user: IUser) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, isPremium: user.isPremium };
}

export const GET = apiHandler(async (request: Request) => {
  await connectDB();
  const user = await requireAuth(request);
  return NextResponse.json({ user: sanitizeUser(user) });
});
