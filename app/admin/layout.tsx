import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AdminLayout } from "@/components/layout/AdminLayout";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard role="admin">
      <AdminLayout>{children}</AdminLayout>
    </AuthGuard>
  );
}
