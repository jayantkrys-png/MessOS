"use client";

import { RotateCcw, ShieldCheck, User, UtensilsCrossed } from "lucide-react";
import { HOSTEL_BASE_STRENGTH, SIMULATED_STUDENTS } from "@/data/seed";
import { useMessStore } from "@/lib/store";

export function TopBar() {
  const { state, setRole, setCurrentStudent, resetDemo } = useMessStore();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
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
              <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                MVP
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Hostel Base: {HOSTEL_BASE_STRENGTH} Students • Opt-Out Demand &amp;
              Inventory Loop
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1"
            role="tablist"
            aria-label="View Switcher"
          >
            <button
              type="button"
              role="tab"
              aria-selected={state.role === "student"}
              onClick={() => setRole("student")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                state.role === "student"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              Student View
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={state.role === "admin"}
              onClick={() => setRole("admin")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                state.role === "admin"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin View
            </button>
          </div>

          <select
            aria-label="Simulated Student"
            value={state.currentStudent}
            onChange={(e) => setCurrentStudent(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-slate-900"
          >
            {SIMULATED_STUDENTS.map((student) => (
              <option key={student} value={student}>
                {student}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={resetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo
          </button>
        </div>
      </div>
    </header>
  );
}
