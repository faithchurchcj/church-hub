"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Check,
  Cloud,
  Copy,
  Download,
  HardDrive,
  Mail,
  Printer,
  Search,
  Trash2,
} from "lucide-react";
import { APP_CONFIG, COUNTING_ZONES } from "@/config/app";
import {
  attendanceRepository,
  isCloudSyncEnabled,
} from "@/lib/attendance/repository";
import type { SundayRecord } from "@/lib/attendance/types";
import {
  buildReportMailtoUrl,
  copyTextToClipboard,
  formatDisplayDate,
  formatPastorReport,
} from "@/lib/attendance/utils";

type TypeFilter = "all" | "sunday" | "event";
type TimeframeFilter =
  | "all"
  | "this_month"
  | "last_quarter"
  | "this_year"
  | "last_year"
  | "custom";

function toDateInputString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTimeframeBounds(
  timeframe: TimeframeFilter,
  customStart: string,
  customEnd: string
): { start: string; end: string } | null {
  if (timeframe === "all") return null;

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

  if (timeframe === "this_month") {
    const start = toDateInputString(new Date(year, month, 1));
    const end = toDateInputString(new Date(year, month + 1, 0));
    return { start, end };
  }

  if (timeframe === "last_quarter") {
    const currentQuarter = Math.floor(month / 3); // 0..3
    const prevQuarter = currentQuarter === 0 ? 3 : currentQuarter - 1;
    const prevYear = currentQuarter === 0 ? year - 1 : year;
    const startMonth = prevQuarter * 3;
    const start = toDateInputString(new Date(prevYear, startMonth, 1));
    const end = toDateInputString(new Date(prevYear, startMonth + 3, 0));
    return { start, end };
  }

  if (timeframe === "this_year") {
    return { start: `${year}-01-01`, end: `${year}-12-31` };
  }

  if (timeframe === "last_year") {
    return { start: `${year - 1}-01-01`, end: `${year - 1}-12-31` };
  }

  return { start: customStart || "0000-01-01", end: customEnd || "9999-12-31" };
}

