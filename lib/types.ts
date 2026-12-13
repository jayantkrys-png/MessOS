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

export type UserRole =
  | "platform_owner"
  | "hostel_super_admin"
  | "mess_admin"
  | "student"
  | "guest";

export type AssignableRole = "hostel_super_admin" | "mess_admin" | "student";

export type UserStatus = "active" | "suspended";

export type AdminTab =
  | "live_ops"
  | "headcount"
  | "announcements"
  | "inventory"
  | "feedback"
  | "balancer"
  | "team";

export type PulseVerdict = "worth-going" | "skip-it";

export type KitchenPulseAlertStatus =
  | "execution-alert"
  | "great-batch"
  | "normal";

export type RsvpOverride = "auto" | "force_locked" | "force_open";

export interface Hostel {
  id: string;
  name: string;
  capacity: number;
  status?: "active" | "suspended";
  createdAt: string;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  rollNumber?: string;
  password: string;
  role: Exclude<UserRole, "guest">;
  hostelId: string | null;
  status: UserStatus;
  joinedViaCode: string;
  joinedAt: string;
}

export interface InviteCode {
  code: string;
  hostelId: string;
  targetRole: AssignableRole;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdBy: string;
  createdAt: string;
}

export interface MealScheduleConfigItem {
  mealType: MealType;
  /** 24h HH:MM format, e.g., "08:00", "12:30", "17:00", "20:00" */
  startTime: string;
  /** Minutes before startTime when Meal Status locks */
  cutoffMinutesBefore: number;
  /** Optional explicit 24h HH:MM cutoff override set directly by Admin */
  cutoffTimeOverride?: string;
  manualOverride: RsvpOverride;
}

export type MealScheduleConfig = Record<MealType, MealScheduleConfigItem>;

export interface MealRsvpStatus {
  isLocked: boolean;
  isToday: boolean;
  cutoffTimeLabel: string;
  cutoffTime24h: string;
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
  userId?: string;
  student: string;
  /** Required 1-5 star rating for today's live meal execution */
  rating: number;
  verdict: PulseVerdict;
  tags: string[];
  comment: string;
  createdAtLabel: string;
}

export interface HostelData {
  menu: Meal[];
  inventory: string[];
  buyList: string[];
  /** Map of mealId -> array of student display names/labels who opted out */
  skips: Record<string, string[]>;
  feedback: FeedbackEntry[];
  liveReviews: LiveReview[];
  suggestions: Suggestion[];
  announcements: Announcement[];
  mealScheduleConfig: MealScheduleConfig;
  draftRatings: Record<string, number>;
}

export type AuthSession =
  | {
      mode: "authenticated";
      userId: string;
      inspectingHostelId?: string;
      inspectingView?: "student" | "admin";
    }
  | {
      mode: "guest";
      hostelId: string;
    }
  | null;

export interface MessState {
  session: AuthSession;
  hostels: Hostel[];
  users: UserAccount[];
  inviteCodes: InviteCode[];
  hostelDataById: Record<string, HostelData>;
  adminTab: AdminTab;
  selectedDay: DayName;
  adminDay: DayName;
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
