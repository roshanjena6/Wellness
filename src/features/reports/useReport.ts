import { useEffect, useState } from "react";
import type { ChartState } from "@/components/charts/types";
import { analytics, setChartData, useChartDataStore } from "@/data/stores/chartDataStore";
import { useDataStore } from "@/data/stores/dataStore";
import type { EngagementReport, Period } from "@/domain/analytics";
import type { Company, WellnessDay } from "@/domain/types";

/** Asks again when anything in the figures changes. Only another question shows as loading. */
export function useReport({ id, minGroupSize }: Company, period: Period, today: WellnessDay) {
  const chartData = useChartDataStore((state) => state.chartData);
  const data = useDataStore((state) => state.data);
  const [tries, setTries] = useState(0);
  const [answer, setAnswer] = useState<{ question: string; report: EngagementReport | null } | null>(null);
  const month = today.slice(0, 7);
  const question = [id, period, minGroupSize, month, chartData, tries].join(" ");
  useEffect(() => {
    let left = false;
    const take = (report: EngagementReport | null) => {
      if (!left) setAnswer({ question, report });
    };
    analytics.engagement(id, period).then(take, () => {
      take(null);
    });
    return () => {
      left = true;
    };
  }, [question, id, period, data]);

  const current = answer?.question === question ? answer : null;
  const report = current?.report ?? null;
  const state: ChartState = !current ? "loading" : !report ? "error" : report.months.some(Boolean) ? "ok" : "empty";
  return {
    state,
    report,
    retry: () => {
      setChartData("ok");
      setTries(tries + 1);
    },
  };
}
