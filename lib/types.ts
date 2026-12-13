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

export type AdminTab =
  | "headcount"
  | "inventory"
  | "feedback"
  | "balancer"
  | "announcements";

export type PulseVerdict = "worth-going" | "skip-it";

export type KitchenPulseAlertStatus =
  | "execution-alert"
  | "great-batch"
  | "normal";

export type RsvpOverride = "auto" | "force_locked" | "force_open";

export interface MealScheduleConfigItem {
  mealType: MealType;
  /** 24h HH:MM format, e.g., "08:00", "12:30", "17:00", "20:00" */
  startTime: string;
  /** Minutes before startTime when Opt-Out RSVP locks */
  cutoffMinutesBefore: number;
  manualOverride: RsvpOverride;
}

export type MealScheduleConfig = Record<MealType, MealScheduleConfigItem>;

export interface MealRsvpStatus {
  isLocked: boolean;
  isToday: boolean;
  cutoffTimeLabel: string;
  timeRemaining: string | null;
  override: RsvpOverride;
  lockReason:
    | "auto-cutoff"
    | "admin-locked"
    | "admin-open"
    | "open-timer"
    | "future-day";
}

export type AnnouncementCategory = "surplus" | "timing" | "menu" | "general";

export type AnnouncementStatus = "active" | "finished";

export interface Announcement {
  id: string;
  category: AnnouncementCategory;
  title: string;
  message: string;
  createdAt: string;
  effectiveFor?: string;
  portionsLeft?: string;
  status: AnnouncementStatus;
  pinned: boolean;
}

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
  /** Seeded historical average rating (overall dish preference) */
  lifetimeRating: number | null;
  /** Seeded historical vote count */
  lifetimeRatingCount: number;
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

export interface LiveReview {
  id: string;
  mealId: string;
  student: string;
  /** Required 1-5 star rating for today's live meal execution */
  rating: number;
  verdict: PulseVerdict;
  tags: string[];
  comment: string;
  createdAtLabel: string;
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
  liveReviews: LiveReview[];
  suggestions: Suggestion[];
  draftRatings: Record<string, number>;
  mealScheduleConfig: MealScheduleConfig;
  announcements: Announcement[];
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

export interface LifetimeRatingStats {
  avg: number | null;
  count: number;
}

export interface TodayPulseStats {
  avg: number | null;
  count: number;
  worthGoingCount: number;
  skipItCount: number;
  worthGoingPct: number;
  topTags: { tag: string; count: number }[];
}

export interface MealHeadcount {
  eating: number;
  skipping: number;
  pct: number;
  skippedStudents: string[];
}

export interface BalancerRecommendation {
  meal: Meal;
  stats: LifetimeRatingStats;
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
