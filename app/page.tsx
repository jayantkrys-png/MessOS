"use client";

import { ShieldAlert } from "lucide-react";
import { Toast } from "@/components/Toast";
import { TopBar } from "@/components/TopBar";
import { AdminView } from "@/components/admin/AdminView";
import { LandingPage } from "@/components/auth/LandingPage";
import { PlatformOwnerConsole } from "@/components/owner/PlatformOwnerConsole";
import { StudentView } from "@/components/student/StudentView";
import { useMessStore } from "@/lib/store";

export default function HomePage() {
  const {
    state,
    currentUser,
    effectiveRole,
    isInspecting,
    isSuspendedSession,
    logout,
  } = useMessStore();

  // Default screen when no user is signed in (and not in Guest mode)
  if (!state.session) {
    return (
      <>
        <LandingPage />
        <Toast />
      </>
    );
  }

  // Block suspended accounts immediately even if suspended mid-session
  if (isSuspendedSession) {
    return (
      <div className="flex min-h-screen flex-col bg-slate-50">
        <TopBar />
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-12">
          <div className="w-full rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-xs">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Access revoked by hostel admin
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Your account ({currentUser?.email}) has been suspended. Please
              contact your Hostel Super Admin or Platform Owner.
            </p>
            <button
              type="button"
              onClick={logout}
              className="mt-5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
            >
              Return to Landing Page
            </button>
          </div>
        </main>
        <Toast />
      </div>
    );
  }

  const renderDashboard = () => {
    if (currentUser?.role === "platform_owner" && !isInspecting) {
      return <PlatformOwnerConsole />;
    }
    if (
      effectiveRole === "hostel_super_admin" ||
      effectiveRole === "mess_admin"
    ) {
      return <AdminView />;
    }
    return <StudentView />;
  };

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-16 sm:px-6">
        {renderDashboard()}
      </main>
      <Toast />
    </div>
  );
}
