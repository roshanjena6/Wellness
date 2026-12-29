import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartCard, Legend, type LegendItem } from "./ChartCard";
import { ChartSurface, type Layout, type Size } from "./ChartSurface";
import { axisFor, labelsThatFit } from "./scale";
import { whole, type ChartBasics, type Format, type Series } from "./types";
import { useDrawn } from "./useDrawn";
import styles from "./charts.module.css";

export interface CartesianCardProps extends ChartBasics {
  xName: string;
  yName: string;
  labels: readonly string[];
  /** For the tooltip and table, when the axis uses short ones. */
  fullLabels?: readonly string[];
  series: readonly Series[];
  target?: { name: string; value: number } | null;
  format?: Format;
  /** What the tooltip says for a gap. */
  missing?: string;
  /** 100 for percentages. */
  max?: number;
  /** Shows the legend for one series too, when others come and go and the card must keep its height. */
  keepLegend?: boolean;
  /** Room for the numbers on the left. */
  axisWidth?: number;
}
type Kind = "line" | "area" | "bar";

const RIGHT = 10;
const TOP = 30;
const BOTTOM = 44;
const MOST_DOTS = 14;
const MOST_BAR = 46;
/** Recharts draws axes at 500. A line at zero has to show on top of the axis. */
const ABOVE_AXIS = 550;
const tickStyle = { fill: "var(--color-text-muted)" };

/** Lines, bars and areas share their axes, tooltip, keyboard control and table. */
export function CartesianCard({ kind, ...props }: CartesianCardProps & { kind: Kind }) {
  const { title, summary, labels, fullLabels = labels, series, target, xName, yName, max, memoryKey } = props;
  const { state = "ok", format = whole, missing = "No data", axisWidth = 44, keepLegend = false } = props;
  const numbers = series.flatMap((item) => item.values.map((value) => value ?? 0));
  const axis = axisFor(target ? [...numbers, target.value] : numbers, max);
  const step = ({ width }: Size) => (width - axisWidth - RIGHT) / labels.length;
  const layout: Layout = {
    indexAt: ({ x }, size) => Math.floor((x - axisWidth) / step(size)),
    anchorOf: (index, size) => {
      const highest = Math.max(0, ...series.map((item) => item.values[index] ?? 0));
      return {
        x: axisWidth + (index + 0.5) * step(size),
        y: TOP + (size.height - TOP - BOTTOM) * (1 - highest / axis.max),
      };
    },
  };
  const legend: LegendItem[] = series.map(({ name, colour, dashed }) => ({
    name,
    colour,
    mark: kind === "bar" ? "box" : dashed ? "dashes" : "line",
  }));
  if (target) legend.push({ name: target.name, colour: "color-text", mark: "dashes" });

  return (
    <ChartCard
      {...props}
      state={state === "ok" && !numbers.some(Boolean) ? "empty" : state}
      table={{
        headings: [xName, ...series.map(({ name }) => name)],
        rows: labels.map((label, index) => [
          fullLabels[index] ?? label,
          ...series.map(({ values }) => {
            const value = values[index] ?? null;
            return value === null ? "No data" : format(value);
          }),
        ]),
      }}
    >
      {(keepLegend || legend.length > 1) && <Legend items={legend} />}
      <ChartSurface
        title={title}
        {...(summary && { summary })}
        count={labels.length}
        layout={layout}
        tip={(index) => ({
          heading: fullLabels[index] ?? "",
          rows: [
            ...series.map(({ name, colour, values }) => {
              const value = values[index] ?? null;
              return { name, colour, text: value === null ? missing : format(value) };
            }),
            ...(target ? [{ name: target.name, text: format(target.value) }] : []),
          ],
        })}
      >
        {({ size, active, inView }) => (
          <>
            <span className={styles.yName}>{yName}</span>
            <span className={styles.xName} style={{ left: axisWidth, right: RIGHT }}>
              {xName}
            </span>
            {active >= 0 && (
              <i
                className={kind === "bar" ? styles.band : styles.crosshair}
                style={{
                  left: axisWidth + (active + (kind === "bar" ? 0 : 0.5)) * step(size),
                  width: kind === "bar" ? step(size) : 1,
                  top: TOP,
                  bottom: BOTTOM,
                }}
              />
            )}
            {/* Another number of points is another chart, so it draws from the start. */}
            <Plot
              key={labels.length}
              kind={kind}
              size={size}
              inView={inView}
              step={step(size)}
              axis={axis}
              axisWidth={axisWidth}
              labels={labels}
              series={series}
              target={target?.value ?? null}
              format={format}
              memoryKey={memoryKey}
            />
          </>
        )}
      </ChartSurface>
    </ChartCard>
  );
}

