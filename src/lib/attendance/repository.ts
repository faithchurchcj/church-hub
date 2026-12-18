import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { SundayDraft, SundayRecord } from "./types";
import { createEmptyCounts } from "./utils";

/**
 * Repository contract for attendance persistence.
 * Drafts stay in localStorage for instant offline-safe tapping;
 * saved records sync to Supabase when configured, with localStorage fallback.
 */
export interface AttendanceRepository {
  getDraft(date: string): Promise<SundayDraft | null>;
  saveDraft(draft: SundayDraft): Promise<void>;
  listRecords(): Promise<SundayRecord[]>;
  saveRecord(record: SundayRecord): Promise<SundayRecord>;
  deleteRecord(id: string): Promise<void>;
  getLastCounterName(): Promise<string>;
  saveLastCounterName(name: string): Promise<void>;
}

const STORAGE_KEYS = {
  drafts: "church_hub_attendance_drafts_v1",
  records: "church_hub_attendance_records_v1",
  lastCounterName: "church_hub_last_counter_name_v1",
} as const;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function hydrateDraft(raw: SundayDraft): SundayDraft {
  return {
    ...raw,
    mode: raw.mode ?? "sunday",
    eventTitle: raw.eventTitle ?? "",
    first: {
      counts: { ...createEmptyCounts(), ...raw.first?.counts },
      otherNote: raw.first?.otherNote ?? "",
    },
    second: {
      counts: { ...createEmptyCounts(), ...raw.second?.counts },
      otherNote: raw.second?.otherNote ?? "",
    },
    event: {
      counts: { ...createEmptyCounts(), ...raw.event?.counts },
      otherNote: raw.event?.otherNote ?? "",
    },
    bothServicesAdjustment: raw.bothServicesAdjustment ?? 0,
    bothServicesNote: raw.bothServicesNote ?? "",
  };
}

function hydrateRecord(raw: SundayRecord): SundayRecord {
  return {
    ...hydrateDraft(raw),
    ...raw,
  };
}

interface SupabaseAttendanceRow {
  id: string;
  date: string;
  mode: string;
  event_title: string;
  counter_name: string;
  first_total: number;
  second_total: number;
  event_total: number;
  combined_total: number;
  adjusted_total: number;
  both_services_adjustment: number;
  both_services_note: string;
  payload: SundayRecord;
  saved_at: string;
}

class HybridAttendanceRepository implements AttendanceRepository {
  async getDraft(date: string): Promise<SundayDraft | null> {
    if (!isBrowser()) return null;
    const all = safeParseJson<Record<string, SundayDraft>>(
      window.localStorage.getItem(STORAGE_KEYS.drafts),
      {}
    );
    const found = all[date];
    return found ? hydrateDraft(found) : null;
  }

  async saveDraft(draft: SundayDraft): Promise<void> {
    if (!isBrowser()) return;
    const all = safeParseJson<Record<string, SundayDraft>>(
      window.localStorage.getItem(STORAGE_KEYS.drafts),
      {}
    );
    all[draft.date] = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEYS.drafts, JSON.stringify(all));
  }

  private getLocalRecords(): SundayRecord[] {
    if (!isBrowser()) return [];
    const records = safeParseJson<SundayRecord[]>(
      window.localStorage.getItem(STORAGE_KEYS.records),
      []
    );
    return records
      .map(hydrateRecord)
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.savedAt.localeCompare(a.savedAt)
      );
  }

  private setLocalRecords(records: SundayRecord[]): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(records));
  }

  async listRecords(): Promise<SundayRecord[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("attendance_records")
        .select("payload")
        .order("date", { ascending: false })
        .order("saved_at", { ascending: false });

      if (!error && data) {
        const mapped = (data as Array<{ payload: SundayRecord }>).map((row) =>
          hydrateRecord(row.payload)
        );
        this.setLocalRecords(mapped);
        return mapped;
      }
    }

    return this.getLocalRecords();
  }

  async saveRecord(record: SundayRecord): Promise<SundayRecord> {
    const existing = this.getLocalRecords().filter((r) => r.id !== record.id);
    this.setLocalRecords([record, ...existing]);

    const supabase = getSupabaseClient();
    if (supabase) {
      const row: SupabaseAttendanceRow = {
        id: record.id,
        date: record.date,
        mode: record.mode ?? "sunday",
        event_title: record.eventTitle ?? "",
        counter_name: record.counterName ?? "",
        first_total: record.firstTotal ?? 0,
        second_total: record.secondTotal ?? 0,
        event_total: record.eventTotal ?? 0,
        combined_total: record.combinedTotal ?? 0,
        adjusted_total: record.adjustedTotal ?? 0,
        both_services_adjustment: record.bothServicesAdjustment ?? 0,
        both_services_note: record.bothServicesNote ?? "",
        payload: record,
        saved_at: record.savedAt,
      };

      const { error } = await supabase
        .from("attendance_records")
        .upsert(row, { onConflict: "id" });

      if (error) {
        console.error("Supabase saveRecord failed, kept locally:", error.message);
      }
    }

    return record;
  }

  async deleteRecord(id: string): Promise<void> {
    const filtered = this.getLocalRecords().filter((r) => r.id !== id);
    this.setLocalRecords(filtered);

    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from("attendance_records")
        .delete()
        .eq("id", id);
      if (error) {
        console.error("Supabase deleteRecord failed:", error.message);
      }
    }
  }

  async getLastCounterName(): Promise<string> {
    if (!isBrowser()) return "";
    return window.localStorage.getItem(STORAGE_KEYS.lastCounterName) ?? "";
  }

  async saveLastCounterName(name: string): Promise<void> {
    if (!isBrowser()) return;
    window.localStorage.setItem(STORAGE_KEYS.lastCounterName, name);
  }
}

export function isCloudSyncEnabled(): boolean {
  return isSupabaseConfigured();
}

export const attendanceRepository: AttendanceRepository =
  new HybridAttendanceRepository();
