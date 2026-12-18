"use client";

import { useState } from "react";
import {
  BookmarkCheck,
  Check,
  Copy,
  Eye,
  EyeOff,
  History,
  Mail,
  Printer,
  Trash2,
} from "lucide-react";
import { APP_CONFIG, COUNTING_ZONES } from "@/config/app";
import { printAttendanceReport } from "@/lib/attendance/pdf";
import type { SundayDraft, SundayRecord } from "@/lib/attendance/types";
import {
  buildReportMailtoUrl,
  copyTextToClipboard,
  formatDisplayDate,
  formatPastorReport,
  sumServiceCounts,
} from "@/lib/attendance/utils";
import { DuplicateAdjustmentCard } from "./DuplicateAdjustmentCard";

interface SundaySummaryViewProps {
  draft: SundayDraft;
  records: SundayRecord[];
  onChangeAdjustment: (value: number) => void;
  onChangeBothNote: (note: string) => void;
  onSaveRecord: () => Promise<void>;
  onDeleteRecord: (id: string) => Promise<void>;
}

export function SundaySummaryView({
  draft,
  records,
  onChangeAdjustment,
  onChangeBothNote,
  onSaveRecord,
  onDeleteRecord,
}: SundaySummaryViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const firstTotal = sumServiceCounts(draft.first.counts);
  const secondTotal = sumServiceCounts(draft.second.counts);
  const combinedTotal = firstTotal + secondTotal;
  const adjustment = Math.max(0, draft.bothServicesAdjustment || 0);
  const uniqueTotal = Math.max(0, combinedTotal - adjustment);

  const reportText = formatPastorReport(draft, "summary");
  const mailtoUrl = buildReportMailtoUrl(draft, "summary");

  const copyText = async (text: string, key: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    } else if (key === "current") {
      setShowPreview(true);
    }
  };

  const handleSave = async () => {
    await onSaveRecord();
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2500);
  };

  return (
    <div className="space-y-5">
      {/* Service Totals Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            First Service (9:00 AM)
          </p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {firstTotal}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Second Service (11:00 AM)
          </p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {adjustment > 0 ? Math.max(0, secondTotal - adjustment) : secondTotal}
          </p>
          {adjustment > 0 && (
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Raw: {secondTotal} (−{adjustment} duplicates)
            </p>
          )}
        </div>

        <div className="bg-indigo-600 rounded-2xl border border-indigo-700 p-4 shadow-sm text-white">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
            Combined Total
          </p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums">
            {combinedTotal}
          </p>
          {adjustment > 0 && (
            <p className="mt-1 text-xs font-medium text-indigo-100">
              Est. Unique: <strong className="text-white">{uniqueTotal}</strong>
            </p>
          )}
        </div>
      </div>

      {/* Attended Both Services / Duplicate Volunteers Adjustment */}
      <DuplicateAdjustmentCard
        secondRawTotal={secondTotal}
        adjustment={adjustment}
        note={draft.bothServicesNote}
        onChangeAdjustment={onChangeAdjustment}
        onChangeNote={onChangeBothNote}
      />

      {/* Primary Actions */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={mailtoUrl}
            className="flex items-center justify-center gap-2.5 min-h-[54px] px-5 rounded-2xl bg-indigo-600 text-white font-bold text-base hover:bg-indigo-700 active:scale-[0.99] shadow-sm transition-all"
          >
            <Mail className="h-5 w-5" />
            <span>Email Report to Leaders</span>
          </a>

          <button
            type="button"
            onClick={() => copyText(reportText, "current")}
            className="flex items-center justify-center gap-2.5 min-h-[54px] px-5 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 font-bold text-base hover:bg-indigo-100 dark:hover:bg-indigo-900/60 active:scale-[0.99] transition-all"
          >
            {copiedKey === "current" ? (
              <>
                <Check className="h-5 w-5" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-5 w-5" />
                <span>Copy Report</span>
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-center text-slate-500 dark:text-slate-400 px-2">
          Emails pre-addressed to{" "}
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {APP_CONFIG.reportEmails.join(" & ")}
          </span>
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="w-full flex items-center justify-center gap-2.5 min-h-[54px] px-5 rounded-2xl bg-emerald-600 text-white font-bold text-base hover:bg-emerald-700 active:scale-[0.99] shadow-sm transition-all"
          >
            {justSaved ? (
              <>
                <Check className="h-5 w-5" />
                <span>Saved to History!</span>
              </>
            ) : (
              <>
                <BookmarkCheck className="h-5 w-5" />
                <span>Save Sunday Record</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void printAttendanceReport(draft)}
            className="w-full flex items-center justify-center gap-2.5 min-h-[54px] px-5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-bold text-base hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.99] shadow-xs transition-all"
          >
            <Printer className="h-5 w-5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Report Preview Toggle */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() => setShowPreview((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-2">
            {showPreview ? (
              <EyeOff className="h-4 w-4 text-slate-400" />
            ) : (
              <Eye className="h-4 w-4 text-slate-400" />
            )}
            <span>{showPreview ? "Hide Message Preview" : "Preview Text Message"}</span>
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500">
            Ready to paste
          </span>
        </button>
        {showPreview && (
          <pre className="p-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs sm:text-sm font-mono text-slate-700 dark:text-slate-200 whitespace-pre-wrap bg-slate-50 dark:bg-slate-950 select-all">
            {reportText}
          </pre>
        )}
      </div>

      {/* Zone Breakdown Table */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Zone-by-Zone Breakdown
          </h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <div className="grid grid-cols-12 px-4 py-2 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <div className="col-span-6">Zone</div>
            <div className="col-span-2 text-right">1st</div>
            <div className="col-span-2 text-right">2nd</div>
            <div className="col-span-2 text-right">Total</div>
          </div>
          {COUNTING_ZONES.map((zone) => {
            const first = draft.first.counts[zone.id] || 0;
            const second = draft.second.counts[zone.id] || 0;
            return (
              <div
                key={zone.id}
                className="grid grid-cols-12 items-center px-4 py-2.5 text-sm"
              >
                <div className="col-span-6 font-medium text-slate-800 dark:text-slate-200 pr-2 truncate">
                  {zone.label}
                </div>
                <div className="col-span-2 text-right tabular-nums text-slate-600 dark:text-slate-400">
                  {first}
                </div>
                <div className="col-span-2 text-right tabular-nums text-slate-600 dark:text-slate-400">
                  {second}
                </div>
                <div className="col-span-2 text-right tabular-nums font-bold text-slate-900 dark:text-slate-100">
                  {first + second}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Past Sundays History */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center gap-2 px-1">
          <History className="h-5 w-5 text-slate-500 dark:text-slate-400" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Past Sundays History
          </h3>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {records.length}
          </span>
        </div>

        {records.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              No saved Sunday records yet.
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
              Tap &ldquo;Save Sunday Record&rdquo; above after counting to keep a
              log of past Sundays.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {records.map((record) => {
              const isConfirming = confirmDeleteId === record.id;
              return (
                <div
                  key={record.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {record.mode === "event"
                          ? `${record.eventTitle?.trim() || "Special Event"} — ${formatDisplayDate(record.date)}`
                          : record.eventTitle?.trim()
                            ? `${record.eventTitle.trim()} — ${formatDisplayDate(record.date)}`
                            : formatDisplayDate(record.date)}
                      </p>
                      {record.mode === "event" && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                          Special Event
                        </span>
                      )}
                      {record.counterName && (
                        <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {record.counterName}
                        </span>
                      )}
                    </div>
                    {record.mode === "event" ? (
                      <div className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                        Event Total:{" "}
                        <strong className="text-indigo-600 dark:text-indigo-400">
                          {record.eventTotal ?? record.combinedTotal}
                        </strong>
                      </div>
                    ) : (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                        <span>
                          1st:{" "}
                          <strong className="text-slate-900 dark:text-slate-100">
                            {record.firstTotal}
                          </strong>
                        </span>
                        <span>
                          2nd:{" "}
                          <strong className="text-slate-900 dark:text-slate-100">
                            {record.secondTotal}
                          </strong>
                        </span>
                        <span>
                          Combined:{" "}
                          <strong className="text-indigo-600 dark:text-indigo-400">
                            {record.combinedTotal}
                          </strong>
                        </span>
                        {record.bothServicesAdjustment > 0 && (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            (Unique: {record.adjustedTotal})
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={buildReportMailtoUrl(
                        record,
                        record.mode === "event" ? "event" : "summary"
                      )}
                      className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Email</span>
                    </a>

                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          formatPastorReport(
                            record,
                            record.mode === "event" ? "event" : "summary"
                          ),
                          record.id
                        )
                      }
                      className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      {copiedKey === record.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        if (!isConfirming) {
                          setConfirmDeleteId(record.id);
                          setTimeout(() => setConfirmDeleteId(null), 3000);
                          return;
                        }
                        setConfirmDeleteId(null);
                        await onDeleteRecord(record.id);
                      }}
                      className={`inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                        isConfirming
                          ? "border-rose-300 bg-rose-600 text-white"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800"
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{isConfirming ? "Confirm?" : "Delete"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
