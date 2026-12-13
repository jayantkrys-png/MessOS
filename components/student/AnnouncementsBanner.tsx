"use client";

import { Clock, Megaphone, Pin, Utensils } from "lucide-react";
import { AnnouncementCategoryBadge } from "@/components/ui/Badges";
import { sortAnnouncementsForDisplay } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

/**
 * Conditional urgent top banner for Students (strictly view-only).
 * Renders only when an active Surplus Food alert or active pinned notice exists.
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
    <section aria-label="Urgent Mess Broadcasts" className="space-y-2.5">
      {urgentItems.map((item) => {
        const isSurplus = item.category === "surplus";
        return (
          <div
            key={item.id}
            className="rounded-2xl border border-[#D97706]/35 bg-[#D97706]/10 p-4 dark:border-[#F59E0B]/35 dark:bg-[#F59E0B]/10"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#D97706] px-2.5 py-0.5 text-[11px] font-medium text-white dark:bg-[#F59E0B] dark:text-[#0B0F0D]">
                    {isSurplus ? (
                      <Utensils className="h-3 w-3" />
                    ) : (
                      <Megaphone className="h-3 w-3" />
                    )}
                    {isSurplus ? "Live Surplus Alert" : "Pinned Notice"}
                  </span>
                  <AnnouncementCategoryBadge category={item.category} />
                  {item.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface px-2 py-0.5 text-[10px] font-medium text-ink-secondary">
                      <Pin className="h-2.5 w-2.5" />
                      Pinned
                    </span>
                  )}
                </div>

                <h2 className="text-sm font-semibold text-ink-primary">
                  {item.title}
                </h2>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {item.message}
                </p>
              </div>

              {(item.portionsLeft || item.effectiveFor) && (
                <div className="flex flex-wrap gap-1.5 sm:shrink-0 sm:flex-col sm:items-end">
                  {item.portionsLeft && (
                    <span className="inline-flex items-center rounded-full border border-[#D97706]/30 bg-surface px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                      {item.portionsLeft}
                    </span>
                  )}
                  {item.effectiveFor && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-ink-secondary">
                      <Clock className="h-3 w-3" />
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
