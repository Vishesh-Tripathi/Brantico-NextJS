import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth, requireRole } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { User, type IUser } from "@/lib/models/User";

function sanitizeUser(user: IUser) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, isPremium: user.isPremium };
}

export const GET = apiHandler(async (request: Request) => {
  await connectDB();
  const user = await requireAuth(request);
  requireRole(user, "admin");

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search");
  const filter: Record<string, unknown> = {};
  if (search) {
    const regex = { $regex: search, $options: "i" };
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(20);
  return NextResponse.json({ users: users.map(sanitizeUser) });
});
