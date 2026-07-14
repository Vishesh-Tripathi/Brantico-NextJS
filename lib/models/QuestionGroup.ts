import { Schema, model, models, type Document, type Types, type Model } from "mongoose";

export type Difficulty = "Easy" | "Medium" | "Hard";

export interface IQuestionGroup extends Document {
  _id: Types.ObjectId;
  title: string;
  description: string;
  thumbnail: string;
  category: string;
  difficulty: Difficulty;
  totalQuestions: number;
  createdBy: Types.ObjectId;
  isPrivate: boolean;
  createdAt: Date;
}

const questionGroupSchema = new Schema<IQuestionGroup>({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  thumbnail: { type: String, default: "" },
  category: { type: String, required: true, trim: true },
  difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], default: "Medium" },
  totalQuestions: { type: Number, default: 0 },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  isPrivate: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

// Indexes for better query performance
questionGroupSchema.index({ isPrivate: 1, createdAt: -1 });
questionGroupSchema.index({ category: 1, difficulty: 1 });
questionGroupSchema.index({ createdBy: 1, createdAt: -1 });
questionGroupSchema.index({ title: "text", description: "text" });

export const QuestionGroup =
  (models.QuestionGroup as Model<IQuestionGroup>) ?? model<IQuestionGroup>("QuestionGroup", questionGroupSchema);
