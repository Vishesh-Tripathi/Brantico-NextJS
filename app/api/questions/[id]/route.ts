import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { Question } from "@/lib/models/Question";
import { QuestionGroup } from "@/lib/models/QuestionGroup";
import { canManageGroup } from "@/lib/permissions";

export const DELETE = apiHandler<{ id: string }>(async (request: Request, context) => {
  await connectDB();
  const user = await requireAuth(request);
  const { id } = await context!.params;

  const question = await Question.findById(id);
  if (!question) {
    return NextResponse.json({ message: "Question not found" }, { status: 404 });
  }
  const group = await QuestionGroup.findById(question.groupId);
  if (!group || !canManageGroup(user, group)) {
    return NextResponse.json({ message: "Question not found" }, { status: 404 });
  }
  await question.deleteOne();
  await QuestionGroup.findByIdAndUpdate(question.groupId, { $inc: { totalQuestions: -1 } });
  return NextResponse.json({ message: "Question deleted" });
});
