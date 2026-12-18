"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BookmarkCheck,
  Calendar,
  Check,
  Copy,
  Mail,
  Printer,
  RotateCcw,
  Sparkles,
  Sun,
  Tag,
  User,
} from "lucide-react";
import { APP_CONFIG, COUNTING_ZONES, type ZoneId } from "@/config/app";
import { attendanceRepository } from "@/lib/attendance/repository";
import type {
  AttendanceMode,
  AttendanceTab,
  ServiceKey,
  SundayDraft,
  SundayRecord,
} from "@/lib/attendance/types";
import {
  buildReportMailtoUrl,
  buildSundayRecord,
  copyTextToClipboard,
  createEmptyDraft,
  createEmptyServiceData,
  formatPastorReport,
  getServiceLabel,
  getTodayDateString,
  sumServiceCounts,
} from "@/lib/attendance/utils";
import { InstructionsBanner } from "./InstructionsBanner";
import { DuplicateAdjustmentCard } from "./DuplicateAdjustmentCard";
import { PrintableReport } from "./PrintableReport";
import { SundaySummaryView } from "./SundaySummaryView";
import { ZoneCounterRow } from "./ZoneCounterRow";

export function AttendanceCounter() {
  const [activeTab, setActiveTab] = useState<AttendanceTab>("first");
  const [draft, setDraft] = useState<SundayDraft>(() =>
    createEmptyDraft("", "")
  );
  const [records, setRecords] = useState<SundayRecord[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [copiedSticky, setCopiedSticky] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [printTip, setPrintTip] = useState(false);
  const [justSavedEvent, setJustSavedEvent] = useState(false);

  // Hydrate from repository on client mount
  useEffect(() => {
    let active = true;
    async function init() {
      const today = getTodayDateString();
      const [existingDraft, lastCounter, savedRecords] = await Promise.all([
        attendanceRepository.getDraft(today),
        attendanceRepository.getLastCounterName(),
        attendanceRepository.listRecords(),
      ]);

      if (!active) return;

      if (existingDraft) {
        setDraft({
          ...existingDraft,
          counterName: existingDraft.counterName || lastCounter,
        });
      } else {
        setDraft(createEmptyDraft(today, lastCounter));
      }
      setRecords(savedRecords);
      setIsLoaded(true);
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  const updateDraft = useCallback((updater: (prev: SundayDraft) => SundayDraft) => {
    setDraft((prev) => {
      const next = updater(prev);
      void attendanceRepository.saveDraft(next);
      return next;
    });
  }, []);

  const handleDateChange = async (nextDate: string) => {
    if (!nextDate) return;
    const existing = await attendanceRepository.getDraft(nextDate);
    if (existing) {
      setDraft({
        ...existing,
        counterName: existing.counterName || draft.counterName,
      });
    } else {
      const fresh = createEmptyDraft(nextDate, draft.counterName);
      setDraft(fresh);
      await attendanceRepository.saveDraft(fresh);
    }
  };

  const handleCounterNameChange = (name: string) => {
    updateDraft((prev) => ({ ...prev, counterName: name }));
    void attendanceRepository.saveLastCounterName(name);
  };

  const handleEventTitleChange = (eventTitle: string) => {
    updateDraft((prev) => ({ ...prev, eventTitle }));
  };

  const handleModeChange = (mode: AttendanceMode) => {
    setConfirmReset(false);
    updateDraft((prev) => ({ ...prev, mode }));
  };

  const handleZoneCountChange = (
    service: ServiceKey | "event",
    zoneId: ZoneId,
    nextCount: number
  ) => {
    updateDraft((prev) => ({
      ...prev,
      [service]: {
        ...prev[service],
        counts: {
          ...prev[service].counts,
          [zoneId]: nextCount,
        },
      },
    }));
  };

  const handleOtherNoteChange = (
    service: ServiceKey | "event",
    note: string
  ) => {
    updateDraft((prev) => ({
      ...prev,
      [service]: {
        ...prev[service],
        otherNote: note,
      },
    }));
  };

  const handleResetService = (service: ServiceKey | "event") => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    updateDraft((prev) => ({
      ...prev,
      [service]: createEmptyServiceData(),
    }));
  };

  const handleSaveRecord = async () => {
    const record = buildSundayRecord(draft);
    await attendanceRepository.saveRecord(record);
    const updatedRecords = await attendanceRepository.listRecords();
    setRecords(updatedRecords);
  };

  const handleDeleteRecord = async (id: string) => {
    await attendanceRepository.deleteRecord(id);
    const updatedRecords = await attendanceRepository.listRecords();
    setRecords(updatedRecords);
  };

  const handleCopyStickyReport = async () => {
    const scope = draft.mode === "event" ? "event" : activeTab;
    const text = formatPastorReport(draft, scope);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedSticky(true);
      setTimeout(() => setCopiedSticky(false), 2500);
    } else if (draft.mode === "sunday") {
      setActiveTab("summary");
    }
  };

  const handlePrint = () => {
    const isStandalone =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone ===
          true);

    if (isStandalone) {
      setPrintTip(true);
      setTimeout(() => setPrintTip(false), 6000);
    }

    try {
      window.focus();
      window.print();
    } catch {
      setPrintTip(true);
      setTimeout(() => setPrintTip(false), 6000);
    }
  };

  const isEventMode = draft.mode === "event";
  const firstTotal = sumServiceCounts(draft.first.counts);
  const secondTotal = sumServiceCounts(draft.second.counts);
  const eventTotal = sumServiceCounts(draft.event.counts);
  const duplicateAdjustment = Math.max(0, draft.bothServicesAdjustment || 0);
  const secondNetTotal = Math.max(0, secondTotal - duplicateAdjustment);
  const combinedTotal = firstTotal + secondTotal;
  const uniqueTotal = Math.max(0, combinedTotal - duplicateAdjustment);

  const activeServiceTotal = isEventMode
    ? eventTotal
    : activeTab === "first"
      ? firstTotal
      : activeTab === "second"
        ? secondNetTotal
        : duplicateAdjustment > 0
          ? uniqueTotal
          : combinedTotal;

  const activeServiceTitle = isEventMode
    ? draft.eventTitle.trim() || "Special Event Total"
    : activeTab === "summary"
      ? duplicateAdjustment > 0
        ? "Unique Sunday Total"
        : "Combined Sunday Total"
      : activeTab === "second" && duplicateAdjustment > 0
        ? `Second Service Net (Raw ${secondTotal} - ${duplicateAdjustment})`
        : `${getServiceLabel(activeTab)} Total`;

  const stickyMailtoUrl = buildReportMailtoUrl(
    draft,
    isEventMode ? "event" : activeTab
  );

  return (
    <>
      <PrintableReport draft={draft} />
      <div className="space-y-4 sm:space-y-5 print:hidden">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              {APP_CONFIG.churchName} Attendance
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tap zones to count and send the report to {APP_CONFIG.pastorName}.
          </p>
        </div>
        {isLoaded && (
          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 px-2.5 py-1 rounded-full self-start sm:self-auto">
            Auto-saved locally
          </span>
        )}
      </div>

      {/* Mode Switch: Sunday Morning vs Special Event */}
      <div
        role="group"
        aria-label="Attendance mode"
        className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
      >
        <button
          type="button"
          onClick={() => handleModeChange("sunday")}
          className={`flex items-center justify-center gap-2 min-h-[48px] px-3 rounded-xl text-sm font-bold transition-all ${
            !isEventMode
              ? "bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-sm border border-slate-200/80 dark:border-slate-700"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Sun className="h-4 w-4" />
          <span>Sunday Morning</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange("event")}
          className={`flex items-center justify-center gap-2 min-h-[48px] px-3 rounded-xl text-sm font-bold transition-all ${
            isEventMode
              ? "bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-sm border border-slate-200/80 dark:border-slate-700"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Special Event</span>
        </button>
      </div>

      {/* Header Fields: Event Title (Special Event only), Counter Name & Date */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-3">
        {isEventMode && (
          <div className="min-w-0">
            <label
              htmlFor="event-title"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Event Title
            </label>
            <div className="relative min-w-0">
              <Tag className="h-4 w-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="event-title"
                type="text"
                value={draft.eventTitle}
                onChange={(e) => handleEventTitleChange(e.target.value)}
                placeholder="e.g., Kids Christmas Play, Good Friday, VBS..."
                className="w-full min-w-0 max-w-full h-12 pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="min-w-0">
            <label
              htmlFor="counter-name"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Counter Name
            </label>
            <div className="relative min-w-0">
              <User className="h-4 w-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="counter-name"
                type="text"
                value={draft.counterName}
                onChange={(e) => handleCounterNameChange(e.target.value)}
                placeholder="Your name (e.g., Sarah M.)"
                className="w-full min-w-0 max-w-full h-12 pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="attendance-date"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
            >
              {isEventMode ? "Event Date" : "Sunday Date"}
            </label>
            <div className="relative min-w-0">
              <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="attendance-date"
                type="date"
                value={draft.date}
                onChange={(e) => void handleDateChange(e.target.value)}
                className="w-full min-w-0 max-w-full appearance-none h-12 pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-base text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Collapsible Instructions Banner */}
      <InstructionsBanner />

      {isEventMode ? (
        /* Single-service Special Event Counting View */
        <div className="space-y-3">
          {COUNTING_ZONES.map((zone) => (
            <ZoneCounterRow
              key={`event-${zone.id}`}
              zone={zone}
              count={draft.event.counts[zone.id] || 0}
              note={zone.hasNote ? draft.event.otherNote : undefined}
              onChangeCount={(nextCount) =>
                handleZoneCountChange("event", zone.id, nextCount)
              }
              onChangeNote={
                zone.hasNote
                  ? (nextNote) => handleOtherNoteChange("event", nextNote)
                  : undefined
              }
            />
          ))}

          <div className="pt-2">
            <button
              type="button"
              onClick={async () => {
                await handleSaveRecord();
                setJustSavedEvent(true);
                setTimeout(() => setJustSavedEvent(false), 2500);
              }}
              className="w-full flex items-center justify-center gap-2.5 min-h-[54px] px-5 rounded-2xl bg-emerald-600 text-white font-bold text-base hover:bg-emerald-700 active:scale-[0.99] shadow-sm transition-all"
            >
              {justSavedEvent ? (
                <>
                  <Check className="h-5 w-5" />
                  <span>Saved to History!</span>
                </>
              ) : (
                <>
                  <BookmarkCheck className="h-5 w-5" />
                  <span>Save Event Record</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Service Tabs */}
          <div
            role="tablist"
            aria-label="Service selection"
            className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          >
            {(
              [
                {
                  key: "first" as const,
                  label: "First Service",
                  sub: "9:00 AM",
                  count: firstTotal,
                },
                {
                  key: "second" as const,
                  label: "Second Service",
                  sub: "11:00 AM",
                  count: secondNetTotal,
                },
                {
                  key: "summary" as const,
                  label: "Sunday Summary",
                  sub: duplicateAdjustment > 0 ? "Unique" : "Combined",
                  count: duplicateAdjustment > 0 ? uniqueTotal : combinedTotal,
                },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setConfirmReset(false);
                  }}
                  className={`flex flex-col items-center justify-center min-h-[56px] px-2 py-2 rounded-xl text-center transition-all ${
                    selected
                      ? "bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-sm border border-slate-200/80 dark:border-slate-700"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-800/50"
                  }`}
                >
                  <span className="text-xs sm:text-sm font-bold leading-tight">
                    {tab.label}
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span className="hidden sm:inline">{tab.sub} •</span>
                    <span
                      className={`font-bold tabular-nums ${
                        selected
                          ? "text-indigo-600 dark:text-indigo-400"
                          : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Tab Content */}
          {activeTab === "summary" ? (
            <SundaySummaryView
              draft={draft}
              records={records}
              onChangeAdjustment={(value) =>
                updateDraft((prev) => ({
                  ...prev,
                  bothServicesAdjustment: value,
                }))
              }
              onChangeBothNote={(note) =>
                updateDraft((prev) => ({
                  ...prev,
                  bothServicesNote: note,
                }))
              }
              onSaveRecord={handleSaveRecord}
              onDeleteRecord={handleDeleteRecord}
            />
          ) : (
            <div className="space-y-3">
              {COUNTING_ZONES.map((zone) => (
                <ZoneCounterRow
                  key={`${activeTab}-${zone.id}`}
                  zone={zone}
                  count={draft[activeTab].counts[zone.id] || 0}
                  note={zone.hasNote ? draft[activeTab].otherNote : undefined}
                  onChangeCount={(nextCount) =>
                    handleZoneCountChange(activeTab, zone.id, nextCount)
                  }
                  onChangeNote={
                    zone.hasNote
                      ? (nextNote) => handleOtherNoteChange(activeTab, nextNote)
                      : undefined
                  }
                />
              ))}

              {activeTab === "second" && (
                <DuplicateAdjustmentCard
                  secondRawTotal={secondTotal}
                  adjustment={duplicateAdjustment}
                  note={draft.bothServicesNote}
                  onChangeAdjustment={(value) =>
                    updateDraft((prev) => ({
                      ...prev,
                      bothServicesAdjustment: value,
                    }))
                  }
                  onChangeNote={(note) =>
                    updateDraft((prev) => ({
                      ...prev,
                      bothServicesNote: note,
                    }))
                  }
                />
              )}
            </div>
          )}
        </>
      )}

      {/* Print tip for iOS Home Screen standalone mode */}
      {printTip && (
        <div className="fixed top-[calc(4rem+env(safe-area-inset-top))] md:top-4 left-4 right-4 md:left-72 z-50 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950 px-4 py-3 text-xs sm:text-sm text-amber-950 dark:text-amber-100 shadow-lg">
          <strong>Printing from Home Screen App:</strong> iPhone/iPad disables{" "}
          <code>Print</code> when &ldquo;Open as Web App&rdquo; is on. To
          print from your Home Screen icon, re-add{" "}
          <strong>church-hub-beta.vercel.app</strong> in Safari with{" "}
          <strong>Open as Web App</strong> turned <strong>OFF</strong>.
        </div>
      )}

      {/* Sticky Service Total Bar */}
      <div className="fixed bottom-[calc(64px+env(safe-area-inset-bottom))] md:bottom-0 left-0 md:left-64 right-0 z-30 bg-slate-900 dark:bg-slate-950 text-white border-t border-slate-800 shadow-lg">
        <div className="max-w-4xl mx-auto px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 truncate">
              {activeServiceTitle}
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold tabular-nums leading-none mt-0.5">
              {activeServiceTotal}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {(isEventMode || activeTab !== "summary") && (
              <button
                type="button"
                onClick={() =>
                  handleResetService(
                    isEventMode ? "event" : (activeTab as ServiceKey)
                  )
                }
                aria-label={
                  isEventMode
                    ? "Reset event counts"
                    : `Reset ${getServiceLabel(activeTab as ServiceKey)} counts`
                }
                className={`inline-flex items-center gap-1.5 h-11 px-3 rounded-xl text-xs font-semibold transition-colors ${
                  confirmReset
                    ? "bg-rose-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {confirmReset ? "Confirm?" : "Reset"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              aria-label="Print attendance report"
              className="inline-flex items-center gap-1.5 h-11 px-3 sm:px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <a
              href={stickyMailtoUrl}
              aria-label="Email report to leaders"
              className="inline-flex items-center gap-1.5 h-11 px-3 sm:px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <Mail className="h-4 w-4" />
              <span>Email</span>
            </a>

            <button
              type="button"
              onClick={handleCopyStickyReport}
              className="inline-flex items-center gap-1.5 h-11 px-3.5 sm:px-4 rounded-xl bg-indigo-500 hover:bg-indigo-400 active:scale-95 text-white text-xs sm:text-sm font-bold transition-all"
            >
              {copiedSticky ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
