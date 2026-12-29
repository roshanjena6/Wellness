import { useCallback } from "react";
import { analytics } from "@/data/stores/chartDataStore";
import type { EngagementReport, Period } from "@/domain/analytics";
import type { Company, WellnessDay } from "@/domain/types";
import { useAnalytics } from "./useAnalytics";

const hasFigures = (report: EngagementReport) => report.months.some(Boolean);

export function useReport({ id, minGroupSize }: Company, period: Period, today: WellnessDay) {
  const ask = useCallback(() => analytics.engagement(id, period), [id, period]);
  return useAnalytics([id, minGroupSize, today.slice(0, 7)].join(" "), period, ask, hasFigures);
}
