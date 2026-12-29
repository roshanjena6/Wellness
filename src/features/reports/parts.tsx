import { useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { PageRow } from "@/components/Panel";
import { SegmentedButtons } from "@/components/Tabs";
import type { Period } from "@/domain/analytics";
import { changeText } from "@/domain/reportText";
import styles from "./reports.module.css";

const ranges = [
  { value: "3", label: "3 months", period: 3 },
  { value: "6", label: "6 months", period: 6 },
  { value: "12", label: "12 months", period: 12 },
] as const;

/** The chosen number of months, and the buttons that change it. */
export function useRange(): { period: Period; picker: ReactNode } {
  const [range, setRange] = useState<(typeof ranges)[number]["value"]>("6");
  return {
    period: ranges.find(({ value }) => value === range)?.period ?? 6,
    picker: <SegmentedButtons label="Date range" options={ranges} value={range} onChange={setRange} />,
  };
}

/** Says where the figures come from and which dates they cover, beside the date range. */
export const ReportTop = ({ title, picker, children }: { title: string; picker: ReactNode; children: ReactNode }) => (
  <PageRow className={styles.top ?? ""}>
    <div className={styles.note}>
      <Icon name="info" />
      <p>
        <strong>{title}</strong> {children}
      </p>
    </div>
    <div className={layout.row}>
      <InfoNote note="reports" />
      {picker}
    </div>
  </PageRow>
);

/** "Up 8 points on the previous 6 months" */
export function ChangeNote({
  now,
  before,
  kind,
  period,
}: {
  now: number | null;
  before: number | null;
  kind: "rate" | "count";
  period: Period;
}) {
  const { change, rest } = changeText(now, before, kind, period);
  return (
    <>
      {change && <strong className={change.startsWith("Up") ? styles.up : styles.down}>{change}</strong>}{" "}
      <span className="muted">{rest}</span>
    </>
  );
}
