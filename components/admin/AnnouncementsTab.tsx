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
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
      <div className="mb-5 border-b border-slate-200 pb-3.5">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
          <Megaphone className="h-4 w-4 text-slate-700" />
          Announcements &amp; Surplus Food
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Broadcast post-meal surplus food alerts, timing shifts, or menu updates
          to Student View (strictly view-only for students). Active Surplus
          alerts and pinned items appear in the urgent top banner.
        </p>
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="mb-6 space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            Broadcast New Announcement
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-slate-900"
            />
            Pin to top
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <label className="block text-xs sm:col-span-4">
            <span className="mb-1 block font-semibold text-slate-700">
              Category
            </span>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as AnnouncementCategory)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs sm:col-span-8">
            <span className="mb-1 block font-semibold text-slate-700">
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
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
            />
          </label>
        </div>

        {category === "surplus" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-slate-700">
                Approx. Portions Left (optional)
              </span>
              <input
                type="text"
                value={portionsLeft}
                onChange={(e) => setPortionsLeft(e.target.value)}
                placeholder="e.g., ~20 plates"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-slate-700">
                Pickup Cutoff Time (optional)
              </span>
              <input
                type="text"
                value={effectiveFor}
                onChange={(e) => setEffectiveFor(e.target.value)}
                placeholder="e.g., Pickup until 10:15 PM"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
              />
            </label>
          </div>
        ) : (
          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-slate-700">
              Effective For (optional)
            </span>
            <input
              type="text"
              value={effectiveFor}
              onChange={(e) => setEffectiveFor(e.target.value)}
              placeholder="e.g., Tomorrow · Breakfast"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
            />
          </label>
        )}

        <label className="block text-xs">
          <span className="mb-1 block font-semibold text-slate-700">
            Short Message
          </span>
          <input
            type="text"
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Clear operational details for students..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
          >
            <Megaphone className="h-3.5 w-3.5" />
            Broadcast Announcement
          </button>
        </div>
      </form>

      {/* Active & Past Broadcasts List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Active &amp; Recent Broadcasts
          </h3>
          <span className="text-xs text-slate-500">
            {hostelData.announcements.filter((a) => a.status === "active").length}{" "}
            active
          </span>
        </div>

        {sorted.length === 0 ? (
          <EmptyState message="No announcements published yet." />
        ) : (
          <div className="space-y-2.5">
            {sorted.map((item) => {
              const isFinished = item.status === "finished";
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-start ${
                    isFinished
                      ? "border-slate-200 bg-slate-50/50 opacity-75"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AnnouncementCategoryBadge category={item.category} />
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          isFinished
                            ? "border-slate-300 bg-slate-100 text-slate-600"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {isFinished ? "Finished / Claimed" : "Active"}
                      </span>
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          <Pin className="h-2.5 w-2.5" />
                          Pinned
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">
                        · {item.createdAt}
                      </span>
                    </div>

                    <div className="text-sm font-bold text-slate-900">
                      {item.title}
                    </div>
                    <p className="text-xs text-slate-600">{item.message}</p>

                    {(item.portionsLeft || item.effectiveFor) && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {item.portionsLeft && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                            {item.portionsLeft}
                          </span>
                        )}
                        {item.effectiveFor && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            <Clock className="h-3 w-3" />
                            {item.effectiveFor}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Admin-Only Lifecycle Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                    {item.category === "surplus" && (
                      <button
                        type="button"
                        onClick={() => toggleAnnouncementStatus(item.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          isFinished
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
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
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        item.pinned
                          ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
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
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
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
