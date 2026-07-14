import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { QuestionGroup } from "@/lib/models/QuestionGroup";
import { Question } from "@/lib/models/Question";
import { canViewGroup } from "@/lib/permissions";

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const MAX_RANGE_SPAN = 100;

export const GET = apiHandler<{ id: string }>(async (request: Request, context) => {
  await connectDB();
  const user = await requireAuth(request);
  const { id } = await context!.params;

  const group = await QuestionGroup.findById(id);
  if (!group || !canViewGroup(user, group)) {
    return NextResponse.json({ message: "Question group not found" }, { status: 404 });
  }

  // Sorted by _id for a stable order, so a chosen range (e.g. 51-100) means
  // the same set of questions every time instead of an arbitrary DB order.
  const all = await Question.find({ groupId: id }).sort({ _id: 1 });

  const { searchParams } = new URL(request.url);
  const start = searchParams.get("start");
  const end = searchParams.get("end");
  const count = searchParams.get("count");
  let picked: typeof all;

  if (start !== null && end !== null) {
    const s = Math.max(1, Math.floor(Number(start)) || 1);
    let e = Math.min(all.length, Math.floor(Number(end)) || all.length);
    if (e < s) {
      return NextResponse.json({ message: "Range end must not be before range start" }, { status: 400 });
    }
    e = Math.min(e, s + MAX_RANGE_SPAN - 1);
    picked = shuffle(all.slice(s - 1, e));
  } else {
    const n = Math.min(Math.max(Number(count) || 10, 1), MAX_RANGE_SPAN);
    picked = shuffle(all).slice(0, n);
  }

  const sanitized = picked.map((q) => ({
    _id: q._id,
    topic: q.topic,
    difficultyLevel: q.difficultyLevel,
    questionText: q.questionText,
    choices: q.choices,
  }));
  return NextResponse.json({ questions: sanitized });
});
