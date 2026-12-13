"use client";

import { Check, Plus } from "lucide-react";
import {
  CostTierBadge,
  EmptyState,
  IngredientStatusBadge,
} from "@/components/ui/Badges";
import { evaluateIngredients, getMealLifetimeStats } from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { LifetimeRatingStats, Meal } from "@/lib/types";

function MealRankList({
  items,
}: {
  items: { meal: Meal; stats: LifetimeRatingStats }[];
}) {
  if (items.length === 0) {
    return <EmptyState message="No ratings submitted yet." />;
  }

  return (
    <div className="space-y-2">
      {items.map(({ meal, stats }) => {
        const avg = stats.avg ?? 0;
        const badgeClass =
          avg >= 4
            ? "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
            : avg <= 2.8
              ? "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444]"
              : "border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309] dark:text-[#FBBF24]";

        return (
          <div
            key={meal.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface-subtle/60 px-3.5 py-2.5"
          >
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink-primary">
                {meal.day} {meal.mealType}
              </div>
              <div className="truncate text-xs text-ink-secondary">
                {meal.items.slice(0, 2).join(", ")}
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums ${badgeClass}`}
            >
              ★ {avg.toFixed(1)} ({stats.count})
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function FeedbackDemandTab() {
  const { hostelData, toggleApproveSuggestion, allowMissingInBuyList } =
    useMessStore();

  const ratedMeals = hostelData.menu
    .map((meal) => ({
      meal,
      stats: getMealLifetimeStats(
        meal,
        hostelData.feedback,
        hostelData.liveReviews,
      ),
    }))
    .filter((x) => x.stats.count > 0 && x.stats.avg !== null);

  const highest = [...ratedMeals]
    .sort((a, b) => (b.stats.avg ?? 0) - (a.stats.avg ?? 0))
    .slice(0, 3);
  const lowest = [...ratedMeals]
    .sort((a, b) => (a.stats.avg ?? 0) - (b.stats.avg ?? 0))
    .slice(0, 3);

  const recentComments = hostelData.feedback
    .filter((f) => f.comment && f.comment.trim().length > 0)
    .slice(0, 6);

  const sortedSuggestions = [...hostelData.suggestions].sort(
    (a, b) => b.upvoters.length - a.upvoters.length,
  );

  const eligible: {
    sug: (typeof sortedSuggestions)[number];
    evalRes: ReturnType<typeof evaluateIngredients>;
  }[] = [];
  const excluded: typeof eligible = [];

  for (const sug of sortedSuggestions) {
    const evalRes = evaluateIngredients(
      sug.ingredients,
      hostelData.inventory,
      hostelData.buyList,
    );
    if (evalRes.isFeasible) eligible.push({ sug, evalRes });
    else excluded.push({ sug, evalRes });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 border-b border-hairline pb-3.5">
          <h2 className="text-base font-semibold text-ink-primary">
            Lifetime Dish Rankings &amp; Student Feedback
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Best and worst dishes ranked strictly by weighted Lifetime Rating,
            plus recent comments.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#16A34A] dark:text-[#22C55E]">
              Highest-Rated Meals (Lifetime)
            </h3>
            <MealRankList items={highest} />
          </div>
          <div>
            <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#DC2626] dark:text-[#EF4444]">
              Lowest-Rated Meals (Lifetime)
            </h3>
            <MealRankList items={lowest} />
          </div>
        </div>

        <div>
          <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
            Recent Student Comments
          </h3>
          {recentComments.length === 0 ? (
            <EmptyState message="No comments yet." />
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {recentComments.map((fb) => {
                const meal = hostelData.menu.find((m) => m.id === fb.mealId);
                return (
                  <div
                    key={fb.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-hairline bg-surface-subtle/60 p-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink-secondary">
                        {meal ? `${meal.day} ${meal.mealType}` : "Meal"} ·{" "}
                        {fb.student}
                      </div>
                      <p className="mt-1 text-sm text-ink-primary">
                        &ldquo;{fb.comment}&rdquo;
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-hairline bg-surface px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums text-ink-primary">
                      {fb.rating}★
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 border-b border-hairline pb-3.5">
          <h2 className="text-base font-semibold text-ink-primary">
            Inventory-Filtered Student Demand Board
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Strictly separated using live In-Stock + Procurable lists. Excluded
            requests are ignored by the Smart Menu Balancer.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#16A34A] dark:text-[#22C55E]">
                Eligible / Feasible Requests
              </h3>
              <span className="rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#15803D] dark:text-[#4ADE80]">
                {eligible.length}
              </span>
            </div>

            {eligible.length === 0 ? (
              <EmptyState message="No eligible requests right now." />
            ) : (
              <div className="space-y-3">
                {eligible.map(({ sug, evalRes }) => (
                  <div
                    key={sug.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-hairline bg-surface-subtle/60 p-3.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs tabular-nums text-ink-secondary">
                          ▲ {sug.upvoters.length}
                        </span>
                        <span className="text-sm font-semibold text-ink-primary">
                          {sug.dishName}
                        </span>
                        <CostTierBadge tier={sug.costTier} labelSuffix="" />
                      </div>
                      <div className="text-xs text-ink-secondary">
                        {sug.mealType}
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {evalRes.details.map((d) => (
                          <IngredientStatusBadge
                            key={d.name}
                            name={d.name}
                            status={d.status}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleApproveSuggestion(sug.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        sug.approved
                          ? "border-forest bg-forest text-white"
                          : "border-hairline bg-surface text-ink-primary hover:border-forest"
                      }`}
                    >
                      {sug.approved ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Approved for Next Menu
                        </>
                      ) : (
                        "Approve for Next Menu"
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#DC2626] dark:text-[#EF4444]">
                Excluded / Not Procurable
              </h3>
              <span className="rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#DC2626] dark:text-[#EF4444]">
                {excluded.length}
              </span>
            </div>

            {excluded.length === 0 ? (
              <EmptyState message="All student requests are currently procurable." />
            ) : (
              <div className="space-y-3">
                {excluded.map(({ sug, evalRes }) => (
                  <div
                    key={sug.id}
                    className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/5 p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs tabular-nums text-ink-secondary">
                        ▲ {sug.upvoters.length}
                      </span>
                      <span className="text-sm font-semibold text-ink-primary">
                        {sug.dishName}
                      </span>
                      <span className="rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-2 py-0.5 text-[10px] font-medium text-[#DC2626] dark:text-[#EF4444]">
                        Excluded
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#DC2626] dark:text-[#EF4444]">
                      Missing: <strong>{evalRes.missing.join(", ")}</strong>
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {evalRes.missing.map((ing) => (
                        <button
                          key={ing}
                          type="button"
                          onClick={() => allowMissingInBuyList(ing)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1 text-xs font-medium text-ink-primary transition hover:border-forest cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          Allow &ldquo;{ing}&rdquo; in Buy List
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
