import { Bar, ComposedChart, XAxis, YAxis } from "recharts";
import { ChartCard, Legend } from "./ChartCard";
import { ChartSurface, type Layout, type Size } from "./ChartSurface";
import { whole, type ChartBasics, type Format, type Series } from "./types";
import { useDrawn } from "./useDrawn";
import styles from "./charts.module.css";

interface CompareBarsCardProps extends ChartBasics {
  /** What the rows are, such as "Department". */
  xName: string;
  labels: readonly string[];
  series: readonly Series[];
  format?: Format;
  missing?: string;
  max?: number;
}

const VALUES_WIDTH = 58;
const NAME_HEIGHT = 26;
const BAR_GAP = 4;
const MOST_BAR = 15;

/** Bars side by side for each name, for comparing groups. */
export function CompareBarsCard(props: CompareBarsCardProps) {
  const { title, summary, xName, labels, series, max, memoryKey, state = "ok", format = whole, missing = "None" } = props;
  const numbers = series.flatMap((item) => item.values.map((value) => value ?? 0));
  const top = max ?? Math.max(0, ...numbers);
  const rowHeight = NAME_HEIGHT + series.length * (MOST_BAR + BAR_GAP) + 10;
  const textFor = ({ values }: Series, index: number) => {
    const value = values[index] ?? null;
    return value === null ? missing : format(value);
  };
  const layout: Layout = {
    indexAt: ({ y }) => Math.floor(y / rowHeight),
    anchorOf: (index, { width }) => ({ x: Math.min(width * 0.5, 260), y: index * rowHeight + 20 }),
  };
  return (
    <ChartCard
      {...props}
      state={state === "ok" && !numbers.some(Boolean) ? "empty" : state}
      table={{
        headings: [xName, ...series.map(({ name }) => name)],
        rows: labels.map((label, index) => [label, ...series.map((item) => textFor(item, index))]),
      }}
    >
      {series.length > 1 && <Legend items={series.map(({ name, colour }) => ({ name, colour }))} />}
      <ChartSurface
        title={title}
        {...(summary && { summary })}
        count={labels.length}
        layout={layout}
        height={labels.length * rowHeight}
        tip={(index) => ({
          heading: labels[index] ?? "",
          rows: series.map((item) => ({ name: item.name, colour: item.colour, text: textFor(item, index) })),
        })}
      >
        {({ size, inView }) => (
          <>
            {labels.flatMap((label, index) =>
              series.map((item, bar) => (
                <i
                  key={`${label} ${item.name}`}
                  className={styles.track}
                  style={{
                    top: index * rowHeight + NAME_HEIGHT + bar * (MOST_BAR + BAR_GAP),
                    width: size.width - VALUES_WIDTH,
                    height: MOST_BAR,
                  }}
                />
              )),
            )}
            <ComparePlot
              key={labels.length}
              size={size}
              inView={inView}
              top={top}
              rowHeight={rowHeight}
              labels={labels}
              series={series}
              memoryKey={memoryKey}
            />
            {labels.map((label, index) => (
              <div key={label} className={styles.compareRow} style={{ top: index * rowHeight, height: rowHeight }}>
                <strong>{label}</strong>
                {series.map((item, bar) => (
                  <span key={item.name} style={{ top: NAME_HEIGHT + bar * (MOST_BAR + BAR_GAP), lineHeight: `${MOST_BAR}px` }}>
                    {textFor(item, index)}
                  </span>
                ))}
              </div>
            ))}
          </>
        )}
      </ChartSurface>
    </ChartCard>
  );
}

function ComparePlot({
  size,
  inView,
  top,
  rowHeight,
  labels,
  series,
  memoryKey,
}: {
  size: Size;
  inView: boolean;
  top: number;
  rowHeight: number;
  labels: readonly string[];
  series: readonly Series[];
  memoryKey: string;
}) {
  const { rows, animation } = useDrawn(
    memoryKey,
    series.map(({ values }) => values),
    inView,
  );
  // Recharts centres the bars in a row. Moving the drawing leaves room for the name above them.
  const barsHeight = series.length * (MOST_BAR + BAR_GAP) - BAR_GAP;
  const shift = NAME_HEIGHT - (rowHeight - barsHeight) / 2;
  const points = labels.map((_, index) => ({ index, values: series.map((_, row) => rows?.[row]?.[index] ?? null) }));
  return (
    <div style={{ transform: `translateY(${shift}px)` }}>
      <ComposedChart
        layout="vertical"
        width={size.width - VALUES_WIDTH}
        height={size.height}
        data={points}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        accessibilityLayer={false}
        barGap={BAR_GAP}
      >
        <XAxis type="number" domain={[0, top]} hide />
        <YAxis type="category" scale="band" dataKey="index" hide />
        {series.map((item, row) => (
          <Bar
            key={item.name}
            dataKey={(point: (typeof points)[number]) => point.values[row] ?? 0}
            barSize={MOST_BAR}
            radius={5}
            fill={`var(--${item.colour})`}
            {...(item.colour === "chart-3" && { stroke: "var(--chart-edge)" })}
            {...animation}
          />
        ))}
      </ComposedChart>
    </div>
  );
}
