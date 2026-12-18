import { APP_CONFIG, COUNTING_ZONES } from "@/config/app";
import type { SundayDraft } from "./types";
import { formatDisplayDate, sumServiceCounts } from "./utils";

export function isStandalonePwa(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true
  );
}

async function createAttendancePdfBlob(draft: SundayDraft): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "letter" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;
  let y = 54;

  const isEventMode = draft.mode === "event";
  const dateDisplay = formatDisplayDate(draft.date) || "—";
  const counterDisplay = draft.counterName.trim() || "Not specified";
  const eventTitle = draft.eventTitle.trim() || "Special Event";

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(`${APP_CONFIG.churchName} Attendance Report`, margin, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(
    `${isEventMode ? eventTitle : "Sunday Morning"} • Prepared for ${APP_CONFIG.pastorName}`,
    margin,
    y + 16
  );

  doc.setTextColor(0);
  doc.setFontSize(10);
  doc.text(`Date: ${dateDisplay}`, pageWidth - margin, y, { align: "right" });
  doc.text(`Counter: ${counterDisplay}`, pageWidth - margin, y + 15, {
    align: "right",
  });

  y += 30;
  doc.setDrawColor(0);
  doc.setLineWidth(1.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  if (isEventMode) {
    const eventTotal = sumServiceCounts(draft.event.counts);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Zone", margin, y);
    doc.text("Count", pageWidth - margin, y, { align: "right" });
    y += 8;
    doc.setLineWidth(1);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);

    for (const zone of COUNTING_ZONES) {
      const count = draft.event.counts[zone.id] || 0;
      const note = zone.id === "other" ? draft.event.otherNote.trim() : "";

      doc.setFont("helvetica", "bold");
      doc.text(zone.label, margin, y);
      doc.setFont("helvetica", "normal");
      doc.text(String(count), pageWidth - margin, y, { align: "right" });

      if (note) {
        y += 13;
        doc.setFontSize(9);
        doc.setTextColor(90);
        doc.text(`Note: ${note}`, margin + 8, y);
        doc.setTextColor(0);
        doc.setFontSize(10.5);
      }

      y += 10;
      doc.setDrawColor(210);
      doc.setLineWidth(0.5);
      doc.line(margin, y, pageWidth - margin, y);
      y += 16;
    }

    doc.setDrawColor(0);
    doc.setLineWidth(1.5);
    doc.line(margin, y - 8, pageWidth - margin, y - 8);
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("Event Total", margin, y);
    doc.text(String(eventTotal), pageWidth - margin, y, { align: "right" });
  } else {
    const firstTotal = sumServiceCounts(draft.first.counts);
    const secondTotal = sumServiceCounts(draft.second.counts);
    const adjustment = Math.max(0, draft.bothServicesAdjustment || 0);
    const secondNet = Math.max(0, secondTotal - adjustment);
    const combinedRaw = firstTotal + secondTotal;
    const uniqueTotal = Math.max(0, combinedRaw - adjustment);

    const col1st = pageWidth - margin - 160;
    const col2nd = pageWidth - margin - 80;
    const colComb = pageWidth - margin;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text("Zone", margin, y);
    doc.text("1st (9:00)", col1st, y, { align: "right" });
    doc.text("2nd (11:00)", col2nd, y, { align: "right" });
    doc.text("Combined", colComb, y, { align: "right" });
    y += 8;
    doc.setLineWidth(1);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;

    doc.setFontSize(10.5);
    for (const zone of COUNTING_ZONES) {
      const first = draft.first.counts[zone.id] || 0;
      const second = draft.second.counts[zone.id] || 0;

      doc.setFont("helvetica", "bold");
      doc.text(zone.label, margin, y);
      doc.setFont("helvetica", "normal");
      doc.text(String(first), col1st, y, { align: "right" });
      doc.text(String(second), col2nd, y, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.text(String(first + second), colComb, y, { align: "right" });

      if (zone.id === "other") {
        const notes: string[] = [];
        if (draft.first.otherNote.trim()) {
          notes.push(`1st: ${draft.first.otherNote.trim()}`);
        }
        if (draft.second.otherNote.trim()) {
          notes.push(`2nd: ${draft.second.otherNote.trim()}`);
        }
        if (notes.length > 0) {
          y += 13;
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(90);
          doc.text(`Note: ${notes.join(" | ")}`, margin + 8, y);
          doc.setTextColor(0);
          doc.setFontSize(10.5);
        }
      }

      y += 9;
      doc.setDrawColor(210);
      doc.setLineWidth(0.5);
      doc.line(margin, y, pageWidth - margin, y);
      y += 16;
    }

    doc.setDrawColor(0);
    doc.setLineWidth(1.5);
    doc.line(margin, y - 8, pageWidth - margin, y - 8);
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.text("Service Totals (Raw)", margin, y);
    doc.text(String(firstTotal), col1st, y, { align: "right" });
    doc.text(String(secondTotal), col2nd, y, { align: "right" });
    doc.text(String(combinedRaw), colComb, y, { align: "right" });

    y += 28;
    doc.setDrawColor(0);
    doc.setLineWidth(1);
    doc.rect(margin, y, contentWidth, 98);

    let boxY = y + 20;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.text("First Service Total:", margin + 12, boxY);
    doc.setFont("helvetica", "bold");
    doc.text(String(firstTotal), pageWidth - margin - 12, boxY, {
      align: "right",
    });

    boxY += 16;
    doc.setFont("helvetica", "normal");
    doc.text("Second Service Raw Total:", margin + 12, boxY);
    doc.setFont("helvetica", "bold");
    doc.text(String(secondTotal), pageWidth - margin - 12, boxY, {
      align: "right",
    });

    boxY += 16;
    doc.setFont("helvetica", "normal");
    const dupLabel = draft.bothServicesNote.trim()
      ? `Duplicates / Attended 1st Service (${draft.bothServicesNote.trim()}):`
      : "Duplicates / Attended 1st Service:";
    doc.text(dupLabel, margin + 12, boxY);
    doc.setFont("helvetica", "bold");
    doc.text(`-${adjustment}`, pageWidth - margin - 12, boxY, {
      align: "right",
    });

    boxY += 16;
    doc.setFont("helvetica", "normal");
    doc.text("Second Service Net Total:", margin + 12, boxY);
    doc.setFont("helvetica", "bold");
    doc.text(String(secondNet), pageWidth - margin - 12, boxY, {
      align: "right",
    });

    boxY += 18;
    doc.setFontSize(12);
    doc.text("Estimated Unique Sunday Attendance:", margin + 12, boxY);
    doc.text(String(uniqueTotal), pageWidth - margin - 12, boxY, {
      align: "right",
    });
  }

  return doc.output("blob");
}

export async function printAttendanceReport(draft: SundayDraft): Promise<void> {
  if (!isStandalonePwa()) {
    window.focus();
    window.print();
    return;
  }

  const blob = await createAttendancePdfBlob(draft);
  const filename = `faith-church-attendance-${draft.date || "report"}.pdf`;
  const file = new File([blob], filename, { type: "application/pdf" });

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    navigator.canShare?.({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: `${APP_CONFIG.churchName} Attendance Report`,
      });
      return;
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
    }
  }

  // Fallback: open PDF in viewer/download
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
