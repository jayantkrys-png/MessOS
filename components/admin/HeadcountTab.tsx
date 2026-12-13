"use client";

import { Lock, LockOpen, Radio, Timer } from "lucide-react";
import { DAYS, HOSTEL_BASE_STRENGTH, MEAL_TYPES } from "@/data/seed";
import {
  formatMinutesTo12h,
  getMealHeadcount,
  getMealRsvpStatus,
  parseTimeToMinutes,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { RsvpOverride } from "@/lib/types";

const CUTOFF_PRESETS = [30, 60, 90, 120, 180];

export function HeadcountTab() {
  const {
    state,
    hostelData,
    activeHostel,
    hydrated,
    todayName,
    nowMs,
    setAdminDay,
    updateMealScheduleConfig,
  } = useMessStore();
  const hostelCapacity = activeHostel?.capacity ?? HOSTEL_BASE_STRENGTH;
  const dayMeals = hostelData.menu.filter((m) => m.day === state.adminDay);
  const isViewingToday = hydrated && state.adminDay === todayName;

  return (
    <div className="space-y-6">
      {/* Live Headcount Forecast */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Live Headcount Forecast — {state.adminDay}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Updates immediately when students opt out. Locked slots switch
              from live estimates to Final Locked Headcount for kitchen prep.
            </p>
          </div>
          {!isViewingToday && hydrated && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600">
              Future Day — RSVP Open
            </span>
          )}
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
            const hc = getMealHeadcount(
              meal.id,
              hostelData.skips,
              hostelCapacity,
            );
            const rsvpStatus = getMealRsvpStatus(
              meal.day,
              meal.mealType,
              todayName,
              hostelData.mealScheduleConfig,
              hydrated ? nowMs : null,
            );

            return (
              <div
                key={meal.id}
                className={`flex flex-col justify-between gap-3.5 rounded-2xl border p-4 ${
                  rsvpStatus.isLocked
                    ? "border-slate-900/20 bg-slate-50"
                    : "border-slate-200 bg-slate-50/40"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {meal.mealType}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Cutoff: {rsvpStatus.cutoffTimeLabel}
                      </p>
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

                  {/* Live Estimate vs Final Locked Headcount Badge */}
                  <div>
                    {rsvpStatus.isLocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                        <Lock className="h-3 w-3" />
                        Final Locked Headcount (Prep Ready)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        <Radio className="h-3 w-3" />
                        Live Estimate (RSVP Open)
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-900">Eating: {hc.eating}</span>
                    <span className="text-rose-700">
                      Skipping: {hc.skipping}
                    </span>
                  </div>
                  <div className="my-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-slate-900 transition-all duration-300"
                      style={{ width: `${hc.pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-600">
                    {rsvpStatus.isLocked
                      ? "Final Plates to Prep: "
                      : "Est. Plates to Prep: "}
                    <strong className="text-slate-900">{hc.eating}</strong> /{" "}
                    {hostelCapacity}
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

      {/* Admin RSVP Cutoff Controls Panel */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
              <Timer className="h-4 w-4 text-slate-700" />
              RSVP Cutoff Controls (Today&apos;s Kitchen Prep Lock)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Adjust serving start time and cutoff lead minutes per slot, or
              override the timer manually if kitchen prep starts early or runs
              late.
            </p>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            Applies to {todayName} (Today)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {MEAL_TYPES.map((mealType) => {
            const cfg = hostelData.mealScheduleConfig[mealType];
            const todayStatus = getMealRsvpStatus(
              todayName,
              mealType,
              todayName,
              hostelData.mealScheduleConfig,
              hydrated ? nowMs : null,
            );
            const startMins = parseTimeToMinutes(cfg.startTime);
            const computedCutoff = formatMinutesTo12h(
              startMins - cfg.cutoffMinutesBefore,
            );

            const overrides: {
              value: RsvpOverride;
              label: string;
            }[] = [
              { value: "auto", label: "Auto Timer" },
              { value: "force_locked", label: "Force Lock Now" },
              { value: "force_open", label: "Force Reopen" },
            ];

            return (
              <div
                key={mealType}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {mealType}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Computed Cutoff:{" "}
                      <strong className="text-slate-800">
                        {computedCutoff}
                      </strong>
                      {todayStatus.timeRemaining &&
                        !todayStatus.isLocked &&
                        ` · Closes in ${todayStatus.timeRemaining}`}
                    </p>
                  </div>

                  {todayStatus.isLocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                      <Lock className="h-3 w-3" />
                      Locked Today
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <LockOpen className="h-3 w-3" />
                      Open Today
                    </span>
                  )}
                </div>

                {/* Start Time & Cutoff Lead Minutes */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs">
                    <span className="mb-1 block font-semibold text-slate-700">
                      Serving Start (24h)
                    </span>
                    <input
                      type="time"
                      value={cfg.startTime}
                      onChange={(e) =>
                        updateMealScheduleConfig(mealType, {
                          startTime: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-slate-900"
                    />
                  </label>

                  <label className="block text-xs">
                    <span className="mb-1 block font-semibold text-slate-700">
                      Cutoff Lead (mins before)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={720}
                      step={5}
                      value={cfg.cutoffMinutesBefore}
                      onChange={(e) => {
                        const parsed = Number.parseInt(e.target.value, 10);
                        updateMealScheduleConfig(mealType, {
                          cutoffMinutesBefore: Number.isNaN(parsed)
                            ? 0
                            : parsed,
                        });
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-slate-900"
                    />
                  </label>
                </div>

                {/* Quick Cutoff Minute Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500">
                    Presets:
                  </span>
                  {CUTOFF_PRESETS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        updateMealScheduleConfig(mealType, {
                          cutoffMinutesBefore: mins,
                        })
                      }
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                        cfg.cutoffMinutesBefore === mins
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>

                {/* One-Click Manual Override Controls */}
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {overrides.map((ov) => {
                    const active = cfg.manualOverride === ov.value;
                    const activeStyle =
                      ov.value === "force_locked"
                        ? "border-rose-700 bg-rose-700 text-white"
                        : ov.value === "force_open"
                          ? "border-emerald-700 bg-emerald-700 text-white"
                          : "border-slate-900 bg-slate-900 text-white";

                    return (
                      <button
                        key={ov.value}
                        type="button"
                        onClick={() =>
                          updateMealScheduleConfig(mealType, {
                            manualOverride: ov.value,
                          })
                        }
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                          active
                            ? activeStyle
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {ov.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
