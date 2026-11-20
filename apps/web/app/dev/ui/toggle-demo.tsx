"use client";

import { SegmentedToggle } from "@ledgerline/ui/segmented-toggle";
import { useState } from "react";

const OPTIONS = [
  { value: "human", label: "Human" },
  { value: "agent", label: "Agent" },
] as const;

export function ToggleDemo({ initial = "human" }: { initial?: "human" | "agent" }) {
  const [view, setView] = useState<"human" | "agent">(initial);
  return <SegmentedToggle label="Page view" value={view} onValueChange={setView} options={OPTIONS} />;
}
