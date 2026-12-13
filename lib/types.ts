export type DayName =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

export type MealType = "Breakfast" | "Lunch" | "Snacks" | "Dinner";

export type CostTier = "Low" | "Medium" | "High";

export type RoleView = "student" | "admin";

export type AdminTab = "headcount" | "inventory" | "feedback" | "balancer";

export interface Meal {
  id: string;
  day: DayName;
  mealType: MealType;
  time: string;
  cutoff: string;
  items: string[];
  /** Realistic per-serving calorie range estimate, e.g. "~480–540 kcal" */
  kcal: string;
  /** Baseline estimated protein (g) per serving */
  protein: number;
  /** Baseline estimated carbs (g) per serving */
  carbs: number;
  /** Baseline estimated fat (g) per serving */
  fat: number;
  costTier: CostTier;
}

export interface SwapItem {
  id: string;
  title: string;
  mealType: MealType;
  costTier: CostTier;
  items: string[];
  kcal: string;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: string[];
}

export interface Suggestion {
  id: string;
  dishName: string;
  mealType: MealType;
  costTier: CostTier;
  ingredients: string[];
  upvoters: string[];
  approved: boolean;
}

export interface FeedbackEntry {
  id: string;
  mealId: string;
  student: string;
  rating: number;
  comment: string;
}

export interface MessState {
  role: RoleView;
  adminTab: AdminTab;
  currentStudent: string;
  selectedDay: DayName;
  adminDay: DayName;
  menu: Meal[];
  inventory: string[];
  buyList: string[];
  /** Map of mealId -> array of student names who opted out (skipping) */
  skips: Record<string, string[]>;
  feedback: FeedbackEntry[];
  suggestions: Suggestion[];
  draftRatings: Record<string, number>;
}

export type IngredientStatus = "in-stock" | "buy-list" | "missing";

export interface IngredientDetail {
  name: string;
  status: IngredientStatus;
}

export interface IngredientEvaluation {
  isFeasible: boolean;
  details: IngredientDetail[];
  missing: string[];
}

export interface MealRatingStats {
  avg: number | null;
  count: number;
}

export interface MealHeadcount {
  eating: number;
  skipping: number;
  pct: number;
  skippedStudents: string[];
}

export interface BalancerRecommendation {
  meal: Meal;
  stats: MealRatingStats;
  lowRating: boolean;
  lowProtein: boolean;
  reasons: string[];
  suggestionCandidate: {
    suggestion: Suggestion;
    evaluation: IngredientEvaluation;
  } | null;
  catalogCandidate: {
    swap: SwapItem;
    evaluation: IngredientEvaluation;
    proteinGain: number;
  } | null;
}
