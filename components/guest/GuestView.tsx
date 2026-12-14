"use client";

import { useState } from "react";
import { ArrowRight, Clock, Search, X } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandMark } from "@/components/ui/BrandMark";
import { DAYS } from "@/data/seed";
import {
  formatMacroRange,
  getCurrentMealId,
  getMealLifetimeStats,
  getShortHostelLabel,
  getTodayPulseStats,
  hasNonVegItems,
  matchActiveHostels,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";

function formatServiceWindow12h(timeStr: string): string {
  const parts = timeStr.split(/[–-]/).map((s) => s.trim());
  if (parts.length !== 2) return timeStr;
  const endPeriodMatch = /(AM|PM)$/i.exec(parts[1]);
  if (!/(AM|PM)$/i.test(parts[0]) && endPeriodMatch) {
    return `${parts[0]} ${endPeriodMatch[1].toUpperCase()} – ${parts[1]}`;
  }
  return timeStr;
}

export function GuestView() {
  const {
    state,
    hostelData,
    activeHostel,
    hydrated,
    todayName,
    currentMealType,
    setSelectedDay,
    enterGuestMode,
    logout,
  } = useMessStore();

  const [dietMode, setDietMode] = useState<"veg" | "nonveg">("veg");
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchError, setSearchError] = useState<string | null>(null);

  const shortHostel = getShortHostelLabel(
    activeHostel?.name ?? "Hostel A — North Hall",
  );

  const dayMeals = hostelData.menu.filter((m) => m.day === state.selectedDay);
  const anyNonVegOnDay = dayMeals.some((m) => hasNonVegItems(m));
  const effectiveDiet = anyNonVegOnDay ? dietMode : "veg";

  const activeMealId = getCurrentMealId(
    hostelData.menu,
    todayName,
    currentMealType,
  );
  const activeMeal =
    hostelData.menu.find((m) => m.id === activeMealId) ?? hostelData.menu[0];

  const todayPulse = activeMeal
    ? getTodayPulseStats(activeMeal.id, hostelData.liveReviews)
    : { avg: null, count: 0, worthGoingCount: 0, skipItCount: 0, worthGoingPct: 0, topTags: [] };
  const lifetimeStats = activeMeal
    ? getMealLifetimeStats(
        activeMeal,
        hostelData.feedback,
        hostelData.liveReviews,
      )
    : { avg: null, count: 0 };

  const delta =
    todayPulse.avg !== null && lifetimeStats.avg !== null
      ? todayPulse.avg - lifetimeStats.avg
      : null;

  const lookup = matchActiveHostels(searchQuery, state.hostels);

  const handleSwitchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError(null);
    if (!searchQuery.trim()) {
      setSearchError("Enter an active hostel name.");
      return;
    }
    if (lookup.exactMatch) {
      enterGuestMode(lookup.exactMatch.id);
      setSwitchModalOpen(false);
      setSearchQuery("");
      return;
    }
    if (lookup.matches.length === 1) {
      enterGuestMode(lookup.matches[0].id);
      setSwitchModalOpen(false);
      setSearchQuery("");
      return;
    }
    if (lookup.matches.length > 1) {
      setSearchError("Multiple active hostels match. Select one below.");
      return;
    }
    setSearchError(
      "No active hostel found with that name. Check the spelling and try again.",
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink-primary">
      {/* TOP HEADER (Strictly Read-Only, Zero Sidebar) */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-ink-primary">
                MessOS
              </span>
              <span className="rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                {shortHostel} · Guest View
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSearchError(null);
                setSwitchModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition hover:border-forest cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-ink-secondary" />
              Switch Hostel
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => logout("login")}
              className="rounded-full bg-[#141A16] px-4 py-1.5 text-xs font-medium text-white transition hover:opacity-90 dark:bg-[#F2F6F4] dark:text-[#141A16] cursor-pointer"
            >
              Log In / Join
            </button>
          </div>
        </div>
      </header>

      {/* MAIN 7/5 ASYMMETRIC SPLIT (Strictly Read-Only) */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-16 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT PRIMARY CARD (7 cols): TODAY'S MENU */}
          <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
              <div>
                <h1 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  TODAY&apos;S MENU · {state.selectedDay.toUpperCase()}
                </h1>
                <p className="mt-1 text-xs text-ink-secondary">
                  Read-only hostel dining menu with estimated per-serving
                  nutrition.
                </p>
              </div>

              {/* Conditional Veg | Non-Veg Toggle */}
              <div className="inline-flex rounded-full border border-hairline bg-surface-subtle p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDietMode("veg")}
                  className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                    effectiveDiet === "veg"
                      ? "bg-forest text-white"
                      : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  Veg
                </button>
                {anyNonVegOnDay && (
                  <button
                    type="button"
                    onClick={() => setDietMode("nonveg")}
                    className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                      effectiveDiet === "nonveg"
                        ? "bg-forest text-white"
                        : "text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    Non-Veg
                  </button>
                )}
              </div>
            </div>

            {/* Mon–Sun Day Pills (Active day in Burnt Orange #D95D24) */}
            <div className="no-scrollbar -mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
              {DAYS.map((day) => {
                const active = day === state.selectedDay;
                const isToday = hydrated && day === todayName;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      active
                        ? "border-terracotta bg-terracotta text-white"
                        : "border-hairline bg-surface-subtle text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    {day.slice(0, 3)}
                    {isToday ? " · Today" : ""}
                  </button>
                );
              })}
            </div>

            {/* 4 Clean Read-Only Meal Rows */}
            <div className="space-y-3">
              {dayMeals.map((meal) => {
                const isLive =
                  hydrated &&
                  state.selectedDay === todayName &&
                  meal.mealType === currentMealType;
                const showNonVeg =
                  effectiveDiet === "nonveg" && hasNonVegItems(meal);
                const dishes =
                  showNonVeg && meal.nonVegItems
                    ? meal.nonVegItems
                    : meal.items;

                return (
                  <div
                    key={meal.id}
                    className={`rounded-xl border border-hairline p-4 ${
                      isLive
                        ? "border-l-4 border-l-terracotta bg-apricot/40"
                        : "bg-surface-subtle/50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink-primary">
                          {meal.mealType}
                        </span>
                        {isLive && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-terracotta px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                            Live Now
                          </span>
                        )}
                        {showNonVeg && (
                          <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 text-[10px] font-medium text-ink-secondary">
                            Non-Veg
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-ink-secondary">
                        <Clock className="h-3 w-3" />
                        {formatServiceWindow12h(meal.time)}
                      </span>
                    </div>

                    <div className="mt-2 text-sm font-medium text-ink-primary">
                      {dishes.join(" · ")}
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
                );
              })}
            </div>
          </section>

          {/* RIGHT COLUMN (5 cols) */}
          <div className="space-y-6 lg:col-span-5">
            {/* TOP CARD: HOSTEL DINING SNAPSHOT */}
            <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
              <div className="mb-4 border-b border-hairline pb-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  HOSTEL DINING SNAPSHOT
                </h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  Live verified student sentiment for {activeMeal?.mealType}.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-hairline bg-surface-subtle/60 p-3.5">
                  <div className="text-[11px] font-medium text-ink-secondary">
                    Today&apos;s Rating
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                      {todayPulse.avg !== null
                        ? todayPulse.avg.toFixed(1)
                        : "—"}
                    </span>
                    {delta !== null && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                          delta < 0
                            ? "bg-crimson/10 text-crimson"
                            : "bg-forest/10 text-forest dark:text-[#4ADE80]"
                        }`}
                      >
                        {delta >= 0 ? "+" : ""}
                        {delta.toFixed(1)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-ink-secondary">
                    {todayPulse.count} live reviews
                  </div>
                </div>

                <div className="rounded-xl border border-hairline bg-surface-subtle/60 p-3.5">
                  <div className="text-[11px] font-medium text-ink-secondary">
                    Usual Rating
                  </div>
                  <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                    {lifetimeStats.avg !== null
                      ? lifetimeStats.avg.toFixed(1)
                      : "—"}
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-ink-secondary">
                    {lifetimeStats.count} total votes
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <h3 className="mb-2.5 text-xs font-semibold text-ink-primary">
                  Student Feedback Themes
                </h3>
                {todayPulse.topTags.length === 0 ? (
                  <p className="rounded-xl border border-hairline bg-surface-subtle/50 p-3 text-xs text-ink-secondary">
                    No live tags recorded for this meal yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {todayPulse.topTags.map((t) => (
                      <div
                        key={t.tag}
                        className="flex items-center justify-between rounded-xl border border-hairline bg-surface-subtle/60 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-ink-primary">
                          {t.tag}
                        </span>
                        <span className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 font-mono text-[10px] tabular-nums text-ink-secondary">
                          {t.count} {t.count === 1 ? "mention" : "mentions"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* BOTTOM CARD: Live in <Hostel>? */}
            <section className="rounded-2xl border border-terracotta/25 bg-apricot p-5 sm:p-6">
              <h2 className="text-base font-semibold text-ink-primary">
                Live in {shortHostel}?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                Sign up with your hostel join code to skip meals before lock
                time, submit live ratings, and vote on upcoming menu requests.
              </p>
              <button
                type="button"
                onClick={() => logout("signup")}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-terracotta px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-terracotta-hover cursor-pointer"
              >
                Join with Hostel Code
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </section>
          </div>
        </div>
      </main>

      {/* SWITCH HOSTEL MODAL (Text-based lookup matching active hostels only) */}
      {switchModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Switch Hostel"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSwitchModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-6">
            <div className="mb-4 flex items-center justify-between border-b border-hairline pb-3">
              <div>
                <h2 className="text-sm font-semibold text-ink-primary">
                  Switch Hostel (Guest View)
                </h2>
                <p className="text-xs text-ink-secondary">
                  Type an active hostel name to view its read-only menu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwitchModalOpen(false)}
                aria-label="Close switch hostel dialog"
                className="rounded-lg border border-hairline p-1.5 text-ink-secondary hover:text-ink-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSwitchSubmit} className="space-y-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchError(null);
                }}
                placeholder="Enter hostel name, e.g. North Hall"
                className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
              />

              {searchQuery.trim().length >= 2 && lookup.matches.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-hairline bg-surface-subtle p-2">
                  {lookup.matches.slice(0, 5).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        enterGuestMode(h.id);
                        setSwitchModalOpen(false);
                        setSearchQuery("");
                      }}
                      className="flex w-full items-center justify-between rounded-lg bg-surface px-3 py-2 text-left text-xs font-medium text-ink-primary transition hover:border-forest cursor-pointer"
                    >
                      <span>{h.name}</span>
                      <span className="font-mono text-[10px] text-ink-secondary">
                        {h.capacity} seats
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {searchError && (
                <p className="text-xs font-medium text-crimson">
                  {searchError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSwitchModalOpen(false)}
                  className="rounded-xl border border-hairline px-4 py-2 text-xs font-medium text-ink-secondary hover:text-ink-primary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                >
                  View Hostel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
