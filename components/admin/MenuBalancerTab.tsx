"use client";

import { AlertTriangle, ArrowRightLeft, Sparkles } from "lucide-react";
import {
  CostTierBadge,
  EmptyState,
  IngredientStatusBadge,
} from "@/components/ui/Badges";
import { getFlaggedMealsAndRecommendations } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

export function MenuBalancerTab() {
  const { hostelData, applyCatalogSwap, applySuggestionSwap } = useMessStore();

  const recommendations = getFlaggedMealsAndRecommendations(
    hostelData.menu,
    hostelData.feedback,
    hostelData.liveReviews,
    hostelData.suggestions,
    hostelData.inventory,
    hostelData.buyList,
  );

  return (
    <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3.5">
        <div>
          <h2 className="text-base font-semibold text-ink-primary">
            Smart Menu Balancer (Inventory &amp; Cost-Neutral)
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Flags meals with Lifetime Rating &le; 2.8★ or protein &lt; 16g
            (ignoring single-day execution dips). Swaps match or stay below the
            flagged cost tier using In-Stock or Can-Buy ingredients.
          </p>
        </div>
        <span className="rounded-full border border-hairline bg-surface-subtle px-3 py-1 font-mono text-xs font-medium tabular-nums text-ink-primary">
          {recommendations.length} meals flagged
        </span>
      </div>

      {recommendations.length === 0 ? (
        <EmptyState message="All 28 meals currently meet rating (> 2.8★) and protein (≥ 16g) targets!" />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {recommendations.map(
            ({ meal, reasons, suggestionCandidate, catalogCandidate }) => (
              <div
                key={meal.id}
                className="flex flex-col justify-between gap-3.5 rounded-2xl border border-hairline bg-surface-subtle/50 p-4 sm:p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink-primary">
                        {meal.day} · {meal.mealType}
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        Current: {meal.items.join(", ")}
                      </p>
                    </div>
                    <CostTierBadge tier={meal.costTier} />
                  </div>

                  <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-1 text-[11px] font-medium text-[#DC2626] dark:text-[#EF4444]">
                    <AlertTriangle className="h-3 w-3" />
                    Flagged: {reasons.join(" + ")}
                  </div>

                  {suggestionCandidate ? (
                    <div className="space-y-2.5 rounded-xl border border-[#16A34A]/30 bg-surface p-3.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#15803D] dark:text-[#4ADE80]">
                          <Sparkles className="h-3.5 w-3.5" />
                          Student Demand Swap:
                        </span>
                        <span className="font-semibold text-ink-primary">
                          {suggestionCandidate.suggestion.dishName}
                        </span>
                        <CostTierBadge
                          tier={suggestionCandidate.suggestion.costTier}
                          labelSuffix=" Tier"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {suggestionCandidate.evaluation.details.map((d) => (
                          <IngredientStatusBadge
                            key={d.name}
                            name={d.name}
                            status={d.status}
                            buyLabel="Can Buy"
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          applySuggestionSwap(
                            meal.id,
                            suggestionCandidate.suggestion.id,
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Apply Swap to Menu
                      </button>
                    </div>
                  ) : catalogCandidate ? (
                    <div className="space-y-2.5 rounded-xl border border-[#16A34A]/30 bg-surface p-3.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#15803D] dark:text-[#4ADE80]">
                          <Sparkles className="h-3.5 w-3.5" />
                          Catalog Swap:
                        </span>
                        <span className="font-semibold text-ink-primary">
                          {catalogCandidate.swap.title}
                        </span>
                        <span className="rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#15803D] dark:text-[#4ADE80]">
                          +{catalogCandidate.proteinGain}g protein
                        </span>
                        <CostTierBadge
                          tier={catalogCandidate.swap.costTier}
                          labelSuffix=" Tier"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {catalogCandidate.evaluation.details.map((d) => (
                          <IngredientStatusBadge
                            key={d.name}
                            name={d.name}
                            status={d.status}
                            buyLabel="Can Buy"
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          applyCatalogSwap(meal.id, catalogCandidate.swap.id)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Apply Swap to Menu
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 p-3 text-xs text-[#B45309] dark:text-[#FBBF24]">
                      No feasible cost-neutral (&le; {meal.costTier}) swap
                      available with current Inventory &amp; Buy List.
                    </div>
                  )}
                </div>
              </div>
            ),
          )}
        </div>
      )}
    </section>
  );
}
