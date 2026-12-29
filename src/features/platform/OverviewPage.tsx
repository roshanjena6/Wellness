import { useCallback } from "react";
import { useShell } from "@/app/shell/useShell";
import { AreaChartCard, BarChartCard, CompareBarsCard, KpiCard, KpiGrid, LineChartCard } from "@/components/charts";
import { percent } from "@/components/charts/types";
import { PageGrid, PageRow } from "@/components/Panel";
import { analytics } from "@/data/stores/chartDataStore";
import type { Figures, PlatformMonth, PlatformReport } from "@/domain/analytics";
import { monthLabels, monthName } from "@/domain/reportText";
import { dayIn } from "@/domain/time";
import { ChangeNote, ReportTop, useRange } from "../reports/parts";
import { useAnalytics } from "../reports/useAnalytics";

const hasFigures = (report: PlatformReport) => report.months.length > 0;
const activeRate = (month: PlatformMonth | null) =>
  month?.reportablePeople ? (month.activeUsers / month.reportablePeople) * 100 : null;

export function OverviewPage() {
  const { now, zone } = useShell();
  const { period, picker } = useRange();
  const ask = useCallback(() => analytics.overview(period), [period]);
  const { state, report, retry } = useAnalytics([period, dayIn(now, zone).slice(0, 7)].join(" "), ask, hasFigures);
  const months = report?.months ?? [];
  const previous = report?.previous ?? null;
  const last = months.at(-1) ?? null;
  const before = previous?.at(-1) ?? null;
  const { labels, fullLabels } = monthLabels(report?.from ?? 0, months.length);
  const shown = (report?.companies ?? []).filter((row) => !row.hidden);
  const hidden = (report?.companies ?? []).filter((row) => row.hidden).map(({ name }) => name);
  const share = (key: keyof Figures) => shown.map((row) => (row.people ? (row[key] / row.people) * 100 : null));
  const joined = months.reduce((sum, month) => sum + month.companiesAdded, 0);
  const card = (name: string) => ({ state, onRetry: retry, memoryKey: `overview ${name}` });
  const byMonth = { xName: "Month", labels, fullLabels };
  const kpi = (name: string) => ({ state, memoryKey: `overview kpi ${name}` });
  return (
    <PageGrid>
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
              <ChangeNote now={last?.employees ?? null} before={before?.employees ?? null} kind="count" period={period} />
            }
          />
          <KpiCard
            {...kpi("active")}
            title="Monthly active users"
            value={last?.activeUsers ?? null}
            note={
              <ChangeNote now={last?.activeUsers ?? null} before={before?.activeUsers ?? null} kind="count" period={period} />
            }
          />
          <KpiCard
            {...kpi("rate")}
            title="Active rate"
            value={activeRate(last)}
            unit="%"
            note={<ChangeNote now={activeRate(last)} before={activeRate(before)} kind="rate" period={period} />}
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
        series={[
          { name: "This period", colour: "chart-2", values: months.map((month) => month.activeUsers) },
          ...(previous
            ? [
                {
                  name: `Previous ${period} months`,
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
          hidden.length ? ` No activity yet at ${hidden.join(", ")}.` : ""
        }`}
        xName="Company"
        labels={shown.map(({ name }) => name)}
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
