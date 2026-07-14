import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { QuestionGroup } from "@/lib/models/QuestionGroup";
import { Question } from "@/lib/models/Question";
import { canManageGroup } from "@/lib/permissions";

export const GET = apiHandler<{ id: string }>(async (request: Request, context) => {
  await connectDB();
  const user = await requireAuth(request);
  const { id } = await context!.params;

  const group = await QuestionGroup.findById(id);
  if (!group || !canManageGroup(user, group)) {
    return NextResponse.json({ message: "Question group not found" }, { status: 404 });
  }
  const questions = await Question.find({ groupId: id }).sort({ _id: -1 });
  return NextResponse.json({ questions });
});
