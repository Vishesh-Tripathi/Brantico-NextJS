import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { apiHandler } from "@/lib/apiHandler";
import { QuestionGroup } from "@/lib/models/QuestionGroup";
import { Question } from "@/lib/models/Question";
import { canManageGroup } from "@/lib/permissions";
import { parseExcelBuffer } from "@/lib/excelParser";

const ALLOWED_MIMETYPES = new Set([
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
]);
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export const POST = apiHandler<{ id: string }>(async (request: Request, context) => {
  await connectDB();
  const user = await requireAuth(request);
  const { id } = await context!.params;

  const group = await QuestionGroup.findById(id);
  if (!group || !canManageGroup(user, group)) {
    return NextResponse.json({ message: "Question group not found" }, { status: 404 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ message: "No file uploaded" }, { status: 400 });
  }

  const looksLikeExcel = ALLOWED_MIMETYPES.has(file.type) || /\.(xlsx|xls)$/i.test(file.name);
  if (!looksLikeExcel) {
    return NextResponse.json({ message: "Only .xlsx or .xls files are allowed" }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ message: "File too large" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const { valid, errors } = parseExcelBuffer(buffer);

  if (valid.length > 0) {
    const docs = valid.map((q) => ({ ...q, groupId: group._id }));
    await Question.insertMany(docs);
    group.totalQuestions += valid.length;
    await group.save();
  }

  return NextResponse.json({ inserted: valid.length, skipped: errors.length, errors });
});
