"use client";

import { useState } from "react";
import { parse12hTimeInput, to12hParts } from "@/lib/logic";

interface Time12hInputProps {
  id?: string;
  label?: string;
  initial24h: string;
  buttonLabel?: string;
  onApply: (hhmm24: string) => void;
}

export function Time12hInput({
  id,
  label,
  initial24h,
  buttonLabel = "Set Time",
  onApply,
}: Time12hInputProps) {
  const initialParts = to12hParts(initial24h);
  const [timeText, setTimeText] = useState(initialParts.timeText);
  const [period, setPeriod] = useState<"AM" | "PM">(initialParts.period);
  const [error, setError] = useState<string | null>(null);

  const handleTextChange = (val: string) => {
    setTimeText(val);
    setError(null);
    const trailingPeriod = /\b(am|pm)\s*$/i.exec(val);
    if (trailingPeriod) {
      setPeriod(trailingPeriod[1].toUpperCase() as "AM" | "PM");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = parse12hTimeInput(timeText, period);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    setPeriod(res.period);
    onApply(res.hhmm24);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-[11px] font-medium text-ink-secondary"
        >
          {label}
        </label>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={id}
          type="text"
          inputMode="text"
          value={timeText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="e.g. 11:45"
          aria-label={label ?? "12-hour time"}
          className="w-28 rounded-xl border border-hairline bg-canvas px-3 py-1.5 font-mono text-xs tabular-nums text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
        />

        <div
          role="group"
          aria-label="AM or PM"
          className="inline-flex rounded-xl border border-hairline bg-surface-subtle p-0.5 font-mono text-[11px]"
        >
          {(["AM", "PM"] as const).map((p) => {
            const active = period === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPeriod(p);
                  setError(null);
                }}
                className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
                  active
                    ? "bg-forest text-white"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          className="rounded-xl bg-forest px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
        >
          {buttonLabel}
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="text-[11px] font-medium text-[#DC2626] dark:text-[#EF4444]"
        >
          {error}
        </p>
      )}
    </form>
  );
}
