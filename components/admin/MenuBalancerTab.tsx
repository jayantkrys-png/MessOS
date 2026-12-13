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
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div>
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            Smart Menu Balancer (Inventory &amp; Cost-Neutral)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Flags meals with Lifetime Rating &le; 2.8★ or protein &lt; 16g
            (ignoring single-day execution dips). Swaps must match or stay
            below the flagged meal&apos;s cost tier and use only In-Stock or
            Can-Buy ingredients.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          {recommendations.length} meals flagged
        </span>
      </div>

      {recommendations.length === 0 ? (
        <EmptyState message="All 28 meals currently meet rating (> 2.8★) and protein (≥ 16g) targets!" />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {recommendations.map(
            ({
              meal,
              reasons,
              suggestionCandidate,
              catalogCandidate,
            }) => (
              <div
                key={meal.id}
                className="flex flex-col justify-between gap-3.5 rounded-2xl border border-slate-200 bg-slate-50/40 p-4 sm:p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {meal.day} • {meal.mealType}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Current: {meal.items.join(", ")}
                      </p>
                    </div>
                    <CostTierBadge tier={meal.costTier} />
                  </div>

                  <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">
                    <AlertTriangle className="h-3 w-3" />
                    Flagged: {reasons.join(" + ")}
                  </div>

                  {suggestionCandidate ? (
                    <div className="rounded-xl border border-emerald-200/80 bg-white p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                          <Sparkles className="h-3.5 w-3.5" />
                          Recommended Swap (Student Demand):
                        </span>
                        <span className="font-bold text-slate-900">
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
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Apply Swap to Menu
                      </button>
                    </div>
                  ) : catalogCandidate ? (
                    <div className="rounded-xl border border-emerald-200/80 bg-white p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                          <Sparkles className="h-3.5 w-3.5" />
                          Recommended Swap (Catalog):
                        </span>
                        <span className="font-bold text-slate-900">
                          {catalogCandidate.swap.title}
                        </span>
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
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
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Apply Swap to Menu
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                      No feasible cost-neutral (&le; {meal.costTier}) swap
                      available with your current Inventory &amp; Buy List. Add
                      protein staples (e.g., Soya Chunks, Eggs, Besan, Sprouts)
                      to unlock swaps.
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
