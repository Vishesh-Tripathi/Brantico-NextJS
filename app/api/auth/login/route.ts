import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User, type IUser } from "@/lib/models/User";
import { generateToken } from "@/lib/generateToken";
import { apiHandler } from "@/lib/apiHandler";

function sanitizeUser(user: IUser) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, isPremium: user.isPremium };
}

export const POST = apiHandler(async (request: Request) => {
  await connectDB();
  const body = (await request.json().catch(() => ({}))) ?? {};
  const { email, password } = body as { email?: string; password?: string };

  if (!email || !password) {
    return NextResponse.json({ message: "email and password are required" }, { status: 400 });
  }

  const user = await User.findOne({ email: String(email).toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    return NextResponse.json({ message: "Invalid email or password" }, { status: 401 });
  }
  if (!user.isVerified) {
    return NextResponse.json({ message: "Please verify your email before logging in" }, { status: 403 });
  }

  const token = generateToken(user._id.toString());
  return NextResponse.json({ token, user: sanitizeUser(user) });
});
