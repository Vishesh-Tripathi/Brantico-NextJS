import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { QuizAttempt } from "@/lib/models/QuizAttempt";
import { getCache, setCache } from "@/lib/cache";

export const GET = apiHandler(async (request: Request) => {
  await connectDB();
  const user = await requireAuth(request);

  // Try cache first (2 minute TTL)
  const cacheKey = `attempts:user:${user._id}`;
  const cached = await getCache<{ attempts: any[] }>(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  const attempts = await QuizAttempt.find({ user: user._id })
    .populate("group", "title category difficulty")
    .select("group mode score totalQuestions accuracy timeTaken createdAt")
    .sort({ createdAt: -1 })
    .lean();

  // Cache for 2 minutes
  await setCache(cacheKey, { attempts }, 120);
  return NextResponse.json({ attempts });
});
