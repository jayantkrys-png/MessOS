"use client";

import { Eye, LogIn } from "lucide-react";
import { DAYS } from "@/data/seed";
import { useMessStore } from "@/lib/store";
import { AnnouncementsBanner } from "@/components/student/AnnouncementsBanner";
import { AnnouncementsSection } from "@/components/student/AnnouncementsSection";
import { MealCard } from "@/components/student/MealCard";
import { SuggestionsBoard } from "@/components/student/SuggestionsBoard";

export function StudentView() {
  const {
    state,
    hostelData,
    activeHostel,
    currentUser,
    isReadOnlyGuest,
    hydrated,
    todayName,
    currentMealType,
    setSelectedDay,
    logout,
  } = useMessStore();
  const dayMeals = hostelData.menu.filter((m) => m.day === state.selectedDay);

  return (
    <div className="space-y-6">
      {/* Guest Mode Notice */}
      {isReadOnlyGuest && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-amber-950 sm:items-center">
            <Eye className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 sm:mt-0" />
            <div>
              <strong>Guest Mode (View-Only):</strong> Sign in with your hostel
              invite code to interact with Opt-Out RSVP, Live Meal Pulse
              reviews, Dish Suggestions, and Upvotes.
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign In / Use Invite Code
          </button>
        </div>
      )}

      {/* Strictly View-Only Urgent Surplus & Pinned Announcements Banner */}
      <AnnouncementsBanner />

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="mb-4 flex flex-col gap-2 border-b border-slate-200 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              {activeHostel?.name ?? "Hostel"} — Weekly Menu &amp; Opt-Out RSVP
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isReadOnlyGuest ? (
                "Viewing in Guest (Read-Only) mode."
              ) : (
                <>
                  Signed in as{" "}
                  <strong className="text-slate-800">
                    {currentUser?.fullName}
                  </strong>
                  {currentUser?.rollNumber ? ` (${currentUser.rollNumber})` : ""}
                  . You are marked Eating by default—tap Skip before cutoff if
                  you won&apos;t attend.
                </>
              )}
            </p>
          </div>
          <span className="self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 sm:self-auto">
            {isReadOnlyGuest ? "View-Only" : "Default: Eating"}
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
