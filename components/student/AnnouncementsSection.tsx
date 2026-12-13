"use client";

import { Clock, Megaphone, Pin } from "lucide-react";
import { AnnouncementCategoryBadge, EmptyState } from "@/components/ui/Badges";
import { sortAnnouncementsForDisplay } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

/**
 * Strictly read-only Mess Announcements section for Students.
 * Zero create, edit, lock, or delete controls are exposed here.
 */
export function AnnouncementsSection() {
  const { hostelData } = useMessStore();
  const sorted = sortAnnouncementsForDisplay(hostelData.announcements);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
            <Megaphone className="h-4 w-4 text-slate-700" />
            Mess Announcements
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Official kitchen timing updates, menu notices, and post-meal surplus
            alerts from Mess Admin.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
          View Only
        </span>
      </div>

      {sorted.length === 0 ? (
        <EmptyState message="No mess announcements posted yet." />
      ) : (
        <div className="space-y-2.5">
          {sorted.map((item) => {
            const isFinished = item.status === "finished";
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 transition ${
                  isFinished
                    ? "border-slate-200 bg-slate-50/50 opacity-65"
                    : "border-slate-200 bg-slate-50/80"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <AnnouncementCategoryBadge category={item.category} />
                    {item.pinned && !isFinished && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        <Pin className="h-2.5 w-2.5" />
                        Pinned
                      </span>
                    )}
                    {isFinished && (
                      <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        Finished / Claimed
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {item.createdAt}
                  </span>
                </div>

                <h3 className="mt-2 text-sm font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">{item.message}</p>

                {(item.portionsLeft || item.effectiveFor) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.portionsLeft && (
                      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        {item.portionsLeft}
                      </span>
                    )}
                    {item.effectiveFor && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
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
