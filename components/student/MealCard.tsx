"use client";

import { Clock, Lock } from "lucide-react";
import {
  formatMacroRange,
  getMealLifetimeStats,
  getMealRsvpStatus,
  hasNonVegItems,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { Meal } from "@/lib/types";

function formatServiceWindow12h(timeStr: string): string {
  const parts = timeStr.split(/[–-]/).map((s) => s.trim());
  if (parts.length !== 2) return timeStr;
  const endPeriodMatch = /(AM|PM)$/i.exec(parts[1]);
  if (!/(AM|PM)$/i.test(parts[0]) && endPeriodMatch) {
    return `${parts[0]} ${endPeriodMatch[1].toUpperCase()} – ${parts[1]}`;
  }
  return timeStr;
}

export function MealCard({
  meal,
  isCurrent,
  dietMode = "veg",
}: {
  meal: Meal;
  isCurrent: boolean;
  dietMode?: "veg" | "nonveg";
}) {
  const {
    hostelData,
    currentUser,
    isReadOnlyGuest,
    hydrated,
    todayName,
    nowMs,
    toggleRsvp,
  } = useMessStore();

  const skips = hostelData.skips[meal.id] || [];
  const isSkipping = Boolean(
    currentUser && skips.includes(currentUser.fullName),
  );

  const rsvpStatus = getMealRsvpStatus(
    meal.day,
    meal.mealType,
    todayName,
    hostelData.mealScheduleConfig,
    hydrated ? nowMs : null,
  );

  const lifetimeStats = getMealLifetimeStats(
    meal,
    hostelData.feedback,
    hostelData.liveReviews,
  );

  const showNonVeg = dietMode === "nonveg" && hasNonVegItems(meal);
  const displayedItems =
    showNonVeg && meal.nonVegItems ? meal.nonVegItems : meal.items;

  const rsvpButtonDisabled = isReadOnlyGuest || rsvpStatus.isLocked;

  return (
    <article
      className={`flex flex-col justify-between gap-4 rounded-2xl border bg-surface p-5 transition ${
        isCurrent ? "border-l-4 border-hairline border-l-terracotta" : "border-hairline"
      }`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-ink-primary">
                {meal.mealType}
              </h3>
              {isCurrent && (
                <span className="inline-flex items-center gap-1 rounded-full bg-terracotta/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-terracotta">
                  Live Now
                </span>
              )}
              {showNonVeg && (
                <span className="rounded-full border border-hairline bg-surface-subtle px-2 py-0.5 text-[10px] font-medium text-ink-secondary">
                  Non-Veg
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1 font-mono text-xs tabular-nums text-ink-secondary">
              <Clock className="h-3 w-3" />
              {formatServiceWindow12h(meal.time)}
            </p>
          </div>

          <span className="rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-ink-secondary">
            {lifetimeStats.avg !== null
              ? `★ ${lifetimeStats.avg.toFixed(1)} Usual`
              : "Updated"}
          </span>
        </div>

        {/* Clean Unified Menu + Inline Macros */}
        <div className="rounded-xl border border-hairline bg-surface-subtle/60 p-3.5">
          <div className="text-sm font-medium leading-relaxed text-ink-primary">
            {displayedItems.join(" · ")}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
            <span className="rounded-md bg-terracotta/12 px-2 py-0.5 font-semibold text-terracotta">
              {meal.kcal.replace(/^~/, "")}
            </span>
            <span className="text-ink-secondary">
              {formatMacroRange(meal.protein)} Protein
            </span>
            <span className="text-ink-secondary">·</span>
            <span className="text-ink-secondary">
              {formatMacroRange(meal.carbs)} Carbs
            </span>
            <span className="text-ink-secondary">·</span>
            <span className="text-ink-secondary">
              {formatMacroRange(meal.fat)} Fat
            </span>
          </div>
        </div>
      </div>

      {/* Meal Status Control */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
        <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
          {rsvpStatus.isLocked ? (
            <span className="inline-flex items-center gap-1 text-crimson">
              <Lock className="h-3 w-3" />
              Locked · {rsvpStatus.cutoffTimeLabel}
            </span>
          ) : (
            `Lock Time: ${rsvpStatus.cutoffTimeLabel}`
          )}
        </span>

        {!isReadOnlyGuest && (
          <div className="inline-flex gap-1.5">
            <button
              type="button"
              disabled={rsvpButtonDisabled}
              onClick={() => {
                if (isSkipping) toggleRsvp(meal.id);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                rsvpButtonDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              } ${
                !isSkipping
                  ? "bg-forest text-white"
                  : "border border-hairline bg-surface text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Eating
            </button>
            <button
              type="button"
              disabled={rsvpButtonDisabled}
              onClick={() => {
                if (!isSkipping) toggleRsvp(meal.id);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                rsvpButtonDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              } ${
                isSkipping
                  ? "border border-crimson bg-crimson/10 text-crimson"
                  : "border border-crimson/40 bg-surface text-crimson hover:bg-crimson/5"
              }`}
            >
              Skipping
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
