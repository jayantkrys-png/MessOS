"use client";

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

export interface RemoveMemberTarget {
  id: string;
  fullName: string;
  kind: "staff" | "student";
}

interface RemoveMemberModalProps {
  target: RemoveMemberTarget | null;
  hostelName: string;
  onCancel: () => void;
  onConfirm: (userId: string) => void;
}

export function RemoveMemberModal({
  target,
  hostelName,
  onCancel,
  onConfirm,
}: RemoveMemberModalProps) {
  useEffect(() => {
    if (!target) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [target, onCancel]);

  if (!target) return null;

  const title =
    target.kind === "staff" ? "Remove Mess Staff?" : "Remove Student?";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="remove-member-title"
        className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-crimson/10 text-crimson">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2
              id="remove-member-title"
              className="text-lg font-semibold tracking-tight text-ink-primary"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel removal"
            className="rounded-lg border border-hairline p-1.5 text-ink-secondary transition hover:text-ink-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
          Are you sure you want to remove{" "}
          <span className="font-semibold text-ink-primary">
            {target.fullName}
          </span>{" "}
          from{" "}
          <span className="font-semibold text-ink-primary">{hostelName}</span>?
          They will lose access immediately.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-hairline bg-surface px-4 py-2 text-xs font-medium text-ink-primary transition hover:border-ink-secondary/40 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(target.id);
              onCancel();
            }}
            className="rounded-xl bg-crimson px-4 py-2 text-xs font-medium text-white transition hover:opacity-90 cursor-pointer"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
