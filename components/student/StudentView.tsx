"use client";

import { useState } from "react";
import {
  Bell,
  Clock,
  Lock,
  LogOut,
  RotateCcw,
  Star,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AnnouncementsBanner } from "@/components/student/AnnouncementsBanner";
import { AnnouncementsSection } from "@/components/student/AnnouncementsSection";
import { MealCard } from "@/components/student/MealCard";
import { SuggestionsBoard } from "@/components/student/SuggestionsBoard";
import { BrandMark } from "@/components/ui/BrandMark";
import { DAYS, LIVE_PULSE_TAGS } from "@/data/seed";
import {
  formatMacroRange,
  formatUserRoleBadge,
  getCurrentMealId,
  getMealLifetimeStats,
  getMealRsvpStatus,
  getTodayPulseStats,
  hasNonVegItems,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";

const IS_NON_PROD = process.env.NODE_ENV !== "production";

type StudentTab = "today" | "week" | "requests" | "notices";

function formatServiceWindow12h(timeStr: string): string {
  const parts = timeStr.split(/[–-]/).map((s) => s.trim());
  if (parts.length !== 2) return timeStr;
  const endPeriodMatch = /(AM|PM)$/i.exec(parts[1]);
  if (!/(AM|PM)$/i.test(parts[0]) && endPeriodMatch) {
    return `${parts[0]} ${endPeriodMatch[1].toUpperCase()} – ${parts[1]}`;
  }
  return timeStr;
}

export function StudentView() {
  const {
    state,
    hostelData,
    activeHostel,
    currentUser,
    hydrated,
    todayName,
    currentMealType,
    nowMs,
    setSelectedDay,
    toggleRsvp,
    submitLiveReview,
    logout,
    resetDemo,
  } = useMessStore();

  const [studentTab, setStudentTab] = useState<StudentTab>("today");
  const [dietTab, setDietTab] = useState<"veg" | "nonveg">("veg");
  const [weekDietTab, setWeekDietTab] = useState<"veg" | "nonveg">("veg");
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Active meal & upcoming meals on todayName
  const activeMealId = getCurrentMealId(
    hostelData.menu,
    todayName,
    currentMealType,
  );
  const todayMeals = hostelData.menu.filter((m) => m.day === todayName);
  const activeMeal =
    todayMeals.find((m) => m.id === activeMealId) ?? todayMeals[0];
  const upcomingTodayMeals = activeMeal
    ? todayMeals.filter((m) => m.id !== activeMeal.id)
    : [];

  const activeMealLiveReviews = activeMeal
    ? hostelData.liveReviews.filter((r) => r.mealId === activeMeal.id)
    : [];
  const existingUserReview =
    activeMeal && currentUser
      ? activeMealLiveReviews.find((r) => r.userId === currentUser.id)
      : undefined;

  // Rate Today's Meal inline form state
  const [pulseRating, setPulseRating] = useState<number>(
    existingUserReview?.rating ?? 0,
  );
  const [pulseTags, setPulseTags] = useState<string[]>(
    existingUserReview?.tags ?? [],
  );
  const [pulseComment, setPulseComment] = useState(
    existingUserReview?.comment ?? "",
  );

  const togglePulseTag = (tag: string) => {
    setPulseTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleRateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMeal) return;
    submitLiveReview(activeMeal.id, {
      rating: pulseRating,
      verdict: pulseRating >= 3 ? "worth-going" : "skip-it",
      tags: pulseTags,
      comment: pulseComment,
    });
  };

  const dayMeals = hostelData.menu.filter((m) => m.day === state.selectedDay);
  const weekDayHasNonVeg = dayMeals.some((m) => hasNonVegItems(m));
  const effectiveWeekDiet = weekDayHasNonVeg ? weekDietTab : "veg";

  const activeNoticesCount = hostelData.announcements.filter(
    (a) => a.status === "active",
  ).length;

  const activeSkips = activeMeal ? hostelData.skips[activeMeal.id] || [] : [];
  const isSkippingActive = Boolean(
    currentUser && activeSkips.includes(currentUser.fullName),
  );
  const activeRsvpStatus = activeMeal
    ? getMealRsvpStatus(
        activeMeal.day,
        activeMeal.mealType,
        todayName,
        hostelData.mealScheduleConfig,
        hydrated ? nowMs : null,
      )
    : null;
  const activeLifetimeStats = activeMeal
    ? getMealLifetimeStats(
        activeMeal,
        hostelData.feedback,
        hostelData.liveReviews,
      )
    : null;
  const activeTodayStats = activeMeal
    ? getTodayPulseStats(activeMeal.id, hostelData.liveReviews)
    : null;

  const activeMealHasNonVeg = hasNonVegItems(activeMeal);
  const effectiveHeroDiet = activeMealHasNonVeg ? dietTab : "veg";
  const displayedHeroDishes =
    effectiveHeroDiet === "nonveg" && activeMeal?.nonVegItems
      ? activeMeal.nonVegItems
      : activeMeal?.items ?? [];

  const ratingDelta =
    activeTodayStats?.avg !== null &&
    activeTodayStats?.avg !== undefined &&
    activeLifetimeStats?.avg !== null &&
    activeLifetimeStats?.avg !== undefined
      ? activeTodayStats.avg - activeLifetimeStats.avg
      : null;

  const initials = (currentUser?.fullName ?? "S")
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  const tabs: { id: StudentTab; label: string; count?: number }[] = [
    { id: "today", label: "Today" },
    { id: "week", label: "Week" },
    { id: "requests", label: "Requests" },
    {
      id: "notices",
      label: "Notices",
      count: activeNoticesCount > 0 ? activeNoticesCount : undefined,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink-primary">
      {/* CLEAN TOP HEADER (Zero Sidebar) */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-ink-primary">
                MessOS
              </div>
              <div className="truncate text-[11px] text-ink-secondary">
                {activeHostel?.name ?? "Hostel"}
              </div>
            </div>
          </div>

          {/* Centered Pill Tabs */}
          <nav
            aria-label="Student Navigation"
            className="no-scrollbar order-3 flex w-full items-center justify-start gap-1 overflow-x-auto rounded-full border border-hairline bg-surface-subtle p-1 md:order-2 md:w-auto"
          >
            {tabs.map((tab) => {
              const active = studentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStudentTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "bg-forest text-white"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {tab.label}
                  {tab.count !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-terracotta/15 text-terracotta"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="order-2 flex items-center gap-2 md:order-3">
            <ThemeToggle />

            {/* Bell Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((prev) => !prev)}
                aria-label="Notifications"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary transition hover:text-ink-primary cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5" />
                {activeNoticesCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-terracotta" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-hairline bg-surface p-3 shadow-sm">
                  <div className="mb-2 flex items-center justify-between border-b border-hairline pb-2 text-xs font-semibold text-ink-primary">
                    <span>Mess Notices</span>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-ink-secondary hover:text-ink-primary cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    {hostelData.announcements.slice(0, 3).map((ann) => (
                      <div
                        key={ann.id}
                        className="rounded-lg bg-surface-subtle p-2"
                      >
                        <div className="font-semibold text-ink-primary">
                          {ann.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-secondary">
                          {ann.effectiveFor ?? ann.createdAt}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <span className="hidden items-center gap-2 rounded-full border border-hairline bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-primary md:inline-flex">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-forest text-[10px] font-semibold text-white">
                {initials}
              </span>
              <span>
                {currentUser
                  ? formatUserRoleBadge(currentUser.fullName, currentUser.role)
                  : "Student"}
              </span>
            </span>

            <button
              type="button"
              onClick={() => logout()}
              title="Log Out"
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-primary transition hover:border-ink-secondary/40 cursor-pointer"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-forest text-[10px] font-semibold text-white md:hidden">
                {initials}
              </span>
              <span className="hidden sm:inline">Log Out</span>
              <LogOut className="h-3.5 w-3.5 text-ink-secondary" />
            </button>

            {IS_NON_PROD && (
              <button
                type="button"
                onClick={resetDemo}
                aria-label="Reset Demo"
                title="Reset Demo"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary transition hover:text-ink-primary cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 pb-16 sm:px-6">
        {/* Conditional Terracotta Alert Banner */}
        <AnnouncementsBanner />

        {/* TAB 1: TODAY (7/5 Asymmetric Split) */}
        {studentTab === "today" && activeMeal && activeRsvpStatus && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* LEFT COLUMN (7 cols): ~70% Hero + ~30% Up Next Today */}
            <div className="space-y-6 lg:col-span-7">
              {/* PRIMARY HERO CARD */}
              <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
                {/* Header Row + Conditional Veg | Non-Veg */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ink-primary">
                      <span className="h-2 w-2 rounded-full bg-forest dark:bg-[#4ADE80]" />
                      {activeMeal.mealType} · Serving Now
                    </h1>
                    <span className="font-mono text-xs tabular-nums text-ink-secondary">
                      {formatServiceWindow12h(activeMeal.time)}
                    </span>
                  </div>

                  {/* Conditional Veg | Non-Veg Toggle */}
                  <div className="inline-flex rounded-full border border-hairline bg-surface-subtle p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setDietTab("veg")}
                      className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                        effectiveHeroDiet === "veg"
                          ? "bg-forest text-white"
                          : "text-ink-secondary hover:text-ink-primary"
                      }`}
                    >
                      Veg
                    </button>
                    {activeMealHasNonVeg && (
                      <button
                        type="button"
                        onClick={() => setDietTab("nonveg")}
                        className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                          effectiveHeroDiet === "nonveg"
                            ? "bg-forest text-white"
                            : "text-ink-secondary hover:text-ink-primary"
                        }`}
                      >
                        Non-Veg
                      </button>
                    )}
                  </div>
                </div>

                {/* Single Clean Menu Block + Inline Tabular Macro Strip */}
                <div className="mt-5 rounded-xl border border-hairline bg-surface-subtle/60 p-4 sm:p-5">
                  <div className="text-lg font-medium leading-relaxed text-ink-primary sm:text-xl">
                    {displayedHeroDishes.join(" · ")}
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2.5 font-mono text-xs tabular-nums">
                    <span className="rounded-lg bg-terracotta/12 px-2.5 py-1 font-semibold text-terracotta">
                      {activeMeal.kcal.replace(/^~/, "")}
                    </span>
                    <span className="text-ink-secondary">
                      {formatMacroRange(activeMeal.protein)} Protein
                    </span>
                    <span className="text-ink-secondary">·</span>
                    <span className="text-ink-secondary">
                      {formatMacroRange(activeMeal.carbs)} Carbs
                    </span>
                    <span className="text-ink-secondary">·</span>
                    <span className="text-ink-secondary">
                      {formatMacroRange(activeMeal.fat)} Fat
                    </span>
                  </div>
                </div>

                {/* Hairline Divider -> Are you eating? */}
                <div className="mt-5 border-t border-hairline pt-4">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="text-sm font-semibold text-ink-primary">
                        Are you eating?
                      </div>
                      <div className="mt-0.5 font-mono text-xs tabular-nums text-ink-secondary">
                        {activeMeal.mealType} Lock Time:{" "}
                        {activeRsvpStatus.cutoffTimeLabel} ·{" "}
                        {activeRsvpStatus.isLocked ? (
                          <span className="font-semibold text-crimson">
                            Auto-Locked
                          </span>
                        ) : (
                          activeRsvpStatus.timeRemaining ?? "Open"
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={activeRsvpStatus.isLocked}
                        onClick={() => {
                          if (isSkippingActive) toggleRsvp(activeMeal.id);
                        }}
                        className={`rounded-xl px-5 py-2 text-xs font-semibold transition ${
                          activeRsvpStatus.isLocked
                            ? "cursor-not-allowed opacity-60"
                            : "cursor-pointer"
                        } ${
                          !isSkippingActive
                            ? "bg-forest text-white"
                            : "border border-hairline bg-surface text-ink-secondary hover:text-ink-primary"
                        }`}
                      >
                        Eating
                      </button>

                      <button
                        type="button"
                        disabled={activeRsvpStatus.isLocked}
                        onClick={() => {
                          if (!isSkippingActive) toggleRsvp(activeMeal.id);
                        }}
                        className={`rounded-xl px-5 py-2 text-xs font-semibold transition ${
                          activeRsvpStatus.isLocked
                            ? "cursor-not-allowed opacity-60"
                            : "cursor-pointer"
                        } ${
                          isSkippingActive
                            ? "border border-crimson bg-crimson/10 text-crimson"
                            : "border border-crimson/50 bg-surface text-crimson hover:bg-crimson/5"
                        }`}
                      >
                        Skipping
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* COMPACT LOWER CARD: UP NEXT TODAY */}
              <section className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                    Up Next Today
                  </h2>
                  <button
                    type="button"
                    onClick={() => setStudentTab("week")}
                    className="text-xs font-medium text-forest hover:underline dark:text-[#4ADE80] cursor-pointer"
                  >
                    Full week
                  </button>
                </div>

                <div className="divide-y divide-hairline">
                  {upcomingTodayMeals.map((meal) => {
                    const skips = hostelData.skips[meal.id] || [];
                    const isSkip = Boolean(
                      currentUser && skips.includes(currentUser.fullName),
                    );
                    const status = getMealRsvpStatus(
                      meal.day,
                      meal.mealType,
                      todayName,
                      hostelData.mealScheduleConfig,
                      hydrated ? nowMs : null,
                    );

                    return (
                      <div
                        key={meal.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-medium text-ink-primary">
                              {meal.mealType}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-ink-secondary">
                              <Clock className="h-3 w-3" />
                              {formatServiceWindow12h(meal.time)}
                            </span>
                            <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-ink-secondary">
                              {meal.kcal.replace(/^~/, "").split("–")[0]} kcal ·{" "}
                              {meal.protein}g P
                            </span>
                          </div>
                          <div className="truncate text-xs text-ink-secondary">
                            {meal.items.join(" · ")}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span className="hidden font-mono text-[10px] tabular-nums text-ink-secondary sm:inline">
                            {status.isLocked ? (
                              <span className="inline-flex items-center gap-1 text-crimson">
                                <Lock className="h-2.5 w-2.5" />
                                Locked
                              </span>
                            ) : (
                              `Lock ${status.cutoffTimeLabel}`
                            )}
                          </span>

                          <button
                            type="button"
                            disabled={status.isLocked}
                            onClick={() => toggleRsvp(meal.id)}
                            className={`rounded-lg px-3 py-1 text-[11px] font-medium transition ${
                              status.isLocked
                                ? "cursor-not-allowed opacity-60"
                                : "cursor-pointer"
                            } ${
                              isSkip
                                ? "border border-crimson/50 bg-crimson/10 text-crimson"
                                : "bg-forest/10 text-forest dark:text-[#4ADE80]"
                            }`}
                          >
                            {isSkip ? "Skipping" : "Eating"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN (5 cols): RATE TODAY'S MEAL + LIVE MEAL SCORE */}
            <div className="space-y-6 lg:col-span-5">
              {/* RATE TODAY'S MEAL */}
              <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
                <div className="mb-4 border-b border-hairline pb-3">
                  <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                    Rate Today&apos;s {activeMeal.mealType}
                  </h2>
                </div>

                {currentUser?.reviewsMuted ? (
                  <div className="rounded-xl border border-crimson/30 bg-crimson/10 p-3.5 text-xs text-crimson">
                    Reviews are currently muted on your account by your Hostel
                    Super Admin.
                  </div>
                ) : (
                  <form onSubmit={handleRateSubmit} className="space-y-4">
                    {/* 5 Warm-Amber Interactive Stars */}
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = star <= pulseRating;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setPulseRating(star)}
                            aria-label={`Rate ${star} stars`}
                            className="rounded-lg p-1 transition hover:scale-105 cursor-pointer"
                          >
                            <Star
                              className={`h-6 w-6 transition ${
                                active
                                  ? "fill-[#F59E0B] text-[#F59E0B]"
                                  : "text-hairline"
                              }`}
                            />
                          </button>
                        );
                      })}
                      <span className="ml-1 font-mono text-xs tabular-nums text-ink-secondary">
                        {pulseRating > 0 ? `${pulseRating}/5` : "Tap to rate"}
                      </span>
                    </div>

                    {/* Universal Generic Feedback Chips */}
                    <div className="flex flex-wrap gap-1.5">
                      {LIVE_PULSE_TAGS.map((tag) => {
                        const active = pulseTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => togglePulseTag(tag)}
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                              active
                                ? "border-forest bg-forest text-white"
                                : "border-hairline bg-surface-subtle text-ink-secondary hover:text-ink-primary"
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>

                    {/* Short Note */}
                    <textarea
                      rows={2}
                      value={pulseComment}
                      onChange={(e) => setPulseComment(e.target.value)}
                      placeholder="Optional note on today's meal..."
                      className="w-full resize-none rounded-xl border border-hairline bg-canvas px-3 py-2 text-xs text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                    />

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-terracotta px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-terracotta-hover cursor-pointer"
                    >
                      {existingUserReview ? "Update Review" : "Submit Review"}
                    </button>
                  </form>
                )}
              </section>

              {/* COMPACT LIVE MEAL SCORE CARD */}
              <section className="rounded-2xl border border-hairline bg-surface p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                    Live Meal Score
                  </h2>
                  <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                    {activeTodayStats?.count ?? 0} reviews today
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-hairline bg-surface-subtle/60 p-3">
                    <div className="text-[11px] text-ink-secondary">Today</div>
                    <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                      <span className="font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                        {activeTodayStats?.avg !== null &&
                        activeTodayStats?.avg !== undefined
                          ? activeTodayStats.avg.toFixed(1)
                          : "—"}
                      </span>
                      {ratingDelta !== null && (
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                            ratingDelta < 0
                              ? "bg-crimson/10 text-crimson"
                              : "bg-forest/10 text-forest dark:text-[#4ADE80]"
                          }`}
                        >
                          {ratingDelta >= 0 ? "+" : ""}
                          {ratingDelta.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-hairline bg-surface-subtle/60 p-3">
                    <div className="text-[11px] text-ink-secondary">
                      Usual Rating
                    </div>
                    <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                      {activeLifetimeStats?.avg !== null &&
                      activeLifetimeStats?.avg !== undefined
                        ? activeLifetimeStats.avg.toFixed(1)
                        : "—"}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: WEEK */}
        {studentTab === "week" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface p-4 sm:px-5">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                  Today&apos;s Menu · {state.selectedDay}
                </h2>
                <div className="no-scrollbar flex gap-1 overflow-x-auto pb-0.5">
                  {DAYS.map((day) => {
                    const active = day === state.selectedDay;
                    const isToday = hydrated && day === todayName;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setSelectedDay(day)}
                        className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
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
              </div>

              <div className="inline-flex rounded-full border border-hairline bg-surface-subtle p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setWeekDietTab("veg")}
                  className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                    effectiveWeekDiet === "veg"
                      ? "bg-forest text-white"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  Veg
                </button>
                {weekDayHasNonVeg && (
                  <button
                    type="button"
                    onClick={() => setWeekDietTab("nonveg")}
                    className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                      effectiveWeekDiet === "nonveg"
                        ? "bg-forest text-white"
                        : "text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    Non-Veg
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {dayMeals.map((meal) => (
                <MealCard
                  key={meal.id}
                  meal={meal}
                  isCurrent={
                    hydrated &&
                    state.selectedDay === todayName &&
                    meal.mealType === currentMealType
                  }
                  dietMode={effectiveWeekDiet}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: REQUESTS */}
        {studentTab === "requests" && <SuggestionsBoard />}

        {/* TAB 4: NOTICES (Strictly View-Only) */}
        {studentTab === "notices" && <AnnouncementsSection />}
      </main>
    </div>
  );
}
