"use client";

import { useState } from "react";
import { Check, Clock, Flame, Star, X } from "lucide-react";
import { CostTierBadge } from "@/components/ui/Badges";
import { formatMacroRange, getMealRatingStats } from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { Meal } from "@/lib/types";

export function MealCard({
  meal,
  isCurrent,
}: {
  meal: Meal;
  isCurrent: boolean;
}) {
  const { state, toggleRsvp, pickStar, submitFeedback } = useMessStore();
  const [comment, setComment] = useState("");

  const skips = state.skips[meal.id] || [];
  const isSkipping = skips.includes(state.currentStudent);
  const stats = getMealRatingStats(meal.id, state.feedback);
  const draftStar = state.draftRatings[meal.id] || 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = submitFeedback(meal.id, comment);
    if (ok) {
      setComment("");
    }
  };

  return (
    <article
      className={`flex flex-col justify-between gap-3.5 rounded-2xl border bg-white p-4 sm:p-5 shadow-xs transition ${
        isCurrent
          ? "border-slate-900 ring-2 ring-slate-900/90"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div className="space-y-3.5">
        {/* Top Row */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                {meal.mealType}
              </h3>
              {isCurrent && (
                <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 border border-sky-200">
                  Current / Upcoming
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3 w-3" />
              {meal.time}
            </p>
          </div>
          <CostTierBadge tier={meal.costTier} />
        </div>

        {/* Dish Chips */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
          <div className="flex flex-wrap gap-1.5">
            {meal.items.map((item) => (
              <span
                key={item}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* Macro Transparency Strip */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 font-medium">
              <Flame className="h-3 w-3 text-amber-500" />
              Est. nutrition per serving
            </span>
            <span>Approximate range</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <div className="rounded-lg border border-slate-200 bg-slate-50/50 px-2 py-1.5 text-center">
              <div className="text-xs font-bold text-slate-900">
                {meal.kcal.replace(" kcal", "")}
              </div>
              <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                kcal
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/50 px-2 py-1.5 text-center">
              <div className="text-xs font-bold text-slate-900">
                {formatMacroRange(meal.protein)}
              </div>
              <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                Protein
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/50 px-2 py-1.5 text-center">
              <div className="text-xs font-bold text-slate-900">
                {formatMacroRange(meal.carbs)}
              </div>
              <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                Carbs
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/50 px-2 py-1.5 text-center">
              <div className="text-xs font-bold text-slate-900">
                {formatMacroRange(meal.fat)}
              </div>
              <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                Fat
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Opt-Out RSVP + Feedback */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-col gap-2.5 border-t border-dashed border-slate-200 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-500">
            <div>
              Opt-out cutoff:{" "}
              <strong className="text-slate-800">{meal.cutoff}</strong>
            </div>
            <div>
              Status:{" "}
              <strong
                className={
                  isSkipping ? "text-rose-700" : "text-emerald-700"
                }
              >
                {isSkipping ? "Skipping" : "Eating (Default)"}
              </strong>
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleRsvp(meal.id)}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:w-auto cursor-pointer ${
              isSkipping
                ? "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
                : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            {isSkipping ? (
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

        {/* Rating & Comment */}
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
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
                        ? "border-amber-300 bg-amber-50 text-amber-500"
                        : "border-slate-200 bg-white text-slate-300 hover:border-slate-300 hover:text-amber-400"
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
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
              {stats.avg !== null
                ? `★ ${stats.avg.toFixed(1)} (${stats.count})`
                : "No ratings yet"}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Optional short feedback..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
            >
              Rate
            </button>
          </form>
        </div>
      </div>
    </article>
  );
}
