import type { SundayDraft, SundayRecord } from "./types";
import { createEmptyCounts } from "./utils";

/**
 * Repository contract for Sunday attendance persistence.
 * UI components depend only on this interface so we can swap
 * LocalStorageAttendanceRepository for a Supabase-backed implementation
 * without changing any component code.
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

class LocalStorageAttendanceRepository implements AttendanceRepository {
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

  async listRecords(): Promise<SundayRecord[]> {
    if (!isBrowser()) return [];
    const records = safeParseJson<SundayRecord[]>(
      window.localStorage.getItem(STORAGE_KEYS.records),
      []
    );
    return records
      .map((r) => ({ ...hydrateDraft(r), ...r }))
      .sort((a, b) => b.date.localeCompare(a.date) || b.savedAt.localeCompare(a.savedAt));
  }

  async saveRecord(record: SundayRecord): Promise<SundayRecord> {
    if (!isBrowser()) return record;
    const existing = await this.listRecords();
    const updated = [record, ...existing];
    window.localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(updated));
    return record;
  }

  async deleteRecord(id: string): Promise<void> {
    if (!isBrowser()) return;
    const existing = await this.listRecords();
    const filtered = existing.filter((r) => r.id !== id);
    window.localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(filtered));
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

export const attendanceRepository: AttendanceRepository =
  new LocalStorageAttendanceRepository();
