"use client";

import { DAYS } from "@/data/seed";
import { useMessStore } from "@/lib/store";
import { AnnouncementsBanner } from "@/components/student/AnnouncementsBanner";
import { AnnouncementsSection } from "@/components/student/AnnouncementsSection";
import { MealCard } from "@/components/student/MealCard";
import { SuggestionsBoard } from "@/components/student/SuggestionsBoard";

export function StudentView() {
  const { state, hydrated, todayName, currentMealType, setSelectedDay } =
    useMessStore();
  const dayMeals = state.menu.filter((m) => m.day === state.selectedDay);

  return (
    <div className="space-y-6">
      {/* Strictly View-Only Urgent Surplus & Pinned Announcements Banner */}
      <AnnouncementsBanner />

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="mb-4 flex flex-col gap-2 border-b border-slate-200 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Weekly Mess Menu &amp; Opt-Out RSVP
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Viewing as{" "}
              <strong className="text-slate-800">{state.currentStudent}</strong>
              . You are marked Eating by default—tap Skip before cutoff if you
              won&apos;t attend.
            </p>
          </div>
          <span className="self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 sm:self-auto">
            Default: Eating
          </span>
        </div>

        {/* Mobile-friendly horizontal scrollable day pills */}
        <div className="no-scrollbar -mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {DAYS.map((day) => {
            const isActive = day === state.selectedDay;
            const isToday = hydrated && day === todayName;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {day.slice(0, 3)}
                {isToday ? " (Today)" : ""}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {dayMeals.map((meal) => {
            const isCurrent =
              hydrated &&
              meal.day === todayName &&
              meal.mealType === currentMealType;
            return (
              <MealCard key={meal.id} meal={meal} isCurrent={isCurrent} />
            );
          })}
        </div>
      </section>

      {/* Strictly View-Only Mess Announcements Feed */}
      <AnnouncementsSection />

      <SuggestionsBoard />
    </div>
  );
}
