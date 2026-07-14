import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";
import { sendOtpEmail } from "@/lib/mailer";
import { OTP_TTL_MS, generateOtp, hashOtp } from "@/lib/otp";
import { apiHandler } from "@/lib/apiHandler";

export const POST = apiHandler(async (request: Request) => {
  await connectDB();
  const body = (await request.json().catch(() => ({}))) ?? {};
  const { name, email, password } = body as { name?: string; email?: string; password?: string };

  if (!name || !email || !password) {
    return NextResponse.json({ message: "name, email and password are required" }, { status: 400 });
  }
  if (String(password).length < 6) {
    return NextResponse.json({ message: "Password must be at least 6 characters" }, { status: 400 });
  }

  const normalizedEmail = String(email).toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing?.isVerified) {
    return NextResponse.json({ message: "Email is already registered" }, { status: 409 });
  }

  const user = existing ?? new User({ name, email: normalizedEmail, password });
  if (existing) {
    existing.name = name;
    existing.password = password;
  }

  const otp = generateOtp();
  user.otpCode = await hashOtp(otp);
  user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  await user.save();
  await sendOtpEmail(user.email, otp);

  return NextResponse.json(
    { message: "OTP sent to your email. Please verify to complete registration.", email: user.email },
    { status: 201 }
  );
});
