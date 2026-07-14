import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth, requireRole } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { User, type IUser } from "@/lib/models/User";

function sanitizeUser(user: IUser) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, isPremium: user.isPremium };
}

export const PATCH = apiHandler<{ id: string }>(async (request: Request, context) => {
  await connectDB();
  const user = await requireAuth(request);
  requireRole(user, "admin");

  const { id } = await context!.params;
  const body = (await request.json().catch(() => ({}))) ?? {};
  const { isPremium } = body as { isPremium?: unknown };

  const updated = await User.findByIdAndUpdate(id, { isPremium: Boolean(isPremium) }, { new: true });
  if (!updated) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }
  return NextResponse.json({ user: sanitizeUser(updated) });
});
