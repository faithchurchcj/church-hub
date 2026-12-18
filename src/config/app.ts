export const APP_CONFIG = {
  name: "Church Hub",
  shortName: "Church Hub",
  churchName: "Faith Church",
  website: "www.faithchurchlr.org",
  logoPath: "/images/faith-logo.jpg",
  tagline: "Ministry & Sunday Operations",
  pastorName: "Pastor Tom",
  reportEmails: ["faithchurch.cj@gmail.com"],
} as const;

export type ZoneId =
  | "sanctuary_left"
  | "sanctuary_right"
  | "stage"
  | "family_room"
  | "preschool_room"
  | "faith_kids"
  | "restrooms"
  | "lobby"
  | "outside"
  | "other";

export interface CountingZoneConfig {
  id: ZoneId;
  label: string;
  subtitle?: string;
  hasNote?: boolean;
}

export const COUNTING_ZONES: CountingZoneConfig[] = [
  {
    id: "sanctuary_left",
    label: "Sanctuary Left Side",
    subtitle: "center / wing / tables / chairs",
  },
  {
    id: "sanctuary_right",
    label: "Sanctuary Right Side",
    subtitle: "center / wing / tables / chairs",
  },
  { id: "stage", label: "Stage" },
  { id: "family_room", label: "Family Room" },
  { id: "preschool_room", label: "Pre-School Room" },
  { id: "faith_kids", label: "FaithKids" },
  { id: "restrooms", label: "Restrooms" },
  { id: "lobby", label: "Lobby" },
  { id: "outside", label: "Outside" },
  { id: "other", label: "Other", hasNote: true },
];
