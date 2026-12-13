"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  INITIAL_BUY_LIST,
  INITIAL_FEEDBACK,
  INITIAL_INVENTORY,
  INITIAL_MENU_DATA,
  INITIAL_SKIPS,
  INITIAL_SUGGESTIONS,
  SIMULATED_STUDENTS,
  SWAP_CATALOG,
} from "@/data/seed";
import { getTodayName, inferCostTier, norm } from "@/lib/logic";
import type {
  AdminTab,
  DayName,
  MealType,
  MessState,
  RoleView,
} from "@/lib/types";

const STORAGE_KEY = "messos_next_app_v1";

function clone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

function createDefaultState(day: DayName = "Monday"): MessState {
  return {
    role: "student",
    adminTab: "headcount",
    currentStudent: SIMULATED_STUDENTS[0],
    selectedDay: day,
    adminDay: day,
    menu: clone(INITIAL_MENU_DATA),
    inventory: [...INITIAL_INVENTORY],
    buyList: [...INITIAL_BUY_LIST],
    skips: clone(INITIAL_SKIPS),
    feedback: clone(INITIAL_FEEDBACK),
    suggestions: clone(INITIAL_SUGGESTIONS),
    draftRatings: {},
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
        Array.isArray(parsed.menu) &&
        Array.isArray(parsed.inventory)
      ) {
        clientSnapshot = parsed;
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

const noopSubscribe = () => () => {};

interface MessContextValue {
  state: MessState;
  hydrated: boolean;
  todayName: DayName;
  toastMessage: string | null;
  dismissToast: () => void;
  setRole: (role: RoleView) => void;
  setAdminTab: (tab: AdminTab) => void;
  setCurrentStudent: (student: string) => void;
  setSelectedDay: (day: DayName) => void;
  setAdminDay: (day: DayName) => void;
  toggleRsvp: (mealId: string) => void;
  pickStar: (mealId: string, star: number) => void;
  submitFeedback: (mealId: string, comment: string) => boolean;
  addSuggestion: (
    dishName: string,
    mealType: MealType,
    ingredients: string[],
  ) => void;
  toggleUpvote: (sugId: string) => void;
  toggleApproveSuggestion: (sugId: string) => void;
  addInventoryItem: (item: string) => void;
  removeInventoryItem: (item: string) => void;
  moveToBuyList: (item: string) => void;
  addBuyListItem: (item: string) => void;
  removeBuyListItem: (item: string) => void;
  moveToInventory: (item: string) => void;
  allowMissingInBuyList: (item: string) => void;
  applyCatalogSwap: (mealId: string, swapId: string) => void;
  applySuggestionSwap: (mealId: string, sugId: string) => void;
  resetDemo: () => void;
}

const MessContext = createContext<MessContextValue | null>(null);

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
  const todayName: DayName = hydrated ? getTodayName() : "Monday";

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

  const setRole = useCallback((role: RoleView) => {
    setStoreState((prev) => ({ ...prev, role }));
  }, []);

  const setAdminTab = useCallback((adminTab: AdminTab) => {
    setStoreState((prev) => ({ ...prev, adminTab }));
  }, []);

  const setCurrentStudent = useCallback(
    (currentStudent: string) => {
      setStoreState((prev) => ({ ...prev, currentStudent }));
      showToast(`Switched to ${currentStudent}.`);
    },
    [showToast],
  );

  const setSelectedDay = useCallback((selectedDay: DayName) => {
    setStoreState((prev) => ({ ...prev, selectedDay }));
  }, []);

  const setAdminDay = useCallback((adminDay: DayName) => {
    setStoreState((prev) => ({ ...prev, adminDay }));
  }, []);

  const toggleRsvp = useCallback(
    (mealId: string) => {
      setStoreState((prev) => {
        const existing = prev.skips[mealId] || [];
        const isCurrentlySkipping = existing.includes(prev.currentStudent);
        const updatedList = isCurrentlySkipping
          ? existing.filter((s) => s !== prev.currentStudent)
          : [...existing, prev.currentStudent];

        showToast(
          isCurrentlySkipping
            ? `${prev.currentStudent} marked as Eating.`
            : `${prev.currentStudent} marked as Skipping.`,
        );

        return {
          ...prev,
          skips: {
            ...prev.skips,
            [mealId]: updatedList,
          },
        };
      });
    },
    [showToast],
  );

  const pickStar = useCallback((mealId: string, star: number) => {
    setStoreState((prev) => ({
      ...prev,
      draftRatings: {
        ...prev.draftRatings,
        [mealId]: star,
      },
    }));
  }, []);

  const submitFeedback = useCallback(
    (mealId: string, comment: string): boolean => {
      let submitted = false;
      setStoreState((prev) => {
        const rating = prev.draftRatings[mealId];
        if (!rating) {
          showToast("Tap 1–5 stars before submitting feedback.");
          return prev;
        }
        submitted = true;
        const nextDrafts = { ...prev.draftRatings };
        delete nextDrafts[mealId];
        showToast(`Submitted ${rating}★ rating.`);
        return {
          ...prev,
          feedback: [
            {
              id: `fb-${Date.now()}`,
              mealId,
              student: prev.currentStudent,
              rating,
              comment: comment.trim(),
            },
            ...prev.feedback,
          ],
          draftRatings: nextDrafts,
        };
      });
      return submitted;
    },
    [showToast],
  );

  const addSuggestion = useCallback(
    (dishName: string, mealType: MealType, ingredients: string[]) => {
      const cleanName = dishName.trim();
      const cleanIngredients = ingredients.map((s) => s.trim()).filter(Boolean);
      if (!cleanName || cleanIngredients.length === 0) return;

      setStoreState((prev) => ({
        ...prev,
        suggestions: [
          {
            id: `sug-${Date.now()}`,
            dishName: cleanName,
            mealType,
            costTier: inferCostTier(cleanName),
            ingredients: cleanIngredients,
            upvoters: [prev.currentStudent],
            approved: false,
          },
          ...prev.suggestions,
        ],
      }));
      showToast(`Suggested "${cleanName}" for ${mealType}.`);
    },
    [showToast],
  );

  const toggleUpvote = useCallback((sugId: string) => {
    setStoreState((prev) => ({
      ...prev,
      suggestions: prev.suggestions.map((sug) => {
        if (sug.id !== sugId) return sug;
        const hasUpvoted = sug.upvoters.includes(prev.currentStudent);
        return {
          ...sug,
          upvoters: hasUpvoted
            ? sug.upvoters.filter((u) => u !== prev.currentStudent)
            : [...sug.upvoters, prev.currentStudent],
        };
      }),
    }));
  }, []);

  const toggleApproveSuggestion = useCallback(
    (sugId: string) => {
      setStoreState((prev) => {
        const target = prev.suggestions.find((s) => s.id === sugId);
        if (!target) return prev;
        const nextApproved = !target.approved;
        showToast(
          `"${target.dishName}" ${nextApproved ? "approved" : "unapproved"}.`,
        );
        return {
          ...prev,
          suggestions: prev.suggestions.map((s) =>
            s.id === sugId ? { ...s, approved: nextApproved } : s,
          ),
        };
      });
    },
    [showToast],
  );

  const addInventoryItem = useCallback(
    (rawItem: string) => {
      const item = rawItem.trim();
      if (!item) return;
      setStoreState((prev) => {
        if (prev.inventory.some((i) => norm(i) === norm(item))) {
          showToast(`"${item}" is already in stock.`);
          return prev;
        }
        showToast(`Added "${item}" to In-Stock.`);
        return {
          ...prev,
          inventory: [item, ...prev.inventory],
          buyList: prev.buyList.filter((i) => norm(i) !== norm(item)),
        };
      });
    },
    [showToast],
  );

  const removeInventoryItem = useCallback(
    (item: string) => {
      setStoreState((prev) => ({
        ...prev,
        inventory: prev.inventory.filter((i) => norm(i) !== norm(item)),
      }));
      showToast(`Removed "${item}" from In-Stock.`);
    },
    [showToast],
  );

  const moveToBuyList = useCallback(
    (item: string) => {
      setStoreState((prev) => {
        const nextInv = prev.inventory.filter((i) => norm(i) !== norm(item));
        const nextBuy = prev.buyList.some((i) => norm(i) === norm(item))
          ? prev.buyList
          : [item, ...prev.buyList];
        return { ...prev, inventory: nextInv, buyList: nextBuy };
      });
      showToast(`Moved "${item}" to Buy List.`);
    },
    [showToast],
  );

  const addBuyListItem = useCallback(
    (rawItem: string) => {
      const item = rawItem.trim();
      if (!item) return;
      setStoreState((prev) => {
        const exists =
          prev.buyList.some((i) => norm(i) === norm(item)) ||
          prev.inventory.some((i) => norm(i) === norm(item));
        if (exists) {
          showToast(`"${item}" is already tracked.`);
          return prev;
        }
        showToast(`Added "${item}" to Buy List.`);
        return {
          ...prev,
          buyList: [item, ...prev.buyList],
        };
      });
    },
    [showToast],
  );

  const removeBuyListItem = useCallback(
    (item: string) => {
      setStoreState((prev) => ({
        ...prev,
        buyList: prev.buyList.filter((i) => norm(i) !== norm(item)),
      }));
      showToast(`Removed "${item}" from Buy List.`);
    },
    [showToast],
  );

  const moveToInventory = useCallback(
    (item: string) => {
      setStoreState((prev) => {
        const nextBuy = prev.buyList.filter((i) => norm(i) !== norm(item));
        const nextInv = prev.inventory.some((i) => norm(i) === norm(item))
          ? prev.inventory
          : [item, ...prev.inventory];
        return { ...prev, inventory: nextInv, buyList: nextBuy };
      });
      showToast(`Moved "${item}" to In-Stock.`);
    },
    [showToast],
  );

  const allowMissingInBuyList = useCallback(
    (item: string) => {
      setStoreState((prev) => {
        const exists =
          prev.buyList.some((i) => norm(i) === norm(item)) ||
          prev.inventory.some((i) => norm(i) === norm(item));
        if (exists) return prev;
        return {
          ...prev,
          buyList: [item, ...prev.buyList],
        };
      });
      showToast(`Added "${item}" to Buy List — requests updated.`);
    },
    [showToast],
  );

  const applyCatalogSwap = useCallback(
    (mealId: string, swapId: string) => {
      const swap = SWAP_CATALOG.find((s) => s.id === swapId);
      if (!swap) return;
      setStoreState((prev) => {
        const targetMeal = prev.menu.find((m) => m.id === mealId);
        if (!targetMeal) return prev;
        showToast(
          `Updated ${targetMeal.day} ${targetMeal.mealType} to "${swap.title}".`,
        );
        return {
          ...prev,
          menu: prev.menu.map((m) =>
            m.id === mealId
              ? {
                  ...m,
                  items: [...swap.items],
                  kcal: swap.kcal,
                  protein: swap.protein,
                  carbs: swap.carbs,
                  fat: swap.fat,
                }
              : m,
          ),
          feedback: prev.feedback.filter((f) => f.mealId !== mealId),
        };
      });
    },
    [showToast],
  );

  const applySuggestionSwap = useCallback(
    (mealId: string, sugId: string) => {
      setStoreState((prev) => {
        const targetMeal = prev.menu.find((m) => m.id === mealId);
        const sug = prev.suggestions.find((s) => s.id === sugId);
        if (!targetMeal || !sug) return prev;
        showToast(
          `Swapped ${targetMeal.day} ${targetMeal.mealType} with "${sug.dishName}".`,
        );
        return {
          ...prev,
          menu: prev.menu.map((m) =>
            m.id === mealId
              ? {
                  ...m,
                  items: [sug.dishName, ...m.items.slice(1)],
                  protein: Math.max(m.protein + 6, 18),
                }
              : m,
          ),
          suggestions: prev.suggestions.map((s) =>
            s.id === sugId ? { ...s, approved: true } : s,
          ),
          feedback: prev.feedback.filter((f) => f.mealId !== mealId),
        };
      });
    },
    [showToast],
  );

  const resetDemo = useCallback(() => {
    const today = getTodayName();
    setStoreState(() => createDefaultState(today));
    showToast("Demo data reset to defaults.");
  }, [showToast]);

  return (
    <MessContext.Provider
      value={{
        state,
        hydrated,
        todayName,
        toastMessage,
        dismissToast,
        setRole,
        setAdminTab,
        setCurrentStudent,
        setSelectedDay,
        setAdminDay,
        toggleRsvp,
        pickStar,
        submitFeedback,
        addSuggestion,
        toggleUpvote,
        toggleApproveSuggestion,
        addInventoryItem,
        removeInventoryItem,
        moveToBuyList,
        addBuyListItem,
        removeBuyListItem,
        moveToInventory,
        allowMissingInBuyList,
        applyCatalogSwap,
        applySuggestionSwap,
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
