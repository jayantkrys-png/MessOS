"use client";

import { Activity, AlertTriangle, Sparkles } from "lucide-react";
import {
  getCurrentMealId,
  getKitchenPulseAlert,
  getMealLifetimeStats,
  getTodayPulseStats,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";

export function KitchenPulseCard() {
  const { hostelData, hydrated, todayName, currentMealType } = useMessStore();

  const currentMealId = getCurrentMealId(
    hostelData.menu,
    todayName,
    currentMealType,
  );
  const currentMeal = hostelData.menu.find((m) => m.id === currentMealId);

  if (!currentMeal || !hydrated) return null;

  const lifetimeStats = getMealLifetimeStats(
    currentMeal,
    hostelData.feedback,
    hostelData.liveReviews,
  );
  const todayStats = getTodayPulseStats(
    currentMeal.id,
    hostelData.liveReviews,
  );
  const alert = getKitchenPulseAlert(lifetimeStats.avg, todayStats.avg);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
              <Activity className="h-3 w-3" />
              Mid-Meal Kitchen Pulse
            </span>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              {currentMeal.day} {currentMeal.mealType} —{" "}
              <span className="font-medium text-slate-600">
                {currentMeal.items.slice(0, 3).join(", ")}
              </span>
            </h2>
          </div>

          {todayStats.topTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-medium text-slate-500">
                Live feedback tags:
              </span>
              {todayStats.topTags.map(({ tag, count }) => (
                <span
                  key={tag}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                >
                  {tag} ({count})
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Side-by-side Today's Rating vs Lifetime Rating */}
        <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Today&apos;s Execution
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {todayStats.avg !== null
                  ? `★ ${todayStats.avg.toFixed(1)}`
                  : "—"}
              </span>
              <span className="text-xs text-slate-500">
                ({todayStats.count}{" "}
                {todayStats.count === 1 ? "review" : "reviews"})
              </span>
            </div>
            {todayStats.count > 0 && (
              <div className="mt-0.5 text-[11px] font-medium text-slate-600">
                {todayStats.worthGoingPct}% Worth going
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Lifetime Preference
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {lifetimeStats.avg !== null
                  ? `★ ${lifetimeStats.avg.toFixed(1)}`
                  : "—"}
              </span>
              <span className="text-xs text-slate-500">
                ({lifetimeStats.count} votes)
              </span>
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-500">
              Drives Menu Balancer
            </div>
          </div>
        </div>
      </div>

      {/* Automatic Execution Alert or Great Batch Callout */}
      {alert.status === "execution-alert" &&
        lifetimeStats.avg !== null &&
        todayStats.avg !== null && (
          <div
            role="alert"
            className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <strong>Execution Alert:</strong> Normally{" "}
              <strong>{lifetimeStats.avg.toFixed(1)}★</strong>, but{" "}
              <strong>{todayStats.avg.toFixed(1)}★</strong> today — check batch
              quality, serving temperature, or refills now. (Does not trigger a
              menu swap.)
            </div>
          </div>
        )}

      {alert.status === "great-batch" &&
        lifetimeStats.avg !== null &&
        todayStats.avg !== null && (
          <div
            role="status"
            className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
          >
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <strong>Great Batch:</strong> Scoring{" "}
              <strong>{todayStats.avg.toFixed(1)}★</strong> today vs{" "}
              <strong>{lifetimeStats.avg.toFixed(1)}★</strong> usual — kitchen
              execution is exceeding expectations!
            </div>
          </div>
        )}
    </section>
  );
}
