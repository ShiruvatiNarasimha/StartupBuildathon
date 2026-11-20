import {
  Activity,
  Building2,
  ChartNoAxesColumn,
  FlaskConical,
  Funnel,
  Gauge,
  GitPullRequest,
  Plug,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

/** The same icons as the hero's product window, so the demo reads as the same product. */
export const NAV_ICONS: Record<string, LucideIcon> = {
  overview: Gauge,
  live: Activity,
  funnel: Funnel,
  accounts: Building2,
  lab: FlaskConical,
  failures: TriangleAlert,
  fixes: GitPullRequest,
  benchmark: ChartNoAxesColumn,
  sources: Plug,
};
