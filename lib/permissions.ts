import type { IUser } from "./models/User";
import type { IQuestionGroup } from "./models/QuestionGroup";

export function canManageGroup(user: IUser, group: IQuestionGroup): boolean {
  return user.role === "admin" || group.createdBy.toString() === user._id.toString();
}

export function canViewGroup(user: IUser | undefined | null, group: IQuestionGroup): boolean {
  if (!group.isPrivate) return true;
  return Boolean(user && canManageGroup(user, group));
}
