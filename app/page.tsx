"use client";

import { Toast } from "@/components/Toast";
import { TopBar } from "@/components/TopBar";
import { AdminView } from "@/components/admin/AdminView";
import { StudentView } from "@/components/student/StudentView";
import { useMessStore } from "@/lib/store";

export default function HomePage() {
  const { state } = useMessStore();

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-16 sm:px-6">
        {state.role === "student" ? <StudentView /> : <AdminView />}
      </main>
      <Toast />
    </div>
  );
}
