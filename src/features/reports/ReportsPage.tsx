import { useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { BarChartCard, CompareBarsCard, DonutCard, KpiCard, KpiGrid, LineChartCard } from "@/components/charts";
import { percent, whole, type Values } from "@/components/charts/types";
import { downloadFile } from "@/components/downloadFile";
import { Select } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { clearErrors, showError } from "@/components/messages/store";
import { PageGrid, PageRow, Panel } from "@/components/Panel";
import { SegmentedButtons } from "@/components/Tabs";
import {
  activationRate,
  activePeople,
  participation,
  type EngagementReport,
  type Figures,
  type MonthFigures,
  type Period,
} from "@/domain/analytics";
import { changeText, monthName } from "@/domain/reportText";
import { dayIn } from "@/domain/time";
import type { Company } from "@/domain/types";
import styles from "./reports.module.css";
import { exportReport, groupSizes, setMinGroupSize } from "./service";
import { useReport } from "./useReport";

const ranges = [
  { value: "3", label: "3 months", period: 3 },
  { value: "6", label: "6 months", period: 6 },
  { value: "12", label: "12 months", period: 12 },
] as const;
type Months = EngagementReport["months"];

const share = (figures: Figures, key: keyof Figures) => (figures.people ? (figures[key] / figures.people) * 100 : null);
const valuesOf = (months: Months, pick: (month: MonthFigures) => number | null): Values =>
  months.map((month) => (month ? pick(month) : null));

export function ReportsPage() {
  const { company, now, zone } = useShell();
  const [range, setRange] = useState<(typeof ranges)[number]["value"]>("6");
  const period: Period = ranges.find(({ value }) => value === range)?.period ?? 6;
  const { state, report, retry } = useReport(company, period, dayIn(now, zone));
  const months = report?.months ?? [];
  const previous = report?.previous ?? null;
  const last = months.at(-1) ?? null;
  const from = report?.from ?? 0;
  const labels = months.map((_, index) => monthName(from + index));
  const fullLabels = months.map(
    (_, index) => `${monthName(from + index, true)}${index === months.length - 1 ? " to date" : ""}`,
  );
  const shown = (report?.departments ?? []).filter((row) => !row.hidden);
  const hidden = (report?.departments.length ?? 0) - shown.length;
  const key = `report ${company.id}`;
  const card = (name: string) => ({ state, onRetry: retry, memoryKey: `${key} ${name}` });
  const byMonth = { xName: "Month", labels, fullLabels };
  const shares = { ...byMonth, yName: "Share of people", format: percent, max: 100, axisWidth: 48 };
  const before = (pick: (month: MonthFigures) => number | null) =>
    previous
      ? [{ name: `Previous ${period} months`, colour: "chart-muted", dashed: true, values: valuesOf(previous, pick) } as const]
      : [];
  const kpi = (name: string, title: string, unit: string, work: (months: Months) => number | null) => {
    const value = report && work(months);
    const { change, rest } = changeText(value, previous && work(previous), unit ? "rate" : "count", period);
    return (
      <KpiCard
        title={title}
        value={value}
        unit={unit}
        state={state}
        memoryKey={`${key} ${name}`}
        note={
          <>
            {change && <strong className={change.startsWith("Up") ? styles.up : styles.down}>{change}</strong>}{" "}
            <span className="muted">{rest}</span>
          </>
        }
      />
    );
  };
  return (
    <PageGrid>
      <PageRow className={styles.top ?? ""}>
        <div className={styles.note}>
          <Icon name="info" />
          <p>
            <strong>Sample figures plus people added here.</strong>{" "}
            {state === "ok" && report
              ? `${monthName(report.from, true)} to ${monthName(report.to, true)}, in ${company.timeZone} time. The current month is to date.`
              : "Dates appear once the figures load."}
          </p>
        </div>
        <div className={layout.row}>
          <InfoNote note="reports" />
          <SegmentedButtons label="Date range" options={ranges} value={range} onChange={setRange} />
        </div>
      </PageRow>
      <PageRow>
        <KpiGrid>
          {kpi("activation", "Activation rate", "%", activationRate)}
          {kpi("active", "Active people a month", "", activePeople)}
          {kpi("workouts", "Workout participation", "%", (list) => participation(list, "workout"))}
          {kpi("challenges", "Challenge participation", "%", (list) => participation(list, "challenge"))}
        </KpiGrid>
      </PageRow>
      <LineChartCard
        {...card("active people")}
        {...byMonth}
        span={7}
        title="Active people"
        description="People who used WorkWell at least once in the month."
        yName="People"
        emptyText="Reports appear once your people start using WorkWell."
        series={[
          { name: "This period", colour: "chart-2", values: valuesOf(months, (month) => month.active) },
          ...before((month) => month.active),
        ]}
      />
      <DonutCard
        {...card("activated")}
        span={5}
        title="Account activation"
        description="Of everyone invited, at the end of the period."
        xName="Status"
        yName="People"
        slices={[
          { name: "Activated", value: last?.activated ?? 0, colour: "chart-2" },
          { name: "Not yet activated", value: last ? last.people - last.activated : 0, colour: "chart-3" },
        ]}
        middle={whole(last?.people ?? 0)}
        middleName="people"
      />
      <BarChartCard
        {...card("workout share")}
        {...shares}
        span={6}
        title="Monthly workout participation"
        description="Share of people who logged at least one workout."
        series={[{ name: "Took part", colour: "chart-1", values: valuesOf(months, (month) => share(month, "workout")) }]}
      />
      <LineChartCard
        {...card("challenge share")}
        {...shares}
        span={6}
        title="Challenge participation"
        description="Share of people who joined a challenge."
        series={[
          { name: "This period", colour: "chart-1", values: valuesOf(months, (month) => share(month, "challenge")) },
          ...before((month) => share(month, "challenge")),
        ]}
      />
      <LineChartCard
        {...card("community")}
        {...shares}
        title="Community and documents"
        description="Share of people who took part in the community or opened a document."
        series={[
          { name: "Community", colour: "chart-1", values: valuesOf(months, (month) => share(month, "community")) },
          { name: "Documents", colour: "chart-2", values: valuesOf(months, (month) => share(month, "documents")) },
        ]}
      />
      <CompareBarsCard
        {...card("departments")}
        title="Engagement by department"
        description={
          state === "ok" ? `${fullLabels.at(-1) ?? ""}. ${hiddenText(hidden, company.minGroupSize)}` : "Latest month."
        }
        xName="Department"
        labels={shown.map((row) => row.name)}
        format={percent}
        max={100}
        emptyText="Departments appear once they’re large enough to report on."
        series={[
          { name: "Active", colour: "chart-1", values: shown.map((row) => share(row, "active")) },
          { name: "Did a workout", colour: "chart-2", values: shown.map((row) => share(row, "workout")) },
          { name: "In a challenge", colour: "chart-3", values: shown.map((row) => share(row, "challenge")) },
        ]}
      />
      <SmallestGroup company={company} period={period} />
    </PageGrid>
  );
}

const hiddenText = (hidden: number, minimum: number) =>
  hidden
    ? `${hidden} ${hidden === 1 ? "department is" : "departments are"} hidden for having fewer than ${minimum} people.`
    : "Every department is large enough to show.";

function SmallestGroup({ company, period }: { company: Company; period: Period }) {
  return (
    <Panel>
      <div className={`${layout.between} ${styles.heading}`}>
        <h2>Smallest group shown</h2>
        <Button
          onClick={() => {
            const result = exportReport(period);
            if (result.ok) downloadFile(result.fileName, result.content, "text/csv;charset=utf-8");
            else showError(result);
          }}
        >
          Export report as CSV
        </Button>
      </div>
      <div className={styles.smallest}>
        <Select
          label="Smallest group"
          hideLabel
          value={company.minGroupSize}
          options={groupSizes.map((size) => ({ value: String(size), label: `${size} people` }))}
          onChange={({ target }) => {
            const size = groupSizes.find((item) => String(item) === target.value);
            if (!size) return;
            const result = setMinGroupSize(size);
            if (result.ok) clearErrors();
            else showError(result);
          }}
        />
        <p className="muted">
          A department smaller than this in any month shown is hidden, and left out of every total so its results can’t be
          worked out.
        </p>
      </div>
    </Panel>
  );
}
