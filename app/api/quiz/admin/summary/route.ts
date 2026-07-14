import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth, requireRole } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { QuizAttempt } from "@/lib/models/QuizAttempt";

export const GET = apiHandler(async (request: Request) => {
  await connectDB();
  const user = await requireAuth(request);
  requireRole(user, "admin");

  const attempts = await QuizAttempt.find({});
  const totalAttempts = attempts.length;
  const practiceCount = attempts.filter((a) => a.mode === "practice").length;
  const mockCount = attempts.filter((a) => a.mode === "mock").length;
  const avgAccuracy =
    totalAttempts > 0 ? Math.round((attempts.reduce((sum, a) => sum + a.accuracy, 0) / totalAttempts) * 100) / 100 : 0;

  return NextResponse.json({ totalAttempts, practiceCount, mockCount, avgAccuracy });
});
