import type { ZoneId } from "@/config/app";

export type ServiceKey = "first" | "second";
export type AttendanceTab = ServiceKey | "summary";

export type ServiceCounts = Record<ZoneId, number>;

export interface ServiceData {
  counts: ServiceCounts;
  otherNote: string;
}

export interface SundayDraft {
  date: string; // YYYY-MM-DD
  eventTitle: string;
  counterName: string;
  first: ServiceData;
  second: ServiceData;
  bothServicesAdjustment: number;
  bothServicesNote: string;
  updatedAt: string;
}

export interface SundayRecord extends SundayDraft {
  id: string;
  firstTotal: number;
  secondTotal: number;
  combinedTotal: number;
  adjustedTotal: number;
  savedAt: string;
}
