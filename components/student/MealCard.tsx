"use client";

import { useState } from "react";
import { Check, Clock, Flame, Lock, Star, Timer, X } from "lucide-react";
import { CostTierBadge } from "@/components/ui/Badges";
import {
  formatMacroRange,
  getMealLifetimeStats,
  getMealRsvpStatus,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { Meal } from "@/lib/types";

export function MealCard({
  meal,
  isCurrent,
}: {
  meal: Meal;
  isCurrent: boolean;
}) {
  const {
    hostelData,
    currentUser,
    isReadOnlyGuest,
    hydrated,
    todayName,
    nowMs,
    toggleRsvp,
    pickStar,
    submitFeedback,
  } = useMessStore();

  const [comment, setComment] = useState("");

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

  const draftStar = hostelData.draftRatings[meal.id] || 0;
  const rsvpButtonDisabled = isReadOnlyGuest || rsvpStatus.isLocked;

  const handleQuickFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnlyGuest) return;
    const ok = submitFeedback(meal.id, comment);
    if (ok) setComment("");
  };

  const lifetimeBadgeTone =
    lifetimeStats.avg === null
      ? "border-hairline bg-surface-subtle text-ink-secondary"
      : lifetimeStats.avg >= 4.0
        ? "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
        : lifetimeStats.avg <= 2.8
          ? "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444]"
          : "border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309] dark:text-[#FBBF24]";

  return (
    <article
      className={`flex flex-col justify-between gap-4 rounded-2xl border bg-surface p-4 sm:p-5 transition ${
        isCurrent ? "border-forest" : "border-hairline"
      }`}
    >
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-ink-primary">
                {meal.mealType}
              </h3>
              {isCurrent && (
                <span className="rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                  Live Today
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1 font-mono text-xs tabular-nums text-ink-secondary">
              <Clock className="h-3 w-3" />
              {meal.time}
            </p>
          </div>
          <CostTierBadge tier={meal.costTier} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums ${lifetimeBadgeTone}`}
          >
            {lifetimeStats.avg !== null
              ? `★ ${lifetimeStats.avg.toFixed(1)} Lifetime · ${lifetimeStats.count} votes`
              : "Fresh swap · No lifetime votes"}
          </span>
        </div>

        <div className="rounded-xl border border-hairline bg-surface-subtle p-3">
          <div className="flex flex-wrap gap-1.5">
            {meal.items.map((item) => (
              <span
                key={item}
                className="rounded-lg border border-hairline bg-surface px-2.5 py-1 text-xs font-medium text-ink-primary"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* Macro Transparency */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-ink-secondary">
            <span className="inline-flex items-center gap-1 font-medium">
              <Flame className="h-3 w-3 text-[#D97706] dark:text-[#F59E0B]" />
              Est. per serving
            </span>
            <span>Approximate range</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { val: meal.kcal.replace(" kcal", ""), label: "kcal" },
              { val: formatMacroRange(meal.protein), label: "Protein" },
              { val: formatMacroRange(meal.carbs), label: "Carbs" },
              { val: formatMacroRange(meal.fat), label: "Fat" },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-lg border border-hairline bg-surface-subtle/60 px-2 py-1.5 text-center"
              >
                <div className="font-mono text-xs font-semibold tabular-nums text-ink-primary">
                  {m.val}
                </div>
                <div className="text-[10px] uppercase tracking-wide text-ink-secondary">
                  {m.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cutoff + Opt-Out RSVP + Non-Current Dish Rating */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {rsvpStatus.isLocked ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#DC2626] dark:text-[#EF4444]">
              <Lock className="h-3 w-3" />
              Headcount Locked — Kitchen prep started
            </span>
          ) : rsvpStatus.isToday ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#B45309] dark:text-[#FBBF24]">
              <Timer className="h-3 w-3" />
              {rsvpStatus.override === "force_open"
                ? `Admin Reopened · Cutoff ${rsvpStatus.cutoffTimeLabel}`
                : rsvpStatus.timeRemaining
                  ? `Closes in ${rsvpStatus.timeRemaining} · ${rsvpStatus.cutoffTimeLabel}`
                  : `Cutoff ${rsvpStatus.cutoffTimeLabel}`}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-ink-secondary">
              <Timer className="h-3 w-3" />
              Cutoff {rsvpStatus.cutoffTimeLabel} · Open
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2.5 border-t border-hairline pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-ink-secondary">
            Status:{" "}
            <strong
              className={
                isReadOnlyGuest
                  ? "text-ink-primary"
                  : isSkipping
                    ? "text-[#DC2626] dark:text-[#EF4444]"
                    : "text-[#16A34A] dark:text-[#22C55E]"
              }
            >
              {isReadOnlyGuest
                ? "Guest (View-Only)"
                : rsvpStatus.isLocked
                  ? isSkipping
                    ? "Locked: Skipping"
                    : "Locked: Eating"
                  : isSkipping
                    ? "Skipping"
                    : "Eating (Default)"}
            </strong>
          </div>
          <button
            type="button"
            disabled={rsvpButtonDisabled}
            onClick={() => toggleRsvp(meal.id)}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition sm:w-auto ${
              rsvpButtonDisabled
                ? "border-hairline bg-surface-subtle text-ink-secondary/60 cursor-not-allowed"
                : isSkipping
                  ? "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444] hover:bg-[#DC2626]/15 cursor-pointer"
                  : "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80] hover:bg-[#16A34A]/15 cursor-pointer"
            }`}
          >
            {isReadOnlyGuest ? (
              <>
                <Lock className="h-3.5 w-3.5" />
                Sign in to Update
              </>
            ) : rsvpStatus.isLocked ? (
              <>
                <Lock className="h-3.5 w-3.5" />
                {isSkipping ? "Locked: Skipping" : "Locked: Eating"}
              </>
            ) : isSkipping ? (
              <>
                <X className="h-3.5 w-3.5" />
                Skipping (Tap to Eat)
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" />
                Eating (Tap to Skip)
              </>
            )}
          </button>
        </div>

        {/* Non-current meals keep simple dish feedback; current meal uses unified Live Pulse */}
        {!isCurrent && (
          <div className="space-y-2 border-t border-hairline pt-3">
            {isReadOnlyGuest ? (
              <div className="flex items-center gap-1.5 text-[11px] text-ink-secondary">
                <Lock className="h-3 w-3" />
                Sign in with your hostel invite code to rate dishes.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const filled = star <= draftStar;
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => pickStar(meal.id, star)}
                          aria-label={`Rate ${star} stars`}
                          className={`flex h-7 w-7 items-center justify-center rounded-md border transition cursor-pointer ${
                            filled
                              ? "border-[#D97706]/40 bg-[#D97706]/10 text-[#D97706] dark:text-[#F59E0B]"
                              : "border-hairline bg-canvas text-ink-secondary/40 hover:text-[#D97706]"
                          }`}
                        >
                          <Star
                            className="h-3.5 w-3.5"
                            fill={filled ? "currentColor" : "none"}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[11px] text-ink-secondary">
                    Rate dish overall
                  </span>
                </div>

                <form
                  onSubmit={handleQuickFeedbackSubmit}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Optional dish feedback..."
                    className="min-w-0 flex-1 rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-xs text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-forest px-3 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                  >
                    Rate
                  </button>
                </form>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
