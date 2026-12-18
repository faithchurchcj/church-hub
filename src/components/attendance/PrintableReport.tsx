"use client";

import { APP_CONFIG, COUNTING_ZONES } from "@/config/app";
import type { SundayDraft } from "@/lib/attendance/types";
import { formatDisplayDate, sumServiceCounts } from "@/lib/attendance/utils";

interface PrintableReportProps {
  draft: SundayDraft;
}

export function PrintableReport({ draft }: PrintableReportProps) {
  const isEventMode = draft.mode === "event";
  const firstTotal = sumServiceCounts(draft.first.counts);
  const secondTotal = sumServiceCounts(draft.second.counts);
  const eventTotal = sumServiceCounts(draft.event.counts);
  const adjustment = Math.max(0, draft.bothServicesAdjustment || 0);
  const secondNet = Math.max(0, secondTotal - adjustment);
  const combinedRaw = firstTotal + secondTotal;
  const uniqueTotal = Math.max(0, combinedRaw - adjustment);

  return (
    <div className="hidden print:block text-black bg-white">
      {/* Header with Faith Church logo */}
      <div className="flex items-center justify-between border-b-2 border-black pb-4 mb-5">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={APP_CONFIG.logoPath}
            alt={APP_CONFIG.churchName}
            className="h-14 w-auto object-contain"
          />
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {APP_CONFIG.churchName} Attendance Report
            </h1>
            <p className="text-xs text-slate-600">
              {isEventMode
                ? `${draft.eventTitle.trim() || "Special Event"} • `
                : "Sunday Morning • "}
              Prepared for {APP_CONFIG.pastorName}
            </p>
          </div>
        </div>

        <div className="text-right text-sm">
          {isEventMode && (
            <p>
              <span className="font-semibold">Event:</span>{" "}
              {draft.eventTitle.trim() || "Special Event"}
            </p>
          )}
          <p>
            <span className="font-semibold">Date:</span>{" "}
            {formatDisplayDate(draft.date) || "—"}
          </p>
          <p>
            <span className="font-semibold">Counter:</span>{" "}
            {draft.counterName.trim() || "Not specified"}
          </p>
        </div>
      </div>

      {isEventMode ? (
        /* Single-service Special Event Print Table */
        <table className="w-full border-collapse text-sm mb-6">
          <thead>
            <tr className="border-b-2 border-black text-left">
              <th className="py-2 pr-3 font-bold">Zone</th>
              <th className="py-2 pl-3 text-right font-bold">Count</th>
            </tr>
          </thead>
          <tbody>
            {COUNTING_ZONES.map((zone) => {
              const count = draft.event.counts[zone.id] || 0;
              const note =
                zone.id === "other" ? draft.event.otherNote.trim() : "";
              return (
                <tr key={zone.id} className="border-b border-slate-300">
                  <td className="py-2 pr-3">
                    <span className="font-medium">{zone.label}</span>
                    {zone.subtitle && (
                      <span className="text-xs text-slate-500 ml-1.5">
                        ({zone.subtitle})
                      </span>
                    )}
                    {note && (
                      <div className="text-xs text-slate-600 mt-0.5">
                        Note: {note}
                      </div>
                    )}
                  </td>
                  <td className="py-2 pl-3 text-right font-semibold tabular-nums">
                    {count}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-black font-bold text-base">
              <td className="py-2.5 pr-3">Event Total</td>
              <td className="py-2.5 pl-3 text-right tabular-nums">
                {eventTotal}
              </td>
            </tr>
          </tfoot>
        </table>
      ) : (
        <>
          {/* Sunday Morning 2-Service Print Table */}
          <table className="w-full border-collapse text-sm mb-6">
            <thead>
              <tr className="border-b-2 border-black text-left">
                <th className="py-2 pr-3 font-bold">Zone</th>
                <th className="py-2 px-3 text-right font-bold">
                  First Service (9:00 AM)
                </th>
                <th className="py-2 px-3 text-right font-bold">
                  Second Service (11:00 AM)
                </th>
                <th className="py-2 pl-3 text-right font-bold">Combined</th>
              </tr>
            </thead>
            <tbody>
              {COUNTING_ZONES.map((zone) => {
                const first = draft.first.counts[zone.id] || 0;
                const second = draft.second.counts[zone.id] || 0;
                const notes: string[] = [];
                if (zone.id === "other") {
                  if (draft.first.otherNote.trim()) {
                    notes.push(`1st: ${draft.first.otherNote.trim()}`);
                  }
                  if (draft.second.otherNote.trim()) {
                    notes.push(`2nd: ${draft.second.otherNote.trim()}`);
                  }
                }

                return (
                  <tr key={zone.id} className="border-b border-slate-300">
                    <td className="py-2 pr-3">
                      <span className="font-medium">{zone.label}</span>
                      {zone.subtitle && (
                        <span className="text-xs text-slate-500 ml-1.5">
                          ({zone.subtitle})
                        </span>
                      )}
                      {notes.length > 0 && (
                        <div className="text-xs text-slate-600 mt-0.5">
                          Note: {notes.join(" | ")}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {first}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {second}
                    </td>
                    <td className="py-2 pl-3 text-right font-semibold tabular-nums">
                      {first + second}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-black font-bold text-base">
                <td className="py-2.5 pr-3">Service Totals (Raw)</td>
                <td className="py-2.5 px-3 text-right tabular-nums">
                  {firstTotal}
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums">
                  {secondTotal}
                </td>
                <td className="py-2.5 pl-3 text-right tabular-nums">
                  {combinedRaw}
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Duplicates / Net Summary Box */}
          <div className="border border-black rounded-lg p-4 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span>First Service Total:</span>
              <span className="font-bold tabular-nums">{firstTotal}</span>
            </div>
            <div className="flex justify-between">
              <span>Second Service Raw Total:</span>
              <span className="font-bold tabular-nums">{secondTotal}</span>
            </div>
            <div className="flex justify-between">
              <span>
                Duplicates / Attended 1st Service
                {draft.bothServicesNote.trim()
                  ? ` (${draft.bothServicesNote.trim()})`
                  : ""}
                :
              </span>
              <span className="font-bold tabular-nums">-{adjustment}</span>
            </div>
            <div className="flex justify-between">
              <span>Second Service Net Total:</span>
              <span className="font-bold tabular-nums">{secondNet}</span>
            </div>
            <div className="flex justify-between border-t border-slate-400 pt-2 mt-2 text-base font-bold">
              <span>Estimated Unique Sunday Attendance:</span>
              <span className="tabular-nums">{uniqueTotal}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
