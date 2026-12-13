"use client";

import { useState } from "react";
import { ArrowBigUp, Plus } from "lucide-react";
import { MEAL_TYPES } from "@/data/seed";
import { evaluateIngredients } from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { MealType } from "@/lib/types";

export function SuggestionsBoard() {
  const { state, addSuggestion, toggleUpvote } = useMessStore();
  const [dishName, setDishName] = useState("");
  const [mealType, setMealType] = useState<MealType>("Breakfast");
  const [ingredientsText, setIngredientsText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ingredients = ingredientsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!dishName.trim() || ingredients.length === 0) return;

    addSuggestion(dishName, mealType, ingredients);
    setDishName("");
    setIngredientsText("");
  };

  const sortedSuggestions = [...state.suggestions].sort(
    (a, b) => b.upvoters.length - a.upvoters.length,
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
      <div className="mb-4 border-b border-slate-200 pb-3">
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          Student Dish Suggestions
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Suggest new dishes with key ingredients or upvote existing requests.
          All requests are automatically checked against live mess inventory.
        </p>
      </div>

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
          className="sm:col-span-4 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
        />
        <select
          value={mealType}
          onChange={(e) => setMealType(e.target.value as MealType)}
          aria-label="Suggestion Meal Type"
          className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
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
          className="sm:col-span-4 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
        />
        <button
          type="submit"
          className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Suggest
        </button>
      </form>

      <div className="space-y-2.5">
        {sortedSuggestions.map((sug) => {
          const hasUpvoted = sug.upvoters.includes(state.currentStudent);
          const evalRes = evaluateIngredients(
            sug.ingredients,
            state.inventory,
            state.buyList,
          );

          let statusBadge = (
            <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
              Not Procurable
            </span>
          );
          if (sug.approved && evalRes.isFeasible) {
            statusBadge = (
              <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                Approved
              </span>
            );
          } else if (evalRes.isFeasible) {
            statusBadge = (
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                Feasible
              </span>
            );
          }

          return (
            <div
              key={sug.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {sug.dishName}
                  </span>
                  {statusBadge}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {sug.mealType} • Key Ingredients:{" "}
                  <span className="text-slate-700">
                    {sug.ingredients.join(", ")}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleUpvote(sug.id)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  hasUpvoted
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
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
