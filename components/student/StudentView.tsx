"use client";

import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Clock,
  Eye,
  Flame,
  Lock,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Star,
  ThumbsDown,
  ThumbsUp,
  Timer,
  User,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CostTierBadge } from "@/components/ui/Badges";
import { BrandMark } from "@/components/ui/BrandMark";
import { AnnouncementsBanner } from "@/components/student/AnnouncementsBanner";
import { AnnouncementsSection } from "@/components/student/AnnouncementsSection";
import { MealCard } from "@/components/student/MealCard";
import { SuggestionsBoard } from "@/components/student/SuggestionsBoard";
import { DAYS, LIVE_PULSE_TAGS } from "@/data/seed";

const IS_NON_PROD = process.env.NODE_ENV !== "production";
import {
  formatMacroRange,
  getCurrentMealId,
  getKitchenPulseAlert,
  getMealLifetimeStats,
  getMealRsvpStatus,
  getTodayPulseStats,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { PulseVerdict } from "@/lib/types";

type StudentTab = "today" | "week" | "demand" | "notices";

export function StudentView() {
  const {
    state,
    hostelData,
    activeHostel,
    currentUser,
    isReadOnlyGuest,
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
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [helpfulMap, setHelpfulMap] = useState<Record<string, boolean>>({});

  // Today's active meal + upcoming meals on todayName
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

  // Rate Today's Meal modal form state
  const [pulseRating, setPulseRating] = useState<number>(0);
  const [pulseVerdict, setPulseVerdict] =
    useState<PulseVerdict>("worth-going");
  const [pulseTags, setPulseTags] = useState<string[]>([]);
  const [pulseComment, setPulseComment] = useState("");

  const openRateModal = () => {
    setPulseRating(existingUserReview?.rating ?? 0);
    setPulseVerdict(existingUserReview?.verdict ?? "worth-going");
    setPulseTags(existingUserReview?.tags ?? []);
    setPulseComment(existingUserReview?.comment ?? "");
    setRateModalOpen(true);
  };

  const togglePulseTag = (tag: string) => {
    setPulseTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleRateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMeal || isReadOnlyGuest) return;
    const ok = submitLiveReview(activeMeal.id, {
      rating: pulseRating,
      verdict: pulseVerdict,
      tags: pulseTags,
      comment: pulseComment,
    });
    if (ok) {
      setRateModalOpen(false);
    }
  };

  const dayMeals = hostelData.menu.filter((m) => m.day === state.selectedDay);
  const unreadNoticesCount = hostelData.announcements.filter(
    (a) => a.status === "active",
  ).length;

  // Active meal derived stats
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
  const activePulseAlert =
    activeLifetimeStats && activeTodayStats
      ? getKitchenPulseAlert(activeLifetimeStats.avg, activeTodayStats.avg)
      : { status: "normal" as const, delta: null };

  const renderDeltaBadge = () => {
    if (activePulseAlert.delta === null) return null;
    const absDelta = Math.abs(activePulseAlert.delta).toFixed(1);
    if (activePulseAlert.delta <= -0.15) {
      const severe = activePulseAlert.delta <= -1.0;
      return (
        <span
          className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
            severe
              ? "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444]"
              : "border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309] dark:text-[#FBBF24]"
          }`}
        >
          <ArrowDownRight className="h-3 w-3" />
          {absDelta} below usual
        </span>
      );
    }
    if (activePulseAlert.delta >= 0.15) {
      return (
        <span className="inline-flex items-center gap-0.5 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#15803D] dark:text-[#4ADE80]">
          <ArrowUpRight className="h-3 w-3" />
          {absDelta} above usual
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full border border-hairline bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-secondary">
        On par with usual
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex flex-col">
      {/* Student Top Bar (Option 2: MessOS · Hostel + Top Pill Tabs + ThemeToggle + User Menu) */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="font-semibold tracking-tight text-ink-primary">
                MessOS
              </span>
              <span className="text-ink-secondary">·</span>
              <span className="text-xs font-medium text-ink-secondary sm:text-sm">
                {activeHostel?.name ?? "Hostel"}
              </span>
            </div>
          </div>

          {/* Top Pill Tabs */}
          <nav
            aria-label="Student Dashboard Sections"
            className="order-3 flex w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-hairline bg-surface-subtle p-1 md:order-2 md:w-auto"
          >
            {(
              [
                { id: "today", label: "Today" },
                { id: "week", label: "Week" },
                { id: "demand", label: "Demand" },
                {
                  id: "notices",
                  label:
                    unreadNoticesCount > 0
                      ? `Notices (${unreadNoticesCount})`
                      : "Notices",
                },
              ] as const
            ).map((tab) => {
              const active = studentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStudentTab(tab.id)}
                  className={`flex-1 whitespace-nowrap rounded-full px-3.5 py-1 text-xs font-medium transition md:flex-initial cursor-pointer ${
                    active
                      ? "bg-forest text-white"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: ThemeToggle + User Badge + Log Out */}
          <div className="order-2 flex items-center gap-2 md:order-3">
            <ThemeToggle />
            <div className="hidden items-center gap-1.5 rounded-full border border-hairline bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-primary sm:inline-flex">
              <User className="h-3.5 w-3.5 text-ink-secondary" />
              <span>{currentUser ? currentUser.fullName : "Guest"}</span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition hover:border-ink-secondary/40 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 text-ink-secondary" />
              <span>{currentUser ? "Log Out" : "Sign In"}</span>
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

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 pb-16 sm:px-6">
        {/* Guest Mode Read-Only Banner */}
        {isReadOnlyGuest && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[#D97706]/30 bg-[#D97706]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs text-ink-primary sm:items-center">
              <Eye className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-[#F59E0B] sm:mt-0" />
              <div>
                <strong>Guest Mode (View-Only):</strong> Sign in with your
                hostel invite code to update your Meal Status, post Live
                Feedback, suggest dishes, or upvote.
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-forest px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </button>
          </div>
        )}

        {/* Conditional Urgent Surplus Food / Pinned Banner */}
        <AnnouncementsBanner />

        {/* TAB 1: TODAY — ASYMMETRIC 7/5 SPLIT */}
        {studentTab === "today" && activeMeal && activeRsvpStatus && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* LEFT 7 COLUMNS: Active Meal + Upcoming Today */}
            <div className="space-y-6 lg:col-span-7">
              <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#16A34A] dark:text-[#22C55E]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A] dark:bg-[#22C55E]" />
                        {todayName} · {activeMeal.mealType}
                      </span>
                      <CostTierBadge tier={activeMeal.costTier} />
                    </div>
                    <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-ink-primary">
                      {activeMeal.items[0]}
                      {activeMeal.items.length > 1
                        ? ` & ${activeMeal.items.length - 1} sides`
                        : ""}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 font-mono text-xs tabular-nums text-ink-secondary">
                      <Clock className="h-3.5 w-3.5" />
                      {activeMeal.time}
                    </p>
                  </div>

                  {/* Cutoff Status in Geist Mono */}
                  <div className="font-mono text-[11px] tabular-nums">
                    {activeRsvpStatus.isLocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-3 py-1 font-medium text-[#DC2626] dark:text-[#EF4444]">
                        <Lock className="h-3 w-3" />
                        Headcount Locked · Prep Started
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-3 py-1 font-medium text-[#B45309] dark:text-[#FBBF24]">
                        <Timer className="h-3 w-3" />
                        {activeRsvpStatus.override === "force_open"
                          ? `Reopened · Cutoff ${activeRsvpStatus.cutoffTimeLabel}`
                          : activeRsvpStatus.timeRemaining
                            ? `Closes in ${activeRsvpStatus.timeRemaining} · ${activeRsvpStatus.cutoffTimeLabel}`
                            : `Cutoff ${activeRsvpStatus.cutoffTimeLabel}`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Dish Chips */}
                <div className="mt-5 rounded-xl border border-hairline bg-surface-subtle p-3.5">
                  <div className="flex flex-wrap gap-2">
                    {activeMeal.items.map((item) => (
                      <span
                        key={item}
                        className="rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Compact Macro Strip */}
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-[11px] text-ink-secondary">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Flame className="h-3 w-3 text-[#D97706] dark:text-[#F59E0B]" />
                      Est. nutrition per serving
                    </span>
                    <span>Approximate range</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      {
                        val: activeMeal.kcal.replace(" kcal", ""),
                        label: "kcal",
                      },
                      {
                        val: formatMacroRange(activeMeal.protein),
                        label: "Protein",
                      },
                      {
                        val: formatMacroRange(activeMeal.carbs),
                        label: "Carbs",
                      },
                      { val: formatMacroRange(activeMeal.fat), label: "Fat" },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-hairline bg-surface-subtle/70 px-2.5 py-2 text-center"
                      >
                        <div className="font-mono text-xs font-semibold tabular-nums text-ink-primary sm:text-sm">
                          {m.val}
                        </div>
                        <div className="mt-0.5 text-[10px] uppercase tracking-wide text-ink-secondary">
                          {m.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Eating / Skipping Meal Status Toggle */}
                <div className="mt-5 flex flex-col gap-3 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-ink-secondary">
                    Meal Status:{" "}
                    <strong
                      className={
                        isReadOnlyGuest
                          ? "text-ink-primary"
                          : isSkippingActive
                            ? "text-[#DC2626] dark:text-[#EF4444]"
                            : "text-[#16A34A] dark:text-[#22C55E]"
                      }
                    >
                      {isReadOnlyGuest
                        ? "Read-only Guest (Sign in to update)"
                        : activeRsvpStatus.isLocked
                          ? isSkippingActive
                            ? "Locked: Skipping"
                            : "Locked: Eating"
                          : isSkippingActive
                            ? "Skipping"
                            : "Eating (Default)"}
                    </strong>
                  </div>

                  <button
                    type="button"
                    disabled={isReadOnlyGuest || activeRsvpStatus.isLocked}
                    onClick={() => toggleRsvp(activeMeal.id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-medium transition ${
                      isReadOnlyGuest || activeRsvpStatus.isLocked
                        ? "border-hairline bg-surface-subtle text-ink-secondary/60 cursor-not-allowed"
                        : isSkippingActive
                          ? "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444] hover:bg-[#DC2626]/15 cursor-pointer"
                          : "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80] hover:bg-[#16A34A]/15 cursor-pointer"
                    }`}
                  >
                    {isReadOnlyGuest ? (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        Sign in to Update
                      </>
                    ) : activeRsvpStatus.isLocked ? (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        {isSkippingActive ? "Locked: Skipping" : "Locked: Eating"}
                      </>
                    ) : isSkippingActive ? (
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

                {/* Hairline-Separated Upcoming Today List */}
                {upcomingTodayMeals.length > 0 && (
                  <div className="mt-6 border-t border-hairline pt-5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                      Other Meals Today ({todayName})
                    </h3>
                    <div className="mt-3 divide-y divide-hairline">
                      {upcomingTodayMeals.map((m) => {
                        const mSkips = hostelData.skips[m.id] || [];
                        const mSkipping = Boolean(
                          currentUser && mSkips.includes(currentUser.fullName),
                        );
                        const mStatus = getMealRsvpStatus(
                          m.day,
                          m.mealType,
                          todayName,
                          hostelData.mealScheduleConfig,
                          hydrated ? nowMs : null,
                        );
                        const disabled = isReadOnlyGuest || mStatus.isLocked;

                        return (
                          <div
                            key={m.id}
                            className="flex flex-col gap-2.5 py-3 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-ink-primary">
                                  {m.mealType}
                                </span>
                                <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                                  {m.time}
                                </span>
                                <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                                  ·{" "}
                                  {mStatus.isLocked
                                    ? "Locked"
                                    : mStatus.timeRemaining
                                      ? `Closes ${mStatus.timeRemaining}`
                                      : `Cutoff ${mStatus.cutoffTimeLabel}`}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-xs text-ink-secondary">
                                {m.items.join(" · ")}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() => toggleRsvp(m.id)}
                              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                                disabled
                                  ? "border-hairline bg-surface-subtle text-ink-secondary/60 cursor-not-allowed"
                                  : mSkipping
                                    ? "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444] cursor-pointer"
                                    : "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80] cursor-pointer"
                              }`}
                            >
                              {isReadOnlyGuest
                                ? "View-Only"
                                : mStatus.isLocked
                                  ? mSkipping
                                    ? "Locked: Skipping"
                                    : "Locked: Eating"
                                  : mSkipping
                                    ? "Skipping"
                                    : "Eating"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT 5 COLUMNS: Dedicated Live Feedback Card */}
            <aside className="lg:col-span-5">
              <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hairline pb-4">
                  <div>
                    <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-secondary">
                      Live Feedback
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                      <span className="font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                        {activeTodayStats?.avg !== null &&
                        activeTodayStats?.avg !== undefined
                          ? `★ ${activeTodayStats.avg.toFixed(1)}`
                          : "—"}
                      </span>
                      <span className="text-xs text-ink-secondary">
                        Today (
                        <span className="font-mono tabular-nums">
                          {activeTodayStats?.count ?? 0}
                        </span>{" "}
                        {activeTodayStats?.count === 1 ? "review" : "reviews"})
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs tabular-nums text-ink-secondary">
                        Lifetime:{" "}
                        {activeLifetimeStats?.avg !== null &&
                        activeLifetimeStats?.avg !== undefined
                          ? `★ ${activeLifetimeStats.avg.toFixed(1)} (${activeLifetimeStats.count})`
                          : "Unrated"}
                      </span>
                      {renderDeltaBadge()}
                    </div>
                  </div>

                  {!isReadOnlyGuest ? (
                    <button
                      type="button"
                      onClick={openRateModal}
                      className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-2 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {existingUserReview
                        ? "Update My Rating"
                        : "Rate Today's Meal"}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface-subtle px-2.5 py-1 text-[11px] text-ink-secondary">
                      <Lock className="h-3 w-3" />
                      Guest View-Only
                    </span>
                  )}
                </div>

                {/* Worth Going Verdict Bar */}
                {activeTodayStats && activeTodayStats.count > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#16A34A] dark:text-[#22C55E]">
                        Worth going:{" "}
                        <span className="font-mono tabular-nums">
                          {activeTodayStats.worthGoingPct}%
                        </span>{" "}
                        ({activeTodayStats.worthGoingCount})
                      </span>
                      <span className="font-medium text-[#DC2626] dark:text-[#EF4444]">
                        Skip it: {activeTodayStats.skipItCount}
                      </span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#DC2626]/20">
                      <div
                        className="h-full bg-[#16A34A] dark:bg-[#22C55E] transition-all duration-300"
                        style={{ width: `${activeTodayStats.worthGoingPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Top Student Notes */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-ink-primary">
                    Student Notes
                  </div>
                  {activeMealLiveReviews.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-hairline bg-surface-subtle/60 p-4 text-center text-xs text-ink-secondary">
                      No live notes posted for this service yet.
                    </div>
                  ) : (
                    <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                      {activeMealLiveReviews.map((review) => {
                        const helpfulActive = Boolean(helpfulMap[review.id]);
                        return (
                          <div
                            key={review.id}
                            className="rounded-xl border border-hairline bg-surface-subtle/60 p-3 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                                  ★ {review.rating}
                                </span>
                                <span
                                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                                    review.verdict === "worth-going"
                                      ? "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
                                      : "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444]"
                                  }`}
                                >
                                  {review.verdict === "worth-going"
                                    ? "Worth going"
                                    : "Skip it"}
                                </span>
                                <span className="font-medium text-ink-primary">
                                  {review.student}
                                </span>
                              </div>
                              <span className="font-mono text-[10px] tabular-nums text-ink-secondary">
                                {review.createdAtLabel}
                              </span>
                            </div>

                            {review.tags.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {review.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-md border border-hairline bg-surface px-1.5 py-0.5 text-[10px] text-ink-secondary"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}

                            {review.comment && (
                              <p className="mt-1.5 leading-relaxed text-ink-primary">
                                {review.comment}
                              </p>
                            )}

                            <div className="mt-2 flex justify-end">
                              <button
                                type="button"
                                disabled={isReadOnlyGuest}
                                onClick={() =>
                                  setHelpfulMap((prev) => ({
                                    ...prev,
                                    [review.id]: !prev[review.id],
                                  }))
                                }
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] transition ${
                                  isReadOnlyGuest
                                    ? "border-hairline text-ink-secondary/50 cursor-not-allowed"
                                    : helpfulActive
                                      ? "border-forest bg-forest/15 text-forest dark:text-[#4ADE80] cursor-pointer"
                                      : "border-hairline bg-surface text-ink-secondary hover:text-ink-primary cursor-pointer"
                                }`}
                              >
                                <ThumbsUp className="h-2.5 w-2.5" />
                                Helpful ({helpfulActive ? 1 : 0})
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            </aside>
          </div>
        )}

        {/* TAB 2: WEEK */}
        {studentTab === "week" && (
          <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
            <div className="mb-4 flex flex-col gap-2 border-b border-hairline pb-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-ink-primary">
                  Weekly Menu &amp; Meal Plan
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Plan ahead for future days. Opt-out remains open until each
                  service&apos;s prep cutoff approaches.
                </p>
              </div>
            </div>

            <div className="no-scrollbar -mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
              {DAYS.map((day) => {
                const isActive = day === state.selectedDay;
                const isToday = hydrated && day === todayName;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      isActive
                        ? "border-forest bg-forest text-white"
                        : "border-hairline bg-surface text-ink-secondary hover:border-ink-secondary/40 hover:text-ink-primary"
                    }`}
                  >
                    {day.slice(0, 3)}
                    {isToday ? " (Today)" : ""}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {dayMeals.map((meal) => {
                const isCurrent =
                  hydrated &&
                  meal.day === todayName &&
                  meal.mealType === currentMealType;
                return (
                  <MealCard
                    key={meal.id}
                    meal={meal}
                    isCurrent={isCurrent}
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 3: DEMAND */}
        {studentTab === "demand" && <SuggestionsBoard />}

        {/* TAB 4: NOTICES (Strictly View-Only) */}
        {studentTab === "notices" && <AnnouncementsSection />}
      </main>

      {/* + RATE TODAY'S MEAL MODAL (1-Review-Per-Student-Per-Meal) */}
      {rateModalOpen && activeMeal && !isReadOnlyGuest && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Rate Today's Meal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRateModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-6">
            <div className="mb-4 flex items-center justify-between border-b border-hairline pb-3">
              <div>
                <h2 className="text-sm font-semibold text-ink-primary">
                  {existingUserReview
                    ? "Update Your Live Meal Review"
                    : "Rate Today's Meal"}
                </h2>
                <p className="text-xs text-ink-secondary">
                  {activeMeal.day} · {activeMeal.mealType}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRateModalOpen(false)}
                aria-label="Close rating modal"
                className="rounded-lg border border-hairline p-1.5 text-ink-secondary hover:text-ink-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRateSubmit} className="space-y-4">
              {existingUserReview && (
                <div className="rounded-xl border border-forest/30 bg-forest/10 px-3 py-2 text-[11px] font-medium text-forest dark:text-[#4ADE80]">
                  1 review per meal enforced: submitting updates your existing{" "}
                  <strong className="font-mono">
                    ★ {existingUserReview.rating}
                  </strong>{" "}
                  review.
                </div>
              )}

              <div>
                <span className="mb-1.5 block text-xs font-medium text-ink-secondary">
                  Execution Rating (1–5 stars)
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= pulseRating;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setPulseRating(star)}
                        aria-label={`Rate today's meal ${star} stars`}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition cursor-pointer ${
                          filled
                            ? "border-[#D97706]/40 bg-[#D97706]/10 text-[#D97706] dark:text-[#F59E0B]"
                            : "border-hairline bg-canvas text-ink-secondary/40 hover:text-[#D97706]"
                        }`}
                      >
                        <Star
                          className="h-4 w-4"
                          fill={filled ? "currentColor" : "none"}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-ink-secondary">
                  Verdict
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPulseVerdict("worth-going")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                      pulseVerdict === "worth-going"
                        ? "border-[#16A34A] bg-[#16A34A] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0B0F0D]"
                        : "border-hairline bg-canvas text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Worth going
                  </button>
                  <button
                    type="button"
                    onClick={() => setPulseVerdict("skip-it")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                      pulseVerdict === "skip-it"
                        ? "border-[#DC2626] bg-[#DC2626] text-white dark:border-[#EF4444] dark:bg-[#EF4444]"
                        : "border-hairline bg-canvas text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    Skip it
                  </button>
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-ink-secondary">
                  Quick Tags
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {LIVE_PULSE_TAGS.map((tag) => {
                    const selected = pulseTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => togglePulseTag(tag)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                          selected
                            ? "border-forest bg-forest text-white"
                            : "border-hairline bg-surface-subtle text-ink-secondary hover:text-ink-primary"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-ink-secondary">
                  Short Note
                </span>
                <input
                  type="text"
                  value={pulseComment}
                  onChange={(e) => setPulseComment(e.target.value)}
                  placeholder="How is today's batch? (e.g., hot rotis, long queue...)"
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                />
              </label>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white transition hover:bg-forest-hover cursor-pointer"
              >
                {existingUserReview
                  ? "Update My Review"
                  : "Post Live Review"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
