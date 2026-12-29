import type { Span } from "../Panel";

export type SeriesColour = "chart-1" | "chart-2" | "chart-3" | "chart-muted";
export type ChartState = "ok" | "loading" | "empty" | "error";
/** Null is a gap: nothing was recorded. It is never drawn as zero. */
export type Values = readonly (number | null)[];

export interface Series {
  name: string;
  colour: SeriesColour;
  values: Values;
  /** For the previous period. */
  dashed?: boolean;
}
export type Format = (value: number) => string;
export const whole: Format = (value) => Math.round(value).toLocaleString("en-AU");
export const percent: Format = (value) => `${Math.round(value)}%`;

/** What every chart card takes. */
export interface ChartBasics {
  title: string;
  description: string;
  span?: Span;
  state?: ChartState;
  emptyTitle?: string;
  emptyText?: string;
  onRetry?: () => void;
  /** Read out with the title, such as the average. */
  summary?: string;
  /** Names the person and the metric, so the chart continues from the last values shown. */
  memoryKey: string;
}
