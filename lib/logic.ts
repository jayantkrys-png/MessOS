import { DAYS, HOSTEL_BASE_STRENGTH, SWAP_CATALOG } from "@/data/seed";
import type {
  Announcement,
  AssignableRole,
  BalancerRecommendation,
  CostTier,
  DayName,
  FeedbackEntry,
  Hostel,
  IngredientEvaluation,
  IngredientStatus,
  KitchenPulseAlertStatus,
  LifetimeRatingStats,
  LiveReview,
  Meal,
  MealHeadcount,
  MealRsvpStatus,
  MealScheduleConfig,
  MealType,
  StockItem,
  Suggestion,
  TodayPulseStats,
  UserRole,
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

export function getCurrentMealId(
  menu: Meal[],
  day: DayName,
  mealType: MealType,
): string {
  return (
    menu.find((m) => m.day === day && m.mealType === mealType)?.id ??
    menu[0]?.id ??
    "mon-b"
  );
}

/**
 * Parses "HH:MM" (24h) into minutes since midnight.
 */
export function parseTimeToMinutes(hhmm: string): number {
  const [hRaw, mRaw] = String(hhmm || "08:00").split(":");
  const h = Number.parseInt(hRaw, 10);
  const m = Number.parseInt(mRaw, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 8 * 60;
  return Math.max(0, Math.min(23, h)) * 60 + Math.max(0, Math.min(59, m));
}

export function formatMinutesTo12h(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${period}`;
}

export function formatMinutesTo24h(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(h24).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function to12hParts(hhmm24: string): {
  timeText: string;
  period: "AM" | "PM";
} {
  const total = parseTimeToMinutes(hhmm24);
  const h24 = Math.floor(total / 60);
  const mins = total % 60;
  const period: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    timeText: `${h12}:${String(mins).padStart(2, "0")}`,
    period,
  };
}

export function parse12hTimeInput(
  rawText: string,
  fallbackPeriod: "AM" | "PM",
):
  | { ok: true; hhmm24: string; period: "AM" | "PM"; label12h: string }
  | { ok: false; error: string } {
  const cleaned = rawText.trim();
  const match = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i.exec(cleaned);
  if (!match) {
    return {
      ok: false,
      error: "Enter a valid 12-hour time like 6:30 or 11:45.",
    };
  }

  const hour12 = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (hour12 < 1 || hour12 > 12 || minute < 0 || minute > 59) {
    return {
      ok: false,
      error: "Hours must be 1–12 and minutes must be 00–59.",
    };
  }

  const period: "AM" | "PM" = match[3]
    ? (match[3].toUpperCase() as "AM" | "PM")
    : fallbackPeriod;

  let hour24 = hour12 % 12;
  if (period === "PM") {
    hour24 += 12;
  }

  const hhmm24 = `${String(hour24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const label12h = `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
  return { ok: true, hhmm24, period, label12h };
}

export function formatCountdown(minutesRemaining: number): string {
  if (minutesRemaining <= 1) return "< 1m";
  const hrs = Math.floor(minutesRemaining / 60);
  const mins = minutesRemaining % 60;
  if (hrs <= 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Computes dynamic Meal Status lock state & live countdown for a meal.
 * Future days remain open until their cutoff approaches; today respects
 * Admin custom cutoff time, manualOverride, and clock.
 */
export function getMealRsvpStatus(
  mealDay: DayName,
  mealType: MealType,
  todayName: DayName,
  scheduleConfig: MealScheduleConfig,
  nowMs: number | null,
): MealRsvpStatus {
  const cfg = scheduleConfig[mealType];
  const startMinutes = parseTimeToMinutes(cfg.startTime);
  const cutoffMinutes = cfg.cutoffTimeOverride
    ? parseTimeToMinutes(cfg.cutoffTimeOverride)
    : startMinutes - cfg.cutoffMinutesBefore;
  const cutoffTimeLabel = formatMinutesTo12h(cutoffMinutes);
  const cutoffTime24h = formatMinutesTo24h(cutoffMinutes);
  const isToday = mealDay === todayName;

  if (!isToday) {
    return {
      isLocked: false,
      isToday: false,
      cutoffTimeLabel,
      cutoffTime24h,
      timeRemaining: null,
      override: cfg.manualOverride,
      lockReason: "future-day",
    };
  }

  if (cfg.manualOverride === "force_locked") {
    return {
      isLocked: true,
      isToday: true,
      cutoffTimeLabel,
      cutoffTime24h,
      timeRemaining: null,
      override: "force_locked",
      lockReason: "admin-locked",
    };
  }

  if (cfg.manualOverride === "force_open") {
    return {
      isLocked: false,
      isToday: true,
      cutoffTimeLabel,
      cutoffTime24h,
      timeRemaining: null,
      override: "force_open",
      lockReason: "admin-open",
    };
  }

  if (nowMs === null) {
    return {
      isLocked: false,
      isToday: true,
      cutoffTimeLabel,
      cutoffTime24h,
      timeRemaining: null,
      override: "auto",
      lockReason: "open-timer",
    };
  }

  const now = new Date(nowMs);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const diffMinutes = cutoffMinutes - nowMinutes;

  if (diffMinutes <= 0) {
    return {
      isLocked: true,
      isToday: true,
      cutoffTimeLabel,
      cutoffTime24h,
      timeRemaining: null,
      override: "auto",
      lockReason: "auto-cutoff",
    };
  }

  return {
    isLocked: false,
    isToday: true,
    cutoffTimeLabel,
    cutoffTime24h,
    timeRemaining: formatCountdown(diffMinutes),
    override: "auto",
    lockReason: "open-timer",
  };
}

export function sortAnnouncementsForDisplay(
  announcements: Announcement[],
): Announcement[] {
  return [...announcements].sort((a, b) => {
    // Active announcements always appear before finished ones
    if (a.status !== b.status) {
      return a.status === "active" ? -1 : 1;
    }
    // Pinned items appear at the top within active/finished
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    return 0;
  });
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

/**
 * Today's Rating: calculated strictly from today's Live Meal Pulse reviews.
 */
export function getTodayPulseStats(
  mealId: string,
  liveReviews: LiveReview[],
): TodayPulseStats {
  const reviews = liveReviews.filter((r) => r.mealId === mealId);
  const count = reviews.length;
  if (count === 0) {
    return {
      avg: null,
      count: 0,
      worthGoingCount: 0,
      skipItCount: 0,
      worthGoingPct: 0,
      topTags: [],
    };
  }

  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  const worthGoingCount = reviews.filter(
    (r) => r.verdict === "worth-going",
  ).length;
  const skipItCount = count - worthGoingCount;

  const tagCounts = new Map<string, number>();
  for (const review of reviews) {
    for (const tag of review.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const topTags = [...tagCounts.entries()]
    .map(([tag, tagCount]) => ({ tag, count: tagCount }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  return {
    avg: sum / count,
    count,
    worthGoingCount,
    skipItCount,
    worthGoingPct: Math.round((worthGoingCount / count) * 100),
    topTags,
  };
}

/**
 * Lifetime Rating: folds today's live pulse ratings and any dish feedback
 * into the seeded historical weighted average:
 * (historicalSum + todaySum) / (historicalCount + todayCount)
 */
export function getMealLifetimeStats(
  meal: Meal,
  feedback: FeedbackEntry[],
  liveReviews: LiveReview[],
): LifetimeRatingStats {
  const historicalCount = meal.lifetimeRatingCount;
  const historicalSum =
    meal.lifetimeRating !== null ? meal.lifetimeRating * historicalCount : 0;

  const feedbackEntries = feedback.filter((f) => f.mealId === meal.id);
  const feedbackSum = feedbackEntries.reduce((acc, f) => acc + f.rating, 0);

  const todayEntries = liveReviews.filter((r) => r.mealId === meal.id);
  const todaySum = todayEntries.reduce((acc, r) => acc + r.rating, 0);

  const totalCount =
    historicalCount + feedbackEntries.length + todayEntries.length;
  if (totalCount === 0) {
    return { avg: null, count: 0 };
  }

  return {
    avg: (historicalSum + feedbackSum + todaySum) / totalCount,
    count: totalCount,
  };
}

/**
 * Evaluates execution divergence between Today's Rating and Lifetime Rating.
 */
export function getKitchenPulseAlert(
  lifetimeAvg: number | null,
  todayAvg: number | null,
): { status: KitchenPulseAlertStatus; delta: number | null } {
  if (lifetimeAvg === null || todayAvg === null) {
    return { status: "normal", delta: null };
  }
  const delta = todayAvg - lifetimeAvg;
  if (lifetimeAvg - todayAvg >= 1.0) {
    return { status: "execution-alert", delta };
  }
  if (todayAvg - lifetimeAvg >= 0.7) {
    return { status: "great-batch", delta };
  }
  return { status: "normal", delta };
}

export function getMealHeadcount(
  mealId: string,
  skips: Record<string, string[]>,
  hostelCapacity: number = HOSTEL_BASE_STRENGTH,
): MealHeadcount {
  const capacity = Math.max(1, hostelCapacity);
  const skippedStudents = skips[mealId] || [];
  const skipping = skippedStudents.length;
  const eating = Math.max(0, capacity - skipping);
  const pct = Math.round((eating / capacity) * 100);
  return { eating, skipping, pct, skippedStudents };
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "platform_owner":
      return "Platform Owner";
    case "hostel_super_admin":
      return "Hostel Super Admin";
    case "mess_admin":
      return "Mess Admin";
    case "student":
      return "Verified Student";
    case "guest":
      return "Guest (View-Only)";
  }
}

export function getCompactRoleLabel(role: UserRole): string {
  switch (role) {
    case "platform_owner":
      return "Platform Owner";
    case "hostel_super_admin":
      return "Super Admin";
    case "mess_admin":
      return "Mess Admin";
    case "student":
      return "Student";
    case "guest":
      return "Guest";
  }
}

export function formatUserRoleBadge(fullName: string, role: UserRole): string {
  return `${fullName} (${getCompactRoleLabel(role)})`;
}

export function formatJoinedTimestamp(date: Date = new Date()): string {
  return date
    .toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\b(am|pm)\b/gi, (m) => m.toUpperCase());
}

export function generateInviteCodeString(
  hostelName: string,
  targetRole: AssignableRole,
): string {
  const cleanPrefix =
    hostelName
      .replace(/[^a-zA-Z0-9\s]/g, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.slice(0, 4).toUpperCase())
      .join("") || "HST";
  const roleTag =
    targetRole === "hostel_super_admin"
      ? "SETUP"
      : targetRole === "mess_admin"
        ? "ADM"
        : "STU";
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${cleanPrefix}-${roleTag}-${rand}`;
}

/**
 * Matches active hostels by case-insensitive, whitespace-trimmed name.
 * Never matches or exposes suspended hostels.
 */
export function matchActiveHostels(
  query: string,
  hostels: Hostel[],
): { exactMatch: Hostel | null; matches: Hostel[] } {
  const q = norm(query);
  const activeHostels = hostels.filter(
    (h) => (h.status ?? "active") === "active",
  );
  if (!q) {
    return { exactMatch: null, matches: [] };
  }
  const exactMatch = activeHostels.find((h) => norm(h.name) === q) ?? null;
  const matches = activeHostels.filter((h) => norm(h.name).includes(q));
  return { exactMatch, matches };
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

/**
 * Smart Menu Balancer is driven strictly by Lifetime Rating (<= 2.8★) or
 * low protein (< 16g), never by a single day's Today's Rating.
 */
export function getFlaggedMealsAndRecommendations(
  menu: Meal[],
  feedback: FeedbackEntry[],
  liveReviews: LiveReview[],
  suggestions: Suggestion[],
  inventory: string[],
  buyList: string[],
): BalancerRecommendation[] {
  const flagged = menu
    .map((meal) => {
      const stats = getMealLifetimeStats(meal, feedback, liveReviews);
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
      reasons.push(`Low lifetime rating (${stats.avg.toFixed(1)}★)`);
    }
    if (lowProtein) {
      reasons.push(`Low protein (~${meal.protein}g)`);
    }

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

export function hasNonVegItems(meal: Meal | null | undefined): boolean {
  return Boolean(meal?.nonVegItems && meal.nonVegItems.length > 0);
}

export type StockLevelStatus =
  | "in-stock"
  | "low-stock"
  | "critical"
  | "out-of-stock";

export function getStockItemStatus(item: StockItem): StockLevelStatus {
  if (item.quantity <= 0) return "out-of-stock";
  const ratio = item.maxCapacity > 0 ? item.quantity / item.maxCapacity : 1;
  if (ratio <= 0.2) return "critical";
  if (ratio <= 0.4) return "low-stock";
  return "in-stock";
}

export function formatCurrentTime12h(date: Date = new Date()): string {
  return date
    .toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\b(am|pm)\b/gi, (m) => m.toUpperCase());
}

export function getShortHostelLabel(name: string): string {
  const parts = name.split("—");
  return (parts.length > 1 ? parts[parts.length - 1] : name).trim();
}

export function getFeasibleTopSuggestions(
  suggestions: Suggestion[],
  inventory: string[],
  buyList: string[],
): { suggestion: Suggestion; evaluation: IngredientEvaluation }[] {
  return suggestions
    .map((suggestion) => ({
      suggestion,
      evaluation: evaluateIngredients(
        suggestion.ingredients,
        inventory,
        buyList,
      ),
    }))
    .filter((entry) => entry.evaluation.isFeasible)
    .sort((a, b) => b.suggestion.upvoters.length - a.suggestion.upvoters.length);
}
