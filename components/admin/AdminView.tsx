"use client";

import {
  BarChart3,
  ClipboardList,
  Megaphone,
  Package,
  ShieldCheck,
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
import { TeamManagementTab } from "@/components/admin/TeamManagementTab";

const BASE_ADMIN_TABS: {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  superAdminOnly?: boolean;
}[] = [
  { id: "headcount", label: "Headcount & Cutoffs", icon: BarChart3 },
  { id: "announcements", label: "Announcements & Surplus", icon: Megaphone },
  { id: "inventory", label: "Inventory & Buy List", icon: Package },
  { id: "feedback", label: "Feedback & Requests", icon: ClipboardList },
  { id: "balancer", label: "Smart Menu Balancer", icon: SlidersHorizontal },
  {
    id: "team",
    label: "Team & Invite Codes",
    icon: ShieldCheck,
    superAdminOnly: true,
  },
];

export function AdminView() {
  const {
    state,
    hostelData,
    activeHostel,
    effectiveRole,
    setAdminTab,
  } = useMessStore();

  const isSuperAdmin = effectiveRole === "hostel_super_admin";
  const visibleTabs = BASE_ADMIN_TABS.filter(
    (tab) => !tab.superAdminOnly || isSuperAdmin,
  );
  const activeTab: AdminTab =
    state.adminTab === "team" && !isSuperAdmin ? "headcount" : state.adminTab;

  const hostelCapacity = activeHostel?.capacity ?? HOSTEL_BASE_STRENGTH;
  const adminDayMeals = hostelData.menu.filter(
    (m) => m.day === state.adminDay,
  );
  const totalMealsEating = adminDayMeals.reduce(
    (sum, m) =>
      sum + getMealHeadcount(m.id, hostelData.skips, hostelCapacity).eating,
    0,
  );
  const avgPlates =
    adminDayMeals.length > 0
      ? Math.round(totalMealsEating / adminDayMeals.length)
      : hostelCapacity;

  const flaggedCount = getFlaggedMealsAndRecommendations(
    hostelData.menu,
    hostelData.feedback,
    hostelData.liveReviews,
    hostelData.suggestions,
    hostelData.inventory,
    hostelData.buyList,
  ).length;

  const feasibleRequestsCount = hostelData.suggestions.filter(
    (s) =>
      evaluateIngredients(
        s.ingredients,
        hostelData.inventory,
        hostelData.buyList,
      ).isFeasible,
  ).length;
  const excludedRequestsCount =
    hostelData.suggestions.length - feasibleRequestsCount;

  const activeSurplusCount = hostelData.announcements.filter(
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
            {hostelCapacity}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {activeHostel?.name ?? "Active Hostel"}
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
            Gated by {hostelData.inventory.length + hostelData.buyList.length}{" "}
            ingredients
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
        {visibleTabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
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
      {activeTab === "headcount" && <HeadcountTab />}
      {activeTab === "announcements" && <AnnouncementsTab />}
      {activeTab === "inventory" && <InventoryTab />}
      {activeTab === "feedback" && <FeedbackDemandTab />}
      {activeTab === "balancer" && <MenuBalancerTab />}
      {activeTab === "team" && isSuperAdmin && <TeamManagementTab />}
    </div>
  );
}
