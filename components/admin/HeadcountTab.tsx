"use client";

import { Lock, LockOpen, Radio, Timer } from "lucide-react";
import { Time12hInput } from "@/components/admin/Time12hInput";
import { DAYS, HOSTEL_BASE_STRENGTH, MEAL_TYPES } from "@/data/seed";
import {
  formatMinutesTo12h,
  getMealHeadcount,
  getMealRsvpStatus,
  parseTimeToMinutes,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { RsvpOverride } from "@/lib/types";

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
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
          <div>
            <h2 className="text-base font-semibold text-ink-primary">
              Headcount Forecast — {state.adminDay}
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Updates immediately when students opt out. Locked slots switch to
              Locked Headcount (Prep Ready).
            </p>
          </div>
          {!isViewingToday && hydrated && (
            <span className="rounded-full border border-hairline bg-surface-subtle px-3 py-1 text-[11px] font-medium text-ink-secondary">
              Future Day — Open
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
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  isActive
                    ? "border-forest bg-forest text-white"
                    : "border-hairline bg-surface text-ink-secondary hover:text-ink-primary"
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
                className="flex flex-col justify-between gap-3.5 rounded-2xl border border-hairline bg-surface-subtle/60 p-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink-primary">
                        {meal.mealType}
                      </h3>
                      <p className="font-mono text-[11px] tabular-nums text-ink-secondary">
                        Cutoff: {rsvpStatus.cutoffTimeLabel}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                        hc.pct >= 95
                          ? "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
                          : "border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309] dark:text-[#FBBF24]"
                      }`}
                    >
                      {hc.pct}%
                    </span>
                  </div>

                  {rsvpStatus.isLocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#DC2626] dark:text-[#EF4444]">
                      <Lock className="h-2.5 w-2.5" />
                      Locked Headcount (Prep Ready)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                      <Radio className="h-2.5 w-2.5" />
                      Live Headcount (Open)
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between font-mono text-xs font-medium tabular-nums">
                    <span className="text-ink-primary">Eating: {hc.eating}</span>
                    <span className="text-[#DC2626] dark:text-[#EF4444]">
                      Skipping: {hc.skipping}
                    </span>
                  </div>
                  <div className="my-2 h-2 w-full overflow-hidden rounded-full border border-hairline bg-surface">
                    <div
                      className="h-full rounded-full bg-forest transition-all duration-300"
                      style={{ width: `${hc.pct}%` }}
                    />
                  </div>
                  <p className="font-mono text-xs tabular-nums text-ink-secondary">
                    {rsvpStatus.isLocked ? "Final Plates: " : "Est. Plates: "}
                    <strong className="text-ink-primary">{hc.eating}</strong> /{" "}
                    {hostelCapacity}
                  </p>
                </div>

                <div className="border-t border-hairline pt-2.5 text-[11px] text-ink-secondary">
                  {hc.skippedStudents.length > 0
                    ? `Skipped by: ${hc.skippedStudents.join(", ")}`
                    : "No opt-outs recorded yet."}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink-primary">
              <Timer className="h-4 w-4 text-forest" />
              Meal Cutoff Controls ({todayName})
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Type a custom 12-hour cutoff time directly, edit serving start
              time and lead minutes, or override manually.
            </p>
          </div>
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
            const startLabel12h = formatMinutesTo12h(
              parseTimeToMinutes(cfg.startTime),
            );

            const overrides: { value: RsvpOverride; label: string }[] = [
              { value: "auto", label: "Auto Cutoff" },
              { value: "force_locked", label: "Lock Now" },
              { value: "force_open", label: "Reopen" },
            ];

            return (
              <div
                key={mealType}
                className="flex flex-col justify-between gap-3.5 rounded-xl border border-hairline bg-surface-subtle/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink-primary">
                      {mealType}
                    </h3>
                    <p className="font-mono text-[11px] tabular-nums text-ink-secondary">
                      Start: {startLabel12h} · Cutoff:{" "}
                      <strong className="text-ink-primary">
                        {todayStatus.cutoffTimeLabel}
                      </strong>
                      {todayStatus.timeRemaining &&
                        !todayStatus.isLocked &&
                        ` · Closes in ${todayStatus.timeRemaining}`}
                    </p>
                  </div>

                  {todayStatus.isLocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#DC2626] dark:text-[#EF4444]">
                      <Lock className="h-3 w-3" />
                      Locked Today
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                      <LockOpen className="h-3 w-3" />
                      Open Today
                    </span>
                  )}
                </div>

                {/* Typed 12-Hour Custom Cutoff Time + Set Time */}
                <div className="rounded-xl border border-hairline bg-surface p-3">
                  <Time12hInput
                    key={`cutoff-${mealType}-${todayStatus.cutoffTime24h}`}
                    id={`cutoff-${mealType}`}
                    label="Custom Cutoff Time (12-Hour)"
                    initial24h={todayStatus.cutoffTime24h}
                    buttonLabel="Set Time"
                    onApply={(hhmm24) =>
                      updateMealScheduleConfig(mealType, {
                        cutoffTimeOverride: hhmm24,
                        manualOverride: "auto",
                      })
                    }
                  />
                </div>

                {/* Typed 12-Hour Serving Start + Lead Time */}
                <div className="space-y-3 rounded-xl border border-hairline bg-surface p-3">
                  <Time12hInput
                    key={`start-${mealType}-${cfg.startTime}`}
                    id={`start-${mealType}`}
                    label="Serving Start (12-Hour)"
                    initial24h={cfg.startTime}
                    buttonLabel="Set Time"
                    onApply={(hhmm24) =>
                      updateMealScheduleConfig(mealType, {
                        startTime: hhmm24,
                      })
                    }
                  />

                  <label className="block text-xs">
                    <span className="mb-1 block text-[11px] font-medium text-ink-secondary">
                      Lead Time (mins before start)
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
                      className="w-32 rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 font-mono text-xs tabular-nums text-ink-primary outline-none focus:border-forest"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {overrides.map((ov) => {
                    const active = cfg.manualOverride === ov.value;
                    const activeStyle =
                      ov.value === "force_locked"
                        ? "border-[#DC2626] bg-[#DC2626] text-white"
                        : ov.value === "force_open"
                          ? "border-[#16A34A] bg-[#16A34A] text-white"
                          : "border-forest bg-forest text-white";

                    return (
                      <button
                        key={ov.value}
                        type="button"
                        onClick={() =>
                          updateMealScheduleConfig(mealType, {
                            manualOverride: ov.value,
                          })
                        }
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                          active
                            ? activeStyle
                            : "border-hairline bg-surface text-ink-secondary hover:text-ink-primary"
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
