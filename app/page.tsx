"use client";

import { ShieldAlert } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Toast } from "@/components/Toast";
import { TopBar } from "@/components/TopBar";
import { AdminView } from "@/components/admin/AdminView";
import { LandingPage } from "@/components/auth/LandingPage";
import { GuestView } from "@/components/guest/GuestView";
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

  // Block suspended accounts immediately
  if (isSuspendedSession) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas text-ink-primary">
        <div className="flex justify-end border-b border-hairline px-4 py-3 sm:px-6">
          <ThemeToggle />
        </div>
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-12">
          <div className="w-full rounded-2xl border border-[#DC2626]/30 bg-surface p-6 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444]">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-ink-primary">
              Access revoked by hostel admin
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Your account ({currentUser?.email}) has been suspended. Please
              contact your Hostel Super Admin or Platform Owner.
            </p>
            <button
              type="button"
              onClick={() => logout()}
              className="mt-5 rounded-full bg-forest px-5 py-2 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
            >
              Return to Landing Page
            </button>
          </div>
        </main>
        <Toast />
      </div>
    );
  }

  // Platform Owner Console
  if (currentUser?.role === "platform_owner" && !isInspecting) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas text-ink-primary">
        <TopBar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-16 sm:px-6">
          <PlatformOwnerConsole />
        </main>
        <Toast />
      </div>
    );
  }

  // Admin / Super Admin (including Platform Owner inspecting Admin View)
  if (
    effectiveRole === "hostel_super_admin" ||
    effectiveRole === "mess_admin"
  ) {
    return (
      <>
        {isInspecting && <TopBar />}
        <AdminView />
        <Toast />
      </>
    );
  }

  // Dedicated Read-Only Guest View
  if (effectiveRole === "guest") {
    return (
      <>
        <GuestView />
        <Toast />
      </>
    );
  }

  // Verified Student View (including Platform Owner inspecting Student View)
  return (
    <>
      {isInspecting && <TopBar />}
      <StudentView />
      <Toast />
    </>
  );
}
