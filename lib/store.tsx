"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  INITIAL_CHANGE_HISTORY,
  INITIAL_HOSTELS,
  INITIAL_INVENTORY,
  INITIAL_INVITE_CODES,
  INITIAL_MENU_DATA,
  INITIAL_USERS,
  INITIAL_WASTE_BY_MEAL,
  SWAP_CATALOG,
  buildHostelAData,
  buildHostelBData,
  buildHostelCData,
  buildInitialHeadcountHistory,
  buildStockItemsFromInventory,
  createStarterHostelData,
} from "@/data/seed";
import {
  formatCurrentTime12h,
  formatJoinedTimestamp,
  formatMinutesTo12h,
  formatUserRoleBadge,
  generateInviteCodeString,
  getCurrentMealType,
  getMealRsvpStatus,
  getTodayName,
  inferCostTier,
  norm,
  parseTimeToMinutes,
} from "@/lib/logic";
import type {
  AdminTab,
  AnnouncementCategory,
  AssignableRole,
  ChangeHistoryCategory,
  ChangeHistoryEntry,
  DayName,
  Hostel,
  HostelData,
  MealScheduleConfigItem,
  MealType,
  MessState,
  PulseVerdict,
  StockCategory,
  UserAccount,
  UserRole,
} from "@/lib/types";

const STORAGE_KEY = "messos_next_app_v5";

function clone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

function migrateAdminTab(tab: string | undefined): AdminTab {
  switch (tab) {
    case "today":
    case "menu_timings":
    case "stock_requests":
    case "announcements":
    case "staff_codes":
    case "past_records":
      return tab;
    case "headcount":
      return "menu_timings";
    case "inventory":
    case "feedback":
    case "balancer":
      return "stock_requests";
    case "team":
      return "staff_codes";
    default:
      return "today";
  }
}

function normalizeHostelData(
  data: Partial<HostelData>,
  capacity: number,
): HostelData {
  const inventory = Array.isArray(data.inventory)
    ? data.inventory
    : [...INITIAL_INVENTORY];
  const stockItems =
    Array.isArray(data.stockItems) && data.stockItems.length > 0
      ? data.stockItems
      : buildStockItemsFromInventory(inventory);
  const defaultHistory = buildInitialHeadcountHistory(capacity);
  const rawHistory =
    Array.isArray(data.headcountHistory) && data.headcountHistory.length > 0
      ? data.headcountHistory
      : defaultHistory;
  const normalizedHistory = rawHistory.map((pt, idx) => ({
    ...defaultHistory[idx],
    ...pt,
    surplusLeftServings:
      pt.surplusLeftServings ?? defaultHistory[idx]?.surplusLeftServings ?? 45,
    surplusSavedServings:
      pt.surplusSavedServings ?? defaultHistory[idx]?.surplusSavedServings ?? 40,
    wastedServings:
      pt.wastedServings ?? defaultHistory[idx]?.wastedServings ?? 5,
    avgRating: pt.avgRating ?? defaultHistory[idx]?.avgRating ?? 4.1,
  }));

  return {
    menu: Array.isArray(data.menu) ? data.menu : clone(INITIAL_MENU_DATA),
    inventory: stockItems.filter((s) => s.quantity > 0).map((s) => s.name),
    buyList: Array.isArray(data.buyList) ? data.buyList : [],
    stockItems: stockItems.map((s) => ({
      ...s,
      lastUpdated12h: s.lastUpdated12h ?? "10:40 AM",
      updatedBy: s.updatedBy ?? "Mess Admin",
    })),
    skips: data.skips ?? {},
    feedback: Array.isArray(data.feedback) ? data.feedback : [],
    liveReviews: Array.isArray(data.liveReviews) ? data.liveReviews : [],
    suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
    announcements: Array.isArray(data.announcements) ? data.announcements : [],
    mealScheduleConfig: data.mealScheduleConfig!,
    draftRatings: data.draftRatings ?? {},
    wasteByMeal:
      Array.isArray(data.wasteByMeal) && data.wasteByMeal.length > 0
        ? data.wasteByMeal
        : clone(INITIAL_WASTE_BY_MEAL),
    weeklyExtraSavedServings:
      typeof data.weeklyExtraSavedServings === "number"
        ? data.weeklyExtraSavedServings
        : 320,
    headcountHistory: normalizedHistory,
    changeHistory: Array.isArray(data.changeHistory)
      ? data.changeHistory
      : clone(INITIAL_CHANGE_HISTORY),
  };
}