function Plot({
  kind,
  size,
  inView,
  step,
  axis,
  axisWidth,
  labels,
  series,
  target,
  format,
  memoryKey,
}: {
  kind: Kind;
  size: Size;
  inView: boolean;
  step: number;
  axis: { max: number; ticks: number[] };
  axisWidth: number;
  labels: readonly string[];
  series: readonly Series[];
  target: number | null;
  format: Format;
  memoryKey: string;
}) {
  const { rows, animation } = useDrawn(
    memoryKey,
    series.map(({ values }) => values),
    inView,
  );
  const points = labels.map((_, index) => ({ index, values: series.map((_, row) => rows?.[row]?.[index] ?? null) }));
  type PlotPoint = (typeof points)[number];
  const valueOf = (row: number) => (point: PlotPoint) => point.values[row] ?? null;
  // The first series is drawn last, so it sits on top.
  const marks = series.map((item, row) => ({ ...item, row, value: valueOf(row), paint: `var(--${item.colour})` })).reverse();
  return (
    <ComposedChart
      width={size.width}
      height={size.height}
      data={points}
      margin={{ top: TOP, right: RIGHT, bottom: 0, left: 0 }}
      accessibilityLayer={false}
      barGap={2}
    >
      <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 5" />
      <XAxis
        dataKey="index"
        scale="band"
        height={BOTTOM}
        interval={0}
        ticks={labelsThatFit(labels.length, size.width - axisWidth - RIGHT)}
        tickFormatter={(index: number) => labels[index] ?? ""}
        tickLine={false}
        tickMargin={5}
        tick={tickStyle}
        axisLine={{ stroke: "var(--color-border)" }}
      />
      <YAxis
        width={axisWidth}
        domain={[0, axis.max]}
        ticks={axis.ticks}
        interval={0}
        tickFormatter={format}
        tickLine={false}
        tickMargin={4}
        tick={tickStyle}
        axisLine={false}
      />
      {rows !== null &&
        kind === "bar" &&
        series.map((item, row) => (
          <Bar
            key={item.name}
            dataKey={(point: PlotPoint) => valueOf(row)(point) || null}
            barSize={Math.max(2, Math.min(MOST_BAR, (step * 0.64) / series.length) - 2)}
            radius={[6, 6, 0, 0]}
            fill={`var(--${item.colour})`}
            {...(item.colour === "chart-3" && { stroke: "var(--chart-edge)" })}
            {...animation}
          />
        ))}
      {rows !== null &&
        kind === "area" &&
        marks.map(({ name, value, paint }) => (
          <Area
            key={name}
            type="linear"
            dataKey={value}
            stroke={paint}
            strokeWidth={3.2}
            fill={paint}
            fillOpacity={0.16}
            activeDot={false}
            zIndex={ABOVE_AXIS}
            dot={labels.length > MOST_DOTS ? false : dotFor(paint)}
            {...animation}
          />
        ))}
      {rows !== null &&
        kind === "line" &&
        marks.flatMap(({ name, colour, dashed, value, paint }) => {
          const shared = { type: "linear", dataKey: value, activeDot: false, zIndex: ABOVE_AXIS, ...animation } as const;
          return [
            // Lime is too light on its own, so it gets a darker edge.
            ...(colour === "chart-3" && !dashed
              ? [<Line key={`${name} edge`} {...shared} stroke="var(--chart-edge)" strokeWidth={5.2} dot={false} />]
              : []),
            <Line
              key={name}
              {...shared}
              stroke={paint}
              strokeWidth={dashed ? 2.2 : 3.2}
              {...(dashed && { strokeDasharray: "5 6" })}
              strokeLinecap="round"
              dot={dashed || labels.length > MOST_DOTS ? false : dotFor(paint)}
            />,
          ];
        })}
      {target !== null && <ReferenceLine y={target} stroke="var(--color-text)" strokeWidth={2} strokeDasharray="6 5" />}
    </ComposedChart>
  );
}

const dotFor = (paint: string) => ({
  r: 4,
  fill: "var(--color-surface)",
  fillOpacity: 1,
  stroke: paint,
  strokeWidth: 2.5,
  strokeDasharray: "none",
});
