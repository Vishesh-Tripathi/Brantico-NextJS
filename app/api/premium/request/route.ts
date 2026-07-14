import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { sendPremiumRequestEmail } from "@/lib/mailer";

export const POST = apiHandler(async (request: Request) => {
  await connectDB();
  const user = await requireAuth(request);

  if (user.isPremium) {
    return NextResponse.json({ message: "You already have premium access" }, { status: 409 });
  }

  const body = (await request.json().catch(() => ({}))) ?? {};
  const { message } = body as { message?: unknown };
  await sendPremiumRequestEmail(user, String(message ?? "").trim());

  return NextResponse.json({ message: "Request sent. We'll be in touch by email once it's reviewed." });
});
