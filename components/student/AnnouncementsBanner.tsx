"use client";

import { useState } from "react";
import { Clock, Flame, Megaphone, X } from "lucide-react";
import { sortAnnouncementsForDisplay } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

/**
 * Conditional urgent top banner for Students (strictly view-only).
 * Renders warm terracotta-tinted extra food alerts or pinned notices when active.
 */
export function AnnouncementsBanner() {
  const { hostelData } = useMessStore();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const urgentItems = sortAnnouncementsForDisplay(
    hostelData.announcements.filter(
      (a) =>
        a.status === "active" &&
        (a.category === "surplus" || a.pinned) &&
        !dismissedIds.includes(a.id),
    ),
  );

  if (urgentItems.length === 0) return null;

  return (
    <section aria-label="Extra Food & Pinned Notices" className="space-y-2.5">
      {urgentItems.map((item) => {
        const isSurplus = item.category === "surplus";
        return (
          <div
            key={item.id}
            className="rounded-2xl border border-terracotta/30 bg-apricot p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-terracotta px-2.5 py-0.5 text-[11px] font-medium text-white">
                    {isSurplus ? (
                      <Flame className="h-3 w-3" />
                    ) : (
                      <Megaphone className="h-3 w-3" />
                    )}
                    {isSurplus ? "Extra Food Available" : "Important Notice"}
                  </span>

                  {item.portionsLeft && (
                    <span className="rounded-full border border-terracotta/30 bg-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-terracotta">
                      {item.portionsLeft}
                    </span>
                  )}

                  {item.effectiveFor && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-ink-secondary">
                      <Clock className="h-3 w-3" />
                      {item.effectiveFor}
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

              <button
                type="button"
                onClick={() =>
                  setDismissedIds((prev) => [...prev, item.id])
                }
                aria-label="Dismiss banner"
                className="shrink-0 rounded-lg border border-hairline bg-surface p-1 text-ink-secondary transition hover:text-ink-primary cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
