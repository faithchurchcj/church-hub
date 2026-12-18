"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import { APP_CONFIG } from "@/config/app";

export function InstructionsBanner() {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <section
      aria-label="Counting instructions"
      className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/35 shadow-xs overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-amber-100/60 dark:hover:bg-amber-900/30 transition-colors min-h-[48px]"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300">
            <Info className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-950 dark:text-amber-100">
              Counting Instructions
            </p>
            {!isExpanded && (
              <p className="text-xs text-amber-800 dark:text-amber-300/80">
                Tap to view when &amp; how to count
              </p>
            )}
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300 shrink-0">
          <span>{isExpanded ? "Hide" : "Show"}</span>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </span>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-1 border-t border-amber-200/70 dark:border-amber-800/50">
          <ol className="space-y-2 text-sm text-amber-950 dark:text-amber-100/90">
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 text-xs font-bold mt-0.5">
                1
              </span>
              <span>
                Count during the{" "}
                <strong className="font-bold">
                  LAST worship song in the set PRIOR to the Pastoral Prayer
                </strong>{" "}
                (not at the end of the service).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 text-xs font-bold mt-0.5">
                2
              </span>
              <span>
                Count <strong className="font-bold">EVERY person</strong> and
                turn these numbers in to{" "}
                <strong className="font-bold">{APP_CONFIG.pastorName}</strong>{" "}
                at the end of the service.
              </span>
            </li>
          </ol>
        </div>
      )}
    </section>
  );
}
