import { AuthGuard } from "@/components/auth/AuthGuard";
import { AdminUploadPage } from "@/components/admin/AdminUploadPage";

export default function Page() {
  return (
    <AuthGuard>
      <AdminUploadPage />
    </AuthGuard>
  );
}
