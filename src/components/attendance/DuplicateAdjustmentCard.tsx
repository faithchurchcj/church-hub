"use client";

import { useState } from "react";
import { Minus, Plus, UserMinus } from "lucide-react";
import { clampZoneCount } from "@/lib/attendance/utils";

interface DuplicateAdjustmentCardProps {
  secondRawTotal: number;
  adjustment: number;
  note: string;
  onChangeAdjustment: (value: number) => void;
  onChangeNote: (note: string) => void;
}

export function DuplicateAdjustmentCard({
  secondRawTotal,
  adjustment,
  note,
  onChangeAdjustment,
  onChangeNote,
}: DuplicateAdjustmentCardProps) {
  const [draftInput, setDraftInput] = useState<string | null>(null);
  const safeAdjustment = Math.max(0, adjustment || 0);
  const netSecondTotal = Math.max(0, secondRawTotal - safeAdjustment);
  const displayValue =
    draftInput !== null ? draftInput : String(safeAdjustment);

  return (
    <section
      aria-label="Subtract duplicate volunteers and members"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-900/70 p-4 sm:p-5 shadow-xs space-y-3.5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400">
              <UserMinus className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Subtract Duplicates (Attended 1st Service)
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Volunteers (worship team, greeters, tech, FaithKids) or members
            already counted in First Service.
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <button
            type="button"
            onClick={() =>
              onChangeAdjustment(Math.max(0, safeAdjustment - 1))
            }
            disabled={safeAdjustment === 0}
            aria-label="Decrease duplicate count"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition-all"
          >
            <Minus className="h-5 w-5" />
          </button>

          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            aria-label="Duplicate count from first service"
            value={displayValue}
            onFocus={(e) => {
              setDraftInput(String(safeAdjustment));
              e.currentTarget.select();
            }}
            onChange={(e) => {
              const raw = e.target.value.replace(/[^0-9]/g, "");
              setDraftInput(raw);
              if (raw !== "") {
                onChangeAdjustment(clampZoneCount(parseInt(raw, 10)));
              }
            }}
            onBlur={() => {
              if (draftInput === "") {
                onChangeAdjustment(0);
              }
              setDraftInput(null);
            }}
            className="h-12 w-16 sm:w-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-center text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <button
            type="button"
            onClick={() => onChangeAdjustment(safeAdjustment + 1)}
            aria-label="Increase duplicate count by 1"
            className="flex h-12 w-14 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 shadow-xs transition-all"
          >
            <Plus className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => onChangeAdjustment(safeAdjustment + 5)}
            aria-label="Add 5 to duplicate count"
            className="flex h-12 px-3.5 shrink-0 items-center justify-center rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-bold text-sm hover:bg-indigo-100 dark:hover:bg-indigo-900/60 active:scale-95 transition-all"
          >
            +5
          </button>
        </div>
      </div>

      {/* Live Raw vs Net Breakdown */}
      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 p-2.5 text-center">
        <div>
          <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
            2nd Raw
          </p>
          <p className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {secondRawTotal}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
            Duplicates
          </p>
          <p className="text-base font-bold text-rose-600 dark:text-rose-400 tabular-nums">
            -{safeAdjustment}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider font-semibold text-indigo-600 dark:text-indigo-400">
            2nd Net
          </p>
          <p className="text-base font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums">
            {netSecondTotal}
          </p>
        </div>
      </div>

      <input
        type="text"
        value={note}
        onChange={(e) => onChangeNote(e.target.value)}
        placeholder="Optional note (e.g., worship team, greeters, sound, FaithKids)..."
        aria-label="Duplicate volunteers note"
        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </section>
  );
}
