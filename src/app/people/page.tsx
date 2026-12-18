"use client";

import { Users } from "lucide-react";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export default function PeoplePage() {
  return (
    <ComingSoonPage
      title="People & Volunteer Directory"
      icon={Users}
      description="Keep track of volunteers, ministry teams, and contact details without the clutter."
      plannedFeatures={[
        "Clean volunteer directory with ministry team tags (Ushers, Worship, FaithKids, Tech)",
        "Quick contact & availability preferences",
        "Seamless sync with Supabase when we connect the cloud database",
      ]}
    />
  );
}
