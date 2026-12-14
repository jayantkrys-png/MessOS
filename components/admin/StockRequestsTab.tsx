"use client";

import { useState } from "react";
import { Minus, Plus, RefreshCw, Utensils } from "lucide-react";
import { EmptyState } from "@/components/ui/Badges";
import {
  getFeasibleTopSuggestions,
  getStockItemStatus,
  isCostNeutralOrLower,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { CostTier, StockCategory } from "@/lib/types";

type StockFilter = "All" | "Low Stock" | StockCategory;

const FILTER_OPTIONS: StockFilter[] = [
  "All",
  "Low Stock",
  "Dairy",
  "Grains",
  "Produce",
  "Spices & Oils",
];

export function StockRequestsTab() {
  const {
    hostelData,
    adjustStockItem,
    restockItem,
    addStockItem,
    applySuggestionSwap,
    toggleApproveSuggestion,
  } = useMessStore();

  const [filter, setFilter] = useState<StockFilter>("All");
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<StockCategory>("Produce");
  const [newQty, setNewQty] = useState<number>(15);
  const [newUnit, setNewUnit] = useState("kg");

  const lowStockCount = hostelData.stockItems.filter((item) => {
    const s = getStockItemStatus(item);
    return s === "low-stock" || s === "critical";
  }).length;
  const outOfStockCount = hostelData.stockItems.filter(
    (item) => getStockItemStatus(item) === "out-of-stock",
  ).length;

  const filteredStock = hostelData.stockItems.filter((item) => {
    if (filter === "All") return true;
    if (filter === "Low Stock") {
      const s = getStockItemStatus(item);
      return s === "low-stock" || s === "critical" || s === "out-of-stock";
    }
    return item.category === filter;
  });

  // Automatically exclude unachievable / out-of-stock requests from demand rankings
  const feasibleDemand = getFeasibleTopSuggestions(
    hostelData.suggestions,
    hostelData.inventory,
    hostelData.buyList,
  );
  const maxVotes = Math.max(
    1,
    ...feasibleDemand.map((d) => d.suggestion.upvoters.length),
  );

  const handleAddIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addStockItem({
      name: newName,
      category: newCategory,
      quantity: newQty,
      unit: newUnit,
      maxCapacity: Math.max(newQty, 25),
    });
    setNewName("");
    setNewQty(15);
    setAddOpen(false);
  };

  const handleAddToMenu = (
    sugId: string,
    mealType: string,
    costTier: CostTier,
  ) => {
    const targetMeal =
      hostelData.menu.find(
        (m) =>
          m.mealType === mealType &&
          isCostNeutralOrLower(costTier, m.costTier) &&
          ((m.lifetimeRating !== null && m.lifetimeRating <= 2.8) ||
            m.protein < 16),
      ) ??
      hostelData.menu.find(
        (m) =>
          m.mealType === mealType && isCostNeutralOrLower(costTier, m.costTier),
      );

    if (targetMeal) {
      applySuggestionSwap(targetMeal.id, sugId);
    } else {
      toggleApproveSuggestion(sugId);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* LEFT (7 cols): KITCHEN STOCK */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3.5">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              KITCHEN STOCK
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Track raw ingredient quantities. Items at zero auto-exclude
              dependent dish requests.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
            <span className="rounded-full bg-crimson/10 px-2.5 py-0.5 font-medium text-crimson">
              {lowStockCount} Low Stock
            </span>
            <span className="rounded-full bg-crimson/10 px-2.5 py-0.5 font-medium text-crimson">
              {outOfStockCount} Out of Stock
            </span>
            <span className="rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 text-ink-secondary">
              {hostelData.stockItems.length} Items Tracked
            </span>
          </div>
        </div>

        {/* Category Filter Pills + Add Ingredient Toggle */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setFilter(opt)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "border-forest bg-forest text-white"
                      : "border-hairline bg-surface-subtle text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setAddOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-medium text-ink-primary transition hover:border-forest cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            Add Item
          </button>
        </div>

        {addOpen && (
          <form
            onSubmit={handleAddIngredient}
            className="mb-4 grid grid-cols-1 gap-2 rounded-xl border border-hairline bg-surface-subtle p-3 sm:grid-cols-12"
          >
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ingredient name..."
              className="rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs text-ink-primary outline-none focus:border-forest sm:col-span-5"
            />
            <select
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as StockCategory)
              }
              className="rounded-lg border border-hairline bg-canvas px-2 py-1.5 text-xs text-ink-primary outline-none focus:border-forest sm:col-span-3"
            >
              <option value="Dairy">Dairy</option>
              <option value="Grains">Grains</option>
              <option value="Produce">Produce</option>
              <option value="Spices & Oils">Spices &amp; Oils</option>
            </select>
            <input
              type="number"
              min={0}
              max={1000}
              value={newQty}
              onChange={(e) => setNewQty(Number(e.target.value))}
              className="rounded-lg border border-hairline bg-canvas px-2 py-1.5 font-mono text-xs text-ink-primary outline-none focus:border-forest sm:col-span-2"
            />
            <input
              type="text"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              placeholder="kg"
              className="rounded-lg border border-hairline bg-canvas px-2 py-1.5 font-mono text-xs text-ink-primary outline-none focus:border-forest sm:col-span-2"
            />
            <div className="flex justify-end gap-2 sm:col-span-12">
              <button
                type="submit"
                className="rounded-lg bg-forest px-3 py-1.5 text-xs font-medium text-white hover:bg-forest-hover cursor-pointer"
              >
                Save Ingredient
              </button>
            </div>
          </form>
        )}

        {/* Ingredient Rows */}
        {filteredStock.length === 0 ? (
          <EmptyState message="No ingredients match this stock filter." />
        ) : (
          <div className="space-y-2.5">
            {filteredStock.map((item) => {
              const levelStatus = getStockItemStatus(item);
              const pct = Math.max(
                0,
                Math.min(
                  100,
                  Math.round((item.quantity / Math.max(1, item.maxCapacity)) * 100),
                ),
              );

              const barColor =
                levelStatus === "in-stock"
                  ? "bg-forest"
                  : levelStatus === "low-stock"
                    ? "bg-terracotta"
                    : "bg-crimson";

              const statusBadge =
                levelStatus === "in-stock" ? (
                  <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-[10px] font-medium text-forest dark:text-[#4ADE80]">
                    In Stock
                  </span>
                ) : levelStatus === "low-stock" ? (
                  <span className="rounded-full bg-terracotta/15 px-2.5 py-0.5 text-[10px] font-medium text-terracotta">
                    Low Stock
                  </span>
                ) : levelStatus === "critical" ? (
                  <span className="rounded-full bg-crimson/15 px-2.5 py-0.5 text-[10px] font-medium text-crimson">
                    Critical
                  </span>
                ) : (
                  <span className="rounded-full bg-crimson/15 px-2.5 py-0.5 text-[10px] font-medium text-crimson">
                    Out of Stock
                  </span>
                );

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-hairline bg-surface-subtle/60 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-ink-primary">
                        {item.name}
                      </span>
                      <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 text-[10px] text-ink-secondary">
                        {item.category}
                      </span>
                      {statusBadge}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-hairline">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-24 shrink-0 text-right font-mono text-[11px] tabular-nums text-ink-secondary">
                        {item.quantity}/{item.maxCapacity} {item.unit}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => adjustStockItem(item.id, -2)}
                      aria-label={`Decrease ${item.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-primary transition hover:border-crimson cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustStockItem(item.id, 2)}
                      aria-label={`Increase ${item.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-primary transition hover:border-forest cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => restockItem(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-primary transition hover:border-forest cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3 text-forest dark:text-[#4ADE80]" />
                      Restock
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* RIGHT (5 cols): STUDENT DISH DEMAND */}
      <section className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
        <div>
          <div className="mb-4 border-b border-hairline pb-3.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              STUDENT DISH DEMAND
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Top feasible student requests backed by current stock and
              procurable items.
            </p>
          </div>

          {feasibleDemand.length === 0 ? (
            <EmptyState message="No feasible student dish requests match current stock." />
          ) : (
            <div className="space-y-3">
              {feasibleDemand.map(({ suggestion }) => {
                const votes = suggestion.upvoters.length;
                const barWidth = Math.max(
                  14,
                  Math.round((votes / maxVotes) * 100),
                );
                return (
                  <div
                    key={suggestion.id}
                    className="space-y-2 rounded-xl border border-hairline bg-surface-subtle/60 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface text-teal">
                          <Utensils className="h-3.5 w-3.5" />
                        </span>
                        <div>
                          <div className="text-xs font-semibold text-ink-primary">
                            {suggestion.dishName}
                          </div>
                          <div className="text-[11px] text-ink-secondary">
                            {suggestion.mealType} · {suggestion.costTier} Cost ·{" "}
                            <span className="font-mono tabular-nums">
                              {votes} votes
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleAddToMenu(
                            suggestion.id,
                            suggestion.mealType,
                            suggestion.costTier,
                          )
                        }
                        className="shrink-0 rounded-lg bg-forest px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                      >
                        {suggestion.approved ? "Added" : "Add to Menu"}
                      </button>
                    </div>

                    <div className="h-1.5 overflow-hidden rounded-full bg-hairline">
                      <div
                        className="h-full rounded-full bg-teal transition-all"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <p className="mt-5 border-t border-hairline pt-3 text-[11px] text-ink-secondary">
          Unachievable requests are auto-excluded from demand scores.
        </p>
      </section>
    </div>
  );
}
