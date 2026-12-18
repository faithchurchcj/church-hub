"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { CountingZoneConfig } from "@/config/app";
import { clampZoneCount } from "@/lib/attendance/utils";

interface ZoneCounterRowProps {
  zone: CountingZoneConfig;
  count: number;
  note?: string;
  onChangeCount: (nextCount: number) => void;
  onChangeNote?: (nextNote: string) => void;
}

export function ZoneCounterRow({
  zone,
  count,
  note = "",
  onChangeCount,
  onChangeNote,
}: ZoneCounterRowProps) {
  const [draftInput, setDraftInput] = useState<string | null>(null);

  const displayValue = draftInput !== null ? draftInput : String(count);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    setDraftInput(raw);
    if (raw !== "") {
      onChangeCount(clampZoneCount(parseInt(raw, 10)));
    }
  };

  const handleInputBlur = () => {
    if (draftInput === "") {
      onChangeCount(0);
    }
    setDraftInput(null);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Zone label & optional subtitle */}
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
            {zone.label}
          </h3>
          {zone.subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 italic">
              {zone.subtitle}
            </p>
          )}
        </div>

        {/* Fast counting controls */}
        <div className="flex items-center justify-between sm:justify-end gap-2">
          <button
            type="button"
            onClick={() => onChangeCount(Math.max(0, count - 1))}
            disabled={count === 0}
            aria-label={`Decrease ${zone.label}`}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition-all"
          >
            <Minus className="h-5 w-5" />
          </button>

          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            aria-label={`${zone.label} count`}
            value={displayValue}
            onFocus={(e) => {
              setDraftInput(String(count));
              e.currentTarget.select();
            }}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            className="h-12 w-16 sm:w-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-center text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />

          <button
            type="button"
            onClick={() => onChangeCount(count + 1)}
            aria-label={`Increase ${zone.label} by 1`}
            className="flex h-12 w-14 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 shadow-xs transition-all"
          >
            <Plus className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => onChangeCount(count + 5)}
            aria-label={`Add 5 to ${zone.label}`}
            className="flex h-12 px-3.5 shrink-0 items-center justify-center rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-bold text-sm hover:bg-indigo-100 dark:hover:bg-indigo-900/60 active:scale-95 transition-all"
          >
            +5
          </button>
        </div>
      </div>

      {zone.hasNote && onChangeNote && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <input
            type="text"
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
            placeholder="Optional short note (e.g., overflow, sound booth)..."
            aria-label={`${zone.label} note`}
            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
      )}
    </div>
  );
}
