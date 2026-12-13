"use client";

import {
  BarChart3,
  ClipboardList,
  Megaphone,
  Package,
  SlidersHorizontal,
} from "lucide-react";
import { HOSTEL_BASE_STRENGTH } from "@/data/seed";
import {
  evaluateIngredients,
  getFlaggedMealsAndRecommendations,
  getMealHeadcount,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { AdminTab } from "@/lib/types";
import { AnnouncementsTab } from "@/components/admin/AnnouncementsTab";
import { FeedbackDemandTab } from "@/components/admin/FeedbackDemandTab";
import { HeadcountTab } from "@/components/admin/HeadcountTab";
import { InventoryTab } from "@/components/admin/InventoryTab";
import { KitchenPulseCard } from "@/components/admin/KitchenPulseCard";
import { MenuBalancerTab } from "@/components/admin/MenuBalancerTab";

const ADMIN_TABS: {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "headcount", label: "Headcount & Cutoffs", icon: BarChart3 },
  { id: "announcements", label: "Announcements & Surplus", icon: Megaphone },
  { id: "inventory", label: "Inventory & Buy List", icon: Package },
  { id: "feedback", label: "Feedback & Requests", icon: ClipboardList },
  { id: "balancer", label: "Smart Menu Balancer", icon: SlidersHorizontal },
];

export function AdminView() {
  const { state, setAdminTab } = useMessStore();

  const adminDayMeals = state.menu.filter((m) => m.day === state.adminDay);
  const totalMealsEating = adminDayMeals.reduce(
    (sum, m) => sum + getMealHeadcount(m.id, state.skips).eating,
    0,
  );
  const avgPlates =
    adminDayMeals.length > 0
      ? Math.round(totalMealsEating / adminDayMeals.length)
      : HOSTEL_BASE_STRENGTH;

  const flaggedCount = getFlaggedMealsAndRecommendations(
    state.menu,
    state.feedback,
    state.liveReviews,
    state.suggestions,
    state.inventory,
    state.buyList,
  ).length;

  const feasibleRequestsCount = state.suggestions.filter(
    (s) =>
      evaluateIngredients(s.ingredients, state.inventory, state.buyList)
        .isFeasible,
  ).length;
  const excludedRequestsCount =
    state.suggestions.length - feasibleRequestsCount;

  const activeSurplusCount = state.announcements.filter(
    (a) => a.category === "surplus" && a.status === "active",
  ).length;

  return (
    <div className="space-y-5">
      {/* Operational KPI Overview */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Hostel Strength
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {HOSTEL_BASE_STRENGTH}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Opt-out default active
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {state.adminDay.slice(0, 3)} Avg Plates / Meal
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {avgPlates}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Across 4 daily services
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Procurable Requests
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">
            {feasibleRequestsCount}{" "}
            <span className="text-xs font-medium text-slate-400">
              / {excludedRequestsCount} excluded
            </span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Gated by {state.inventory.length + state.buyList.length} ingredients
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Menu Balancer Alerts
          </div>
          <div className="mt-1 text-2xl font-bold text-rose-700">
            {flaggedCount}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Lifetime &le; 2.8★ or Protein &lt; 16g
          </div>
        </div>
      </div>

      {/* Mid-Meal Kitchen Pulse Card (Today vs Lifetime) */}
      <KitchenPulseCard />

      {/* Admin Sub-Navigation */}
      <nav
        aria-label="Admin Sections"
        className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
      >
        {ADMIN_TABS.map(({ id, label, icon: Icon }) => {
          const active = state.adminTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setAdminTab(id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                active
                  ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              {id === "announcements" && activeSurplusCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active
                      ? "bg-emerald-400 text-slate-950"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {activeSurplusCount} live
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Admin Panel */}
      {state.adminTab === "headcount" && <HeadcountTab />}
      {state.adminTab === "announcements" && <AnnouncementsTab />}
      {state.adminTab === "inventory" && <InventoryTab />}
      {state.adminTab === "feedback" && <FeedbackDemandTab />}
      {state.adminTab === "balancer" && <MenuBalancerTab />}
    </div>
  );
}
