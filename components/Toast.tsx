"use client";

import { CheckCircle2, X } from "lucide-react";
import { useMessStore } from "@/lib/store";

export function Toast() {
  const { toastMessage, dismissToast } = useMessStore();

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-hairline bg-surface px-4 py-3 text-xs font-medium text-ink-primary shadow-sm"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A] dark:text-[#22C55E]" />
      <span className="flex-1">{toastMessage}</span>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="rounded p-0.5 text-ink-secondary hover:text-ink-primary cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
