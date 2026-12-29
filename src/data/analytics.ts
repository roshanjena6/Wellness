import {
  engagementReport,
  platformReport,
  reportMonthOf,
  type EngagementReport,
  type Period,
  type PlatformReport,
} from "@/domain/analytics";
import { authorise, type Viewer } from "@/domain/permissions";
import { toLocalTime } from "@/domain/time";
import type { AppData, Id, IsoInstant } from "@/domain/types";

export interface AnalyticsService {
  engagement(companyId: Id, months: Period): Promise<EngagementReport>;
  overview(months: Period): Promise<PlatformReport>;
}
/** The demo control "Chart data". */
export type ChartData = "ok" | "loading" | "empty" | "error";

export class NotAllowedError extends Error {
  override name = "NotAllowedError";
}

interface Source {
  data: AppData;
  viewer: Viewer | null;
  now: IsoInstant;
  chartData: ChartData;
}
const WAIT = 480;

/** Works out reports from the saved data. Small groups are removed here, before a component sees anything. */
export function createAnalytics(read: () => Source): AnalyticsService {
  /** Waits first, so loading states are real, then checks permission against what is true by then. */
  async function answer<Report>(work: (source: Source) => Report): Promise<Report> {
    if (read().chartData === "loading") return new Promise<Report>(() => undefined);
    await new Promise((resolve) => setTimeout(resolve, WAIT));
    const source = read();
    if (source.chartData === "error") throw new Error("The demo is set to fail");
    return work(source);
  }
  return {
    engagement: (companyId, months) =>
      answer(({ data, viewer, now, chartData }) => {
        const company = data.companies.find((item) => item.id === companyId);
        if (!company || !authorise(viewer, "viewReports", data.companies, companyId).ok) throw new NotAllowedError();
        const report = engagementReport(data, company, reportMonthOf(toLocalTime(now, company.timeZone)), months);
        return chartData === "empty"
          ? { ...report, months: report.months.map(() => null), previous: null, departments: [] }
          : report;
      }),
    overview: (months) =>
      answer(({ data, viewer, now, chartData }) => {
        if (!authorise(viewer, "viewOverview", data.companies).ok) throw new NotAllowedError();
        const report = platformReport(data, reportMonthOf(toLocalTime(now, "Brisbane")), months);
        return chartData === "empty" ? { ...report, months: [], previous: null, companies: [] } : report;
      }),
  };
}
