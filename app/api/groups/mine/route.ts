import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { QuestionGroup } from "@/lib/models/QuestionGroup";
import { getCache, setCache } from "@/lib/cache";

export const GET = apiHandler(async (request: Request) => {
  await connectDB();
  const user = await requireAuth(request);

  // Try cache first (3 minute TTL)
  const cacheKey = `groups:user:${user._id}`;
  const cached = await getCache<{ groups: any[] }>(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  const groups = await QuestionGroup.find({ createdBy: user._id })
    .select("title description thumbnail category difficulty totalQuestions isPrivate createdAt")
    .sort({ createdAt: -1 })
    .lean();

  // Cache for 3 minutes
  await setCache(cacheKey, { groups }, 180);
  return NextResponse.json({ groups });
});
