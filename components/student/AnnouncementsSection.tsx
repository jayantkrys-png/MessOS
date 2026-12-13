"use client";

import { Clock, Megaphone, Pin } from "lucide-react";
import { AnnouncementCategoryBadge, EmptyState } from "@/components/ui/Badges";
import { sortAnnouncementsForDisplay } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

/**
 * Strictly read-only Mess Announcements feed for Students.
 */
export function AnnouncementsSection() {
  const { hostelData } = useMessStore();
  const sorted = sortAnnouncementsForDisplay(hostelData.announcements);

  return (
    <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink-primary">
            <Megaphone className="h-4 w-4 text-forest" />
            Mess Announcements
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Official timing updates, menu notices, and post-meal surplus alerts
            from Mess Admin.
          </p>
        </div>
        <span className="rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
          View Only
        </span>
      </div>

      {sorted.length === 0 ? (
        <EmptyState message="No mess announcements posted yet." />
      ) : (
        <div className="divide-y divide-hairline">
          {sorted.map((item) => {
            const isFinished = item.status === "finished";
            return (
              <div
                key={item.id}
                className={`py-4 first:pt-1 last:pb-1 transition ${
                  isFinished ? "opacity-60" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <AnnouncementCategoryBadge category={item.category} />
                    {item.pinned && !isFinished && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2 py-0.5 text-[10px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                        <Pin className="h-2.5 w-2.5" />
                        Pinned
                      </span>
                    )}
                    {isFinished && (
                      <span className="inline-flex items-center rounded-full border border-hairline bg-surface-subtle px-2 py-0.5 text-[10px] font-medium text-ink-secondary">
                        Finished / Claimed
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                    {item.createdAt}
                  </span>
                </div>

                <h3 className="mt-2 text-sm font-semibold text-ink-primary">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  {item.message}
                </p>

                {(item.portionsLeft || item.effectiveFor) && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {item.portionsLeft && (
                      <span className="inline-flex items-center rounded-full border border-[#D97706]/30 bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                        {item.portionsLeft}
                      </span>
                    )}
                    {item.effectiveFor && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-ink-secondary">
                        <Clock className="h-3 w-3" />
                        {item.effectiveFor}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
