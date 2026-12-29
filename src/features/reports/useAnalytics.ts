import { useEffect, useState } from "react";
import type { ChartState } from "@/components/charts/types";
import { setChartData, useChartDataStore } from "@/data/stores/chartDataStore";
import { useDataStore } from "@/data/stores/dataStore";
import type { Period } from "@/domain/analytics";

/**
 * Asks again when anything in the figures changes. Only another question shows as loading.
 * Another period keeps the figures on screen until the new ones arrive, so the page never empties or jumps.
 * `shown` is the period they are for. Wrap `ask` in useCallback, and name everything else it depends on in `about`.
 */
export function useAnalytics<Report>(
  about: string,
  period: Period,
  ask: () => Promise<Report>,
  hasFigures: (report: Report) => boolean,
): { state: ChartState; report: Report | null; shown: Period; updating: boolean; retry: () => void } {
  const chartData = useChartDataStore((state) => state.chartData);
  const data = useDataStore((state) => state.data);
  const [tries, setTries] = useState(0);
  const [answer, setAnswer] = useState<{ question: string; period: Period; report: Report | null } | null>(null);
  const question = [about, chartData, tries].join(" ");
  useEffect(() => {
    let left = false;
    const take = (report: Report | null) => {
      if (!left) setAnswer({ question, period, report });
    };
    ask().then(take, () => {
      take(null);
    });
    return () => {
      left = true;
    };
  }, [question, period, ask, data]);

  // An answer that failed says nothing about another period.
  const current = answer?.question === question && (answer.report || answer.period === period) ? answer : null;
  const report = current?.report ?? null;
  return {
    state: !current ? "loading" : !report ? "error" : hasFigures(report) ? "ok" : "empty",
    report,
    shown: current?.period ?? period,
    updating: current !== null && current.period !== period,
    retry: () => {
      setChartData("ok");
      setTries(tries + 1);
    },
  };
}
