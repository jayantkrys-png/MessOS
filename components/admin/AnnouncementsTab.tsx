"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Megaphone,
  Pin,
  PinOff,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { AnnouncementCategoryBadge, EmptyState } from "@/components/ui/Badges";
import { sortAnnouncementsForDisplay } from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { AnnouncementCategory } from "@/lib/types";

const CATEGORY_OPTIONS: { value: AnnouncementCategory; label: string }[] = [
  { value: "surplus", label: "Surplus Food" },
  { value: "timing", label: "Timing Change" },
  { value: "menu", label: "Menu Change" },
  { value: "general", label: "General" },
];

export function AnnouncementsTab() {
  const {
    hostelData,
    addAnnouncement,
    toggleAnnouncementStatus,
    togglePinAnnouncement,
    deleteAnnouncement,
  } = useMessStore();

  const [category, setCategory] = useState<AnnouncementCategory>("surplus");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [portionsLeft, setPortionsLeft] = useState("");
  const [effectiveFor, setEffectiveFor] = useState("");
  const [pinned, setPinned] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = addAnnouncement({
      category,
      title,
      message,
      portionsLeft,
      effectiveFor,
      pinned,
    });
    if (ok) {
      setTitle("");
      setMessage("");
      setPortionsLeft("");
      setEffectiveFor("");
      setPinned(false);
    }
  };

  const sorted = sortAnnouncementsForDisplay(hostelData.announcements);

  return (
    <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
      <div className="mb-5 border-b border-hairline pb-3.5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink-primary">
          <Megaphone className="h-4 w-4 text-forest" />
          Announcements &amp; Surplus Food
        </h2>
        <p className="mt-0.5 text-xs text-ink-secondary">
          Broadcast post-meal surplus alerts, timing shifts, or menu updates to
          Student View (strictly view-only for students).
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mb-6 space-y-3.5 rounded-xl border border-hairline bg-surface-subtle/70 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink-primary">
            Broadcast New Announcement
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="h-4 w-4 rounded border-hairline accent-forest"
            />
            Pin to top
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <label className="block text-xs sm:col-span-4">
            <span className="mb-1 block font-medium text-ink-secondary">
              Category
            </span>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as AnnouncementCategory)
              }
              className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs sm:col-span-8">
            <span className="mb-1 block font-medium text-ink-secondary">
              Title
            </span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                category === "surplus"
                  ? "e.g., Extra Dal Tadka & Jeera Rice at Counter 1"
                  : "e.g., Tomorrow Breakfast Timing Update"
              }
              className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
            />
          </label>
        </div>

        {category === "surplus" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-ink-secondary">
                Approx. Portions Left (optional)
              </span>
              <input
                type="text"
                value={portionsLeft}
                onChange={(e) => setPortionsLeft(e.target.value)}
                placeholder="e.g., ~20 plates"
                className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-ink-secondary">
                Pickup Cutoff Time (optional)
              </span>
              <input
                type="text"
                value={effectiveFor}
                onChange={(e) => setEffectiveFor(e.target.value)}
                placeholder="e.g., Until 10:15 PM"
                className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
              />
            </label>
          </div>
        ) : (
          <label className="block text-xs">
            <span className="mb-1 block font-medium text-ink-secondary">
              Effective For (optional)
            </span>
            <input
              type="text"
              value={effectiveFor}
              onChange={(e) => setEffectiveFor(e.target.value)}
              placeholder="e.g., Tomorrow · Breakfast"
              className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
            />
          </label>
        )}

        <label className="block text-xs">
          <span className="mb-1 block font-medium text-ink-secondary">
            Short Message
          </span>
          <input
            type="text"
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Clear operational details for students..."
            className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
          >
            <Megaphone className="h-3.5 w-3.5" />
            Broadcast Announcement
          </button>
        </div>
      </form>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink-primary">
            Active &amp; Recent Broadcasts
          </h3>
          <span className="font-mono text-xs tabular-nums text-ink-secondary">
            {hostelData.announcements.filter((a) => a.status === "active").length}{" "}
            active
          </span>
        </div>

        {sorted.length === 0 ? (
          <EmptyState message="No announcements published yet." />
        ) : (
          <div className="divide-y divide-hairline">
            {sorted.map((item) => {
              const isFinished = item.status === "finished";
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-start ${
                    isFinished ? "opacity-65" : ""
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AnnouncementCategoryBadge category={item.category} />
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          isFinished
                            ? "border-hairline bg-surface-subtle text-ink-secondary"
                            : "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
                        }`}
                      >
                        {isFinished ? "Finished / Claimed" : "Active"}
                      </span>
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2 py-0.5 text-[10px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                          <Pin className="h-2.5 w-2.5" />
                          Pinned
                        </span>
                      )}
                      <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                        · {item.createdAt}
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-ink-primary">
                      {item.title}
                    </div>
                    <p className="text-xs text-ink-secondary">{item.message}</p>

                    {(item.portionsLeft || item.effectiveFor) && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {item.portionsLeft && (
                          <span className="rounded-full border border-[#D97706]/30 bg-surface-subtle px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                            {item.portionsLeft}
                          </span>
                        )}
                        {item.effectiveFor && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface-subtle px-2 py-0.5 font-mono text-[11px] tabular-nums text-ink-secondary">
                            <Clock className="h-3 w-3" />
                            {item.effectiveFor}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                    {item.category === "surplus" && (
                      <button
                        type="button"
                        onClick={() => toggleAnnouncementStatus(item.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                          isFinished
                            ? "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
                            : "border-hairline bg-surface text-ink-primary hover:border-forest"
                        }`}
                      >
                        {isFinished ? (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reopen
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Finished
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => togglePinAnnouncement(item.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                        item.pinned
                          ? "border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309] dark:text-[#FBBF24]"
                          : "border-hairline bg-surface text-ink-secondary hover:text-ink-primary"
                      }`}
                    >
                      {item.pinned ? (
                        <>
                          <PinOff className="h-3.5 w-3.5" />
                          Unpin
                        </>
                      ) : (
                        <>
                          <Pin className="h-3.5 w-3.5" />
                          Pin
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteAnnouncement(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-1.5 text-xs font-medium text-[#DC2626] dark:text-[#EF4444] transition hover:bg-[#DC2626]/15 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
