import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User, type IUser } from "@/lib/models/User";
import { generateToken } from "@/lib/generateToken";
import { compareOtp } from "@/lib/otp";
import { apiHandler } from "@/lib/apiHandler";

function sanitizeUser(user: IUser) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, isPremium: user.isPremium };
}

export const POST = apiHandler(async (request: Request) => {
  await connectDB();
  const body = (await request.json().catch(() => ({}))) ?? {};
  const { email, otp } = body as { email?: string; otp?: string };

  if (!email || !otp) {
    return NextResponse.json({ message: "email and otp are required" }, { status: 400 });
  }

  const user = await User.findOne({ email: String(email).toLowerCase() }).select("+otpCode +otpExpiresAt");
  if (!user || !user.otpCode || !user.otpExpiresAt) {
    return NextResponse.json({ message: "No pending verification for this email" }, { status: 400 });
  }
  if (user.otpExpiresAt.getTime() < Date.now()) {
    return NextResponse.json({ message: "OTP has expired. Please request a new one." }, { status: 400 });
  }
  if (!(await compareOtp(String(otp), user.otpCode))) {
    return NextResponse.json({ message: "Invalid OTP" }, { status: 400 });
  }

  user.isVerified = true;
  user.otpCode = undefined;
  user.otpExpiresAt = undefined;
  await user.save();

  const token = generateToken(user._id.toString());
  return NextResponse.json({ token, user: sanitizeUser(user) });
});
