import { APP_CONFIG, COUNTING_ZONES, type ZoneId } from "@/config/app";
import type {
  AttendanceTab,
  ServiceCounts,
  ServiceData,
  ServiceKey,
  SundayDraft,
  SundayRecord,
} from "./types";

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function createEmptyCounts(): ServiceCounts {
  return COUNTING_ZONES.reduce((acc, zone) => {
    acc[zone.id] = 0;
    return acc;
  }, {} as ServiceCounts);
}

export function createEmptyServiceData(): ServiceData {
  return {
    counts: createEmptyCounts(),
    otherNote: "",
  };
}

export function createEmptyDraft(
  date = "",
  counterName = "",
  eventTitle = "",
  mode: "sunday" | "event" = "sunday"
): SundayDraft {
  return {
    mode,
    date,
    eventTitle,
    counterName,
    first: createEmptyServiceData(),
    second: createEmptyServiceData(),
    event: createEmptyServiceData(),
    bothServicesAdjustment: 0,
    bothServicesNote: "",
    updatedAt: "",
  };
}

export function sumServiceCounts(counts: ServiceCounts): number {
  return COUNTING_ZONES.reduce((sum, zone) => sum + (counts[zone.id] || 0), 0);
}

export function buildSundayRecord(draft: SundayDraft): SundayRecord {
  if (draft.mode === "event") {
    const eventTotal = sumServiceCounts(draft.event.counts);
    return {
      ...draft,
      id: `${draft.date}-${Date.now()}`,
      firstTotal: 0,
      secondTotal: 0,
      eventTotal,
      combinedTotal: eventTotal,
      adjustedTotal: eventTotal,
      savedAt: new Date().toISOString(),
    };
  }

  const firstTotal = sumServiceCounts(draft.first.counts);
  const secondTotal = sumServiceCounts(draft.second.counts);
  const combinedTotal = firstTotal + secondTotal;
  const adjustment = Math.max(0, draft.bothServicesAdjustment || 0);
  const adjustedTotal = Math.max(0, combinedTotal - adjustment);

  return {
    ...draft,
    id: `${draft.date}-${Date.now()}`,
    firstTotal,
    secondTotal,
    combinedTotal,
    adjustedTotal,
    savedAt: new Date().toISOString(),
  };
}

function formatZoneLines(serviceData: ServiceData): string[] {
  return COUNTING_ZONES.map((zone) => {
    const count = serviceData.counts[zone.id] || 0;
    if (zone.id === "other" && serviceData.otherNote.trim()) {
      return `• ${zone.label} (${serviceData.otherNote.trim()}): ${count}`;
    }
    return `• ${zone.label}: ${count}`;
  });
}

export function getServiceLabel(service: ServiceKey): string {
  return service === "first"
    ? "First Service (9:00 AM)"
    : "Second Service (11:00 AM)";
}

