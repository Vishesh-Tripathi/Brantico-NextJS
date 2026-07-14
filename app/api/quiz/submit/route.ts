import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { Question } from "@/lib/models/Question";
import { QuizAttempt } from "@/lib/models/QuizAttempt";
import { deleteCache } from "@/lib/cache";

interface SubmittedAnswer {
  questionId: string;
  selectedAnswer: number | null;
  markedForReview?: boolean;
}

export const POST = apiHandler(async (request: Request) => {
  await connectDB();
  const user = await requireAuth(request);

  const body = (await request.json().catch(() => ({}))) ?? {};
  const { groupId, mode, timeTaken, answers } = body as {
    groupId?: string;
    mode?: "practice" | "mock";
    timeTaken?: number;
    answers?: SubmittedAnswer[];
  };

  if (!groupId || !mode || !Array.isArray(answers) || answers.length === 0) {
    return NextResponse.json({ message: "groupId, mode and answers are required" }, { status: 400 });
  }

  const questions = await Question.find({ _id: { $in: answers.map((a) => a.questionId) } })
    .select("_id correctAnswer")
    .lean();
  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;

  const gradedAnswers = answers.map((a) => {
    const question = questionMap.get(a.questionId);
    const selected = a.selectedAnswer ?? null;
    let isCorrect = false;
    if (selected == null) {
      unattemptedCount++;
    } else if (question && selected === question.correctAnswer) {
      isCorrect = true;
      correctCount++;
    } else {
      wrongCount++;
    }
    return {
      questionId: new Types.ObjectId(a.questionId),
      selectedAnswer: selected as 1 | 2 | 3 | 4 | null,
      isCorrect,
      markedForReview: Boolean(a.markedForReview),
    };
  });

  const totalQuestions = answers.length;
  const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 10000) / 100 : 0;

  const attempt = await QuizAttempt.create({
    user: user._id,
    group: groupId,
    mode,
    score: correctCount,
    totalQuestions,
    correctCount,
    wrongCount,
    unattemptedCount,
    accuracy,
    timeTaken: timeTaken ?? 0,
    answers: gradedAnswers,
  });

  // Invalidate user's attempts cache
  await deleteCache(`attempts:user:${user._id}`);

  return NextResponse.json({ attempt }, { status: 201 });
});
