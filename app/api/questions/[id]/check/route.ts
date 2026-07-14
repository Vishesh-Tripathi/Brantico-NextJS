import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { Question } from "@/lib/models/Question";
import { QuestionGroup } from "@/lib/models/QuestionGroup";
import { canViewGroup } from "@/lib/permissions";

export const POST = apiHandler<{ id: string }>(async (request: Request, context) => {
  await connectDB();
  const user = await requireAuth(request);
  const { id } = await context!.params;

  const body = (await request.json().catch(() => ({}))) ?? {};
  const { selectedAnswer } = body as { selectedAnswer?: unknown };

  const question = await Question.findById(id);
  if (!question) {
    return NextResponse.json({ message: "Question not found" }, { status: 404 });
  }
  const group = await QuestionGroup.findById(question.groupId);
  if (!group || !canViewGroup(user, group)) {
    return NextResponse.json({ message: "Question not found" }, { status: 404 });
  }
  const isCorrect = Number(selectedAnswer) === question.correctAnswer;
  return NextResponse.json({ isCorrect, correctAnswer: question.correctAnswer, explanation: question.explanation ?? "" });
});
