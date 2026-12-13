"use client";

import { DAYS, HOSTEL_BASE_STRENGTH } from "@/data/seed";
import { getMealHeadcount } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

export function HeadcountTab() {
  const { state, hydrated, todayName, setAdminDay } = useMessStore();
  const dayMeals = state.menu.filter((m) => m.day === state.adminDay);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
      <div className="mb-4 border-b border-slate-200 pb-3.5">
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          Live Headcount Forecast — {state.adminDay}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Updates immediately when any simulated student toggles Skipping in
          Student View.
        </p>
      </div>

      <div className="no-scrollbar -mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {DAYS.map((day) => {
          const isActive = day === state.adminDay;
          const isToday = hydrated && day === todayName;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setAdminDay(day)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                isActive
                  ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              {day.slice(0, 3)}
              {isToday ? " (Today)" : ""}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {dayMeals.map((meal) => {
          const hc = getMealHeadcount(meal.id, state.skips);
          return (
            <div
              key={meal.id}
              className="flex flex-col justify-between gap-3.5 rounded-2xl border border-slate-200 bg-slate-50/40 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {meal.mealType}
                  </h3>
                  <p className="text-xs text-slate-500">Cutoff: {meal.cutoff}</p>
                </div>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    hc.pct >= 95
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  {hc.pct}% Attending
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-900">Eating: {hc.eating}</span>
                  <span className="text-rose-700">Skipping: {hc.skipping}</span>
                </div>
                <div className="my-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-slate-900 transition-all duration-300"
                    style={{ width: `${hc.pct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-600">
                  Est. Plates to Prep:{" "}
                  <strong className="text-slate-900">{hc.eating}</strong> /{" "}
                  {HOSTEL_BASE_STRENGTH}
                </p>
              </div>

              <div className="border-t border-dashed border-slate-200 pt-2.5 text-[11px] text-slate-500">
                {hc.skippedStudents.length > 0
                  ? `Skipped by: ${hc.skippedStudents.join(", ")}`
                  : "No opt-outs recorded yet."}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
