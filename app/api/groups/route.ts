import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { QuestionGroup, type Difficulty } from "@/lib/models/QuestionGroup";
import { getCache, setCache, deleteCache, deleteCachePattern, generateCacheKey } from "@/lib/cache";

export const GET = apiHandler(async (request: Request) => {
  await connectDB();
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search");
  const category = searchParams.get("category");
  const difficulty = searchParams.get("difficulty");

  const filter: Record<string, unknown> = { isPrivate: { $ne: true } };
  if (search) filter.title = { $regex: search, $options: "i" };
  if (category) filter.category = category;
  if (difficulty) filter.difficulty = difficulty;

  // Try cache first (5 minute TTL)
  const cacheKey = generateCacheKey("groups:public", { search, category, difficulty });
  const cached = await getCache<{ groups: any[] }>(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  const groups = await QuestionGroup.find(filter)
    .select("title description thumbnail category difficulty totalQuestions createdAt")
    .sort({ createdAt: -1 })
    .lean();

  // Cache for 5 minutes
  await setCache(cacheKey, { groups }, 300);
  return NextResponse.json({ groups });
});

export const POST = apiHandler(async (request: Request) => {
  await connectDB();
  const user = await requireAuth(request);

  const body = (await request.json().catch(() => ({}))) ?? {};
  const { title, description, thumbnail, category, difficulty } = body as {
    title?: string;
    description?: string;
    thumbnail?: string;
    category?: string;
    difficulty?: Difficulty;
  };

  if (!title || !category) {
    return NextResponse.json({ message: "title and category are required" }, { status: 400 });
  }
  if (user.role !== "admin" && !user.isPremium) {
    return NextResponse.json({ message: "Upgrade to Premium to create your own quiz groups." }, { status: 403 });
  }

  const group = await QuestionGroup.create({
    title,
    description,
    thumbnail,
    category,
    difficulty,
    createdBy: user._id,
    isPrivate: user.role !== "admin",
  });

  // Invalidate group list caches
  await deleteCachePattern("groups:public:*");
  await deleteCache(`groups:user:${user._id}`);

  return NextResponse.json({ group }, { status: 201 });
});
