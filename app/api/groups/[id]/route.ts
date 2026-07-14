import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { optionalAuth, requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { QuestionGroup } from "@/lib/models/QuestionGroup";
import { Question } from "@/lib/models/Question";
import { canManageGroup, canViewGroup } from "@/lib/permissions";
import { deleteCache, deleteCachePattern } from "@/lib/cache";

export const GET = apiHandler<{ id: string }>(async (request: Request, context) => {
  await connectDB();
  const user = await optionalAuth(request);
  const { id } = await context!.params;

  const group = await QuestionGroup.findById(id);
  if (!group || !canViewGroup(user, group)) {
    return NextResponse.json({ message: "Question group not found" }, { status: 404 });
  }
  return NextResponse.json({ group });
});

export const PUT = apiHandler<{ id: string }>(async (request: Request, context) => {
  await connectDB();
  const user = await requireAuth(request);
  const { id } = await context!.params;

  const existing = await QuestionGroup.findById(id);
  if (!existing || !canManageGroup(user, existing)) {
    return NextResponse.json({ message: "Question group not found" }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) ?? {};
  const { title, description, thumbnail, category, difficulty } = body as {
    title?: string;
    description?: string;
    thumbnail?: string;
    category?: string;
    difficulty?: string;
  };
  existing.set({ title, description, thumbnail, category, difficulty });
  await existing.save();

  // Invalidate group caches
  await deleteCachePattern("groups:public:*");
  await deleteCache(`groups:user:${user._id}`);
  await deleteCache(`group:${id}`);

  return NextResponse.json({ group: existing });
});

export const DELETE = apiHandler<{ id: string }>(async (request: Request, context) => {
  await connectDB();
  const user = await requireAuth(request);
  const { id } = await context!.params;

  const group = await QuestionGroup.findById(id);
  if (!group || !canManageGroup(user, group)) {
    return NextResponse.json({ message: "Question group not found" }, { status: 404 });
  }
  await group.deleteOne();
  await Question.deleteMany({ groupId: group._id });

  // Invalidate group caches
  await deleteCachePattern("groups:public:*");
  await deleteCache(`groups:user:${user._id}`);
  await deleteCache(`group:${id}`);

  return NextResponse.json({ message: "Question group deleted" });
});
