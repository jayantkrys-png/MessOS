"use client";

import { useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Clock,
  Flame,
  Lock,
  Star,
  ThumbsDown,
  ThumbsUp,
  Timer,
  X,
} from "lucide-react";
import { CostTierBadge } from "@/components/ui/Badges";
import { LIVE_PULSE_TAGS } from "@/data/seed";
import {
  formatMacroRange,
  getKitchenPulseAlert,
  getMealLifetimeStats,
  getMealRsvpStatus,
  getTodayPulseStats,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { Meal, PulseVerdict } from "@/lib/types";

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
    submitLiveReview,
  } = useMessStore();

  const mealLiveReviews = hostelData.liveReviews.filter(
    (r) => r.mealId === meal.id,
  );
  const existingUserReview = currentUser
    ? mealLiveReviews.find((r) => r.userId === currentUser.id)
    : undefined;

  // Non-current meal quick feedback state
  const [comment, setComment] = useState("");

  // Current meal unified Live Meal Pulse form state
  const [pulseRating, setPulseRating] = useState<number>(
    existingUserReview?.rating ?? 0,
  );
  const [pulseVerdict, setPulseVerdict] = useState<PulseVerdict>(
    existingUserReview?.verdict ?? "worth-going",
  );
  const [pulseTags, setPulseTags] = useState<string[]>(
    existingUserReview?.tags ?? [],
  );
  const [pulseComment, setPulseComment] = useState(
    existingUserReview?.comment ?? "",
  );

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
  const todayStats = getTodayPulseStats(meal.id, hostelData.liveReviews);
  const pulseAlert = getKitchenPulseAlert(lifetimeStats.avg, todayStats.avg);

  const draftStar = hostelData.draftRatings[meal.id] || 0;

  const handleQuickFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnlyGuest) return;
    const ok = submitFeedback(meal.id, comment);
    if (ok) {
      setComment("");
    }
  };

  const togglePulseTag = (tag: string) => {
    setPulseTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleLiveReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnlyGuest) return;
    submitLiveReview(meal.id, {
      rating: pulseRating,
      verdict: pulseVerdict,
      tags: pulseTags,
      comment: pulseComment,
    });
  };

  const rsvpButtonDisabled = isReadOnlyGuest || rsvpStatus.isLocked;

  const lifetimeBadgeTone =
    lifetimeStats.avg === null
      ? "border-slate-200 bg-slate-50 text-slate-600"
      : lifetimeStats.avg >= 4.0
        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
        : lifetimeStats.avg <= 2.8
          ? "border-rose-200 bg-rose-50 text-rose-800"
          : "border-amber-200 bg-amber-50 text-amber-800";

  const renderComparisonPill = () => {
    if (pulseAlert.delta === null) return null;
    const absDelta = Math.abs(pulseAlert.delta).toFixed(1);
    if (pulseAlert.delta <= -0.15) {
      const severe = pulseAlert.delta <= -1.0;
      return (
        <span
          className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
            severe
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          <ArrowDownRight className="h-3 w-3" />
          {absDelta} below usual
        </span>
      );
    }
    if (pulseAlert.delta >= 0.15) {
      return (
        <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
          <ArrowUpRight className="h-3 w-3" />
          {absDelta} above usual
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
        On par with usual
      </span>
    );
  };

  return (
    <article
      className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-4 sm:p-5 shadow-xs transition ${
        isCurrent
          ? "md:col-span-2 border-slate-900 ring-2 ring-slate-900/90"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div
        className={
          isCurrent
            ? "grid grid-cols-1 gap-5 lg:grid-cols-12"
            : "flex flex-col justify-between gap-3.5 h-full"
        }
      >
        {/* Left Column (or Main Body for non-current cards): Dish Info, Macros, Lifetime & RSVP */}
        <div
          className={
            isCurrent
              ? "flex flex-col justify-between gap-4 lg:col-span-5"
              : "flex flex-col justify-between gap-3.5 h-full"
          }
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
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                      <Activity className="h-3 w-3" />
                      Current / Live Service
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

            {/* Lifetime Rating Strip (Overall Dish Preference) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${lifetimeBadgeTone}`}
              >
                {lifetimeStats.avg !== null
                  ? `★ ${lifetimeStats.avg.toFixed(1)} Lifetime · ${lifetimeStats.count} votes`
                  : "Fresh swap · No lifetime votes yet"}
              </span>
              {lifetimeStats.avg !== null && lifetimeStats.avg <= 2.8 && (
                <span className="text-[11px] font-medium text-rose-600">
                  Swap candidate
                </span>
              )}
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

          {/* Opt-Out RSVP + Non-Current Rating */}
          <div className="space-y-3 pt-1">
            {/* Cutoff Countdown / Lock Status Badge */}
            <div className="flex flex-wrap items-center gap-1.5">
              {rsvpStatus.isLocked ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                  <Lock className="h-3 w-3" />
                  RSVP Locked — Kitchen prep started
                </span>
              ) : rsvpStatus.isToday ? (
                rsvpStatus.override === "force_open" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                    <Timer className="h-3 w-3" />
                    Admin Reopened · Cutoff {rsvpStatus.cutoffTimeLabel}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    <Timer className="h-3 w-3" />
                    {rsvpStatus.timeRemaining
                      ? `Skip closes in ${rsvpStatus.timeRemaining} · Cutoff ${rsvpStatus.cutoffTimeLabel}`
                      : `Cutoff ${rsvpStatus.cutoffTimeLabel}`}
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  <Timer className="h-3 w-3" />
                  Cutoff {rsvpStatus.cutoffTimeLabel} · Open for RSVP
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2.5 border-t border-dashed border-slate-200 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-slate-500">
                <div>
                  Opt-out cutoff:{" "}
                  <strong className="text-slate-800">
                    {rsvpStatus.cutoffTimeLabel}
                  </strong>
                </div>
                <div>
                  Status:{" "}
                  <strong
                    className={
                      isReadOnlyGuest
                        ? "text-slate-600"
                        : isSkipping
                          ? "text-rose-700"
                          : "text-emerald-700"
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
              </div>
              <button
                type="button"
                disabled={rsvpButtonDisabled}
                onClick={() => toggleRsvp(meal.id)}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:w-auto ${
                  rsvpButtonDisabled
                    ? "border-slate-200 bg-slate-100 text-slate-500 opacity-80 cursor-not-allowed"
                    : isSkipping
                      ? "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 cursor-pointer"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                }`}
              >
                {isReadOnlyGuest ? (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Sign in to RSVP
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

            {/* Non-current cards keep simple lifetime dish feedback; current meal uses unified Live Pulse */}
            {!isCurrent && (
              <div className="space-y-2 border-t border-slate-200 pt-3">
                {isReadOnlyGuest ? (
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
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
                      <span className="text-[11px] font-medium text-slate-500">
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
                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                      >
                        Rate
                      </button>
                    </form>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column on Current Meal Card: Unified Live Meal Pulse & Comment Section */}
        {isCurrent && (
          <div className="flex flex-col gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-7">
            {/* Live Pulse Header: Today's Rating + Verdict Bar + Lifetime Comparison */}
            <div className="space-y-2.5 border-b border-slate-200 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                    Live Meal Pulse
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 bg-white px-2.5 py-0.5 text-xs font-bold text-slate-900 shadow-2xs">
                    {todayStats.avg !== null
                      ? `★ ${todayStats.avg.toFixed(1)} Today (${todayStats.count} ${todayStats.count === 1 ? "review" : "reviews"})`
                      : "No live reviews today"}
                  </span>
                  {renderComparisonPill()}
                </div>

                {todayStats.count > 0 && (
                  <span className="text-xs font-semibold text-slate-700">
                    {todayStats.worthGoingPct}% Worth going
                  </span>
                )}
              </div>

              {/* Live Verdict Bar */}
              {todayStats.count > 0 && (
                <div className="space-y-1">
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-rose-200">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${todayStats.worthGoingPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span className="font-medium text-emerald-700">
                      Worth going: {todayStats.worthGoingCount}
                    </span>
                    <span className="font-medium text-rose-700">
                      Skip it: {todayStats.skipItCount}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Unified Live Review Form (1 review per student per meal; disabled in Guest Mode) */}
            {isReadOnlyGuest ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs font-medium text-slate-600">
                <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                Sign in with your hostel invite code to post a Live Meal Pulse
                review.
              </div>
            ) : (
              <form
                onSubmit={handleLiveReviewSubmit}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3"
              >
                {existingUserReview && (
                  <div className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-800">
                    1 review per meal limit: submitting updates your existing{" "}
                    <strong>★ {existingUserReview.rating}</strong> review.
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      Rate Today:
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const filled = star <= pulseRating;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setPulseRating(star)}
                            aria-label={`Rate today's meal ${star} stars`}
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
                  </div>

                  {/* Verdict Toggle */}
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setPulseVerdict("worth-going")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        pulseVerdict === "worth-going"
                          ? "bg-emerald-600 text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" />
                      Worth going
                    </button>
                    <button
                      type="button"
                      onClick={() => setPulseVerdict("skip-it")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        pulseVerdict === "skip-it"
                          ? "bg-rose-600 text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <ThumbsDown className="h-3 w-3" />
                      Skip it
                    </button>
                  </div>
                </div>

                {/* Quick Tags */}
                <div className="flex flex-wrap gap-1.5">
                  {LIVE_PULSE_TAGS.map((tag) => {
                    const selected = pulseTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => togglePulseTag(tag)}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                          selected
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pulseComment}
                    onChange={(e) => setPulseComment(e.target.value)}
                    placeholder="How is today's batch? (e.g., hot rotis, long line...)"
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                  >
                    {existingUserReview
                      ? "Update My Review"
                      : "Post Live Review"}
                  </button>
                </div>
              </form>
            )}

            {/* Live Reviews Feed */}
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {mealLiveReviews.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 px-3 py-4 text-center text-xs text-slate-500">
                  No live reviews posted for this meal today yet.
                </div>
              ) : (
                mealLiveReviews.map((review) => (
                  <div
                    key={review.id}
                    className="rounded-xl border border-slate-200 bg-white p-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                          ★ {review.rating}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            review.verdict === "worth-going"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-rose-200 bg-rose-50 text-rose-700"
                          }`}
                        >
                          {review.verdict === "worth-going"
                            ? "Worth going"
                            : "Skip it"}
                        </span>
                        <span className="font-semibold text-slate-700">
                          {review.student}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {review.createdAtLabel}
                      </span>
                    </div>

                    {review.tags.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {review.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {review.comment && (
                      <p className="mt-1.5 text-slate-700">{review.comment}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
