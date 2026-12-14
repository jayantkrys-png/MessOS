"use client";

import {
  ArrowLeft,
  Eye,
  LogOut,
  RotateCcw,
  ShieldCheck,
  User,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandMark } from "@/components/ui/BrandMark";
import { formatUserRoleBadge, getRoleLabel } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

const IS_NON_PROD = process.env.NODE_ENV !== "production";

export function TopBar() {
  const {
    currentUser,
    activeHostel,
    effectiveRole,
    isInspecting,
    inspectingView,
    inspectHostel,
    exitInspectHostel,
    logout,
    resetDemo,
  } = useMessStore();

  const subtitle = activeHostel
    ? `${activeHostel.name} · Capacity ${activeHostel.capacity}`
    : "Platform Owner Console · Multi-Hostel Governance";

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur">
      {/* Platform Owner Inspection Banner */}
      {isInspecting && activeHostel && (
        <div className="border-b border-hairline bg-surface-subtle px-4 py-2 text-xs text-ink-primary sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-medium">
              <Eye className="h-3.5 w-3.5 text-forest" />
              Inspecting <strong>{activeHostel.name}</strong> (
              {inspectingView === "student" ? "Student View" : "Admin View"})
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-hairline bg-surface p-0.5">
                <button
                  type="button"
                  onClick={() => inspectHostel(activeHostel.id, "student")}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    inspectingView === "student"
                      ? "bg-forest text-white"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  Student View
                </button>
                <button
                  type="button"
                  onClick={() => inspectHostel(activeHostel.id, "admin")}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    inspectingView === "admin"
                      ? "bg-forest text-white"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  Admin View
                </button>
              </div>
              <button
                type="button"
                onClick={exitInspectHostel}
                className="inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1 text-[11px] font-medium text-white transition hover:bg-forest-hover cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" />
                Return to Platform Owner Console
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Platform Owner Bar (hidden when inspecting since Student/Admin shells have their own bars) */}
      {!isInspecting && (
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold tracking-tight text-ink-primary">
                  MessOS
                </h1>
                {effectiveRole && (
                  <span className="rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                    {getRoleLabel(effectiveRole)}
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-secondary">{subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeToggle />
            <div className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-primary">
              {effectiveRole === "platform_owner" ? (
                <ShieldCheck className="h-3.5 w-3.5 text-forest" />
              ) : (
                <User className="h-3.5 w-3.5 text-ink-secondary" />
              )}
              <span>
                {currentUser
                  ? formatUserRoleBadge(
                      currentUser.fullName,
                      effectiveRole ?? currentUser.role,
                    )
                  : "Guest Visitor (Guest)"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition hover:border-ink-secondary/40 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 text-ink-secondary" />
              Log Out
            </button>

            {IS_NON_PROD && (
              <button
                type="button"
                onClick={resetDemo}
                aria-label="Reset Demo"
                title="Reset Demo"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary transition hover:text-ink-primary cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