function prependChangeLog(
  data: HostelData,
  doneBy: string,
  category: ChangeHistoryCategory,
  details: string,
): ChangeHistoryEntry[] {
  const entry: ChangeHistoryEntry = {
    id: `chg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    time12h: formatCurrentTime12h(),
    doneBy,
    category,
    details,
  };
  return [entry, ...(data.changeHistory ?? [])].slice(0, 60);
}

function createDefaultState(day: DayName = "Monday"): MessState {
  return {
    session: null,
    hostels: clone(INITIAL_HOSTELS),
    users: clone(INITIAL_USERS),
    inviteCodes: clone(INITIAL_INVITE_CODES),
    hostelDataById: {
      "hostel-a": buildHostelAData(day),
      "hostel-b": buildHostelBData(day),
      "hostel-c": buildHostelCData(day),
    },
    adminTab: "today",
    selectedDay: day,
    adminDay: day,
    authModalInitialTab: null,
  };
}

const SERVER_SNAPSHOT: MessState = createDefaultState("Monday");
let clientSnapshot: MessState | null = null;
const listeners = new Set<() => void>();

function loadClientSnapshot(): MessState {
  if (clientSnapshot) return clientSnapshot;
  const today = getTodayName();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MessState;
      if (
        parsed &&
        Array.isArray(parsed.hostels) &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.inviteCodes) &&
        parsed.hostelDataById
      ) {
        const sanitizedUsers = parsed.users.filter(
          (u) => u.id !== "usr-owner-jayant" && u.id !== "usr-owner",
        );
        const sanitizedSession =
          parsed.session?.mode === "authenticated" &&
          parsed.session.userId === "usr-owner"
            ? null
            : parsed.session;
        const normalizedHostelDataById: Record<string, HostelData> = {};
        for (const [hid, rawData] of Object.entries(parsed.hostelDataById)) {
          const cap =
            parsed.hostels.find((h) => h.id === hid)?.capacity ?? 120;
          normalizedHostelDataById[hid] = normalizeHostelData(rawData, cap);
        }
        const migrated: MessState = {
          ...parsed,
          session: sanitizedSession,
          users: sanitizedUsers,
          hostelDataById: normalizedHostelDataById,
          adminTab: migrateAdminTab(parsed.adminTab as string),
        };
        clientSnapshot = migrated;
        return clientSnapshot;
      }
    }
  } catch {
    // Fall back to in-memory snapshot when localStorage is unavailable
  }
  clientSnapshot = createDefaultState(today);
  return clientSnapshot;
}

function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): MessState {
  return loadClientSnapshot();
}

function getServerSnapshot(): MessState {
  return SERVER_SNAPSHOT;
}

function setStoreState(updater: (prev: MessState) => MessState): void {
  const prev = loadClientSnapshot();
  const next = updater(prev);
  if (next === prev) return;
  clientSnapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / sandbox restrictions
  }
  listeners.forEach((listener) => listener());
}

// External 30s clock store for live countdown timers without effect setState
let clockMs: number | null = null;
const clockListeners = new Set<() => void>();
let clockInterval: ReturnType<typeof setInterval> | null = null;

function subscribeClock(listener: () => void): () => void {
  clockListeners.add(listener);
  if (clockInterval === null && typeof window !== "undefined") {
    clockMs = Date.now();
    clockInterval = setInterval(() => {
      clockMs = Date.now();
      clockListeners.forEach((l) => l());
    }, 30_000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockInterval !== null) {
      clearInterval(clockInterval);
      clockInterval = null;
    }
  };
}

function getClockSnapshot(): number | null {
  if (clockMs === null && typeof window !== "undefined") {
    clockMs = Date.now();
  }
  return clockMs;
}

function getServerClockSnapshot(): number | null {
  return null;
}

const noopSubscribe = () => () => {};

interface LiveReviewInput {
  rating: number;
  verdict: PulseVerdict;
  tags: string[];
  comment: string;
}

interface NewAnnouncementInput {
  category: AnnouncementCategory;
  title: string;
  message: string;
  mealType?: MealType;
  pickupFrom?: string;
  pickupUntil?: string;
  effectiveFor?: string;
  portionsLeft?: string;
  pinned: boolean;
}

interface SignUpInput {
  fullName: string;
  email: string;
  rollNumber?: string;
  password: string;
  code: string;
}

type ActionResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

interface MessContextValue {
  state: MessState;
  hydrated: boolean;
  todayName: DayName;
  currentMealType: MealType;
  nowMs: number | null;
  toastMessage: string | null;
  dismissToast: () => void;

  // Derived active auth & multi-hostel context
  currentUser: UserAccount | null;
  activeHostel: Hostel | null;
  hostelData: HostelData;
  effectiveRole: UserRole | null;
  isReadOnlyGuest: boolean;
  isInspecting: boolean;
  inspectingView: "student" | "admin" | null;
  isSuspendedSession: boolean;

  // Auth & Navigation
  loginWithPassword: (email: string, password: string) => Promise<ActionResult>;
  launchDemoProfile: (userId: string) => ActionResult;
  signUpWithInviteCode: (input: SignUpInput) => ActionResult;
  enterGuestMode: (hostelId: string) => void;
  logout: (initialAuthTab?: "login" | "signup" | "guest") => void;
  clearAuthModalInitialTab: () => void;
  setAdminTab: (tab: AdminTab) => void;
  setSelectedDay: (day: DayName) => void;
  setAdminDay: (day: DayName) => void;

  // Student & Meal Operations
  toggleRsvp: (mealId: string) => void;
  pickStar: (mealId: string, star: number) => void;
  submitFeedback: (mealId: string, comment: string) => boolean;
  submitLiveReview: (mealId: string, input: LiveReviewInput) => boolean;
  addSuggestion: (
    dishName: string,
    mealType: MealType,
    ingredients: string[],
  ) => void;
  toggleUpvote: (sugId: string) => void;

  // Hostel Admin & Super Admin Operations
  updateMealScheduleConfig: (
    mealType: MealType,
    patch: Partial<Omit<MealScheduleConfigItem, "mealType">>,
  ) => void;
  updateMealMenu: (
    mealId: string,
    patch: {
      items: string[];
      nonVegItems?: string[];
      time: string;
      kcal: string;
    },
  ) => void;
  notifyKitchen: (summary?: string) => void;
  addAnnouncement: (input: NewAnnouncementInput) => boolean;
  toggleAnnouncementStatus: (id: string) => void;
  endAnnouncement: (id: string, reason: "claimed" | "expired") => void;
  togglePinAnnouncement: (id: string) => void;
  deleteAnnouncement: (id: string) => void;
  toggleApproveSuggestion: (sugId: string) => void;
  adjustStockItem: (itemId: string, delta: number) => void;
  restockItem: (itemId: string) => void;
  addStockItem: (input: {
    name: string;
    category: StockCategory;
    quantity: number;
    unit: string;
    maxCapacity: number;
  }) => void;
  addInventoryItem: (item: string) => void;
  removeInventoryItem: (item: string) => void;
  moveToBuyList: (item: string) => void;
  addBuyListItem: (item: string) => void;
  removeBuyListItem: (item: string) => void;
  moveToInventory: (item: string) => void;
  allowMissingInBuyList: (item: string) => void;
  applyCatalogSwap: (mealId: string, swapId: string) => void;
  applySuggestionSwap: (mealId: string, sugId: string) => void;

  // Hostel Super Admin Team & Invite Code Controls
  toggleUserStatus: (userId: string) => void;
  toggleStudentReviewsMuted: (userId: string) => void;
  removeUserAccount: (userId: string) => void;
  toggleAllowNewSignups: (hostelId: string) => void;
  generateHostelInviteCode: (input: {
    targetRole: Extract<AssignableRole, "mess_admin" | "student">;
    maxUses: number;
    customCode?: string;
  }) => ActionResult<{ code: string }>;
  toggleInviteCodeActive: (code: string) => void;
  rotateInviteCode: (code: string) => void;
  deleteLiveReview: (reviewId: string) => void;

  // Platform Owner Controls
  createHostel: (input: {
    name: string;
    capacity: number;
  }) => ActionResult<{ setupCode: string; hostelId: string }>;
  createSelfServeHostel: (input: {
    hostelName: string;
    capacity: number;
    fullName: string;
    email: string;
    password: string;
  }) => ActionResult<{ hostelId: string; setupCode: string }>;
  inspectHostel: (hostelId: string, view: "student" | "admin") => void;
  exitInspectHostel: () => void;

  resetDemo: () => void;
}

const MessContext = createContext<MessContextValue | null>(null);

function resolveHostelIdFromState(state: MessState): string {
  if (!state.session) return state.hostels[0]?.id ?? "hostel-a";
  if (state.session.mode === "guest") return state.session.hostelId;
  const foundUser = state.users.find(
    (u) =>
      state.session?.mode === "authenticated" && u.id === state.session.userId,
  );
  if (foundUser?.role === "platform_owner") {
    return (
      (state.session.mode === "authenticated" &&
        state.session.inspectingHostelId) ||
      state.hostels[0]?.id ||
      "hostel-a"
    );
  }
  return foundUser?.hostelId ?? state.hostels[0]?.id ?? "hostel-a";
}

function updateActiveHostelData(
  prev: MessState,
  updater: (data: HostelData, hostelId: string) => HostelData,
): MessState {
  const hostelId = resolveHostelIdFromState(prev);
  const currentData = prev.hostelDataById[hostelId];
  if (!currentData) return prev;
  const nextData = updater(currentData, hostelId);
  if (nextData === currentData) return prev;
  return {
    ...prev,
    hostelDataById: {
      ...prev.hostelDataById,
      [hostelId]: nextData,
    },
  };
}

export function MessProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot,
  );
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const nowMs = useSyncExternalStore(
    subscribeClock,
    getClockSnapshot,
    getServerClockSnapshot,
  );

  const todayName: DayName = hydrated ? getTodayName() : "Monday";
  const currentMealType: MealType = hydrated
    ? getCurrentMealType()
    : "Breakfast";

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(null);
  }, []);

  // Derive active user, hostel, role, and scoped hostelData
  const currentUser = useMemo(() => {
    if (state.session?.mode !== "authenticated") return null;
    const sessionUserId = state.session.userId;
    return state.users.find((u) => u.id === sessionUserId) ?? null;
  }, [state.session, state.users]);

  const isInspecting = Boolean(
    currentUser?.role === "platform_owner" &&
      state.session?.mode === "authenticated" &&
      state.session.inspectingHostelId,
  );

  const inspectingView =
    state.session?.mode === "authenticated" && state.session.inspectingView
      ? state.session.inspectingView
      : null;

  const activeHostelId = useMemo(() => {
    if (!state.session) return null;
    if (state.session.mode === "guest") return state.session.hostelId;
    if (currentUser?.role === "platform_owner") {
      return state.session.inspectingHostelId ?? null;
    }
    return currentUser?.hostelId ?? null;
  }, [state.session, currentUser]);

  const activeHostel = useMemo(() => {
    if (!activeHostelId) return null;
    return state.hostels.find((h) => h.id === activeHostelId) ?? null;
  }, [activeHostelId, state.hostels]);

  const fallbackHostelId = state.hostels[0]?.id ?? "hostel-a";
  const hostelData =
    state.hostelDataById[activeHostelId ?? fallbackHostelId] ??
    SERVER_SNAPSHOT.hostelDataById["hostel-a"];

  const effectiveRole: UserRole | null = useMemo(() => {
    if (!state.session) return null;
    if (state.session.mode === "guest") return "guest";
    if (!currentUser) return null;
    if (currentUser.role === "platform_owner" && isInspecting) {
      return inspectingView === "student" ? "student" : "hostel_super_admin";
    }
    return currentUser.role;
  }, [state.session, currentUser, isInspecting, inspectingView]);

  const isReadOnlyGuest = effectiveRole === "guest";
  const isSuspendedSession = Boolean(currentUser?.status === "suspended");

  // Auth Actions
  const loginWithPassword = useCallback(
    async (rawEmail: string, rawPassword: string): Promise<ActionResult> => {
      const email = norm(rawEmail);
      const password = String(rawPassword ?? "");
      if (!email || !password) {
        return { ok: false, error: "Email and password are required." };
      }

      // 1. Verify server-configured platform_owner credentials (.env.local / host env vars)
      try {
        const res = await fetch("/api/auth/owner-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          matched?: boolean;
          error?: string;
          owner?: { id: string; fullName: string; email: string };
        };
        if (data.ok && data.owner) {
          const ownerUser: UserAccount = {
            id: data.owner.id,
            fullName: data.owner.fullName,
            email: data.owner.email,
            password: "",
            role: "platform_owner",
            hostelId: null,
            status: "active",
            joinedViaCode: "SYSTEM-ROOT",
            joinedAt: "2026-08-01, 09:00 AM",
          };
          const today = getTodayName();
          setStoreState((prev) => {
            const withoutDupes = prev.users.filter(
              (u) => norm(u.email) !== norm(ownerUser.email),
            );
            return {
              ...prev,
              users: [ownerUser, ...withoutDupes],
              session: { mode: "authenticated", userId: ownerUser.id },
              adminTab: "today",
              selectedDay: today,
              adminDay: today,
            };
          });
          showToast(`Signed in as ${formatUserRoleBadge(ownerUser.fullName, ownerUser.role)}.`);
          return { ok: true };
        }
        if (data.matched) {
          return {
            ok: false,
            error: data.error || "Invalid email or password.",
          };
        }
      } catch {
        // Fall through to local store accounts if route is unavailable
      }

      // 2. Check local client accounts
      const current = loadClientSnapshot();
      const user = current.users.find((u) => norm(u.email) === email);
      if (!user || !user.password || user.password !== password) {
        return { ok: false, error: "Invalid email or password." };
      }

      if (user.status === "suspended") {
        return { ok: false, error: "Access revoked by hostel admin" };
      }

      const today = getTodayName();
      setStoreState((prev) => ({
        ...prev,
        session: { mode: "authenticated", userId: user.id },
        adminTab: "today",
        selectedDay: today,
        adminDay: today,
      }));
      showToast(`Signed in as ${formatUserRoleBadge(user.fullName, user.role)}.`);
      return { ok: true };
    },
    [showToast],
  );

  const launchDemoProfile = useCallback(
    (userId: string): ActionResult => {
      const current = loadClientSnapshot();
      const user =
        current.users.find((u) => u.id === userId) ??
        INITIAL_USERS.find((u) => u.id === userId);
      if (!user || user.role === "platform_owner") {
        return { ok: false, error: "Demo profile not found." };
      }
      if (user.status === "suspended") {
        return { ok: false, error: "Access revoked by hostel admin" };
      }
      const today = getTodayName();
      setStoreState((prev) => {
        const exists = prev.users.some((u) => u.id === user.id);
        return {
          ...prev,
          users: exists ? prev.users : [clone(user), ...prev.users],
          session: { mode: "authenticated", userId: user.id },
          adminTab: "today",
          selectedDay: today,
          adminDay: today,
        };
      });
      showToast(`Signed in as ${formatUserRoleBadge(user.fullName, user.role)}.`);
      return { ok: true };
    },
    [showToast],
  );

  const signUpWithInviteCode = useCallback(
    (input: SignUpInput): ActionResult => {
      const fullName = input.fullName.trim();
      const email = input.email.trim();
      const password = input.password;
      const rollNumber = input.rollNumber?.trim();
      const codeInput = input.code.trim().toUpperCase();

      if (!fullName) {
        return {
          ok: false,
          error: "Full Name is strictly required and cannot be blank.",
        };
      }
      if (!email || !email.includes("@")) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (!password || password.length < 4) {
        return {
          ok: false,
          error: "Password must be at least 4 characters.",
        };
      }
      if (!codeInput) {
        return { ok: false, error: "An invite code is required to sign up." };
      }

      const snapshot = loadClientSnapshot();
      if (snapshot.users.some((u) => norm(u.email) === norm(email))) {
        return {
          ok: false,
          error:
            "An account with this email already exists (1 email = 1 account).",
        };
      }

      const invite = snapshot.inviteCodes.find(
        (c) => c.code.toUpperCase() === codeInput,
      );
      if (!invite) {
        return { ok: false, error: "Invite code not found." };
      }
      if (!invite.active) {
        return {
          ok: false,
          error: "This invite code has been deactivated by an admin.",
        };
      }
      if (invite.usedCount >= invite.maxUses) {
        return {
          ok: false,
          error: "This invite code has reached its maximum usage limit.",
        };
      }

      const targetHostel = snapshot.hostels.find(
        (h) => h.id === invite.hostelId,
      );
      if (targetHostel?.allowNewSignups === false) {
        return {
          ok: false,
          error:
            "New sign-ups are currently paused by this hostel's Super Admin.",
        };
      }

      const newUserId = `usr-${Date.now()}`;
      const newUser: UserAccount = {
        id: newUserId,
        fullName,
        email,
        rollNumber:
          invite.targetRole === "student" && rollNumber
            ? rollNumber
            : undefined,
        password,
        role: invite.targetRole,
        hostelId: invite.hostelId,
        status: "active",
        reviewsMuted: false,
        lastActiveAt: formatCurrentTime12h(),
        joinedViaCode: invite.code,
        joinedAt: formatJoinedTimestamp(),
      };

      const today = getTodayName();
      setStoreState((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        inviteCodes: prev.inviteCodes.map((c) =>
          c.code === invite.code ? { ...c, usedCount: c.usedCount + 1 } : c,
        ),
        session: { mode: "authenticated", userId: newUserId },
        adminTab: "today",
        selectedDay: today,
        adminDay: today,
      }));
      showToast(`Welcome to MessOS, ${fullName}!`);
      return { ok: true };
    },
    [showToast],
  );

  const enterGuestMode = useCallback(
    (hostelId: string) => {
      const today = getTodayName();
      setStoreState((prev) => ({
        ...prev,
        session: { mode: "guest", hostelId },
        selectedDay: today,
      }));
      showToast("Entered Guest Mode (View-Only).");
    },
    [showToast],
  );

  const logout = useCallback(
    (initialAuthTab?: "login" | "signup" | "guest") => {
      setStoreState((prev) => ({
        ...prev,
        session: null,
        adminTab: "today",
        authModalInitialTab: initialAuthTab ?? null,
      }));
      if (!initialAuthTab) {
        showToast("Signed out.");
      }
    },
    [showToast],
  );

  const clearAuthModalInitialTab = useCallback(() => {
    setStoreState((prev) => ({ ...prev, authModalInitialTab: null }));
  }, []);

  const setAdminTab = useCallback((adminTab: AdminTab) => {
    setStoreState((prev) => ({ ...prev, adminTab }));
  }, []);

  const setSelectedDay = useCallback((selectedDay: DayName) => {
    setStoreState((prev) => ({ ...prev, selectedDay }));
  }, []);

  const setAdminDay = useCallback((adminDay: DayName) => {
    setStoreState((prev) => ({ ...prev, adminDay }));
  }, []);

  // Student & Meal Operations (Strictly scoped by active hostelId)
  const toggleRsvp = useCallback(
    (mealId: string) => {
      if (isReadOnlyGuest || !currentUser || isSuspendedSession) {
        showToast("Sign in with your hostel invite code to update your meal status.");
        return;
      }

      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const targetMeal = data.menu.find((m) => m.id === mealId);
          if (!targetMeal) return data;

          const rsvpStatus = getMealRsvpStatus(
            targetMeal.day,
            targetMeal.mealType,
            getTodayName(),
            data.mealScheduleConfig,
            Date.now(),
          );

          if (rsvpStatus.isLocked) {
            showToast(
              "Meal status is locked — kitchen prep has started.",
            );
            return data;
          }

          const actorName = currentUser.fullName;
          const existing = data.skips[mealId] || [];
          const isCurrentlySkipping = existing.includes(actorName);
          const updatedList = isCurrentlySkipping
            ? existing.filter((s) => s !== actorName)
            : [...existing, actorName];

          showToast(
            isCurrentlySkipping
              ? `${actorName} marked as Eating.`
              : `${actorName} marked as Skipping.`,
          );

          return {
            ...data,
            skips: {
              ...data.skips,
              [mealId]: updatedList,
            },
          };
        }),
      );
    },
    [currentUser, isReadOnlyGuest, isSuspendedSession, showToast],
  );

  const pickStar = useCallback(
    (mealId: string, star: number) => {
      if (isReadOnlyGuest) return;
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => ({
          ...data,
          draftRatings: {
            ...data.draftRatings,
            [mealId]: star,
          },
        })),
      );
    },
    [isReadOnlyGuest],
  );

  const submitFeedback = useCallback(
    (mealId: string, comment: string): boolean => {
      if (isReadOnlyGuest || !currentUser || isSuspendedSession) {
        showToast("Sign in with your hostel invite code to rate meals.");
        return false;
      }

      let submitted = false;
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const rating = data.draftRatings[mealId];
          if (!rating) {
            showToast("Tap 1–5 stars before submitting feedback.");
            return data;
          }
          submitted = true;
          const nextDrafts = { ...data.draftRatings };
          delete nextDrafts[mealId];
          showToast(`Submitted ${rating}★ lifetime rating.`);
          return {
            ...data,
            feedback: [
              {
                id: `fb-${Date.now()}`,
                mealId,
                student: currentUser.fullName,
                rating,
                comment: comment.trim(),
              },
              ...data.feedback,
            ],
            draftRatings: nextDrafts,
          };
        }),
      );
      return submitted;
    },
    [currentUser, isReadOnlyGuest, isSuspendedSession, showToast],
  );

  const submitLiveReview = useCallback(
    (mealId: string, input: LiveReviewInput): boolean => {
      if (isReadOnlyGuest || !currentUser || isSuspendedSession) {
        showToast("Sign in with your hostel invite code to post live reviews.");
        return false;
      }
      if (currentUser.reviewsMuted) {
        showToast("Reviews are currently muted on your account by Admin.");
        return false;
      }
      if (!input.rating || input.rating < 1 || input.rating > 5) {
        showToast("Select a 1–5 star rating for today's meal.");
        return false;
      }

      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const existingIdx = data.liveReviews.findIndex(
            (r) => r.mealId === mealId && r.userId === currentUser.id,
          );

          if (existingIdx >= 0) {
            const updatedReviews = data.liveReviews.map((r, idx) =>
              idx === existingIdx
                ? {
                    ...r,
                    student: currentUser.fullName,
                    rating: input.rating,
                    verdict: input.verdict,
                    tags: input.tags,
                    comment: input.comment.trim(),
                    createdAtLabel: "Updated just now",
                  }
                : r,
            );
            showToast(`Updated your ${input.rating}★ Live Feedback.`);
            return { ...data, liveReviews: updatedReviews };
          }

          showToast(`Posted ${input.rating}★ Live Feedback.`);
          return {
            ...data,
            liveReviews: [
              {
                id: `lp-${Date.now()}`,
                mealId,
                userId: currentUser.id,
                student: currentUser.fullName,
                rating: input.rating,
                verdict: input.verdict,
                tags: input.tags,
                comment: input.comment.trim(),
                createdAtLabel: "Just now",
              },
              ...data.liveReviews,
            ],
          };
        }),
      );
      return true;
    },
    [currentUser, isReadOnlyGuest, isSuspendedSession, showToast],
  );

  const addSuggestion = useCallback(
    (dishName: string, mealType: MealType, ingredients: string[]) => {
      if (isReadOnlyGuest || !currentUser || isSuspendedSession) {
        showToast("Sign in with your hostel invite code to suggest dishes.");
        return;
      }
      const cleanName = dishName.trim();
      const cleanIngredients = ingredients.map((s) => s.trim()).filter(Boolean);
      if (!cleanName || cleanIngredients.length === 0) return;

      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => ({
          ...data,
          suggestions: [
            {
              id: `sug-${Date.now()}`,
              dishName: cleanName,
              mealType,
              costTier: inferCostTier(cleanName),
              ingredients: cleanIngredients,
              upvoters: [currentUser.fullName],
              approved: false,
            },
            ...data.suggestions,
          ],
        })),
      );
      showToast(`Suggested "${cleanName}" for ${mealType}.`);
    },
    [currentUser, isReadOnlyGuest, isSuspendedSession, showToast],
  );

  const toggleUpvote = useCallback(
    (sugId: string) => {
      if (isReadOnlyGuest || !currentUser || isSuspendedSession) {
        showToast("Sign in with your hostel invite code to upvote.");
        return;
      }
      const actor = currentUser.fullName;
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => ({
          ...data,
          suggestions: data.suggestions.map((sug) => {
            if (sug.id !== sugId) return sug;
            const hasUpvoted = sug.upvoters.includes(actor);
            return {
              ...sug,
              upvoters: hasUpvoted
                ? sug.upvoters.filter((u) => u !== actor)
                : [...sug.upvoters, actor],
            };
          }),
        })),
      );
    },
    [currentUser, isReadOnlyGuest, isSuspendedSession, showToast],
  );

  // Admin Operations
  const updateMealScheduleConfig = useCallback(
    (
      mealType: MealType,
      patch: Partial<Omit<MealScheduleConfigItem, "mealType">>,
    ) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const current = data.mealScheduleConfig[mealType];
          const clearingCustomTime =
            (patch.startTime !== undefined ||
              patch.cutoffMinutesBefore !== undefined) &&
            patch.cutoffTimeOverride === undefined;

          const nextItem: MealScheduleConfigItem = {
            ...current,
            ...patch,
            cutoffTimeOverride: clearingCustomTime
              ? undefined
              : patch.cutoffTimeOverride !== undefined
                ? patch.cutoffTimeOverride
                : current.cutoffTimeOverride,
            cutoffMinutesBefore:
              patch.cutoffMinutesBefore !== undefined
                ? Math.max(0, Math.min(720, patch.cutoffMinutesBefore))
                : current.cutoffMinutesBefore,
          };
          return {
            ...data,
            mealScheduleConfig: {
              ...data.mealScheduleConfig,
              [mealType]: nextItem,
            },
            changeHistory: prependChangeLog(
              data,
              currentUser?.fullName ?? "Mess Admin",
              "Cutoffs",
              patch.cutoffTimeOverride
                ? `Updated ${mealType} lock time to ${formatMinutesTo12h(parseTimeToMinutes(patch.cutoffTimeOverride))}`
                : patch.manualOverride === "force_locked"
                  ? `Locked ${mealType} count manually`
                  : patch.manualOverride === "force_open"
                    ? `Reopened ${mealType} meal count`
                    : `Reset ${mealType} to automatic lock timing`,
            ),
          };
        }),
      );

      if (patch.cutoffTimeOverride) {
        const label = formatMinutesTo12h(
          parseTimeToMinutes(patch.cutoffTimeOverride),
        );
        showToast(`${mealType} cutoff time set to ${label}.`);
      } else if (patch.manualOverride === "force_locked") {
        showToast(`${mealType} headcount locked for kitchen prep.`);
      } else if (patch.manualOverride === "force_open") {
        showToast(`${mealType} meal status reopened by Admin.`);
      } else if (patch.manualOverride === "auto") {
        showToast(`${mealType} set to Auto Cutoff.`);
      } else {
        showToast(`Updated ${mealType} cutoff schedule.`);
      }
    },
    [currentUser?.fullName, showToast],
  );

  const updateMealMenu = useCallback(
    (
      mealId: string,
      patch: {
        items: string[];
        nonVegItems?: string[];
        time: string;
        kcal: string;
      },
    ) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const target = data.menu.find((m) => m.id === mealId);
          if (!target) return data;
          showToast(`Updated ${target.day} ${target.mealType} menu.`);
          return {
            ...data,
            menu: data.menu.map((m) =>
              m.id === mealId
                ? {
                    ...m,
                    items: patch.items,
                    nonVegItems:
                      patch.nonVegItems && patch.nonVegItems.length > 0
                        ? patch.nonVegItems
                        : undefined,
                    time: patch.time,
                    kcal: patch.kcal,
                  }
                : m,
            ),
            changeHistory: prependChangeLog(
              data,
              currentUser?.fullName ?? "Mess Admin",
              "Menu",
              `Updated ${target.day} ${target.mealType} menu (${patch.items.slice(0, 2).join(", ")})`,
            ),
          };
        }),
      );
    },
    [currentUser, showToast],
  );

  const notifyKitchen = useCallback(
    (summary?: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => ({
          ...data,
          changeHistory: prependChangeLog(
            data,
            currentUser?.fullName ?? "Mess Admin",
            "Menu",
            summary || "Notified kitchen team of current meal feedback themes",
          ),
        })),
      );
      showToast("Kitchen staff notified with current feedback summary.");
    },
    [currentUser, showToast],
  );

  const addAnnouncement = useCallback(
    (input: NewAnnouncementInput): boolean => {
      const title = input.title.trim();
      const message = input.message.trim();
      if (!title || !message) return false;

      const totalCapacity = activeHostel?.capacity ?? 120;
      const effectiveStr =
        input.effectiveFor?.trim() ||
        (input.pickupFrom && input.pickupUntil
          ? `From ${input.pickupFrom} · Until ${input.pickupUntil}`
          : input.pickupUntil
            ? `Until ${input.pickupUntil}`
            : undefined);

      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => ({
          ...data,
          announcements: [
            {
              id: `ann-${Date.now()}`,
              category: input.category,
              title,
              message,
              mealType: input.mealType,
              pickupFrom: input.pickupFrom,
              pickupUntil: input.pickupUntil,
              effectiveFor: effectiveStr,
              portionsLeft:
                input.category === "surplus"
                  ? input.portionsLeft?.trim() || undefined
                  : undefined,
              seenByCount: Math.max(8, Math.round(totalCapacity * 0.35)),
              seenByTotal: totalCapacity,
              createdAt: formatCurrentTime12h(),
              status: "active",
              pinned: input.pinned,
            },
            ...data.announcements,
          ],
          changeHistory: prependChangeLog(
            data,
            currentUser?.fullName ?? "Mess Admin",
            input.category === "surplus" ? "Surplus" : "Menu",
            input.category === "surplus"
              ? `Shared extra food: ${title}${input.portionsLeft ? ` (${input.portionsLeft})` : ""}`
              : `Posted notice: ${title}`,
          ),
        })),
      );
      showToast(
        input.category === "surplus"
          ? `Shared extra food alert: "${title}".`
          : `Published notice: "${title}".`,
      );
      return true;
    },
    [activeHostel, currentUser, showToast],
  );

  const endAnnouncement = useCallback(
    (id: string, reason: "claimed" | "expired") => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const target = data.announcements.find((a) => a.id === id);
          if (!target) return data;
          showToast(
            reason === "claimed"
              ? `Marked "${target.title}" as All Food Taken.`
              : `Ended "${target.title}" early.`,
          );
          return {
            ...data,
            announcements: data.announcements.map((a) =>
              a.id === id
                ? { ...a, status: "finished", endReason: reason }
                : a,
            ),
            changeHistory: prependChangeLog(
              data,
              currentUser?.fullName ?? "Mess Admin",
              "Surplus",
              reason === "claimed"
                ? `Marked "${target.title}" as All Food Taken`
                : `Ended notice "${target.title}" early`,
            ),
          };
        }),
      );
    },
    [currentUser, showToast],
  );

  const toggleAnnouncementStatus = useCallback(
    (id: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const target = data.announcements.find((a) => a.id === id);
          if (!target) return data;
          const nextStatus =
            target.status === "active" ? "finished" : "active";
          showToast(
            nextStatus === "finished"
              ? `Marked "${target.title}" as Finished.`
              : `Reopened "${target.title}".`,
          );
          return {
            ...data,
            announcements: data.announcements.map((a) =>
              a.id === id ? { ...a, status: nextStatus } : a,
            ),
          };
        }),
      );
    },
    [showToast],
  );

  const togglePinAnnouncement = useCallback(
    (id: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const target = data.announcements.find((a) => a.id === id);
          if (!target) return data;
          const nextPinned = !target.pinned;
          showToast(
            nextPinned
              ? `Pinned "${target.title}" to top.`
              : `Unpinned "${target.title}".`,
          );
          return {
            ...data,
            announcements: data.announcements.map((a) =>
              a.id === id ? { ...a, pinned: nextPinned } : a,
            ),
          };
        }),
      );
    },
    [showToast],
  );

  const deleteAnnouncement = useCallback(
    (id: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => ({
          ...data,
          announcements: data.announcements.filter((a) => a.id !== id),
        })),
      );
      showToast("Announcement deleted.");
    },
    [showToast],
  );

  const toggleApproveSuggestion = useCallback(
    (sugId: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const target = data.suggestions.find((s) => s.id === sugId);
          if (!target) return data;
          const nextApproved = !target.approved;
          showToast(
            `"${target.dishName}" ${nextApproved ? "approved" : "unapproved"}.`,
          );
          return {
            ...data,
            suggestions: data.suggestions.map((s) =>
              s.id === sugId ? { ...s, approved: nextApproved } : s,
            ),
          };
        }),
      );
    },
    [showToast],
  );

  const adjustStockItem = useCallback(
    (itemId: string, delta: number) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const target = data.stockItems.find((s) => s.id === itemId);
          if (!target) return data;
          const nextQty = Math.max(0, target.quantity + delta);
          const actor = currentUser?.fullName ?? "Mess Admin";
          const now12h = formatCurrentTime12h();
          const nextStock = data.stockItems.map((s) =>
            s.id === itemId
              ? {
                  ...s,
                  quantity: nextQty,
                  lastUpdated12h: now12h,
                  updatedBy: actor,
                }
              : s,
          );
          const nextInventory = nextStock
            .filter((s) => s.quantity > 0)
            .map((s) => s.name);
          const crossedZero =
            (target.quantity > 0 && nextQty === 0) ||
            (target.quantity === 0 && nextQty > 0);
          return {
            ...data,
            stockItems: nextStock,
            inventory: nextInventory,
            changeHistory: crossedZero
              ? prependChangeLog(
                  data,
                  currentUser?.fullName ?? "Mess Admin",
                  "Stock",
                  nextQty === 0
                    ? `${target.name} marked Out of Stock`
                    : `${target.name} back in stock (${nextQty} ${target.unit})`,
                )
              : data.changeHistory,
          };
        }),
      );
    },
    [currentUser],
  );

  const restockItem = useCallback(
    (itemId: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const target = data.stockItems.find((s) => s.id === itemId);
          if (!target) return data;
          const actor = currentUser?.fullName ?? "Mess Admin";
          const now12h = formatCurrentTime12h();
          const nextStock = data.stockItems.map((s) =>
            s.id === itemId
              ? {
                  ...s,
                  quantity: s.maxCapacity,
                  lastUpdated12h: now12h,
                  updatedBy: actor,
                }
              : s,
          );
          showToast(
            `Restocked ${target.name} to ${target.maxCapacity} ${target.unit}.`,
          );
          return {
            ...data,
            stockItems: nextStock,
            inventory: nextStock
              .filter((s) => s.quantity > 0)
              .map((s) => s.name),
            changeHistory: prependChangeLog(
              data,
              currentUser?.fullName ?? "Mess Admin",
              "Stock",
              `Restocked ${target.name} to ${target.maxCapacity} ${target.unit}`,
            ),
          };
        }),
      );
    },
    [currentUser, showToast],
  );

  const addStockItem = useCallback(
    (input: {
      name: string;
      category: StockCategory;
      quantity: number;
      unit: string;
      maxCapacity: number;
    }) => {
      const name = input.name.trim();
      if (!name) return;
      const qty = Math.max(0, Math.round(input.quantity));
      const maxCap = Math.max(qty || 10, Math.round(input.maxCapacity || 25));
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          if (data.stockItems.some((s) => norm(s.name) === norm(name))) {
            showToast(`"${name}" is already tracked in Kitchen Stock.`);
            return data;
          }
          const actor = currentUser?.fullName ?? "Mess Admin";
          const now12h = formatCurrentTime12h();
          const nextStock = [
            {
              id: `stk-${Date.now()}`,
              name,
              category: input.category,
              quantity: qty,
              unit: input.unit || "kg",
              maxCapacity: maxCap,
              lastUpdated12h: now12h,
              updatedBy: actor,
            },
            ...data.stockItems,
          ];
          showToast(`Added "${name}" to Kitchen Stock.`);
          return {
            ...data,
            stockItems: nextStock,
            inventory: nextStock
              .filter((s) => s.quantity > 0)
              .map((s) => s.name),
            buyList: data.buyList.filter((i) => norm(i) !== norm(name)),
            changeHistory: prependChangeLog(
              data,
              currentUser?.fullName ?? "Mess Admin",
              "Stock",
              `Added ${name} (${qty} ${input.unit || "kg"}) to Kitchen Stock`,
            ),
          };
        }),
      );
    },
    [currentUser, showToast],
  );

  const addInventoryItem = useCallback(
    (rawItem: string) => {
      const item = rawItem.trim();
      if (!item) return;
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          if (data.inventory.some((i) => norm(i) === norm(item))) {
            showToast(`"${item}" is already in stock.`);
            return data;
          }
          showToast(`Added "${item}" to In-Stock.`);
          return {
            ...data,
            inventory: [item, ...data.inventory],
            buyList: data.buyList.filter((i) => norm(i) !== norm(item)),
          };
        }),
      );
    },
    [showToast],
  );

  const removeInventoryItem = useCallback(
    (item: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => ({
          ...data,
          inventory: data.inventory.filter((i) => norm(i) !== norm(item)),
        })),
      );
      showToast(`Removed "${item}" from In-Stock.`);
    },
    [showToast],
  );

  const moveToBuyList = useCallback(
    (item: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const nextInv = data.inventory.filter((i) => norm(i) !== norm(item));
          const nextBuy = data.buyList.some((i) => norm(i) === norm(item))
            ? data.buyList
            : [item, ...data.buyList];
          return { ...data, inventory: nextInv, buyList: nextBuy };
        }),
      );
      showToast(`Moved "${item}" to Buy List.`);
    },
    [showToast],
  );

  const addBuyListItem = useCallback(
    (rawItem: string) => {
      const item = rawItem.trim();
      if (!item) return;
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const exists =
            data.buyList.some((i) => norm(i) === norm(item)) ||
            data.inventory.some((i) => norm(i) === norm(item));
          if (exists) {
            showToast(`"${item}" is already tracked.`);
            return data;
          }
          showToast(`Added "${item}" to Buy List.`);
          return {
            ...data,
            buyList: [item, ...data.buyList],
          };
        }),
      );
    },
    [showToast],
  );

  const removeBuyListItem = useCallback(
    (item: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => ({
          ...data,
          buyList: data.buyList.filter((i) => norm(i) !== norm(item)),
        })),
      );
      showToast(`Removed "${item}" from Buy List.`);
    },
    [showToast],
  );

  const moveToInventory = useCallback(
    (item: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const nextBuy = data.buyList.filter((i) => norm(i) !== norm(item));
          const nextInv = data.inventory.some((i) => norm(i) === norm(item))
            ? data.inventory
            : [item, ...data.inventory];
          return { ...data, inventory: nextInv, buyList: nextBuy };
        }),
      );
      showToast(`Moved "${item}" to In-Stock.`);
    },
    [showToast],
  );

  const allowMissingInBuyList = useCallback(
    (item: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const exists =
            data.buyList.some((i) => norm(i) === norm(item)) ||
            data.inventory.some((i) => norm(i) === norm(item));
          if (exists) return data;
          return {
            ...data,
            buyList: [item, ...data.buyList],
          };
        }),
      );
      showToast(`Added "${item}" to Buy List — requests updated.`);
    },
    [showToast],
  );

  const applyCatalogSwap = useCallback(
    (mealId: string, swapId: string) => {
      const swap = SWAP_CATALOG.find((s) => s.id === swapId);
      if (!swap) return;
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const targetMeal = data.menu.find((m) => m.id === mealId);
          if (!targetMeal) return data;
          showToast(
            `Updated ${targetMeal.day} ${targetMeal.mealType} to "${swap.title}".`,
          );
          return {
            ...data,
            menu: data.menu.map((m) =>
              m.id === mealId
                ? {
                    ...m,
                    items: [...swap.items],
                    kcal: swap.kcal,
                    protein: swap.protein,
                    carbs: swap.carbs,
                    fat: swap.fat,
                    lifetimeRating: null,
                    lifetimeRatingCount: 0,
                  }
                : m,
            ),
            feedback: data.feedback.filter((f) => f.mealId !== mealId),
            liveReviews: data.liveReviews.filter((r) => r.mealId !== mealId),
          };
        }),
      );
    },
    [showToast],
  );

  const applySuggestionSwap = useCallback(
    (mealId: string, sugId: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => {
          const targetMeal = data.menu.find((m) => m.id === mealId);
          const sug = data.suggestions.find((s) => s.id === sugId);
          if (!targetMeal || !sug) return data;
          showToast(
            `Swapped ${targetMeal.day} ${targetMeal.mealType} with "${sug.dishName}".`,
          );
          return {
            ...data,
            menu: data.menu.map((m) =>
              m.id === mealId
                ? {
                    ...m,
                    items: [sug.dishName, ...m.items.slice(1)],
                    protein: Math.max(m.protein + 6, 18),
                    lifetimeRating: null,
                    lifetimeRatingCount: 0,
                  }
                : m,
            ),
            suggestions: data.suggestions.map((s) =>
              s.id === sugId ? { ...s, approved: true } : s,
            ),
            feedback: data.feedback.filter((f) => f.mealId !== mealId),
            liveReviews: data.liveReviews.filter((r) => r.mealId !== mealId),
          };
        }),
      );
    },
    [showToast],
  );

  // Hostel Super Admin Team & Invite Code Controls
  const toggleStudentReviewsMuted = useCallback(
    (userId: string) => {
      setStoreState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        if (!target) return prev;
        const nextMuted = !target.reviewsMuted;
        showToast(
          nextMuted
            ? `Muted reviews for ${target.fullName}.`
            : `Unmuted reviews for ${target.fullName}.`,
        );
        const updatedState: MessState = {
          ...prev,
          users: prev.users.map((u) =>
            u.id === userId ? { ...u, reviewsMuted: nextMuted } : u,
          ),
        };
        return updateActiveHostelData(updatedState, (data) => ({
          ...data,
          changeHistory: prependChangeLog(
            data,
            currentUser?.fullName ?? "Hostel Super Admin",
            "Access",
            `${nextMuted ? "Muted" : "Unmuted"} reviews for ${target.fullName}`,
          ),
        }));
      });
    },
    [currentUser, showToast],
  );

  const removeUserAccount = useCallback(
    (userId: string) => {
      setStoreState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        if (!target) return prev;
        if (currentUser && target.id === currentUser.id) {
          showToast("You cannot remove your own account.");
          return prev;
        }
        showToast(`Removed ${target.fullName} from roster.`);
        const updatedState: MessState = {
          ...prev,
          users: prev.users.filter((u) => u.id !== userId),
        };
        return updateActiveHostelData(updatedState, (data) => ({
          ...data,
          changeHistory: prependChangeLog(
            data,
            currentUser?.fullName ?? "Hostel Super Admin",
            "Access",
            `Removed ${target.fullName} (${target.role === "mess_admin" ? "Mess Staff" : "Student"})`,
          ),
        }));
      });
    },
    [currentUser, showToast],
  );

  const toggleAllowNewSignups = useCallback(
    (hostelId: string) => {
      setStoreState((prev) => {
        const target = prev.hostels.find((h) => h.id === hostelId);
        if (!target) return prev;
        const nextAllowed = target.allowNewSignups === false;
        showToast(
          nextAllowed
            ? "New student & staff sign-ups enabled."
            : "New student & staff sign-ups paused.",
        );
        const updated: MessState = {
          ...prev,
          hostels: prev.hostels.map((h) =>
            h.id === hostelId ? { ...h, allowNewSignups: nextAllowed } : h,
          ),
        };
        return updateActiveHostelData(updated, (data) => ({
          ...data,
          changeHistory: prependChangeLog(
            data,
            currentUser?.fullName ?? "Hostel Super Admin",
            "Access",
            nextAllowed ? "Enabled new hostel sign-ups" : "Paused new hostel sign-ups",
          ),
        }));
      });
    },
    [currentUser, showToast],
  );

  const toggleUserStatus = useCallback(
    (userId: string) => {
      setStoreState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        if (!target) return prev;
        if (currentUser && target.id === currentUser.id) {
          showToast("You cannot suspend your own account.");
          return prev;
        }
        const nextStatus = target.status === "active" ? "suspended" : "active";
        showToast(
          nextStatus === "suspended"
            ? `Revoked access for ${target.fullName}.`
            : `Reactivated ${target.fullName}.`,
        );
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === userId ? { ...u, status: nextStatus } : u,
          ),
        };
      });
    },
    [currentUser, showToast],
  );

  const generateHostelInviteCode = useCallback(
    (input: {
      targetRole: Extract<AssignableRole, "mess_admin" | "student">;
      maxUses: number;
      customCode?: string;
    }): ActionResult<{ code: string }> => {
      if (!activeHostel || !currentUser) {
        return { ok: false, error: "No active hostel selected." };
      }
      const cleanCustom = input.customCode?.trim().toUpperCase();
      const code =
        cleanCustom ||
        generateInviteCodeString(activeHostel.name, input.targetRole);

      const snapshot = loadClientSnapshot();
      if (snapshot.inviteCodes.some((c) => c.code.toUpperCase() === code)) {
        return { ok: false, error: `Invite code "${code}" already exists.` };
      }

      const maxUses = Math.max(1, Math.min(5000, Math.round(input.maxUses || 1)));
      setStoreState((prev) => ({
        ...prev,
        inviteCodes: [
          {
            code,
            hostelId: activeHostel.id,
            targetRole: input.targetRole,
            maxUses,
            usedCount: 0,
            active: true,
            createdBy: currentUser.fullName,
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.inviteCodes,
        ],
      }));
      showToast(`Generated ${input.targetRole === "mess_admin" ? "Mess Admin" : "Student"} code: ${code}`);
      return { ok: true, code };
    },
    [activeHostel, currentUser, showToast],
  );

  const toggleInviteCodeActive = useCallback(
    (code: string) => {
      setStoreState((prev) => {
        const target = prev.inviteCodes.find((c) => c.code === code);
        if (!target) return prev;
        const nextActive = !target.active;
        showToast(
          `Invite code ${code} ${nextActive ? "activated" : "deactivated"}.`,
        );
        return {
          ...prev,
          inviteCodes: prev.inviteCodes.map((c) =>
            c.code === code ? { ...c, active: nextActive } : c,
          ),
        };
      });
    },
    [showToast],
  );

  const rotateInviteCode = useCallback(
    (oldCode: string) => {
      setStoreState((prev) => {
        const target = prev.inviteCodes.find((c) => c.code === oldCode);
        if (!target) return prev;
        const hostel = prev.hostels.find((h) => h.id === target.hostelId);
        let newCode = generateInviteCodeString(
          hostel?.name ?? "HOSTEL",
          target.targetRole,
        );
        while (prev.inviteCodes.some((c) => c.code === newCode)) {
          newCode = generateInviteCodeString(
            hostel?.name ?? "HOSTEL",
            target.targetRole,
          );
        }

        showToast(`Rotated ${oldCode} → ${newCode}`);
        return {
          ...prev,
          inviteCodes: [
            {
              code: newCode,
              hostelId: target.hostelId,
              targetRole: target.targetRole,
              maxUses: target.maxUses,
              usedCount: 0,
              active: true,
              createdBy: currentUser?.fullName ?? target.createdBy,
              createdAt: new Date().toISOString().slice(0, 10),
            },
            ...prev.inviteCodes.map((c) =>
              c.code === oldCode ? { ...c, active: false } : c,
            ),
          ],
        };
      });
    },
    [currentUser, showToast],
  );

  const deleteLiveReview = useCallback(
    (reviewId: string) => {
      setStoreState((prev) =>
        updateActiveHostelData(prev, (data) => ({
          ...data,
          liveReviews: data.liveReviews.filter((r) => r.id !== reviewId),
        })),
      );
      showToast("Removed live review.");
    },
    [showToast],
  );

  // Platform Owner Controls
  const createHostel = useCallback(
    (input: {
      name: string;
      capacity: number;
    }): ActionResult<{ setupCode: string; hostelId: string }> => {
      const name = input.name.trim();
      const capacity = Math.max(10, Math.min(2000, Math.round(input.capacity)));
      if (!name) {
        return { ok: false, error: "Hostel name is required." };
      }

      const hostelId = `hostel-${Date.now()}`;
      const setupCode = generateInviteCodeString(name, "hostel_super_admin");
      const todayStr = new Date().toISOString().slice(0, 10);

      setStoreState((prev) => ({
        ...prev,
        hostels: [
          ...prev.hostels,
          { id: hostelId, name, capacity, status: "active", createdAt: todayStr },
        ],
        hostelDataById: {
          ...prev.hostelDataById,
          [hostelId]: createStarterHostelData(hostelId, capacity),
        },
        inviteCodes: [
          {
            code: setupCode,
            hostelId,
            targetRole: "hostel_super_admin",
            maxUses: 1,
            usedCount: 0,
            active: true,
            createdBy: currentUser?.fullName ?? "Platform Owner",
            createdAt: todayStr,
          },
          ...prev.inviteCodes,
        ],
      }));
      showToast(`Created "${name}" with setup code ${setupCode}.`);
      return { ok: true, setupCode, hostelId };
    },
    [currentUser, showToast],
  );

  // Self-Serve Hostel Creation from Landing Page (provisions hostel + Hostel Super Admin)
  const createSelfServeHostel = useCallback(
    (input: {
      hostelName: string;
      capacity: number;
      fullName: string;
      email: string;
      password: string;
    }): ActionResult<{ hostelId: string; setupCode: string }> => {
      const hostelName = input.hostelName.trim();
      const fullName = input.fullName.trim();
      const email = input.email.trim();
      const password = input.password;
      const capacity = Math.max(
        10,
        Math.min(2000, Math.round(input.capacity || 120)),
      );

      if (!hostelName) {
        return { ok: false, error: "Hostel Name is required." };
      }
      if (!fullName) {
        return {
          ok: false,
          error: "Full Name is strictly required and cannot be blank.",
        };
      }
      if (!email || !email.includes("@")) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (!password || password.length < 4) {
        return {
          ok: false,
          error: "Password must be at least 4 characters.",
        };
      }

      const snapshot = loadClientSnapshot();
      if (snapshot.hostels.some((h) => norm(h.name) === norm(hostelName))) {
        return {
          ok: false,
          error: "A hostel with that name already exists.",
        };
      }
      if (snapshot.users.some((u) => norm(u.email) === norm(email))) {
        return {
          ok: false,
          error:
            "An account with this email already exists (1 email = 1 account).",
        };
      }

      const now = Date.now();
      const hostelId = `hostel-${now}`;
      const newUserId = `usr-${now}`;
      const setupCode = generateInviteCodeString(
        hostelName,
        "hostel_super_admin",
      );
      const todayStr = new Date().toISOString().slice(0, 10);
      const today = getTodayName();

      const newUser: UserAccount = {
        id: newUserId,
        fullName,
        email,
        password,
        role: "hostel_super_admin",
        hostelId,
        status: "active",
        joinedViaCode: setupCode,
        joinedAt: formatJoinedTimestamp(),
      };

      setStoreState((prev) => ({
        ...prev,
        hostels: [
          ...prev.hostels,
          {
            id: hostelId,
            name: hostelName,
            capacity,
            status: "active",
            createdAt: todayStr,
          },
        ],
        hostelDataById: {
          ...prev.hostelDataById,
          [hostelId]: createStarterHostelData(hostelId, capacity),
        },
        inviteCodes: [
          {
            code: setupCode,
            hostelId,
            targetRole: "hostel_super_admin",
            maxUses: 1,
            usedCount: 1,
            active: true,
            createdBy: fullName,
            createdAt: todayStr,
          },
          ...prev.inviteCodes,
        ],
        users: [newUser, ...prev.users],
        session: { mode: "authenticated", userId: newUserId },
        adminTab: "today",
        selectedDay: today,
        adminDay: today,
      }));

      showToast(`Created ${hostelName} — signed in as ${fullName}.`);
      return { ok: true, hostelId, setupCode };
    },
    [showToast],
  );

  const inspectHostel = useCallback(
    (hostelId: string, view: "student" | "admin") => {
      const today = getTodayName();
      setStoreState((prev) => {
        if (prev.session?.mode !== "authenticated") return prev;
        return {
          ...prev,
          session: {
            ...prev.session,
            inspectingHostelId: hostelId,
            inspectingView: view,
          },
          adminTab: "today",
          selectedDay: today,
          adminDay: today,
        };
      });
    },
    [],
  );

  const exitInspectHostel = useCallback(() => {
    setStoreState((prev) => {
      if (prev.session?.mode !== "authenticated") return prev;
      return {
        ...prev,
        session: {
          mode: "authenticated",
          userId: prev.session.userId,
        },
      };
    });
  }, []);

  const resetDemo = useCallback(() => {
    const today = getTodayName();
    setStoreState(() => createDefaultState(today));
    showToast("Demo scenarios reset to defaults.");
  }, [showToast]);

  return (
    <MessContext.Provider
      value={{
        state,
        hydrated,
        todayName,
        currentMealType,
        nowMs,
        toastMessage,
        dismissToast,
        currentUser,
        activeHostel,
        hostelData,
        effectiveRole,
        isReadOnlyGuest,
        isInspecting,
        inspectingView,
        isSuspendedSession,
        loginWithPassword,
        launchDemoProfile,
        signUpWithInviteCode,
        enterGuestMode,
        logout,
        clearAuthModalInitialTab,
        setAdminTab,
        setSelectedDay,
        setAdminDay,
        toggleRsvp,
        pickStar,
        submitFeedback,
        submitLiveReview,
        addSuggestion,
        toggleUpvote,
        updateMealScheduleConfig,
        updateMealMenu,
        notifyKitchen,
        addAnnouncement,
        toggleAnnouncementStatus,
        endAnnouncement,
        togglePinAnnouncement,
        deleteAnnouncement,
        toggleApproveSuggestion,
        adjustStockItem,
        restockItem,
        addStockItem,
        addInventoryItem,
        removeInventoryItem,
        moveToBuyList,
        addBuyListItem,
        removeBuyListItem,
        moveToInventory,
        allowMissingInBuyList,
        applyCatalogSwap,
        applySuggestionSwap,
        toggleUserStatus,
        toggleStudentReviewsMuted,
        removeUserAccount,
        toggleAllowNewSignups,
        generateHostelInviteCode,
        toggleInviteCodeActive,
        rotateInviteCode,
        deleteLiveReview,
        createHostel,
        createSelfServeHostel,
        inspectHostel,
        exitInspectHostel,
        resetDemo,
      }}
    >
      {children}
    </MessContext.Provider>
  );
}

export function useMessStore(): MessContextValue {
  const ctx = useContext(MessContext);
  if (!ctx) {
    throw new Error("useMessStore must be used within a MessProvider");
  }
  return ctx;
}
