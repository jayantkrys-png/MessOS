"use client";

import { useState } from "react";
import { Download, Search } from "lucide-react";
import { EmptyState } from "@/components/ui/Badges";
import { HOSTEL_BASE_STRENGTH } from "@/data/seed";
import {
  getCurrentMealId,
  getMealHeadcount,
  getMealLifetimeStats,
  norm,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { ChangeHistoryCategory } from "@/lib/types";

type ChangeFilter = "All" | ChangeHistoryCategory;

const CHANGE_FILTERS: ChangeFilter[] = [
  "All",
  "Cutoffs",
  "Stock",
  "Access",
  "Surplus",
  "Menu",
];

export function PastRecordsTab() {
  const { hostelData, activeHostel, todayName, currentMealType } =
    useMessStore();

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [changeFilter, setChangeFilter] = useState<ChangeFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [rangeLabel] = useState("Last 7 Days");

  const capacity = activeHostel?.capacity ?? HOSTEL_BASE_STRENGTH;
  const currentMealId = getCurrentMealId(
    hostelData.menu,
    todayName,
    currentMealType,
  );
  const currentHc = getMealHeadcount(
    currentMealId,
    hostelData.skips,
    capacity,
  );

  // Sync Today's live point cleanly into the 7-day history
  const points = hostelData.headcountHistory.map((pt) =>
    pt.day === todayName
      ? {
          ...pt,
          eating: currentHc.eating,
          skipped: currentHc.skipping,
          total: capacity,
        }
      : pt,
  );

  const avgEatingPct =
    points.length > 0
      ? Math.round(
          (points.reduce(
            (sum, p) => sum + p.eating / Math.max(1, p.total),
            0,
          ) /
            points.length) *
            100,
        )
      : 85;

  const ratedMeals = hostelData.menu
    .map((m) =>
      getMealLifetimeStats(m, hostelData.feedback, hostelData.liveReviews),
    )
    .filter((s) => s.avg !== null);
  const weeklyAvgRating =
    ratedMeals.length > 0
      ? ratedMeals.reduce((sum, s) => sum + (s.avg ?? 0), 0) / ratedMeals.length
      : 4.1;

  const filteredChanges = hostelData.changeHistory.filter((entry) => {
    if (changeFilter !== "All" && entry.category !== changeFilter) return false;
    const q = norm(searchQuery);
    if (!q) return true;
    return (
      norm(entry.doneBy).includes(q) ||
      norm(entry.details).includes(q) ||
      norm(entry.category).includes(q)
    );
  });

  const handleDownloadCsv = () => {
    const lines = [
      ["Section", "Day/Time", "Actor/Category", "Metric/Details"].join(","),
      ...points.map((p) =>
        [
          "Headcount",
          p.day,
          `Total ${p.total}`,
          `Eating ${p.eating} / Skipped ${p.skipped}`,
        ].join(","),
      ),
      ...hostelData.changeHistory.map((c) =>
        [
          "Change Log",
          `"${c.time12h}"`,
          `"${c.doneBy} (${c.category})"`,
          `"${c.details.replace(/"/g, '""')}"`,
        ].join(","),
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(activeHostel?.name ?? "messos").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-records.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // SVG chart coordinate math
  const width = 680;
  const height = 220;
  const padX = 36;
  const padTop = 24;
  const padBottom = 34;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;
  const maxTotal = Math.max(capacity, ...points.map((p) => p.total), 10);

  const coords = points.map((p, idx) => {
    const x =
      points.length > 1
        ? padX + (idx / (points.length - 1)) * chartW
        : padX + chartW / 2;
    const y = padTop + chartH - (p.eating / maxTotal) * chartH;
    return { x, y, point: p };
  });

  const linePath =
    coords.length > 1
      ? coords.reduce((path, c, i) => {
          if (i === 0) return `M ${c.x} ${c.y}`;
          const prev = coords[i - 1];
          const cx = (prev.x + c.x) / 2;
          return `${path} C ${cx} ${prev.y}, ${cx} ${c.y}, ${c.x} ${c.y}`;
        }, "")
      : "";

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${padTop + chartH} L ${coords[0].x} ${padTop + chartH} Z`
      : "";

  const hovered = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="space-y-6">
      {/* Header Row with Subtle Outlined Download Excel */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-secondary">
          <span>Period:</span>
          <span className="font-mono font-semibold text-ink-primary">
            {rangeLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-primary transition hover:border-forest cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-ink-secondary" />
          Download Excel
        </button>
      </div>

      {/* Top 3 Understated Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-hairline bg-surface p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-ink-secondary">
            Weekly Avg Eating
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-forest dark:text-[#4ADE80]">
            {avgEatingPct}%
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary">
            Across 7 service days
          </div>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-ink-secondary">
            Weekly Avg Rating
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
            ★ {weeklyAvgRating.toFixed(1)}
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary">
            Student weighted average
          </div>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-ink-secondary">
            Extra Food Saved This Week
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-terracotta">
            {hostelData.weeklyExtraSavedKg} kg
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary">
            Claimed via student alerts
          </div>
        </div>
      </div>

      {/* Middle Card: HEADCOUNT HISTORY (Interactive Line/Area Chart) */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              HEADCOUNT HISTORY
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Hover over any day to inspect exact Eating, Skipped, and Total
              Student counts.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-ink-secondary">
            Capacity {capacity}
          </span>
        </div>

        <div className="relative w-full overflow-x-auto">
          <div className="relative min-w-[540px]">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-56 w-full select-none overflow-visible"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id="headcountAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--forest)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--forest)" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal grid hairlines */}
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = padTop + chartH - ratio * chartH;
                return (
                  <line
                    key={ratio}
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke="var(--hairline)"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Area + Smooth Line */}
              {areaPath && (
                <path d={areaPath} fill="url(#headcountAreaFill)" />
              )}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="var(--forest)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              )}

              {/* Hovered vertical dashed hairline */}
              {hovered && (
                <line
                  x1={hovered.x}
                  y1={padTop}
                  x2={hovered.x}
                  y2={padTop + chartH}
                  stroke="var(--ink-secondary)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              )}

              {/* Interactive day points + X labels */}
              {coords.map((c, idx) => {
                const isHovered = hoveredIdx === idx;
                return (
                  <g
                    key={c.point.day}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                  >
                    <rect
                      x={c.x - chartW / 14}
                      y={0}
                      width={chartW / 7}
                      height={height}
                      fill="transparent"
                    />
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isHovered ? 5.5 : 3.5}
                      fill={isHovered ? "var(--forest)" : "var(--surface)"}
                      stroke="var(--forest)"
                      strokeWidth="2"
                    />
                    <text
                      x={c.x}
                      y={height - 8}
                      textAnchor="middle"
                      className="fill-[var(--ink-secondary)] font-mono text-[11px]"
                    >
                      {c.point.day.slice(0, 3)}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Floating Hover Tooltip */}
            {hovered && (
              <div
                role="status"
                className="pointer-events-none absolute top-2 z-10 w-48 -translate-x-1/2 rounded-xl border border-hairline bg-surface p-3 text-xs shadow-sm"
                style={{
                  left: `${(hovered.x / width) * 100}%`,
                }}
              >
                <div className="font-semibold text-ink-primary">
                  {hovered.point.day}
                </div>
                <div className="mt-1.5 space-y-1 font-mono text-[11px] tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Eating</span>
                    <span className="font-semibold text-forest dark:text-[#4ADE80]">
                      {hovered.point.eating}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Skipped</span>
                    <span className="font-semibold text-crimson">
                      {hovered.point.skipped}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-hairline pt-1">
                    <span className="text-ink-secondary">Total Students</span>
                    <span className="font-semibold text-ink-primary">
                      {hovered.point.total}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Card: CHANGE HISTORY */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3.5">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              CHANGE HISTORY
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Chronological audit log of lock times, stock changes, access
              actions, extra food, and menu updates.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-secondary" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search actor or event..."
              className="w-full rounded-xl border border-hairline bg-canvas py-1.5 pr-3 pl-8 text-xs text-ink-primary outline-none focus:border-forest"
            />
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-1.5">
          {CHANGE_FILTERS.map((cat) => {
            const active = changeFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setChangeFilter(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "border-forest bg-forest text-white"
                    : "border-hairline bg-surface-subtle text-ink-secondary hover:text-ink-primary"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filteredChanges.length === 0 ? (
          <EmptyState message="No audit events match your filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  <th className="py-2.5 pr-4">Time</th>
                  <th className="py-2.5 pr-4">Done By</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5">Event Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredChanges.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3 pr-4 font-mono tabular-nums text-ink-secondary">
                      {entry.time12h}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-ink-primary">
                      {entry.doneBy}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                        {entry.category}
                      </span>
                    </td>
                    <td className="py-3 text-ink-primary">{entry.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
