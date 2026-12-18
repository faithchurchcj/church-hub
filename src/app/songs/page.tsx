"use client";

import { Music } from "lucide-react";
import { ComingSoonPage } from "@/components/ComingSoonPage";

export default function SongsPage() {
  return (
    <ComingSoonPage
      title="Songs & Chord Charts"
      icon={Music}
      description="Your worship team's song library, transposable chord charts, and rehearsal tracks."
      plannedFeatures={[
        "Searchable song library with CCLI numbers, keys, and BPM",
        "Instant key transposition for chord charts on phones and iPads",
        "Rehearsal audio tracks and arrangement notes for band & vocalists",
      ]}
    />
  );
}
