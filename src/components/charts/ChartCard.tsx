import type { ReactNode } from "react";
import { Button } from "../Button";
import { Panel } from "../Panel";
import { VisuallyHidden } from "../VisuallyHidden";
import type { ChartBasics, SeriesColour } from "./types";
import styles from "./charts.module.css";

const SKELETON = [45, 70, 55, 85, 62, 92];

export interface LegendItem {
  name: string;
  colour: SeriesColour | "color-text";
  mark?: "box" | "line" | "dashes";
  value?: string;
}
export function Legend({ items }: { items: readonly LegendItem[] }) {
  return (
    <ul className={styles.legend}>
      {items.map(({ name, colour, mark = "box", value }) => (
        <li key={name}>
          <i className={styles[mark]} data-colour={colour} style={{ color: `var(--${colour})` }} />
          <span>{name}</span>
          {value !== undefined && <strong>{value}</strong>}
        </li>
      ))}
    </ul>
  );
}

export interface ChartTable {
  headings: readonly string[];
  rows: readonly (readonly string[])[];
}

/** The panel around a chart: its title, its loading, empty and error states, and its figures as a table. */
export function ChartCard({
  title,
  description,
  span,
  state = "ok",
  emptyTitle = "Nothing to show yet",
  emptyText = "This fills in once there’s activity in the dates you’ve chosen.",
  onRetry,
  table,
  children,
}: Omit<ChartBasics, "summary" | "memoryKey"> & { table: ChartTable; children: ReactNode }) {
  return (
    <Panel {...(span && { span })} className={styles.card} aria-label={title}>
      <h2>{title}</h2>
      <p className="muted">{description}</p>
      {state === "loading" && (
        <div className={styles.skeleton} role="status">
          <VisuallyHidden>Loading {title}</VisuallyHidden>
          {SKELETON.map((height) => (
            <i key={height} style={{ height: `${height}%` }} />
          ))}
        </div>
      )}
      {state === "error" && (
        <div className={styles.message}>
          <h3>This chart didn’t load</h3>
          <p>Your data is safe. Try again, or check your connection.</p>
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
        </div>
      )}
      {state === "empty" && (
        <div className={styles.message}>
          <h3>{emptyTitle}</h3>
          <p>{emptyText}</p>
        </div>
      )}
      {state === "ok" && (
        <>
          {children}
          <details className={styles.details}>
            <summary>View as a table</summary>
            <div className={styles.scroll} role="region" aria-label={`${title}, table`} tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    {table.headings.map((heading) => (
                      <th key={heading} scope="col">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map(([name = "", ...cells], row) => (
                    <tr key={row}>
                      <th scope="row">{name}</th>
                      {cells.map((cell, column) => (
                        <td key={column}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Panel>
  );
}
