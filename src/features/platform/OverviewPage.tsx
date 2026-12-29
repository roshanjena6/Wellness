import { useCallback } from "react";
import { useShell } from "@/app/shell/useShell";
import { AreaChartCard, BarChartCard, CompareBarsCard, KpiCard, KpiGrid, LineChartCard } from "@/components/charts";
import { percent } from "@/components/charts/types";
import { PageGrid, PageRow } from "@/components/Panel";
import { analytics } from "@/data/stores/chartDataStore";
import type { CompanyRow, Figures, PlatformMonth, PlatformReport } from "@/domain/analytics";
import { monthLabels, monthName } from "@/domain/reportText";
import { dayIn } from "@/domain/time";
import { ChangeNote, ReportTop, useRange } from "../reports/parts";
import { useAnalytics } from "../reports/useAnalytics";

const hasFigures = (report: PlatformReport) => report.months.length > 0;
const activeRate = (month: PlatformMonth | null) =>
  month?.reportablePeople ? (month.activeUsers / month.reportablePeople) * 100 : null;

/** Every company has a row. One without figures says why. */
const labelOf = (row: CompanyRow) =>
  row.hidden ? `${row.name} (${row.empty ? "no people yet" : "groups too small to show"})` : row.name;

export function OverviewPage() {
  const { now, zone } = useShell();
  const { period, picker } = useRange();
  const ask = useCallback(() => analytics.overview(period), [period]);
  const { state, report, shown: shownPeriod, updating, retry } = useAnalytics(
    dayIn(now, zone).slice(0, 7),
    period,
    ask,
    hasFigures,
  );
  const months = report?.months ?? [];
  const previous = report?.previous ?? null;
  const last = months.at(-1) ?? null;
  const before = previous?.at(-1) ?? null;
  const { labels, fullLabels } = monthLabels(report?.from ?? 0, months.length);
  const companies = report?.companies ?? [];
  const share = (key: keyof Figures) =>
    companies.map((row) => (!row.hidden && row.people ? (row[key] / row.people) * 100 : null));
  const joined = months.reduce((sum, month) => sum + month.companiesAdded, 0);
  const card = (name: string) => ({ state, onRetry: retry, memoryKey: `overview ${name}` });
  const byMonth = { xName: "Month", labels, fullLabels };
  const kpi = (name: string) => ({ state, memoryKey: `overview kpi ${name}` });
  return (
    <PageGrid aria-busy={updating}>
      <ReportTop title="Sample data." picker={picker}>
        {state === "ok" && report
          ? `${monthName(report.from, true)} to ${monthName(report.to, true)}. The current month is to date.`
          : "Dates appear once the figures load."}
      </ReportTop>
      <PageRow>
        <KpiGrid>
          <KpiCard
            {...kpi("companies")}
            title="Companies"
            value={last?.companies ?? null}
            note={<span className="muted">{joined} joined in this period</span>}
          />
          <KpiCard
            {...kpi("employees")}
            title="Total employees"
            value={last?.employees ?? null}
            note={
              <ChangeNote now={last?.employees ?? null} before={before?.employees ?? null} kind="count" period={shownPeriod} />
            }
          />
          <KpiCard
            {...kpi("active")}
            title="Monthly active users"
            value={last?.activeUsers ?? null}
            note={
              <ChangeNote now={last?.activeUsers ?? null} before={before?.activeUsers ?? null} kind="count" period={shownPeriod} />
            }
          />
          <KpiCard
            {...kpi("rate")}
            title="Active rate"
            value={activeRate(last)}
            unit="%"
            note={<ChangeNote now={activeRate(last)} before={activeRate(before)} kind="rate" period={shownPeriod} />}
          />
        </KpiGrid>
      </PageRow>
      <LineChartCard
        {...card("active users")}
        {...byMonth}
        span={7}
        title="Monthly active users"
        description="People in reportable groups who used WorkWell in the month."
        yName="People"
        keepLegend
        series={[
          { name: "This period", colour: "chart-2", values: months.map((month) => month.activeUsers) },
          ...(previous
            ? [
                {
                  name: `Previous ${shownPeriod} months`,
                  colour: "chart-muted",
                  dashed: true,
                  values: previous.map((month) => month.activeUsers),
                } as const,
              ]
            : []),
        ]}
      />
      <BarChartCard
        {...card("onboarded")}
        {...byMonth}
        span={5}
        title="Companies onboarded"
        description="New companies each month."
        yName="Companies"
        emptyTitle="No new companies"
        emptyText="None joined in the dates you’ve chosen."
        series={[{ name: "New companies", colour: "chart-1", values: months.map((month) => month.companiesAdded) }]}
      />
      <AreaChartCard
        {...card("employees")}
        {...byMonth}
        span={6}
        title="Total employees"
        description="Everyone with an account, at month end."
        yName="People"
        series={[{ name: "Employees", colour: "chart-1", values: months.map((month) => month.employees) }]}
      />
      <AreaChartCard
        {...card("growth")}
        {...byMonth}
        span={6}
        title="Company growth"
        description="Total companies on WorkWell."
        yName="Companies"
        series={[{ name: "Companies", colour: "chart-2", values: months.map((month) => month.companies) }]}
      />
      <CompareBarsCard
        {...card("engagement")}
        title="Engagement by company"
        description={`${state === "ok" ? (fullLabels.at(-1) ?? "") : "Latest month"}. Small groups are left out.${
          companies.some((row) => row.hidden)
            ? " A company’s bars appear once it has a department with enough people to keep everyone’s activity private."
            : ""
        }`}
        xName="Company"
        labels={companies.map(labelOf)}
        missing="No data"
        format={percent}
        max={100}
        series={[
          { name: "Active", colour: "chart-1", values: share("active") },
          { name: "Did a workout", colour: "chart-2", values: share("workout") },
          { name: "In a challenge", colour: "chart-3", values: share("challenge") },
        ]}
      />
    </PageGrid>
  );
}