export function formatPastorReport(
  draft: SundayDraft,
  scope: AttendanceTab | "event"
): string {
  const dateDisplay = formatDisplayDate(draft.date);
  const eventTitle = draft.eventTitle.trim();
  const counter = draft.counterName.trim() || "Not specified";

  if (scope === "event" || draft.mode === "event") {
    const eventTotal = sumServiceCounts(draft.event.counts);
    const lines = [
      `${APP_CONFIG.churchName} Event Attendance Report for ${APP_CONFIG.pastorName}`,
      `Event: ${eventTitle || "Special Event"}`,
      `Date: ${dateDisplay}`,
      `Counter: ${counter}`,
      "",
      ...formatZoneLines(draft.event),
      "",
      `Event Total: ${eventTotal}`,
    ];
    return lines.join("\n");
  }

  const firstTotal = sumServiceCounts(draft.first.counts);
  const secondTotal = sumServiceCounts(draft.second.counts);
  const combinedTotal = firstTotal + secondTotal;
  const adjustment = Math.max(0, draft.bothServicesAdjustment || 0);

  if (scope === "first" || scope === "second") {
    const serviceData = draft[scope];
    const total = scope === "first" ? firstTotal : secondTotal;
    const lines = [
      `${APP_CONFIG.churchName} Attendance Report for ${APP_CONFIG.pastorName}`,
      ...(eventTitle ? [`Event: ${eventTitle}`] : []),
      `Date: ${dateDisplay}`,
      `Service: ${getServiceLabel(scope)}`,
      `Counter: ${counter}`,
      "",
      ...formatZoneLines(serviceData),
      "",
    ];

    if (
      scope === "second" &&
      (adjustment > 0 || draft.bothServicesNote.trim())
    ) {
      const netSecond = Math.max(0, total - adjustment);
      lines.push(`Second Service Raw Total: ${total}`);
      lines.push(
        `Attended 1st Service (Duplicates): -${adjustment}${
          draft.bothServicesNote.trim()
            ? ` (${draft.bothServicesNote.trim()})`
            : ""
        }`
      );
      lines.push(`Second Service Net Total: ${netSecond}`);
    } else {
      lines.push(`Service Total: ${total}`);
    }

    return lines.join("\n");
  }

  const lines = [
    `${APP_CONFIG.churchName} Attendance Summary for ${APP_CONFIG.pastorName}`,
    ...(eventTitle ? [`Event: ${eventTitle}`] : []),
    `Date: ${dateDisplay}`,
    `Service: Combined Summary (Both Services)`,
    `Counter: ${counter}`,
    "",
    `--- First Service (9:00 AM) ---`,
    ...formatZoneLines(draft.first),
    `First Service Total: ${firstTotal}`,
    "",
    `--- Second Service (11:00 AM) ---`,
    ...formatZoneLines(draft.second),
    `Second Service Total: ${secondTotal}`,
    "",
    `Combined Total: ${combinedTotal}`,
  ];

  if (adjustment > 0 || draft.bothServicesNote.trim()) {
    lines.push(
      `Attended Both Services Adjustment: -${adjustment}${
        draft.bothServicesNote.trim()
          ? ` (${draft.bothServicesNote.trim()})`
          : ""
      }`
    );
    if (adjustment > 0) {
      lines.push(
        `Estimated Unique Attendance: ${Math.max(0, combinedTotal - adjustment)}`
      );
    }
  }

  return lines.join("\n");
}

export function buildReportMailtoUrl(
  draft: SundayDraft,
  scope: AttendanceTab | "event"
): string {
  const recipients = APP_CONFIG.reportEmails.join(",");
  const dateDisplay = formatDisplayDate(draft.date) || "Event";
  const eventTitle = draft.eventTitle.trim();
  const scopeLabel =
    scope === "event" || draft.mode === "event"
      ? eventTitle || "Special Event"
      : scope === "summary"
        ? "Summary"
        : getServiceLabel(scope);
  const subject =
    scope === "event" || draft.mode === "event"
      ? `${APP_CONFIG.churchName} Attendance — ${scopeLabel} (${dateDisplay})`
      : eventTitle
        ? `${APP_CONFIG.churchName} Attendance — ${eventTitle} (${dateDisplay})`
        : `${APP_CONFIG.churchName} Attendance — ${dateDisplay} (${scopeLabel})`;
  const body = formatPastorReport(draft, scope);

  return `mailto:${recipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand below (e.g. non-HTTPS LAN IP on iOS)
    }
  }

  if (typeof document === "undefined") return false;

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);

  const selection = document.getSelection();
  const previousRange =
    selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let succeeded = false;
  try {
    succeeded = document.execCommand("copy");
  } catch {
    succeeded = false;
  }

  document.body.removeChild(textarea);
  if (previousRange && selection) {
    selection.removeAllRanges();
    selection.addRange(previousRange);
  }

  return succeeded;
}

export function clampZoneCount(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.floor(value);
}

export function normalizeZoneIdList(): ZoneId[] {
  return COUNTING_ZONES.map((z) => z.id);
}
