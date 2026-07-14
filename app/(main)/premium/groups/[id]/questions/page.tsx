import { AuthGuard } from "@/components/auth/AuthGuard";
import { AdminQuestionsPage } from "@/components/admin/AdminQuestionsPage";

export default function Page() {
  return (
    <AuthGuard>
      <AdminQuestionsPage />
    </AuthGuard>
  );
}
