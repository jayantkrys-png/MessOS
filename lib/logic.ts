import { DAYS, HOSTEL_BASE_STRENGTH, SWAP_CATALOG } from "@/data/seed";
import type {
  BalancerRecommendation,
  CostTier,
  DayName,
  FeedbackEntry,
  IngredientEvaluation,
  IngredientStatus,
  Meal,
  MealHeadcount,
  MealRatingStats,
  MealType,
  Suggestion,
} from "@/lib/types";

const COST_RANK: Record<CostTier, number> = {
  Low: 1,
  Medium: 2,
  High: 3,
};

export function norm(str: string | null | undefined): string {
  return String(str ?? "").trim().toLowerCase();
}

export function getTodayName(): DayName {
  const idx = new Date().getDay(); // 0=Sun..6=Sat
  return DAYS[idx === 0 ? 6 : idx - 1];
}

export function getCurrentMealType(): MealType {
  const hr = new Date().getHours();
  if (hr < 10) return "Breakfast";
  if (hr < 15) return "Lunch";
  if (hr < 19) return "Snacks";
  return "Dinner";
}

/**
 * Formats a baseline gram estimate into a realistic per-serving range
 * per the Macro Transparency rule (e.g., 17g -> "~15–19g").
 */
export function formatMacroRange(grams: number): string {
  const delta = Math.max(1, Math.round(grams * 0.1));
  const low = Math.max(1, grams - delta);
  const high = grams + delta;
  return `~${low}–${high}g`;
}

export function getIngredientStatus(
  name: string,
  inventory: string[],
  buyList: string[],
): IngredientStatus {
  const target = norm(name);
  if (inventory.some((item) => norm(item) === target)) return "in-stock";
  if (buyList.some((item) => norm(item) === target)) return "buy-list";
  return "missing";
}

export function evaluateIngredients(
  ingredients: string[],
  inventory: string[],
  buyList: string[],
): IngredientEvaluation {
  const list = Array.isArray(ingredients) ? ingredients : [];
  const details = list.map((name) => ({
    name,
    status: getIngredientStatus(name, inventory, buyList),
  }));
  const missing = details
    .filter((d) => d.status === "missing")
    .map((d) => d.name);
  return {
    isFeasible: list.length > 0 && missing.length === 0,
    details,
    missing,
  };
}

export function getMealRatingStats(
  mealId: string,
  feedback: FeedbackEntry[],
): MealRatingStats {
  const entries = feedback.filter((f) => f.mealId === mealId);
  if (entries.length === 0) return { avg: null, count: 0 };
  const sum = entries.reduce((acc, f) => acc + f.rating, 0);
  return { avg: sum / entries.length, count: entries.length };
}

export function getMealHeadcount(
  mealId: string,
  skips: Record<string, string[]>,
): MealHeadcount {
  const skippedStudents = skips[mealId] || [];
  const skipping = skippedStudents.length;
  const eating = Math.max(0, HOSTEL_BASE_STRENGTH - skipping);
  const pct = Math.round((eating / HOSTEL_BASE_STRENGTH) * 100);
  return { eating, skipping, pct, skippedStudents };
}

export function inferCostTier(dishName: string): CostTier {
  const d = norm(dishName);
  if (
    d.includes("paneer") ||
    d.includes("chicken") ||
    d.includes("salmon") ||
    d.includes("avocado") ||
    d.includes("biryani")
  ) {
    return "High";
  }
  if (
    d.includes("egg") ||
    d.includes("mushroom") ||
    d.includes("cheese") ||
    d.includes("rajma") ||
    d.includes("dosa")
  ) {
    return "Medium";
  }
  return "Low";
}

/**
 * Cost-Neutral Swaps rule: recommendation cost tier must match or stay below
 * the flagged dish's cost tier (Low <= Medium <= High).
 */
export function isCostNeutralOrLower(
  candidateTier: CostTier,
  targetTier: CostTier,
): boolean {
  return COST_RANK[candidateTier] <= COST_RANK[targetTier];
}

export function getFlaggedMealsAndRecommendations(
  menu: Meal[],
  feedback: FeedbackEntry[],
  suggestions: Suggestion[],
  inventory: string[],
  buyList: string[],
): BalancerRecommendation[] {
  const flagged = menu
    .map((meal) => {
      const stats = getMealRatingStats(meal.id, feedback);
      const lowRating = stats.avg !== null && stats.avg <= 2.8;
      const lowProtein = meal.protein < 16;
      return { meal, stats, lowRating, lowProtein };
    })
    .filter((x) => x.lowRating || x.lowProtein)
    .sort((a, b) => {
      const sa = (a.lowRating ? 2 : 0) + (a.lowProtein ? 1 : 0);
      const sb = (b.lowRating ? 2 : 0) + (b.lowProtein ? 1 : 0);
      return sb - sa || a.meal.protein - b.meal.protein;
    });

  const sortedSuggestions = [...suggestions].sort(
    (a, b) => b.upvoters.length - a.upvoters.length,
  );

  return flagged.map(({ meal, stats, lowRating, lowProtein }) => {
    const reasons: string[] = [];
    if (lowRating && stats.avg !== null) {
      reasons.push(`Low rating (${stats.avg.toFixed(1)}★)`);
    }
    if (lowProtein) {
      reasons.push(`Low protein (~${meal.protein}g)`);
    }

    // 1. Check feasible student suggestions in same mealType & costTier <= meal.costTier
    const matchedSug = sortedSuggestions.find((s) => {
      if (s.mealType !== meal.mealType) return false;
      if (!isCostNeutralOrLower(s.costTier, meal.costTier)) return false;
      return evaluateIngredients(s.ingredients, inventory, buyList).isFeasible;
    });

    const suggestionCandidate = matchedSug
      ? {
          suggestion: matchedSug,
          evaluation: evaluateIngredients(
            matchedSug.ingredients,
            inventory,
            buyList,
          ),
        }
      : null;

    // 2. Check feasible SWAP_CATALOG entries in same mealType & costTier <= meal.costTier with higher protein
    const matchedSwaps = SWAP_CATALOG.filter((c) => {
      if (c.mealType !== meal.mealType) return false;
      if (!isCostNeutralOrLower(c.costTier, meal.costTier)) return false;
      if (c.protein <= meal.protein) return false;
      return evaluateIngredients(c.ingredients, inventory, buyList).isFeasible;
    }).sort((a, b) => b.protein - a.protein);

    const bestSwap = matchedSwaps[0];
    const catalogCandidate = bestSwap
      ? {
          swap: bestSwap,
          evaluation: evaluateIngredients(
            bestSwap.ingredients,
            inventory,
            buyList,
          ),
          proteinGain: bestSwap.protein - meal.protein,
        }
      : null;

    return {
      meal,
      stats,
      lowRating,
      lowProtein,
      reasons,
      suggestionCandidate,
      catalogCandidate,
    };
  });
}
