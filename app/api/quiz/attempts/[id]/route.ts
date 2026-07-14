import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { QuizAttempt } from "@/lib/models/QuizAttempt";
import { Question } from "@/lib/models/Question";

export const GET = apiHandler<{ id: string }>(async (request: Request, context) => {
  await connectDB();
  const user = await requireAuth(request);
  const { id } = await context!.params;

  const attempt = await QuizAttempt.findById(id).populate("group", "title category difficulty");
  if (!attempt) {
    return NextResponse.json({ message: "Attempt not found" }, { status: 404 });
  }
  if (attempt.user.toString() !== user._id.toString() && user.role !== "admin") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const questions = await Question.find({ _id: { $in: attempt.answers.map((a) => a.questionId) } });
  return NextResponse.json({ attempt, questions });
});
