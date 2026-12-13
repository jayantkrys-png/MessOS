"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Plus,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Utensils,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandMark } from "@/components/ui/BrandMark";
import { AnnouncementsTab } from "@/components/admin/AnnouncementsTab";
import { FeedbackDemandTab } from "@/components/admin/FeedbackDemandTab";
import { HeadcountTab } from "@/components/admin/HeadcountTab";
import { InventoryTab } from "@/components/admin/InventoryTab";
import { MenuBalancerTab } from "@/components/admin/MenuBalancerTab";
import { TeamManagementTab } from "@/components/admin/TeamManagementTab";

const IS_NON_PROD = process.env.NODE_ENV !== "production";
import { Time12hInput } from "@/components/admin/Time12hInput";
import { HOSTEL_BASE_STRENGTH } from "@/data/seed";
import {
  getCurrentMealId,
  getKitchenPulseAlert,
  getMealHeadcount,
  getMealLifetimeStats,
  getMealRsvpStatus,
  getRoleLabel,
  getTodayPulseStats,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { AdminTab } from "@/lib/types";

type InventorySubTab = "balancer" | "inventory" | "feedback";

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
    logout,
    resetDemo,
  } = useMessStore();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [inventorySubTab, setInventorySubTab] =
    useState<InventorySubTab>("balancer");

  // Quick "+ Broadcast Surplus" modal state
  const [surplusModalOpen, setSurplusModalOpen] = useState(false);
  const [surplusTitle, setSurplusTitle] = useState("");
  const [surplusPortions, setSurplusPortions] = useState("");
  const [surplusCutoff, setSurplusCutoff] = useState("");
  const [surplusMessage, setSurplusMessage] = useState("");

  const isSuperAdmin = effectiveRole === "hostel_super_admin";

  // Map legacy sub-tabs cleanly into the 4/5 sidebar workspace structure
  const activeSidebarId:
    | "live_ops"
    | "headcount"
    | "inventory"
    | "announcements"
    | "team" =
    state.adminTab === "feedback" || state.adminTab === "balancer"
      ? "inventory"
      : state.adminTab === "team" && !isSuperAdmin
        ? "live_ops"
        : state.adminTab;

  const activeInventorySubTab: InventorySubTab =
    state.adminTab === "feedback"
      ? "feedback"
      : state.adminTab === "balancer"
        ? "balancer"
        : inventorySubTab;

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

  const pulseAlert = getKitchenPulseAlert(
    activeLifetime.avg,
    activeTodayPulse.avg,
  );
  const activeSurplusList = hostelData.announcements.filter(
    (a) => a.category === "surplus" && a.status === "active",
  );
  const activeMealReviews = activeMeal
    ? hostelData.liveReviews.filter((r) => r.mealId === activeMeal.id)
    : [];

  const navItems: {
    id: "live_ops" | "headcount" | "inventory" | "announcements" | "team";
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    { id: "live_ops", label: "Live Ops", icon: Activity },
    { id: "headcount", label: "Menu & Cutoffs", icon: BarChart3 },
    { id: "inventory", label: "Inventory & Demand", icon: Package },
    {
      id: "announcements",
      label: "Announcements",
      icon: Megaphone,
      badge:
        activeSurplusList.length > 0
          ? `${activeSurplusList.length} live`
          : undefined,
    },
    ...(isSuperAdmin
      ? [
          {
            id: "team" as const,
            label: "Team & Invite Codes",
            icon: ShieldCheck,
          },
        ]
      : []),
  ];

  const handleSelectNav = (id: AdminTab) => {
    setAdminTab(id);
    setMobileNavOpen(false);
  };

  const handleBroadcastSurplus = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = addAnnouncement({
      category: "surplus",
      title: surplusTitle,
      message: surplusMessage,
      portionsLeft: surplusPortions,
      effectiveFor: surplusCutoff,
      pinned: false,
    });
    if (ok) {
      setSurplusTitle("");
      setSurplusPortions("");
      setSurplusCutoff("");
      setSurplusMessage("");
      setSurplusModalOpen(false);
    }
  };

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

        <nav aria-label="Admin Workspaces" className="space-y-1">
          {navItems.map(({ id, label, icon: Icon, badge }) => {
            const active = activeSidebarId === id;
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
                        : "bg-[#D97706]/15 text-[#B45309] dark:text-[#FBBF24]"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-hairline pt-4 text-xs">
        <div className="rounded-xl border border-hairline bg-surface-subtle p-3">
          <div className="font-semibold text-ink-primary">
            {currentUser?.fullName}
          </div>
          <div className="mt-0.5 text-[11px] text-ink-secondary">
            {effectiveRole ? getRoleLabel(effectiveRole) : "Admin"}
          </div>
          <div className="mt-1 font-mono text-[10px] tabular-nums text-ink-secondary">
            Capacity: {hostelCapacity} students
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex">
      {/* Desktop Left Sidebar (220px) */}
      <aside className="hidden w-[220px] shrink-0 border-r border-hairline bg-surface lg:block">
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

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Admin Top Bar */}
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
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-ink-primary">
                    {navItems.find((n) => n.id === activeSidebarId)?.label ??
                      "Live Ops"}
                  </span>
                  {activeMeal && (
                    <span className="rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-ink-secondary">
                      {activeMeal.day} · {activeMeal.mealType}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSurplusModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Broadcast Surplus
              </button>
              <ThemeToggle />
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition hover:border-ink-secondary/40 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 text-ink-secondary" />
                Log Out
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

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 pb-16 sm:px-6">
          {/* WORKSPACE 1: LIVE OPS (4-KPI Strip + 2-Column Prep & Pulse) */}
          {activeSidebarId === "live_ops" && activeMeal && activeRsvp && (
            <div className="space-y-6">
              {/* 4-Card Top KPI Strip */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-2xl border border-hairline bg-surface p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-ink-secondary">
                    Headcount
                  </div>
                  <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                    {activeHc.eating}{" "}
                    <span className="text-sm font-normal text-ink-secondary">
                      / {hostelCapacity}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-ink-secondary">
                    {activeHc.pct}% attending · {activeHc.skipping} skipping
                  </div>
                </div>

                <div className="rounded-2xl border border-hairline bg-surface p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-ink-secondary">
                    Cutoff Time
                  </div>
                  <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                    {activeRsvp.isLocked
                      ? "Locked"
                      : activeRsvp.timeRemaining ?? "Open"}
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-ink-secondary">
                    Cutoff {activeRsvp.cutoffTimeLabel}
                  </div>
                </div>

                <div className="rounded-2xl border border-hairline bg-surface p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-ink-secondary">
                    Live Feedback
                  </div>
                  <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                    {activeTodayPulse.avg !== null
                      ? `★ ${activeTodayPulse.avg.toFixed(1)}`
                      : "—"}
                    <span className="ml-1.5 text-xs font-normal text-ink-secondary">
                      vs{" "}
                      {activeLifetime.avg !== null
                        ? `${activeLifetime.avg.toFixed(1)}★`
                        : "—"}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px]">
                    {pulseAlert.status === "execution-alert" ? (
                      <span className="font-medium text-[#DC2626] dark:text-[#EF4444]">
                        Execution Alert triggered
                      </span>
                    ) : pulseAlert.status === "great-batch" ? (
                      <span className="font-medium text-[#16A34A] dark:text-[#22C55E]">
                        Great Batch today
                      </span>
                    ) : (
                      <span className="text-ink-secondary">
                        {activeTodayPulse.count} live reviews
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-hairline bg-surface p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-ink-secondary">
                    Surplus Broadcast
                  </div>
                  <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                    {activeSurplusList.length}{" "}
                    <span className="text-sm font-normal text-ink-secondary">
                      Active
                    </span>
                  </div>
                  <div className="mt-1">
                    <button
                      type="button"
                      onClick={() => handleSelectNav("announcements")}
                      className="text-[11px] font-medium text-forest hover:underline dark:text-[#4ADE80] cursor-pointer"
                    >
                      {activeSurplusList.length > 0
                        ? "Manage live surplus →"
                        : "Broadcast leftovers →"}
                    </button>
                  </div>
                </div>
              </div>

              {/* 2-Column Live Ops Workspace */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left: Prep & Cutoff Status */}
                <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-4 lg:col-span-6">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hairline pb-3.5">
                    <div>
                      <h2 className="text-base font-semibold text-ink-primary">
                        Prep &amp; Cutoff Status
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {activeMeal.day} {activeMeal.mealType} ·{" "}
                        {activeMeal.items.slice(0, 3).join(", ")}
                      </p>
                    </div>
                    {activeRsvp.isLocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#DC2626] dark:text-[#EF4444]">
                        <Lock className="h-3 w-3" />
                        Locked Headcount (Prep Ready)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                        <Radio className="h-3 w-3" />
                        Live Headcount (Open)
                      </span>
                    )}
                  </div>

                  {/* Eating / Skipping Breakdown */}
                  <div>
                    <div className="flex items-center justify-between font-mono text-xs font-medium tabular-nums">
                      <span className="text-ink-primary">
                        Eating: {activeHc.eating}
                      </span>
                      <span className="text-[#DC2626] dark:text-[#EF4444]">
                        Skipping: {activeHc.skipping}
                      </span>
                    </div>
                    <div className="my-2 h-2 w-full overflow-hidden rounded-full bg-surface-subtle border border-hairline">
                      <div
                        className="h-full rounded-full bg-forest transition-all duration-300"
                        style={{ width: `${activeHc.pct}%` }}
                      />
                    </div>
                    <p className="text-xs text-ink-secondary">
                      {activeHc.skippedStudents.length > 0
                        ? `Opted out: ${activeHc.skippedStudents.join(", ")}`
                        : "No students have opted out of this service yet."}
                    </p>
                  </div>

                  {/* Custom Cutoff Time + Auto Cutoff / Lock Now / Reopen Controls */}
                  <div className="space-y-3 border-t border-hairline pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 font-medium text-ink-secondary">
                        <Timer className="h-3.5 w-3.5" />
                        Cutoff Time Controls
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                        Active Cutoff: {activeRsvp.cutoffTimeLabel}
                      </span>
                    </div>

                    <Time12hInput
                      key={`${activeMeal.mealType}-${activeRsvp.cutoffTime24h}`}
                      id="live-ops-custom-cutoff"
                      label="Custom Cutoff Time (12-Hour)"
                      initial24h={activeRsvp.cutoffTime24h}
                      buttonLabel="Set Time"
                      onApply={(hhmm24) =>
                        updateMealScheduleConfig(activeMeal.mealType, {
                          cutoffTimeOverride: hhmm24,
                          manualOverride: "auto",
                        })
                      }
                    />

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateMealScheduleConfig(activeMeal.mealType, {
                            manualOverride: "auto",
                          })
                        }
                        className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                          activeRsvp.override === "auto"
                            ? "border-forest bg-forest text-white"
                            : "border-hairline bg-surface text-ink-secondary hover:text-ink-primary"
                        }`}
                      >
                        Auto Cutoff
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateMealScheduleConfig(activeMeal.mealType, {
                            manualOverride: "force_locked",
                          })
                        }
                        className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                          activeRsvp.override === "force_locked"
                            ? "border-[#DC2626] bg-[#DC2626] text-white"
                            : "border-hairline bg-surface text-ink-secondary hover:text-[#DC2626]"
                        }`}
                      >
                        Lock Now
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateMealScheduleConfig(activeMeal.mealType, {
                            manualOverride: "force_open",
                          })
                        }
                        className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                          activeRsvp.override === "force_open"
                            ? "border-[#16A34A] bg-[#16A34A] text-white"
                            : "border-hairline bg-surface text-ink-secondary hover:text-[#16A34A]"
                        }`}
                      >
                        Reopen
                      </button>
                    </div>
                  </div>
                </section>

                {/* Right: Live Feedback */}
                <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-4 lg:col-span-6">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hairline pb-3.5">
                    <div>
                      <h2 className="text-base font-semibold text-ink-primary">
                        Live Feedback
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        Execution score vs. historical preference (never triggers
                        permanent menu swaps).
                      </p>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-ink-secondary">
                      Today:{" "}
                      <strong className="text-ink-primary">
                        {activeTodayPulse.avg !== null
                          ? `★ ${activeTodayPulse.avg.toFixed(1)}`
                          : "—"}
                      </strong>{" "}
                      / Lifetime:{" "}
                      <strong className="text-ink-primary">
                        {activeLifetime.avg !== null
                          ? `★ ${activeLifetime.avg.toFixed(1)}`
                          : "—"}
                      </strong>
                    </span>
                  </div>

                  {pulseAlert.status === "execution-alert" &&
                    activeLifetime.avg !== null &&
                    activeTodayPulse.avg !== null && (
                      <div
                        role="alert"
                        className="flex flex-col gap-2.5 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-2 text-[#DC2626] dark:text-[#EF4444]">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                          <div>
                            <strong>Execution Alert:</strong> Normally{" "}
                            <span className="font-mono tabular-nums">
                              {activeLifetime.avg.toFixed(1)}★
                            </span>
                            , but{" "}
                            <span className="font-mono tabular-nums">
                              {activeTodayPulse.avg.toFixed(1)}★
                            </span>{" "}
                            today — check batch quality or refills now.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectNav("announcements")}
                          className="shrink-0 rounded-lg border border-[#DC2626]/30 bg-surface px-2.5 py-1 text-[11px] font-medium text-[#DC2626] dark:text-[#EF4444] cursor-pointer"
                        >
                          Post Notice
                        </button>
                      </div>
                    )}

                  {pulseAlert.status === "great-batch" &&
                    activeLifetime.avg !== null &&
                    activeTodayPulse.avg !== null && (
                      <div className="flex items-start gap-2 rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 p-3.5 text-xs text-[#15803D] dark:text-[#4ADE80]">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <strong>Great Batch:</strong> Scoring{" "}
                          {activeTodayPulse.avg.toFixed(1)}★ today vs{" "}
                          {activeLifetime.avg.toFixed(1)}★ usual!
                        </div>
                      </div>
                    )}

                  {activeTodayPulse.count > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#16A34A] dark:text-[#22C55E]">
                          Worth going: {activeTodayPulse.worthGoingPct}%
                        </span>
                        <span className="font-medium text-[#DC2626] dark:text-[#EF4444]">
                          Skip it: {activeTodayPulse.skipItCount}
                        </span>
                      </div>
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#DC2626]/20">
                        <div
                          className="h-full bg-[#16A34A] dark:bg-[#22C55E]"
                          style={{
                            width: `${activeTodayPulse.worthGoingPct}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {activeMealReviews.slice(0, 3).map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-hairline bg-surface-subtle/60 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-semibold text-[#B45309] dark:text-[#FBBF24]">
                              ★ {rev.rating}
                            </span>
                            <span className="font-medium text-ink-primary">
                              {rev.student}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-ink-secondary">
                            {rev.createdAtLabel}
                          </span>
                        </div>
                        {rev.comment && (
                          <p className="mt-1 text-ink-secondary">
                            {rev.comment}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* WORKSPACE 2: MENU & CUTOFFS */}
          {activeSidebarId === "headcount" && <HeadcountTab />}

          {/* WORKSPACE 3: INVENTORY & DEMAND */}
          {activeSidebarId === "inventory" && (
            <div className="space-y-5">
              <div className="inline-flex flex-wrap gap-1 rounded-full border border-hairline bg-surface-subtle p-1">
                {(
                  [
                    { id: "balancer", label: "Smart Menu Balancer" },
                    { id: "inventory", label: "Inventory & Buy List" },
                    { id: "feedback", label: "Feedback & Demand Board" },
                  ] as const
                ).map((sub) => {
                  const active = activeInventorySubTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setInventorySubTab(sub.id);
                        setAdminTab("inventory");
                      }}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                        active
                          ? "bg-forest text-white"
                          : "text-ink-secondary hover:text-ink-primary"
                      }`}
                    >
                      {sub.label}
                    </button>
                  );
                })}
              </div>

              {activeInventorySubTab === "balancer" && <MenuBalancerTab />}
              {activeInventorySubTab === "inventory" && <InventoryTab />}
              {activeInventorySubTab === "feedback" && <FeedbackDemandTab />}
            </div>
          )}

          {/* WORKSPACE 4: ANNOUNCEMENTS */}
          {activeSidebarId === "announcements" && <AnnouncementsTab />}

          {/* WORKSPACE 5: TEAM & INVITE CODES (Hostel Super Admin Only) */}
          {activeSidebarId === "team" && isSuperAdmin && <TeamManagementTab />}
        </main>
      </div>

      {/* QUICK + BROADCAST SURPLUS MODAL */}
      {surplusModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Broadcast Surplus Food"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSurplusModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-6">
            <div className="mb-4 flex items-center justify-between border-b border-hairline pb-3">
              <div className="flex items-center gap-2">
                <Utensils className="h-4 w-4 text-[#D97706] dark:text-[#F59E0B]" />
                <h2 className="text-sm font-semibold text-ink-primary">
                  Broadcast Surplus Food
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSurplusModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg border border-hairline p-1.5 text-ink-secondary hover:text-ink-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleBroadcastSurplus} className="space-y-3.5">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-ink-secondary">
                  Headline
                </span>
                <input
                  type="text"
                  required
                  value={surplusTitle}
                  onChange={(e) => setSurplusTitle(e.target.value)}
                  placeholder="e.g., Extra Dal Tadka & Rice at Counter 1"
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary outline-none focus:border-forest"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Approx. Portions
                  </span>
                  <input
                    type="text"
                    value={surplusPortions}
                    onChange={(e) => setSurplusPortions(e.target.value)}
                    placeholder="e.g., ~20 plates"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
                  />
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Pickup Cutoff
                  </span>
                  <input
                    type="text"
                    value={surplusCutoff}
                    onChange={(e) => setSurplusCutoff(e.target.value)}
                    placeholder="e.g., Until 10:15 PM"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
                  />
                </label>
              </div>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-ink-secondary">
                  Details for Students
                </span>
                <input
                  type="text"
                  required
                  value={surplusMessage}
                  onChange={(e) => setSurplusMessage(e.target.value)}
                  placeholder="Where to pick up, counter number, etc."
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary outline-none focus:border-forest"
                />
              </label>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white transition hover:bg-forest-hover cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                Publish Surplus Alert
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
