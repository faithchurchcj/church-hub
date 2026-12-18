"use client";

import { CalendarDays } from "lucide-react";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export default function ServicesPage() {
  return (
    <ComingSoonPage
      title="Services & Scheduling"
      icon={CalendarDays}
      description="Plan Sunday order of service, volunteer team assignments, and service times in one place."
      plannedFeatures={[
        "Drag-and-drop Order of Service builder (worship, prayer, sermon, announcements)",
        "Volunteer scheduling with instant accept/decline confirmations",
        "Service templates for First Service (9:00 AM), Second Service (11:00 AM), and special events",
      ]}
    />
  );
}
