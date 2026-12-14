"use client";

import { useState } from "react";
import {
  Bell,
  CalendarDays,
  Clock,
  History,
  Lock,
  LockOpen,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Utensils,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AnnouncementsTab } from "@/components/admin/AnnouncementsTab";
import { MenuTimingsTab } from "@/components/admin/MenuTimingsTab";
import { PastRecordsTab } from "@/components/admin/PastRecordsTab";
import {
  RemoveMemberModal,
  type RemoveMemberTarget,
} from "@/components/admin/RemoveMemberModal";
import { StaffCodesTab } from "@/components/admin/StaffCodesTab";
import { StockRequestsTab } from "@/components/admin/StockRequestsTab";
import { Time12hInput } from "@/components/admin/Time12hInput";
import { BrandMark } from "@/components/ui/BrandMark";
import { HOSTEL_BASE_STRENGTH } from "@/data/seed";
import {
  formatMinutesTo12h,
  formatUserRoleBadge,
  getCurrentMealId,
  getFeasibleTopSuggestions,
  getMealHeadcount,
  getMealLifetimeStats,
  getMealRsvpStatus,
  getTodayPulseStats,
  hasNonVegItems,
  parse12hTimeInput,
  parseTimeToMinutes,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { AdminTab, MealType } from "@/lib/types";

const IS_NON_PROD = process.env.NODE_ENV !== "production";

function formatServiceWindow12h(timeStr: string): string {
  const parts = timeStr.split(/[–-]/).map((s) => s.trim());
  if (parts.length !== 2) return timeStr;
  const endPeriodMatch = /(AM|PM)$/i.exec(parts[1]);
  if (!/(AM|PM)$/i.test(parts[0]) && endPeriodMatch) {
    return `${parts[0]} ${endPeriodMatch[1].toUpperCase()} – ${parts[1]}`;
  }
  return timeStr;
}

export function AdminView() {
  const {
    state,
    hostelData,
    activeHostel,
    currentUser,
    effectiveRole,
    hydrated,
    todayName,
    currentMealType,
    nowMs,
    setAdminTab,
    updateMealScheduleConfig,
    addAnnouncement,
    notifyKitchen,
    removeUserAccount,
    logout,
    resetDemo,
  } = useMessStore();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [dietTab, setDietTab] = useState<"veg" | "nonveg">("veg");

  // Quick "+ Share Extra Food" modal state
  const [surplusModalOpen, setSurplusModalOpen] = useState(false);
  const [surplusMeal, setSurplusMeal] = useState<MealType>("Lunch");
  const [surplusTitle, setSurplusTitle] = useState("");
  const [surplusPortions, setSurplusPortions] = useState("~20 servings");
  const [surplusFrom, setSurplusFrom] = useState("2:00 PM");
  const [surplusUntil, setSurplusUntil] = useState("2:45 PM");
  const [surplusMessage, setSurplusMessage] = useState("");
  const [surplusTimeErr, setSurplusTimeErr] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<RemoveMemberTarget | null>(
    null,
  );

  const isSuperAdmin = effectiveRole === "hostel_super_admin";

  // Strictly block Mess Admin from Super Admin sections
  const activeTab: AdminTab =
    !isSuperAdmin &&
    (state.adminTab === "staff_codes" || state.adminTab === "past_records")
      ? "today"
      : state.adminTab;

  const hostelCapacity = activeHostel?.capacity ?? HOSTEL_BASE_STRENGTH;
  const activeMealId = getCurrentMealId(
    hostelData.menu,
    todayName,
    currentMealType,
  );
  const activeMeal =
    hostelData.menu.find((m) => m.id === activeMealId) ?? hostelData.menu[0];

  const activeHc = activeMeal
    ? getMealHeadcount(activeMeal.id, hostelData.skips, hostelCapacity)
    : { eating: hostelCapacity, skipping: 0, pct: 100, skippedStudents: [] };

  const activeRsvp = activeMeal
    ? getMealRsvpStatus(
        activeMeal.day,
        activeMeal.mealType,
        todayName,
        hostelData.mealScheduleConfig,
        hydrated ? nowMs : null,
      )
    : null;

  const activeLifetime = activeMeal
    ? getMealLifetimeStats(
        activeMeal,
        hostelData.feedback,
        hostelData.liveReviews,
      )
    : { avg: null, count: 0 };

  const activeTodayPulse = activeMeal
    ? getTodayPulseStats(activeMeal.id, hostelData.liveReviews)
    : {
        avg: null,
        count: 0,
        worthGoingCount: 0,
        skipItCount: 0,
        worthGoingPct: 0,
        topTags: [],
      };

  const activeSurplusList = hostelData.announcements.filter(
    (a) => a.category === "surplus" && a.status === "active",
  );

  const activeMealHasNonVeg = hasNonVegItems(activeMeal);
  const effectiveDietTab = activeMealHasNonVeg ? dietTab : "veg";
  const displayedHeroDishes =
    effectiveDietTab === "nonveg" && activeMeal?.nonVegItems
      ? activeMeal.nonVegItems
      : activeMeal?.items ?? [];

  const liveMealCfg = hostelData.mealScheduleConfig[currentMealType];
  const liveMealStart12h = formatMinutesTo12h(
    parseTimeToMinutes(liveMealCfg.startTime),
  );
  const activeHeroCutoff24h = activeMeal
    ? hostelData.mealScheduleConfig[activeMeal.mealType].cutoffTimeOverride ??
      activeRsvp?.cutoffTime24h ??
      "11:30"
    : "11:30";

  // Rating delta calculation
  const ratingDelta =
    activeTodayPulse.avg !== null && activeLifetime.avg !== null
      ? activeTodayPulse.avg - activeLifetime.avg
      : null;

  // Lower row data
  const maxWasteScale = Math.max(
    1,
    ...hostelData.wasteByMeal.flatMap((w) => [
      w.extraPortions,
      w.wastedPortions,
    ]),
  );
  const topRequested3 = getFeasibleTopSuggestions(
    hostelData.suggestions,
    hostelData.inventory,
    hostelData.buyList,
  ).slice(0, 3);
  const topReqMaxVotes = Math.max(
    1,
    ...topRequested3.map((x) => x.suggestion.upvoters.length),
  );
  const messStaffPreview = state.users
    .filter((u) => u.hostelId === activeHostel?.id && u.role === "mess_admin")
    .slice(0, 3);

  const kitchenNavItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    { id: "today", label: "Today", icon: Clock },
    { id: "menu_timings", label: "Menu & Timings", icon: CalendarDays },
    { id: "stock_requests", label: "Stock & Requests", icon: Package },
    {
      id: "announcements",
      label: "Announcements",
      icon: Megaphone,
      badge:
        activeSurplusList.length > 0
          ? `${activeSurplusList.length}`
          : undefined,
    },
  ];

  const superAdminNavItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "staff_codes", label: "Staff & Codes", icon: ShieldCheck },
    { id: "past_records", label: "Past Records", icon: History },
  ];

  const headerTitle = (() => {
    if (activeTab === "today") {
      return isSuperAdmin ? "Secretary Overview" : "Mess Dashboard";
    }
    if (activeTab === "menu_timings") return "Menu & Timings";
    if (activeTab === "stock_requests") return "Stock & Requests";
    if (activeTab === "announcements") return "Announcements";
    if (activeTab === "staff_codes") return "Staff & Codes";
    return "Past Records";
  })();

  const handleSelectNav = (id: AdminTab) => {
    setAdminTab(id);
    setMobileNavOpen(false);
  };

  const handleShareExtraFood = (e: React.FormEvent) => {
    e.preventDefault();
    setSurplusTimeErr(null);
    const fromParsed = parse12hTimeInput(surplusFrom, "PM");
    const untilParsed = parse12hTimeInput(surplusUntil, "PM");
    if (!fromParsed.ok || !untilParsed.ok) {
      setSurplusTimeErr("Enter valid 12-hour times (e.g. 2:00 PM).");
      return;
    }

    const ok = addAnnouncement({
      category: "surplus",
      title: surplusTitle.trim() || `Extra ${surplusMeal} Portions Ready`,
      message:
        surplusMessage.trim() ||
        "Extra batch available at main serving counter.",
      mealType: surplusMeal,
      portionsLeft: surplusPortions.trim(),
      pickupFrom: fromParsed.label12h,
      pickupUntil: untilParsed.label12h,
      pinned: false,
    });
    if (ok) {
      setSurplusTitle("");
      setSurplusMessage("");
      setSurplusModalOpen(false);
    }
  };

  const renderNavGroup = (
    groupTitle: string,
    items: {
      id: AdminTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: string;
    }[],
  ) => (
    <div className="space-y-1.5">
      <div className="px-3 text-[10px] font-semibold uppercase tracking-widest text-ink-secondary">
        {groupTitle}
      </div>
      <div className="space-y-1">
        {items.map(({ id, label, icon: Icon, badge }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectNav(id)}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                active
                  ? "bg-forest text-white"
                  : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </span>
              {badge && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-terracotta/15 text-terracotta"
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderSidebarBody = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-hairline pb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BrandMark />
              <span className="text-sm font-semibold tracking-tight text-ink-primary">
                MessOS
              </span>
            </div>
            <p className="mt-1 truncate text-xs text-ink-secondary">
              {activeHostel?.name ?? "Hostel"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg border border-hairline p-1 text-ink-secondary lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin Navigation" className="space-y-5">
          {renderNavGroup("KITCHEN", kitchenNavItems)}
          {isSuperAdmin && renderNavGroup("SECRETARY", superAdminNavItems)}
        </nav>
      </div>

      <div className="space-y-2 border-t border-hairline pt-4 text-xs">
        <div className="rounded-xl border border-hairline bg-surface-subtle p-3">
          <div className="font-semibold text-ink-primary">
            {currentUser
              ? formatUserRoleBadge(
                  currentUser.fullName,
                  effectiveRole ?? currentUser.role,
                )
              : "Admin"}
          </div>
          <div className="mt-1 font-mono text-[10px] tabular-nums text-ink-secondary">
            Capacity: {hostelCapacity} students
          </div>
        </div>
      </div>
    </div>
  );

  const initials = (currentUser?.fullName ?? "A")
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="flex min-h-screen bg-canvas text-ink-primary">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-[224px] shrink-0 border-r border-hairline bg-surface lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarBody()}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <aside className="h-full w-[250px] border-r border-hairline bg-surface">
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* TOP HEADER BAR */}
        <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation"
                className="rounded-lg border border-hairline bg-surface p-1.5 text-ink-secondary lg:hidden cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
              <h1 className="text-base font-semibold tracking-tight text-ink-primary">
                {headerTitle}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full border border-hairline bg-surface-subtle px-3 py-1 font-mono text-[11px] tabular-nums text-ink-primary sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-forest dark:bg-[#4ADE80]" />
                Live Now · {currentMealType} · {liveMealStart12h}
              </span>

              <ThemeToggle />

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationsOpen((prev) => !prev)}
                  aria-label="Notifications"
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary transition hover:text-ink-primary cursor-pointer"
                >
                  <Bell className="h-3.5 w-3.5" />
                  {activeSurplusList.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-terracotta" />
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-hairline bg-surface p-3 shadow-sm z-40">
                    <div className="mb-2 flex items-center justify-between border-b border-hairline pb-2 text-xs font-semibold text-ink-primary">
                      <span>Recent Activity</span>
                      <button
                        type="button"
                        onClick={() => setNotificationsOpen(false)}
                        className="text-ink-secondary hover:text-ink-primary cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="space-y-2 text-xs">
                      {hostelData.changeHistory.slice(0, 4).map((chg) => (
                        <div
                          key={chg.id}
                          className="rounded-lg bg-surface-subtle p-2"
                        >
                          <div className="flex justify-between font-mono text-[10px] text-ink-secondary">
                            <span>{chg.category}</span>
                            <span>{chg.time12h}</span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-ink-primary">
                            {chg.details}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* User Avatar & Log Out */}
              <span className="hidden items-center gap-2 rounded-full border border-hairline bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-primary md:inline-flex">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-forest text-[10px] font-semibold text-white">
                  {initials}
                </span>
                <span>
                  {currentUser
                    ? formatUserRoleBadge(
                        currentUser.fullName,
                        effectiveRole ?? currentUser.role,
                      )
                    : "Admin"}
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

              {(activeTab === "today" || activeTab === "announcements") && (
                <button
                  type="button"
                  onClick={() => {
                    setSurplusMeal(currentMealType);
                    setSurplusModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Share Extra Food
                </button>
              )}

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

        {/* ACTIVE WORKSPACE BODY */}
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 pb-16 sm:px-6">
          {/* SCREEN A: TODAY (7/5 Top Hero + Compact Lower Row) */}
          {activeTab === "today" && activeMeal && activeRsvp && (
            <div className="space-y-6">
              {/* TOP HERO ROW (7/5 asymmetric split) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* LEFT HERO CARD (7 cols): MEAL COUNT */}
                <section className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
                  <div>
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                        {activeMeal.mealType} Count
                      </h2>
                      <span className="font-mono text-xs font-medium tabular-nums text-ink-secondary">
                        {activeHc.pct}% Eating · {activeHc.skipping} Skipped
                      </span>
                    </div>

                    {/* Oversized Tabular Primary Numbers */}
                    <div className="mt-4 grid grid-cols-3 gap-4">
                      <div>
                        <div className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-forest dark:text-[#4ADE80] sm:text-4xl">
                          {activeHc.eating}
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-ink-secondary">
                          Eating
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-crimson sm:text-4xl">
                          {activeHc.skipping}
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-ink-secondary">
                          Skipped
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-ink-primary sm:text-4xl">
                          {hostelCapacity}
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-ink-secondary">
                          Total Students
                        </div>
                      </div>
                    </div>

                    {/* Thick Horizontal Segmented Progress Bar */}
                    <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full bg-forest transition-all"
                        style={{ width: `${activeHc.pct}%` }}
                      />
                      <div
                        className="h-full bg-crimson transition-all"
                        style={{ width: `${Math.max(0, 100 - activeHc.pct)}%` }}
                      />
                    </div>

                    {/* Hairline Divider -> SERVING NOW + Conditional Veg | Non-Veg */}
                    <div className="mt-5 border-t border-hairline pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-medium tabular-nums text-ink-secondary">
                          Serving Now · {formatServiceWindow12h(activeMeal.time)}
                        </span>

                        <div className="inline-flex rounded-full border border-hairline bg-surface-subtle p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setDietTab("veg")}
                            className={`rounded-full px-3 py-0.5 font-medium transition cursor-pointer ${
                              effectiveDietTab === "veg"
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
                              className={`rounded-full px-3 py-0.5 font-medium transition cursor-pointer ${
                                effectiveDietTab === "nonveg"
                                  ? "bg-forest text-white"
                                  : "text-ink-secondary hover:text-ink-primary"
                              }`}
                            >
                              Non-Veg
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {displayedHeroDishes.map((dish) => (
                          <span
                            key={dish}
                            className="rounded-lg border border-hairline bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-primary"
                          >
                            {dish}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Docked Cutoff Bar */}
                  <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-hairline bg-surface-subtle/70 p-3.5 sm:flex-row sm:items-end">
                    <div className="space-y-2">
                      <div>
                        <div className="font-mono text-xs font-semibold tabular-nums text-ink-primary">
                          {activeMeal.mealType} Lock Time ·{" "}
                          {activeRsvp.cutoffTimeLabel}
                        </div>
                        <div className="text-[11px] text-ink-secondary">
                          {activeRsvp.isLocked
                            ? "Locked · Final Count ready for kitchen prep"
                            : activeRsvp.timeRemaining
                              ? `Open · ${activeRsvp.timeRemaining}`
                              : "Open for student meal changes"}
                        </div>
                      </div>

                      <Time12hInput
                        key={`hero-${activeMeal.mealType}-${activeHeroCutoff24h}`}
                        id="hero-lock-time"
                        initial24h={activeHeroCutoff24h}
                        buttonLabel="Set Time"
                        onApply={(hhmm24) =>
                          updateMealScheduleConfig(activeMeal.mealType, {
                            cutoffTimeOverride: hhmm24,
                          })
                        }
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateMealScheduleConfig(activeMeal.mealType, {
                          manualOverride: activeRsvp.isLocked
                            ? "force_open"
                            : "force_locked",
                        })
                      }
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                    >
                      {activeRsvp.isLocked ? (
                        <>
                          <LockOpen className="h-3.5 w-3.5" />
                          Reopen Count
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Lock Count
                        </>
                      )}
                    </button>
                  </div>
                </section>

                {/* RIGHT CARD (5 cols): RATING & REVIEW SUMMARY */}
                <section className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
                  <div className="space-y-5">
                    <div className="border-b border-hairline pb-3">
                      <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                        Rating &amp; Review Summary
                      </h2>
                    </div>

                    {/* Top Side-by-Side Scores */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-xl border border-hairline bg-surface-subtle/60 p-3.5">
                        <div className="text-[11px] font-medium text-ink-secondary">
                          Today&apos;s Rating
                        </div>
                        <div className="mt-1 flex flex-wrap items-baseline gap-2">
                          <span className="font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                            {activeTodayPulse.avg !== null
                              ? activeTodayPulse.avg.toFixed(1)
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
                              {ratingDelta.toFixed(1)} vs avg
                            </span>
                          )}
                        </div>
                        <div className="mt-1 font-mono text-[11px] tabular-nums text-ink-secondary">
                          {activeTodayPulse.count} reviews today
                        </div>
                      </div>

                      <div className="rounded-xl border border-hairline bg-surface-subtle/60 p-3.5">
                        <div className="text-[11px] font-medium text-ink-secondary">
                          Usual Rating
                        </div>
                        <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                          {activeLifetime.avg !== null
                            ? activeLifetime.avg.toFixed(1)
                            : "—"}
                        </div>
                        <div className="mt-1 font-mono text-[11px] tabular-nums text-ink-secondary">
                          {activeLifetime.count} total votes
                        </div>
                      </div>
                    </div>

                    {/* Student Feedback Themes */}
                    <div>
                      <h3 className="mb-2.5 text-xs font-semibold text-ink-primary">
                        Student Feedback Themes
                      </h3>
                      {activeTodayPulse.topTags.length === 0 ? (
                        <p className="rounded-xl border border-hairline bg-surface-subtle/50 p-3 text-xs text-ink-secondary">
                          Waiting for student reviews on today&apos;s{" "}
                          {activeMeal.mealType}.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {activeTodayPulse.topTags.map((t) => {
                            const isIssue =
                              t.tag === "Needs Improvement" ||
                              t.tag === "Small Portion";
                            return (
                              <div
                                key={t.tag}
                                className="flex items-center justify-between rounded-xl border border-hairline bg-surface-subtle/60 px-3 py-2 text-xs"
                              >
                                <span className="flex items-center gap-2 font-medium text-ink-primary">
                                  <span
                                    className={`h-2 w-2 rounded-full ${
                                      isIssue ? "bg-crimson" : "bg-forest"
                                    }`}
                                  />
                                  {t.tag}
                                </span>
                                <span className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 font-mono text-[10px] tabular-nums text-ink-secondary">
                                  {t.count}{" "}
                                  {t.count === 1 ? "mention" : "mentions"}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      notifyKitchen(
                        `Alerted kitchen on ${activeMeal.mealType} themes (${activeTodayPulse.topTags.map((t) => t.tag).join(", ") || "live feedback"})`,
                      )
                    }
                    className="mt-5 w-full rounded-xl border border-hairline bg-surface-subtle py-2.5 text-xs font-semibold text-ink-primary transition hover:border-forest hover:bg-forest hover:text-white cursor-pointer"
                  >
                    Notify Kitchen
                  </button>
                </section>
              </div>

              {/* COMPACT LOWER ROW (3 cards for Super Admin; 2 cards 50/50 for Mess Admin) */}
              <div
                className={`grid grid-cols-1 gap-6 ${
                  isSuperAdmin ? "lg:grid-cols-3" : "lg:grid-cols-2"
                }`}
              >
                {/* Card 1: EXTRA & WASTED FOOD */}
                <section className="rounded-2xl border border-hairline bg-surface p-5">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                      Extra &amp; Wasted Food
                    </h2>
                    <div className="flex items-center gap-3 text-[10px] text-ink-secondary">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-terracotta" />
                        Extra
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-crimson" />
                        Waste
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    {hostelData.wasteByMeal.map((row) => {
                      const extraW = Math.max(
                        8,
                        Math.round((row.extraPortions / maxWasteScale) * 100),
                      );
                      const wasteW = Math.max(
                        6,
                        Math.round((row.wastedPortions / maxWasteScale) * 100),
                      );
                      return (
                        <div key={row.mealType} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-ink-primary">
                              {row.mealType}
                            </span>
                            <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                              {row.extraPortions} Extra Servings ·{" "}
                              {row.wastedPortions} Wasted
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                              <div
                                className="h-full rounded-full bg-terracotta"
                                style={{ width: `${extraW}%` }}
                              />
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                              <div
                                className="h-full rounded-full bg-crimson"
                                style={{ width: `${wasteW}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Card 2: TOP REQUESTED DISHES */}
                <section className="rounded-2xl border border-hairline bg-surface p-5">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                      Top Requested Dishes
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleSelectNav("stock_requests")}
                      className="text-[11px] font-medium text-forest hover:underline dark:text-[#4ADE80] cursor-pointer"
                    >
                      View all
                    </button>
                  </div>

                  <div className="space-y-3">
                    {topRequested3.map(({ suggestion }) => {
                      const votes = suggestion.upvoters.length;
                      const pct = Math.max(
                        18,
                        Math.round((votes / topReqMaxVotes) * 100),
                      );
                      return (
                        <div
                          key={suggestion.id}
                          className="space-y-1.5 rounded-xl border border-hairline bg-surface-subtle/50 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 truncate text-xs font-semibold text-ink-primary">
                              <Utensils className="h-3.5 w-3.5 shrink-0 text-teal" />
                              <span className="truncate">
                                {suggestion.dishName}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-secondary">
                              {votes} votes
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-hairline">
                            <div
                              className="h-full rounded-full bg-teal"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Card 3 (SUPER ADMIN ONLY): MESS STAFF */}
                {isSuperAdmin && (
                  <section className="rounded-2xl border border-hairline bg-surface p-5">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                        Mess Staff
                      </h2>
                      <button
                        type="button"
                        onClick={() => handleSelectNav("staff_codes")}
                        className="text-[11px] font-medium text-forest hover:underline dark:text-[#4ADE80] cursor-pointer"
                      >
                        Manage
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {messStaffPreview.map((staff) => (
                        <div
                          key={staff.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface-subtle/50 p-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-semibold text-ink-primary">
                                {staff.staffTitle
                                  ? `${staff.fullName} (${staff.staffTitle})`
                                  : staff.fullName}
                              </span>
                              <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[10px] font-medium text-forest dark:text-[#4ADE80]">
                                {staff.status === "active"
                                  ? "Active"
                                  : "Suspended"}
                              </span>
                            </div>
                            <code className="mt-1 inline-block rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                              {staff.joinedViaCode}
                            </code>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setRemoveTarget({
                                id: staff.id,
                                fullName: staff.fullName,
                                kind: "staff",
                              })
                            }
                            className="shrink-0 rounded-lg border border-hairline bg-surface px-2 py-1 text-[11px] font-medium text-crimson transition hover:border-crimson cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          )}

          {activeTab === "menu_timings" && <MenuTimingsTab />}
          {activeTab === "stock_requests" && <StockRequestsTab />}
          {activeTab === "announcements" && <AnnouncementsTab />}
          {activeTab === "staff_codes" && isSuperAdmin && <StaffCodesTab />}
          {activeTab === "past_records" && isSuperAdmin && <PastRecordsTab />}
        </main>
      </div>

      {/* QUICK "+ SHARE EXTRA FOOD" MODAL */}
      {surplusModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share Extra Food"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSurplusModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-6">
            <div className="mb-4 flex items-center justify-between border-b border-hairline pb-3">
              <h2 className="text-sm font-semibold text-ink-primary">
                Share Extra Food
              </h2>
              <button
                type="button"
                onClick={() => setSurplusModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg border border-hairline p-1.5 text-ink-secondary hover:text-ink-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleShareExtraFood} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Which Meal
                  </span>
                  <select
                    value={surplusMeal}
                    onChange={(e) => setSurplusMeal(e.target.value as MealType)}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Snacks">Snacks</option>
                    <option value="Dinner">Dinner</option>
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    How Much Left
                  </span>
                  <input
                    type="text"
                    value={surplusPortions}
                    onChange={(e) => setSurplusPortions(e.target.value)}
                    placeholder="~20 servings"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-sm text-ink-primary outline-none focus:border-forest"
                  />
                </label>
              </div>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-ink-secondary">
                  Headline
                </span>
                <input
                  type="text"
                  required
                  value={surplusTitle}
                  onChange={(e) => setSurplusTitle(e.target.value)}
                  placeholder="e.g. Extra Rajma Chawal at Counter 2"
                  className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Pickup From (12h)
                  </span>
                  <input
                    type="text"
                    value={surplusFrom}
                    onChange={(e) => {
                      setSurplusFrom(e.target.value);
                      setSurplusTimeErr(null);
                    }}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-sm text-ink-primary outline-none focus:border-forest"
                  />
                </label>
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Pickup Until (12h)
                  </span>
                  <input
                    type="text"
                    value={surplusUntil}
                    onChange={(e) => {
                      setSurplusUntil(e.target.value);
                      setSurplusTimeErr(null);
                    }}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-sm text-ink-primary outline-none focus:border-forest"
                  />
                </label>
              </div>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-ink-secondary">
                  Message
                </span>
                <textarea
                  rows={2}
                  required
                  value={surplusMessage}
                  onChange={(e) => setSurplusMessage(e.target.value)}
                  placeholder="Counter details & ID reminder..."
                  className="w-full resize-none rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
                />
              </label>

              {surplusTimeErr && (
                <p className="text-xs font-medium text-crimson">
                  {surplusTimeErr}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSurplusModalOpen(false)}
                  className="rounded-xl border border-hairline px-4 py-2 text-xs font-medium text-ink-secondary hover:text-ink-primary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-terracotta px-4 py-2 text-xs font-medium text-white transition hover:bg-terracotta-hover cursor-pointer"
                >
                  Send Extra Food Alert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <RemoveMemberModal
        target={removeTarget}
        hostelName={activeHostel?.name ?? "this hostel"}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={removeUserAccount}
      />
    </div>
  );
}
