"use client";

import { useState } from "react";
import { Lock, LockOpen, Pencil, Radio, X } from "lucide-react";
import { Time12hInput } from "@/components/admin/Time12hInput";
import { DAYS, MEAL_TYPES } from "@/data/seed";
import { formatMinutesTo12h, getMealRsvpStatus, parseTimeToMinutes } from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { Meal, RsvpOverride } from "@/lib/types";

function formatServiceWindow12h(timeStr: string): string {
  // Ensure uniform 12h formatting if single period shorthand like "7:30 – 9:30 AM"
  const parts = timeStr.split(/[–-]/).map((s) => s.trim());
  if (parts.length !== 2) return timeStr;
  const endPeriodMatch = /(AM|PM)$/i.exec(parts[1]);
  if (!/(AM|PM)$/i.test(parts[0]) && endPeriodMatch) {
    return `${parts[0]} ${endPeriodMatch[1].toUpperCase()} – ${parts[1]}`;
  }
  return timeStr;
}

export function MenuTimingsTab() {
  const {
    state,
    hostelData,
    hydrated,
    todayName,
    currentMealType,
    nowMs,
    setAdminDay,
    updateMealScheduleConfig,
    updateMealMenu,
  } = useMessStore();

  const dayMeals = hostelData.menu.filter((m) => m.day === state.adminDay);
  const isViewingToday = hydrated && state.adminDay === todayName;

  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);
  const [editItemsText, setEditItemsText] = useState("");
  const [editNonVegText, setEditNonVegText] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editKcal, setEditKcal] = useState("");

  const openEditModal = (meal: Meal) => {
    setEditingMeal(meal);
    setEditItemsText(meal.items.join(", "));
    setEditNonVegText(meal.nonVegItems?.join(", ") ?? "");
    setEditTime(meal.time);
    setEditKcal(meal.kcal);
  };

  const handleSaveMenu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeal) return;
    const items = editItemsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const nonVegItems = editNonVegText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;

    updateMealMenu(editingMeal.id, {
      items,
      nonVegItems: nonVegItems.length > 0 ? nonVegItems : undefined,
      time: editTime.trim() || editingMeal.time,
      kcal: editKcal.trim() || editingMeal.kcal,
    });
    setEditingMeal(null);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* LEFT (7 cols): TODAY'S MENU */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              TODAY&apos;S MENU · {state.adminDay.toUpperCase()}
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Edit dishes, non-veg options, 12-hour service windows, and
              calorie ranges across the week.
            </p>
          </div>
        </div>

        {/* Mon–Sun Day Pills */}
        <div className="no-scrollbar -mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {DAYS.map((day) => {
            const active = day === state.adminDay;
            const isToday = hydrated && day === todayName;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setAdminDay(day)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "border-forest bg-forest text-white"
                    : "border-hairline bg-surface-subtle text-ink-secondary hover:text-ink-primary"
                }`}
              >
                {day.slice(0, 3)}
                {isToday ? " · Today" : ""}
              </button>
            );
          })}
        </div>

        {/* 4 Meal Rows */}
        <div className="divide-y divide-hairline rounded-xl border border-hairline bg-surface-subtle/50">
          {dayMeals.map((meal) => {
            const isLiveNow =
              isViewingToday && meal.mealType === currentMealType;
            return (
              <div
                key={meal.id}
                className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${
                  isLiveNow ? "bg-surface" : ""
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink-primary">
                      {meal.mealType}
                    </span>
                    {isLiveNow && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-terracotta/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-terracotta">
                        <span className="h-1.5 w-1.5 rounded-full bg-terracotta" />
                        Live Now
                      </span>
                    )}
                    <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                      {formatServiceWindow12h(meal.time)}
                    </span>
                  </div>

                  <div className="text-xs font-medium text-ink-primary">
                    {meal.items.join(" · ")}
                  </div>

                  {meal.nonVegItems && meal.nonVegItems.length > 0 && (
                    <div className="text-[11px] text-ink-secondary">
                      Non-Veg option: {meal.nonVegItems.join(" · ")}
                    </div>
                  )}

                  <div className="font-mono text-[11px] tabular-nums text-ink-secondary">
                    {meal.kcal} · {meal.protein}g Protein
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openEditModal(meal)}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition hover:border-forest sm:self-center cursor-pointer"
                >
                  <Pencil className="h-3 w-3 text-ink-secondary" />
                  Edit
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* RIGHT (5 cols): MEAL LOCK TIMINGS */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
        <div className="mb-4 border-b border-hairline pb-3.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
            MEAL LOCK TIMINGS
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Set custom 12-hour headcount lock times or switch lock mode per
            meal slot.
          </p>
        </div>

        <div className="space-y-3">
          {MEAL_TYPES.map((mealType) => {
            const cfg = hostelData.mealScheduleConfig[mealType];
            const status = getMealRsvpStatus(
              todayName,
              mealType,
              todayName,
              hostelData.mealScheduleConfig,
              hydrated ? nowMs : null,
            );
            const activeCutoff24h =
              cfg.cutoffTimeOverride ?? status.cutoffTime24h;
            const startLabel12h = formatMinutesTo12h(
              parseTimeToMinutes(cfg.startTime),
            );

            const statusBadge =
              cfg.manualOverride === "force_locked" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-crimson/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-crimson">
                  <Lock className="h-2.5 w-2.5" />
                  Locked
                </span>
              ) : cfg.manualOverride === "force_open" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-forest/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-forest dark:text-[#4ADE80]">
                  <LockOpen className="h-2.5 w-2.5" />
                  Open
                </span>
              ) : status.isLocked ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-crimson/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-crimson">
                  <Lock className="h-2.5 w-2.5" />
                  Auto-Locked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-forest/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-forest dark:text-[#4ADE80]">
                  <Radio className="h-2.5 w-2.5" />
                  Open
                </span>
              );

            return (
              <div
                key={mealType}
                className="space-y-2.5 rounded-xl border border-hairline bg-surface-subtle/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-ink-primary">
                      {mealType}
                    </div>
                    <div className="font-mono text-[11px] tabular-nums text-ink-secondary">
                      Serves {startLabel12h} · Lock {status.cutoffTimeLabel}
                    </div>
                  </div>
                  {statusBadge}
                </div>

                <Time12hInput
                  key={`${mealType}-${activeCutoff24h}`}
                  id={`lock-time-${mealType}`}
                  initial24h={activeCutoff24h}
                  buttonLabel="Set Time"
                  onApply={(hhmm24) =>
                    updateMealScheduleConfig(mealType, {
                      cutoffTimeOverride: hhmm24,
                    })
                  }
                />

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {(
                    [
                      { key: "auto", label: "Auto" },
                      { key: "force_locked", label: "Lock Now" },
                      { key: "force_open", label: "Reopen" },
                    ] as { key: RsvpOverride; label: string }[]
                  ).map((mode) => {
                    const active = cfg.manualOverride === mode.key;
                    return (
                      <button
                        key={mode.key}
                        type="button"
                        onClick={() =>
                          updateMealScheduleConfig(mealType, {
                            manualOverride: mode.key,
                          })
                        }
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                          active
                            ? "border-forest bg-forest text-white"
                            : "border-hairline bg-surface text-ink-secondary hover:text-ink-primary"
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Edit Meal Modal */}
      {editingMeal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editingMeal.mealType}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingMeal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-6">
            <div className="mb-4 flex items-center justify-between border-b border-hairline pb-3">
              <div>
                <h3 className="text-sm font-semibold text-ink-primary">
                  Edit {editingMeal.day} · {editingMeal.mealType}
                </h3>
                <p className="text-xs text-ink-secondary">
                  Changes update Student and Guest views immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMeal(null)}
                aria-label="Close edit menu dialog"
                className="rounded-lg border border-hairline p-1.5 text-ink-secondary hover:text-ink-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMenu} className="space-y-3.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-ink-secondary">
                  Veg Dishes (comma-separated)
                </span>
                <input
                  type="text"
                  required
                  value={editItemsText}
                  onChange={(e) => setEditItemsText(e.target.value)}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
                />
              </label>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-ink-secondary">
                  Non-Veg Option (optional, leave blank if Veg-only)
                </span>
                <input
                  type="text"
                  value={editNonVegText}
                  onChange={(e) => setEditNonVegText(e.target.value)}
                  placeholder="e.g. Egg Curry, Jeera Rice, Roti"
                  className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Service Window (12h)
                  </span>
                  <input
                    type="text"
                    required
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    placeholder="12:30 PM – 2:30 PM"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-xs text-ink-primary outline-none focus:border-forest"
                  />
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Est. Calories
                  </span>
                  <input
                    type="text"
                    required
                    value={editKcal}
                    onChange={(e) => setEditKcal(e.target.value)}
                    placeholder="~650–740 kcal"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-xs text-ink-primary outline-none focus:border-forest"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMeal(null)}
                  className="rounded-xl border border-hairline px-4 py-2 text-xs font-medium text-ink-secondary hover:text-ink-primary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                >
                  Save Menu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