function getRecordPrimaryTotal(record: SundayRecord): number {
  if (record.mode === "event") {
    return record.eventTotal ?? record.combinedTotal;
  }
  return record.adjustedTotal;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function RecordsDashboard() {
  const [records, setRecords] = useState<SundayRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [timeframe, setTimeframe] = useState<TimeframeFilter>("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const cloudEnabled = isCloudSyncEnabled();

  useEffect(() => {
    let active = true;
    async function load() {
      const data = await attendanceRepository.listRecords();
      if (!active) return;
      setRecords(data);
      setIsLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filteredRecords = useMemo(() => {
    const bounds = getTimeframeBounds(timeframe, customStart, customEnd);
    const q = searchQuery.trim().toLowerCase();

    return records.filter((record) => {
      const recordMode = record.mode ?? "sunday";
      if (typeFilter !== "all" && recordMode !== typeFilter) return false;

      if (bounds) {
        if (record.date < bounds.start || record.date > bounds.end) {
          return false;
        }
      }

      if (q) {
        const haystack =
          `${record.eventTitle ?? ""} ${record.counterName ?? ""} ${record.date}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [records, typeFilter, timeframe, customStart, customEnd, searchQuery]);

  const stats = useMemo(() => {
    const count = filteredRecords.length;
    if (count === 0) {
      return {
        count: 0,
        average: 0,
        highest: 0,
        firstAvg: 0,
        secondNetAvg: 0,
        sundayCount: 0,
      };
    }

    let sum = 0;
    let highest = 0;
    let sundayCount = 0;
    let firstSum = 0;
    let secondNetSum = 0;

    for (const r of filteredRecords) {
      const primary = getRecordPrimaryTotal(r);
      sum += primary;
      if (primary > highest) highest = primary;

      if ((r.mode ?? "sunday") === "sunday") {
        sundayCount += 1;
        firstSum += r.firstTotal;
        const adj = Math.max(0, r.bothServicesAdjustment || 0);
        secondNetSum += Math.max(0, r.secondTotal - adj);
      }
    }

    return {
      count,
      average: Math.round(sum / count),
      highest,
      firstAvg: sundayCount > 0 ? Math.round(firstSum / sundayCount) : 0,
      secondNetAvg:
        sundayCount > 0 ? Math.round(secondNetSum / sundayCount) : 0,
      sundayCount,
    };
  }, [filteredRecords]);

  const handleExportCsv = () => {
    const headers = [
      "Date",
      "Type",
      "Event Title",
      "Counter Name",
      "First Service (9:00 AM)",
      "Second Service Raw (11:00 AM)",
      "Duplicates Subtracted",
      "Second Service Net",
      "Unique / Event Total",
      ...COUNTING_ZONES.map((z) => `${z.label} (1st / Event)`),
      ...COUNTING_ZONES.map((z) => `${z.label} (2nd)`),
    ];

    const rows = filteredRecords.map((r) => {
      const isEvent = r.mode === "event";
      const adj = Math.max(0, r.bothServicesAdjustment || 0);
      const secondNet = isEvent ? 0 : Math.max(0, r.secondTotal - adj);
      const primary = getRecordPrimaryTotal(r);

      return [
        r.date,
        isEvent ? "Special Event" : "Sunday Morning",
        r.eventTitle || (isEvent ? "Special Event" : "Sunday Morning"),
        r.counterName || "",
        isEvent ? "" : r.firstTotal,
        isEvent ? "" : r.secondTotal,
        isEvent ? "" : adj,
        isEvent ? "" : secondNet,
        primary,
        ...COUNTING_ZONES.map((z) =>
          isEvent ? r.event?.counts?.[z.id] || 0 : r.first?.counts?.[z.id] || 0
        ),
        ...COUNTING_ZONES.map((z) =>
          isEvent ? "" : r.second?.counts?.[z.id] || 0
        ),
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `faith-church-attendance-${timeframe}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopy = async (record: SundayRecord) => {
    const scope = record.mode === "event" ? "event" : "summary";
    const ok = await copyTextToClipboard(formatPastorReport(record, scope));
    if (ok) {
      setCopiedId(record.id);
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      setTimeout(() => setConfirmDeleteId(null), 3000);
      return;
    }
    setConfirmDeleteId(null);
    await attendanceRepository.deleteRecord(id);
    const updated = await attendanceRepository.listRecords();
    setRecords(updated);
  };

  return (
    <div className="space-y-5">
      {/* Print-only Summary Header */}
      <div className="hidden print:block text-black bg-white mb-6">
        <div className="flex items-center justify-between border-b-2 border-black pb-3 mb-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={APP_CONFIG.logoPath}
              alt={APP_CONFIG.churchName}
              className="h-12 w-auto object-contain"
            />
            <div>
              <h1 className="text-xl font-bold">
                {APP_CONFIG.churchName} Attendance Records
              </h1>
              <p className="text-xs text-slate-600">
                Records: {stats.count} • Average: {stats.average} • Highest:{" "}
                {stats.highest}
              </p>
            </div>
          </div>
        </div>

        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b-2 border-black text-left">
              <th className="py-2 pr-3">Date</th>
              <th className="py-2 pr-3">Event / Type</th>
              <th className="py-2 pr-3">Counter</th>
              <th className="py-2 px-2 text-right">1st</th>
              <th className="py-2 px-2 text-right">2nd Net</th>
              <th className="py-2 pl-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.map((r) => {
              const isEvent = r.mode === "event";
              const adj = Math.max(0, r.bothServicesAdjustment || 0);
              const secondNet = Math.max(0, r.secondTotal - adj);
              return (
                <tr key={r.id} className="border-b border-slate-300">
                  <td className="py-2 pr-3">{formatDisplayDate(r.date)}</td>
                  <td className="py-2 pr-3">
                    {isEvent
                      ? r.eventTitle?.trim() || "Special Event"
                      : "Sunday Morning"}
                  </td>
                  <td className="py-2 pr-3">{r.counterName || "—"}</td>
                  <td className="py-2 px-2 text-right tabular-nums">
                    {isEvent ? "—" : r.firstTotal}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums">
                    {isEvent ? "—" : secondNet}
                  </td>
                  <td className="py-2 pl-2 text-right font-bold tabular-nums">
                    {getRecordPrimaryTotal(r)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Screen UI */}
      <div className="space-y-5 print:hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                Attendance Records
              </h1>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Filter past Sundays &amp; events, check averages, or export for
              reports.
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border self-start sm:self-auto ${
              cloudEnabled
                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
            }`}
          >
            {cloudEnabled ? (
              <>
                <Cloud className="h-3.5 w-3.5" />
                <span>Cloud Synced</span>
              </>
            ) : (
              <>
                <HardDrive className="h-3.5 w-3.5" />
                <span>Local Device Only</span>
              </>
            )}
          </span>
        </div>

        {/* Filters Card */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3.5">
          {/* What Filter */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Show
            </p>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              {(
                [
                  { key: "all", label: "All Records" },
                  { key: "sunday", label: "Sunday Morning" },
                  { key: "event", label: "Special Events" },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTypeFilter(item.key)}
                  className={`min-h-[42px] px-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                    typeFilter === item.key
                      ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* When Filter */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Timeframe
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: "all", label: "All Time" },
                  { key: "this_month", label: "This Month" },
                  { key: "last_quarter", label: "Last Quarter" },
                  { key: "this_year", label: "This Year" },
                  { key: "last_year", label: "Last Year" },
                  { key: "custom", label: "Custom Dates" },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTimeframe(item.key)}
                  className={`h-10 px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                    timeframe === item.key
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {timeframe === "custom" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
                <div className="min-w-0">
                  <label
                    htmlFor="filter-start"
                    className="block text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400 mb-1"
                  >
                    From
                  </label>
                  <input
                    id="filter-start"
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="w-full min-w-0 max-w-full appearance-none h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="min-w-0">
                  <label
                    htmlFor="filter-end"
                    className="block text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400 mb-1"
                  >
                    To
                  </label>
                  <input
                    id="filter-end"
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="w-full min-w-0 max-w-full appearance-none h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by event name, counter, or date..."
              aria-label="Search attendance records"
              className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </section>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Records Found
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {stats.count}
            </p>
          </div>

          <div className="bg-indigo-600 rounded-2xl border border-indigo-700 p-3.5 shadow-xs text-white">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-100">
              Average
            </p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">
              {stats.average}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Highest
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {stats.highest}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1st / 2nd Avg
            </p>
            <p className="mt-1 text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {stats.sundayCount > 0
                ? `${stats.firstAvg} / ${stats.secondNetAvg}`
                : "—"}
            </p>
          </div>
        </div>

        {/* Export & Print Actions */}
        {filteredRecords.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-xs transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Export CSV Spreadsheet ({filteredRecords.length})</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span>Print Filtered Records</span>
            </button>
          </div>
        )}

        {/* Records List */}
        {isLoading ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading attendance records...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
            <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
              No matching records found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Save a Sunday Morning or Special Event count on the Attendance
              page, or adjust your filters above.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredRecords.map((record) => {
              const isEvent = record.mode === "event";
              const isConfirming = confirmDeleteId === record.id;
              const adj = Math.max(0, record.bothServicesAdjustment || 0);
              const secondNet = Math.max(0, record.secondTotal - adj);

              return (
                <div
                  key={record.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {isEvent
                          ? `${record.eventTitle?.trim() || "Special Event"} — ${formatDisplayDate(record.date)}`
                          : formatDisplayDate(record.date)}
                      </p>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                          isEvent
                            ? "bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {isEvent ? "Special Event" : "Sunday Morning"}
                      </span>
                      {record.counterName && (
                        <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {record.counterName}
                        </span>
                      )}
                    </div>

                    {isEvent ? (
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                        Event Total:{" "}
                        <strong className="text-indigo-600 dark:text-indigo-400">
                          {record.eventTotal ?? record.combinedTotal}
                        </strong>
                      </p>
                    ) : (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                        <span>
                          1st:{" "}
                          <strong className="text-slate-900 dark:text-slate-100">
                            {record.firstTotal}
                          </strong>
                        </span>
                        <span>
                          2nd Net:{" "}
                          <strong className="text-slate-900 dark:text-slate-100">
                            {secondNet}
                          </strong>
                        </span>
                        <span>
                          Unique Total:{" "}
                          <strong className="text-indigo-600 dark:text-indigo-400">
                            {record.adjustedTotal}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={buildReportMailtoUrl(
                        record,
                        isEvent ? "event" : "summary"
                      )}
                      className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Email</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopy(record)}
                      className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      {copiedId === record.id ? (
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
                      onClick={() => handleDelete(record.id)}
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
      </div>
    </div>
  );
}
