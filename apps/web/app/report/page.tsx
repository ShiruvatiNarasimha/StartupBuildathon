import type { Metadata } from "next";
import { getBigQueryStatus, getPostboxPatches, listEvents, listReports } from "@ledgerline/db";
import { isGeminiConfigured, LAB_AGENT_MODEL, LAB_DIAGNOSIS_MODEL } from "@ledgerline/lab";
import { LiveLabConsole } from "@/components/live-lab/live-lab-console";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Agent Lab · Opusgen",
  description: "Run real Gemini coding agents against any developer docs URL or the Postbox Live sandbox.",
};

export default function LiveReportPage() {
  const initial = {
    geminiConfigured: isGeminiConfigured(),
    models: { agent: LAB_AGENT_MODEL, diagnosis: LAB_DIAGNOSIS_MODEL },
    bigQuery: getBigQueryStatus(),
    patches: getPostboxPatches(),
    reports: listReports(25),
    events: listEvents({ limit: 20 }),
  };

  return <LiveLabConsole initial={initial} />;
}
