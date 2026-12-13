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
      className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg ring-1 ring-white/10"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
      <span className="flex-1">{toastMessage}</span>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="rounded p-0.5 text-slate-400 hover:text-white cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
