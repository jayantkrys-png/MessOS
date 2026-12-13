"use client";

import { useState } from "react";
import { ArrowBigUp, Lock, Plus } from "lucide-react";
import { MEAL_TYPES } from "@/data/seed";
import { evaluateIngredients } from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { MealType } from "@/lib/types";

export function SuggestionsBoard() {
  const {
    hostelData,
    currentUser,
    isReadOnlyGuest,
    addSuggestion,
    toggleUpvote,
  } = useMessStore();
  const [dishName, setDishName] = useState("");
  const [mealType, setMealType] = useState<MealType>("Breakfast");
  const [ingredientsText, setIngredientsText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnlyGuest) return;
    const ingredients = ingredientsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!dishName.trim() || ingredients.length === 0) return;

    addSuggestion(dishName, mealType, ingredients);
    setDishName("");
    setIngredientsText("");
  };

  const sortedSuggestions = [...hostelData.suggestions].sort(
    (a, b) => b.upvoters.length - a.upvoters.length,
  );

  return (
    <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
      <div className="mb-4 border-b border-hairline pb-3.5">
        <h2 className="text-base font-semibold text-ink-primary">
          Student Dish Suggestions
        </h2>
        <p className="mt-0.5 text-xs text-ink-secondary">
          Suggest new dishes with key ingredients or upvote existing requests.
          All requests are automatically gated by this hostel&apos;s live
          inventory.
        </p>
      </div>

      {isReadOnlyGuest ? (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-hairline bg-surface-subtle px-3.5 py-2.5 text-xs font-medium text-ink-secondary">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          Sign in with your hostel invite code to suggest new dishes or upvote
          requests.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
        >
          <input
            type="text"
            required
            value={dishName}
            onChange={(e) => setDishName(e.target.value)}
            placeholder="Dish name (e.g., Paneer Bhurji)"
            className="sm:col-span-4 rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
          />
          <select
            value={mealType}
            onChange={(e) => setMealType(e.target.value as MealType)}
            aria-label="Suggestion Meal Type"
            className="sm:col-span-2 rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
          >
            {MEAL_TYPES.map((mt) => (
              <option key={mt} value={mt}>
                {mt}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={ingredientsText}
            onChange={(e) => setIngredientsText(e.target.value)}
            placeholder="Key ingredients, comma-separated (e.g., Paneer, Onions)"
            className="sm:col-span-4 rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
          />
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-sm font-medium text-white transition hover:bg-forest-hover cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Suggest
          </button>
        </form>
      )}

      <div className="divide-y divide-hairline">
        {sortedSuggestions.map((sug) => {
          const hasUpvoted = Boolean(
            currentUser && sug.upvoters.includes(currentUser.fullName),
          );
          const evalRes = evaluateIngredients(
            sug.ingredients,
            hostelData.inventory,
            hostelData.buyList,
          );

          let statusBadge = (
            <span className="inline-flex items-center rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#DC2626] dark:text-[#EF4444]">
              Not Procurable
            </span>
          );
          if (sug.approved && evalRes.isFeasible) {
            statusBadge = (
              <span className="inline-flex items-center rounded-full border border-forest/30 bg-forest/15 px-2.5 py-0.5 text-[11px] font-medium text-forest dark:text-[#4ADE80]">
                Approved
              </span>
            );
          } else if (evalRes.isFeasible) {
            statusBadge = (
              <span className="inline-flex items-center rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                Feasible
              </span>
            );
          }

          return (
            <div
              key={sug.id}
              className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-ink-primary">
                    {sug.dishName}
                  </span>
                  {statusBadge}
                </div>
                <p className="mt-1 text-xs text-ink-secondary">
                  {sug.mealType} · Key Ingredients:{" "}
                  <span className="text-ink-primary">
                    {sug.ingredients.join(", ")}
                  </span>
                </p>
              </div>
              <button
                type="button"
                disabled={isReadOnlyGuest}
                onClick={() => toggleUpvote(sug.id)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-1.5 font-mono text-xs font-medium tabular-nums transition ${
                  isReadOnlyGuest
                    ? "border-hairline bg-surface-subtle text-ink-secondary/50 cursor-not-allowed"
                    : hasUpvoted
                      ? "border-forest bg-forest text-white cursor-pointer"
                      : "border-hairline bg-surface text-ink-primary hover:border-forest cursor-pointer"
                }`}
              >
                <ArrowBigUp
                  className="h-4 w-4"
                  fill={hasUpvoted ? "currentColor" : "none"}
                />
                {sug.upvoters.length}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
