import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { QuizAttempt } from "@/lib/models/QuizAttempt";

export const GET = apiHandler(async (request: Request) => {
  await connectDB();
  const user = await requireAuth(request);

  const attempts = await QuizAttempt.find({ user: user._id });
  const totalAttempts = attempts.length;
  const practiceCount = attempts.filter((a) => a.mode === "practice").length;
  const mockCount = attempts.filter((a) => a.mode === "mock").length;
  const bestScore = attempts.reduce((max, a) => Math.max(max, a.accuracy), 0);
  const avgAccuracy =
    totalAttempts > 0 ? Math.round((attempts.reduce((sum, a) => sum + a.accuracy, 0) / totalAttempts) * 100) / 100 : 0;

  return NextResponse.json({ totalAttempts, practiceCount, mockCount, bestScore, avgAccuracy });
});
