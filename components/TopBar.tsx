"use client";

import {
  ArrowLeft,
  Eye,
  LogOut,
  RotateCcw,
  ShieldCheck,
  User,
  UtensilsCrossed,
} from "lucide-react";
import { getRoleLabel } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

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
    ? `${activeHostel.name} • Capacity: ${activeHostel.capacity} Students`
    : "Platform Owner Console • Multi-Hostel Governance";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      {/* Platform Owner Inspection Banner */}
      {isInspecting && activeHostel && (
        <div className="border-b border-sky-200 bg-sky-50 px-4 py-2 text-xs text-sky-950 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              <Eye className="h-3.5 w-3.5 text-sky-700" />
              Inspecting {activeHostel.name} (
              {inspectingView === "student" ? "Student View" : "Admin View"})
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-sky-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => inspectHostel(activeHostel.id, "student")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    inspectingView === "student"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Student View
                </button>
                <button
                  type="button"
                  onClick={() => inspectHostel(activeHostel.id, "admin")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    inspectingView === "admin"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Admin View
                </button>
              </div>
              <button
                type="button"
                onClick={exitInspectHostel}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" />
                Return to Platform Owner Console
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
            <UtensilsCrossed className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                MessOS
              </h1>
              {effectiveRole && (
                <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                  {getRoleLabel(effectiveRole)}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Active Identity Badge */}
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800">
            {effectiveRole === "hostel_super_admin" ||
            effectiveRole === "mess_admin" ||
            effectiveRole === "platform_owner" ? (
              <ShieldCheck className="h-3.5 w-3.5 text-slate-700" />
            ) : (
              <User className="h-3.5 w-3.5 text-slate-700" />
            )}
            <span>
              {currentUser ? currentUser.fullName : "Guest Browser"}
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {currentUser ? "Log Out" : "Sign In / Exit Guest"}
          </button>

          <button
            type="button"
            onClick={resetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo
          </button>
        </div>
      </div>
    </header>
  );
}
