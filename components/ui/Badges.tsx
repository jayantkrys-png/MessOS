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
    style:
      "border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309] dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/15 dark:text-[#FBBF24]",
  },
  timing: {
    label: "Timing Change",
    style:
      "border-[#D97706]/25 bg-[#D97706]/10 text-[#92400E] dark:border-[#F59E0B]/25 dark:bg-[#F59E0B]/15 dark:text-[#FCD34D]",
  },
  menu: {
    label: "Menu Change",
    style:
      "border-[#16A34A]/25 bg-[#16A34A]/10 text-[#15803D] dark:border-[#22C55E]/25 dark:bg-[#22C55E]/15 dark:text-[#4ADE80]",
  },
  general: {
    label: "General",
    style:
      "border-hairline bg-surface-subtle text-ink-secondary",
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
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${cfg.style}`}
    >
      {cfg.label}
    </span>
  );
}

const COST_BADGE_STYLES: Record<CostTier, string> = {
  Low: "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:border-[#22C55E]/30 dark:bg-[#22C55E]/15 dark:text-[#4ADE80]",
  Medium:
    "border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309] dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/15 dark:text-[#FBBF24]",
  High: "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#B91C1C] dark:border-[#EF4444]/30 dark:bg-[#EF4444]/15 dark:text-[#F87171]",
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
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${COST_BADGE_STYLES[tier]}`}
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
      ? "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:border-[#22C55E]/30 dark:bg-[#22C55E]/15 dark:text-[#4ADE80]"
      : status === "buy-list"
        ? "border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309] dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/15 dark:text-[#FBBF24]"
        : "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#B91C1C] dark:border-[#EF4444]/30 dark:bg-[#EF4444]/15 dark:text-[#F87171]";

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
    <div className="rounded-xl border border-dashed border-hairline bg-surface-subtle/60 px-4 py-6 text-center text-xs text-ink-secondary">
      {message}
    </div>
  );
}
