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
  | "today"
  | "menu_timings"
  | "stock_requests"
  | "announcements"
  | "staff_codes"
  | "past_records";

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
  allowNewSignups?: boolean;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  rollNumber?: string;
  password: string;
  role: Exclude<UserRole, "guest">;
  staffTitle?: string;
  hostelId: string | null;
  status: UserStatus;
  reviewsMuted?: boolean;
  lastActiveAt?: string;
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
  mealType?: MealType;
  pickupFrom?: string;
  pickupUntil?: string;
  effectiveFor?: string;
  portionsLeft?: string;
  seenByCount?: number;
  seenByTotal?: number;
  endReason?: "claimed" | "expired";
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
  /** Optional non-vegetarian items shown when user switches to Non-Veg */
  nonVegItems?: string[];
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

export type StockCategory = "Dairy" | "Grains" | "Produce" | "Spices & Oils";

export interface StockItem {
  id: string;
  name: string;
  category: StockCategory;
  quantity: number;
  unit: string;
  maxCapacity: number;
  lastUpdated12h?: string;
  updatedBy?: string;
}

export interface MealWasteStat {
  mealType: "Breakfast" | "Lunch" | "Dinner";
  extraPortions: number;
  wastedPortions: number;
}

export interface DailyHeadcountPoint {
  day: DayName;
  eating: number;
  skipped: number;
  total: number;
  surplusLeftServings?: number;
  surplusSavedServings?: number;
  wastedServings?: number;
  avgRating?: number;
}

export type ChangeHistoryCategory =
  | "Cutoffs"
  | "Stock"
  | "Access"
  | "Surplus"
  | "Menu";

export interface ChangeHistoryEntry {
  id: string;
  time12h: string;
  doneBy: string;
  category: ChangeHistoryCategory;
  details: string;
}

export interface HostelData {
  menu: Meal[];
  inventory: string[];
  buyList: string[];
  stockItems: StockItem[];
  /** Map of mealId -> array of student display names/labels who opted out */
  skips: Record<string, string[]>;
  feedback: FeedbackEntry[];
  liveReviews: LiveReview[];
  suggestions: Suggestion[];
  announcements: Announcement[];
  mealScheduleConfig: MealScheduleConfig;
  draftRatings: Record<string, number>;
  wasteByMeal: MealWasteStat[];
  weeklyExtraSavedServings: number;
  headcountHistory: DailyHeadcountPoint[];
  changeHistory: ChangeHistoryEntry[];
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
  authModalInitialTab?: "login" | "signup" | "guest" | null;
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
