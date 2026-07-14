import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";

export default function QuizLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <div className="min-h-screen">{children}</div>
    </AuthGuard>
  );
}
