export type NavItemId = "dashboard" | "spotify" | "api-keys" | "playground" | "settings";

export type OverviewTab = "summary" | "detailed";
export type TimeframeOption = "today" | "weekly" | "all";

export interface MonthlyBarPoint {
  id: string;
  monthLabel?: string;
  value: number;
  highlighted: boolean;
}

export interface VisitorMetric {
  id: string;
  primaryValue: string;
  primaryLabel: string;
  secondaryValue: string;
  secondaryLabel: string;
  deltaPercent: string;
  strokeColor: string;
  sparklinePoints: number[];
}

export interface DonutMetric {
  id: string;
  percentage: number;
  color: string;
  label: string;
  count: string;
}

export interface RankedEntry {
  rank: number;
  name: string;
}
