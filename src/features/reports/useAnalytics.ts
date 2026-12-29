import { useEffect, useState } from "react";
import type { ChartState } from "@/components/charts/types";
import { setChartData, useChartDataStore } from "@/data/stores/chartDataStore";
import { useDataStore } from "@/data/stores/dataStore";

/**
 * Asks again when anything in the figures changes. Only another question shows as loading.
 * Wrap `ask` in useCallback, and name everything it depends on in `about`.
 */
export function useAnalytics<Report>(
  about: string,
  ask: () => Promise<Report>,
  hasFigures: (report: Report) => boolean,
): { state: ChartState; report: Report | null; retry: () => void } {
  const chartData = useChartDataStore((state) => state.chartData);
  const data = useDataStore((state) => state.data);
  const [tries, setTries] = useState(0);
  const [answer, setAnswer] = useState<{ question: string; report: Report | null } | null>(null);
  const question = [about, chartData, tries].join(" ");
  useEffect(() => {
    let left = false;
    const take = (report: Report | null) => {
      if (!left) setAnswer({ question, report });
    };
    ask().then(take, () => {
      take(null);
    });
    return () => {
      left = true;
    };
  }, [question, ask, data]);

  const current = answer?.question === question ? answer : null;
  const report = current?.report ?? null;
  return {
    state: !current ? "loading" : !report ? "error" : hasFigures(report) ? "ok" : "empty",
    report,
    retry: () => {
      setChartData("ok");
      setTries(tries + 1);
    },
  };
}
