import type {
  AnnouncementCategory,
  CostTier,
  IngredientStatus,
} from "@/lib/types";

const ANNOUNCEMENT_CATEGORY_CONFIG: Record<
  AnnouncementCategory,
  { label: string; style: string }
> = {
  surplus: {
    label: "Surplus Food",
    style: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  timing: {
    label: "Timing Change",
    style: "bg-amber-50 text-amber-800 border-amber-200",
  },
  menu: {
    label: "Menu Change",
    style: "bg-sky-50 text-sky-800 border-sky-200",
  },
  general: {
    label: "General",
    style: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export function AnnouncementCategoryBadge({
  category,
}: {
  category: AnnouncementCategory;
}) {
  const cfg = ANNOUNCEMENT_CATEGORY_CONFIG[category];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${cfg.style}`}
    >
      {cfg.label}
    </span>
  );
}

const COST_BADGE_STYLES: Record<CostTier, string> = {
  Low: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Medium: "bg-amber-50 text-amber-800 border-amber-200",
  High: "bg-rose-50 text-rose-700 border-rose-200",
};

export function CostTierBadge({
  tier,
  labelSuffix = " Cost",
}: {
  tier: CostTier;
  labelSuffix?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${COST_BADGE_STYLES[tier]}`}
    >
      {tier}
      {labelSuffix}
    </span>
  );
}

export function IngredientStatusBadge({
  name,
  status,
  buyLabel = "Need to Buy",
}: {
  name: string;
  status: IngredientStatus;
  buyLabel?: string;
}) {
  const style =
    status === "in-stock"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : status === "buy-list"
        ? "bg-sky-50 text-sky-700 border-sky-200"
        : "bg-rose-50 text-rose-700 border-rose-200";

  const statusText =
    status === "in-stock"
      ? "In-Stock"
      : status === "buy-list"
        ? buyLabel
        : "Not Procurable";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${style}`}
    >
      {name}: {statusText}
    </span>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}
