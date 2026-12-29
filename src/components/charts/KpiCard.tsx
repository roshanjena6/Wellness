import type { ReactNode } from "react";
import { AnimatedNumber } from "../Gauges";
import type { ChartState } from "./types";
import styles from "./charts.module.css";

export const KpiGrid = ({ children }: { children: ReactNode }) => <div className={styles.kpis}>{children}</div>;

/** One headline number. Null means there is nothing to show yet. */
export function KpiCard({
  title,
  value,
  unit = "",
  note,
  state = "ok",
  memoryKey,
}: {
  title: string;
  value: number | null;
  unit?: string;
  note?: ReactNode;
  state?: ChartState;
  memoryKey: string;
}) {
  return (
    <div className={styles.kpi}>
      <h3>{title}</h3>
      {state === "loading" ? (
        <p className="muted" role="status">
          Loading
        </p>
      ) : state === "error" ? (
        <p className={styles.failed}>Didn’t load</p>
      ) : state === "empty" || value === null ? (
        <p className="muted">No data yet</p>
      ) : (
        <>
          <span className="figure">
            <AnimatedNumber value={value} memoryKey={memoryKey} />
            <small>{unit}</small>
          </span>
          {note && <p>{note}</p>}
        </>
      )}
    </div>
  );
}
