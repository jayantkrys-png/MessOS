"use client";

import { useState } from "react";
import { CheckCircle2, Flame, Megaphone, Send, XCircle } from "lucide-react";
import { EmptyState } from "@/components/ui/Badges";
import { parse12hTimeInput } from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { AnnouncementCategory, MealType } from "@/lib/types";

type NoticeComposerTab = "surplus" | "general";

export function AnnouncementsTab() {
  const {
    hostelData,
    activeHostel,
    addAnnouncement,
    endAnnouncement,
  } = useMessStore();

  const [composerTab, setComposerTab] =
    useState<NoticeComposerTab>("surplus");
  const [whichMeal, setWhichMeal] = useState<MealType>("Lunch");
  const [noticeCategory, setNoticeCategory] =
    useState<Exclude<AnnouncementCategory, "surplus">>("timing");
  const [title, setTitle] = useState("");
  const [portionsLeft, setPortionsLeft] = useState("~20 servings");
  const [pickupFrom, setPickupFrom] = useState("2:00 PM");
  const [pickupUntil, setPickupUntil] = useState("2:45 PM");
  const [message, setMessage] = useState("");
  const [pinned, setPinned] = useState(false);
  const [timeError, setTimeError] = useState<string | null>(null);

  const activeSurplus = hostelData.announcements.find(
    (a) => a.category === "surplus" && a.status === "active",
  );
  const activePreview =
    activeSurplus ??
    hostelData.announcements.find((a) => a.status === "active") ??
    null;

  const capacity = activeHostel?.capacity ?? 120;
  const seenCount = activePreview?.seenByCount ?? Math.round(capacity * 0.65);
  const seenTotal = activePreview?.seenByTotal ?? capacity;
  const seenPct = Math.min(
    100,
    Math.round((seenCount / Math.max(1, seenTotal)) * 100),
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTimeError(null);

    if (composerTab === "surplus") {
      const fromParsed = parse12hTimeInput(pickupFrom, "PM");
      const untilParsed = parse12hTimeInput(pickupUntil, "PM");
      if (!fromParsed.ok || !untilParsed.ok) {
        setTimeError(
          "Enter valid 12-hour Pickup Times such as 2:00 PM and 2:45 PM.",
        );
        return;
      }

      const finalTitle =
        title.trim() || `Extra ${whichMeal} Portions at Main Counter`;
      const ok = addAnnouncement({
        category: "surplus",
        title: finalTitle,
        message: message.trim() || "Extra hot batch available for pickup.",
        mealType: whichMeal,
        portionsLeft: portionsLeft.trim(),
        pickupFrom: fromParsed.label12h,
        pickupUntil: untilParsed.label12h,
        pinned,
      });
      if (ok) {
        setTitle("");
        setMessage("");
        setPinned(false);
      }
      return;
    }

    const ok = addAnnouncement({
      category: noticeCategory,
      title,
      message,
      mealType: whichMeal,
      effectiveFor: `${whichMeal} Notice`,
      pinned,
    });
    if (ok) {
      setTitle("");
      setMessage("");
      setPinned(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* TOP 7/5 SPLIT */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT (7 cols): SEND A NOTICE */}
        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3.5">
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                SEND A NOTICE
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                Publish extra food pickup alerts or schedule notices directly to
                Student View.
              </p>
            </div>
            <div className="inline-flex rounded-full border border-hairline bg-surface-subtle p-0.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setComposerTab("surplus");
                  setTimeError(null);
                }}
                className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                  composerTab === "surplus"
                    ? "bg-forest text-white"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                Surplus Food Alert
              </button>
              <button
                type="button"
                onClick={() => {
                  setComposerTab("general");
                  setTimeError(null);
                }}
                className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                  composerTab === "general"
                    ? "bg-forest text-white"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                Schedule &amp; General Notice
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs">
                <span className="mb-1 block font-medium text-ink-secondary">
                  Which Meal
                </span>
                <select
                  value={whichMeal}
                  onChange={(e) => setWhichMeal(e.target.value as MealType)}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Snacks">Snacks</option>
                  <option value="Dinner">Dinner</option>
                </select>
              </label>

              {composerTab === "surplus" ? (
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    How Much Left
                  </span>
                  <input
                    type="text"
                    value={portionsLeft}
                    onChange={(e) => setPortionsLeft(e.target.value)}
                    placeholder="e.g. ~20 servings"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-sm text-ink-primary outline-none focus:border-forest"
                  />
                </label>
              ) : (
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Notice Type
                  </span>
                  <select
                    value={noticeCategory}
                    onChange={(e) =>
                      setNoticeCategory(
                        e.target.value as Exclude<
                          AnnouncementCategory,
                          "surplus"
                        >,
                      )
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
                  >
                    <option value="timing">Timing Change</option>
                    <option value="menu">Menu Change</option>
                    <option value="general">General Notice</option>
                  </select>
                </label>
              )}
            </div>

            {composerTab === "surplus" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Pickup Time · From (12h)
                  </span>
                  <input
                    type="text"
                    value={pickupFrom}
                    onChange={(e) => {
                      setPickupFrom(e.target.value);
                      setTimeError(null);
                    }}
                    placeholder="2:00 PM"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-sm text-ink-primary outline-none focus:border-forest"
                  />
                </label>
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Pickup Time · Until (12h)
                  </span>
                  <input
                    type="text"
                    value={pickupUntil}
                    onChange={(e) => {
                      setPickupUntil(e.target.value);
                      setTimeError(null);
                    }}
                    placeholder="2:45 PM"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-sm text-ink-primary outline-none focus:border-forest"
                  />
                </label>
              </div>
            )}

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-ink-secondary">
                Headline
              </span>
              <input
                type="text"
                required={composerTab === "general"}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  composerTab === "surplus"
                    ? "e.g. Extra Rajma Chawal at Counter 2"
                    : "e.g. Sunday Breakfast starts at 9:00 AM"
                }
                className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block font-medium text-ink-secondary">
                Message for Students
              </span>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a concise update for hostel residents..."
                className="w-full resize-none rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary outline-none focus:border-forest"
              />
            </label>

            {timeError && (
              <p className="text-xs font-medium text-crimson">{timeError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="h-4 w-4 rounded border-hairline accent-forest"
                />
                Pin to top of Student View
              </label>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-terracotta px-4 py-2 text-xs font-medium text-white transition hover:bg-terracotta-hover cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {composerTab === "surplus"
                  ? "Send Extra Food Alert"
                  : "Publish Notice"}
              </button>
            </div>
          </form>
        </section>

        {/* RIGHT (5 cols): SHOWING TO STUDENTS NOW */}
        <section className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
          <div>
            <div className="mb-4 border-b border-hairline pb-3.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                Showing to Students Now
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                Live preview of what students see at the top of their app.
              </p>
            </div>

            {!activePreview ? (
              <EmptyState message="No active student banner is live right now." />
            ) : (
              <div className="space-y-4">
                {/* Live Terracotta Student Banner Preview */}
                <div className="rounded-2xl border border-terracotta/30 bg-apricot p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-terracotta/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-terracotta">
                      {activePreview.category === "surplus" ? (
                        <Flame className="h-3 w-3" />
                      ) : (
                        <Megaphone className="h-3 w-3" />
                      )}
                      {activePreview.category === "surplus"
                        ? "Extra Food Available"
                        : "Mess Notice"}
                    </span>
                    {activePreview.portionsLeft && (
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-terracotta">
                        {activePreview.portionsLeft}
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 text-sm font-semibold text-ink-primary">
                    {activePreview.title}
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {activePreview.message}
                  </p>
                  {activePreview.effectiveFor && (
                    <div className="mt-2 font-mono text-[11px] tabular-nums text-ink-secondary">
                      {activePreview.effectiveFor}
                    </div>
                  )}
                </div>

                {/* Seen By Progress Bar */}
                <div className="rounded-xl border border-hairline bg-surface-subtle p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-secondary">
                      Seen By Students
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-ink-primary">
                      {seenCount}/{seenTotal} ({seenPct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-hairline">
                    <div
                      className="h-full rounded-full bg-forest transition-all"
                      style={{ width: `${seenPct}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {activePreview && (
            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-hairline pt-4">
              <button
                type="button"
                onClick={() => endAnnouncement(activePreview.id, "claimed")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-forest px-3 py-2 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                All Food Taken
              </button>
              <button
                type="button"
                onClick={() => endAnnouncement(activePreview.id, "expired")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-medium text-crimson transition hover:border-crimson cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
                End Early
              </button>
            </div>
          )}
        </section>
      </div>

      {/* BOTTOM FULL-WIDTH CARD: RECENT BROADCAST HISTORY */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between border-b border-hairline pb-3">
          <h3 className="text-sm font-semibold text-ink-primary">
            Recent Broadcast History
          </h3>
          <span className="font-mono text-xs tabular-nums text-ink-secondary">
            {hostelData.announcements.length} total
          </span>
        </div>

        {hostelData.announcements.length === 0 ? (
          <EmptyState message="No notices sent yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  <th className="py-2.5 pr-4">Time</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Notice</th>
                  <th className="py-2.5 pr-4">Seen By</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {hostelData.announcements.map((ann) => {
                  const typeLabel =
                    ann.category === "surplus"
                      ? "Extra Food"
                      : ann.category === "timing"
                        ? "Timing"
                        : ann.category === "menu"
                          ? "Menu"
                          : "General";
                  const seen = ann.seenByCount ?? 0;
                  const total = ann.seenByTotal ?? capacity;
                  return (
                    <tr key={ann.id}>
                      <td className="py-3 pr-4 font-mono tabular-nums text-ink-secondary">
                        {ann.createdAt}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                            ann.category === "surplus"
                              ? "bg-terracotta/15 text-terracotta"
                              : "border border-hairline bg-surface-subtle text-ink-secondary"
                          }`}
                        >
                          {typeLabel}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-ink-primary">
                          {ann.title}
                        </div>
                        <div className="text-[11px] text-ink-secondary">
                          {ann.portionsLeft
                            ? `${ann.portionsLeft} · `
                            : ""}
                          {ann.effectiveFor ?? ann.message}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-ink-secondary">
                        {seen}/{total}
                      </td>
                      <td className="py-3 text-right">
                        {ann.status === "active" ? (
                          <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-[10px] font-medium text-forest dark:text-[#4ADE80]">
                            Live
                          </span>
                        ) : ann.endReason === "claimed" ? (
                          <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-[10px] font-medium text-forest dark:text-[#4ADE80]">
                            Claimed
                          </span>
                        ) : (
                          <span className="rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                            Expired
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
