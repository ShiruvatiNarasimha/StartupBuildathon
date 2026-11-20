"use client";

import { ACCOUNTS_BY_ID, type Stage } from "@/lib/demo/accounts";
import type { Recovery } from "@/lib/demo/live";
import { useFeed } from "@/lib/demo/store";

/**
 * An account's stage right now: its stage in the snapshot, moved on to "working" if it made its
 * first working call live, after a fix merged.
 */
export function useAccountStage(id: string): { stage: Stage; recovery?: Recovery } {
  const { recoveries } = useFeed();
  const account = ACCOUNTS_BY_ID.get(id);
  const recovery = recoveries.find((r) => r.account === id);
  if (!account) return { stage: "signup" };
  if (recovery && account.stage === "key") return { stage: "working", recovery };
  return { stage: account.stage };
}
