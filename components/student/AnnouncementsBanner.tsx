"use client";

import { Clock, Megaphone, Pin, Utensils } from "lucide-react";
import { AnnouncementCategoryBadge } from "@/components/ui/Badges";
import { sortAnnouncementsForDisplay } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

/**
 * Strictly view-only urgent top banner shown to students when there is an
 * active Surplus Food alert or an active Pinned announcement.
 */
export function AnnouncementsBanner() {
  const { hostelData } = useMessStore();

  const urgentItems = sortAnnouncementsForDisplay(
    hostelData.announcements.filter(
      (a) => a.status === "active" && (a.category === "surplus" || a.pinned),
    ),
  );

  if (urgentItems.length === 0) return null;

  return (
    <section
      aria-label="Urgent Mess Broadcasts"
      className="space-y-2.5"
    >
      {urgentItems.map((item) => {
        const isSurplus = item.category === "surplus";
        return (
          <div
            key={item.id}
            className={`rounded-2xl border p-4 shadow-xs ${
              isSurplus
                ? "border-emerald-300 bg-emerald-50/90"
                : "border-amber-300 bg-amber-50/90"
            }`}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isSurplus
                        ? "bg-emerald-700 text-white"
                        : "bg-amber-700 text-white"
                    }`}
                  >
                    {isSurplus ? (
                      <Utensils className="h-3 w-3" />
                    ) : (
                      <Megaphone className="h-3 w-3" />
                    )}
                    {isSurplus ? "Live Surplus Alert" : "Pinned Notice"}
                  </span>
                  <AnnouncementCategoryBadge category={item.category} />
                  {item.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      <Pin className="h-2.5 w-2.5" />
                      Pinned
                    </span>
                  )}
                </div>

                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-700 sm:text-sm">
                  {item.message}
                </p>
              </div>

              {(item.portionsLeft || item.effectiveFor) && (
                <div className="flex flex-wrap gap-1.5 sm:flex-col sm:items-end sm:shrink-0">
                  {item.portionsLeft && (
                    <span className="inline-flex items-center rounded-full border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-emerald-800">
                      {item.portionsLeft}
                    </span>
                  )}
                  {item.effectiveFor && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                      <Clock className="h-3 w-3 text-slate-500" />
                      {item.effectiveFor}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
