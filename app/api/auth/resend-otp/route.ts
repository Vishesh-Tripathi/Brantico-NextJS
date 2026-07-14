import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";
import { sendOtpEmail } from "@/lib/mailer";
import { OTP_TTL_MS, generateOtp, hashOtp } from "@/lib/otp";
import { apiHandler } from "@/lib/apiHandler";

export const POST = apiHandler(async (request: Request) => {
  await connectDB();
  const body = (await request.json().catch(() => ({}))) ?? {};
  const { email } = body as { email?: string };

  if (!email) {
    return NextResponse.json({ message: "email is required" }, { status: 400 });
  }

  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (!user) {
    return NextResponse.json({ message: "No account found for this email" }, { status: 404 });
  }
  if (user.isVerified) {
    return NextResponse.json({ message: "Email is already verified" }, { status: 409 });
  }

  const otp = generateOtp();
  user.otpCode = await hashOtp(otp);
  user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  await user.save();
  await sendOtpEmail(user.email, otp);

  return NextResponse.json({ message: "OTP resent to your email" });
});
