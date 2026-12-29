import { Pie, PieChart, Sector, type PieSectorShapeProps } from "recharts";
import { ChartCard, Legend } from "./ChartCard";
import { ChartSurface, type Layout, type Size } from "./ChartSurface";
import { sliceAt } from "./scale";
import { percent, whole, type ChartBasics, type Format, type SeriesColour } from "./types";
import { useDrawn } from "./useDrawn";
import styles from "./charts.module.css";

export interface Slice {
  name: string;
  value: number;
  colour: SeriesColour;
}

const HOLE = 0.66;
const radiusOf = ({ width, height }: Size) => Math.min(width, height) / 2 - 4;

/** Shares of a whole, with the total in the middle. */
export function DonutCard({
  slices,
  xName,
  yName,
  middle,
  middleName,
  format = whole,
  ...props
}: ChartBasics & {
  slices: readonly Slice[];
  xName: string;
  yName: string;
  middle: string;
  middleName: string;
  format?: Format;
}) {
  const { title, summary, state = "ok", memoryKey } = props;
  const values = slices.map(({ value }) => value);
  const total = values.reduce((sum, value) => sum + value, 0);
  const share = (value: number) => percent((value / (total || 1)) * 100);
  const layout: Layout = {
    indexAt: ({ x, y }, size) => {
      const across = x - size.width / 2;
      const down = y - size.height / 2;
      const radius = radiusOf(size);
      const distance = Math.hypot(across, down);
      if (distance > radius || distance < radius * HOLE) return -1;
      return sliceAt(values, (Math.atan2(across, -down) / (Math.PI * 2) + 1) % 1);
    },
    anchorOf: (_, size) => ({ x: size.width / 2, y: size.height / 2 - radiusOf(size) * 0.4 }),
  };
  return (
    <ChartCard
      {...props}
      state={state === "ok" && total <= 0 ? "empty" : state}
      table={{ headings: [xName, yName], rows: slices.map(({ name, value }) => [name, format(value)]) }}
    >
      <div className={styles.donut}>
        <ChartSurface
          title={title}
          {...(summary && { summary })}
          count={slices.length}
          layout={layout}
          tip={(index) => {
            const { name = "", value = 0, colour = "chart-1" } = slices[index] ?? {};
            return { heading: name, rows: [{ colour, text: `${format(value)}, ${share(value)}` }] };
          }}
        >
          {({ size, inView }) => (
            <>
              <DonutPlot size={size} inView={inView} slices={slices} memoryKey={memoryKey} />
              <div className={styles.middle}>
                <strong>{middle}</strong>
                <span>{middleName}</span>
              </div>
            </>
          )}
        </ChartSurface>
        <Legend items={slices.map(({ name, colour, value }) => ({ name, colour, value: share(value) }))} />
      </div>
    </ChartCard>
  );
}

const slice = (props: PieSectorShapeProps) => <Sector {...props} />;

function DonutPlot({ size, inView, slices, memoryKey }: { size: Size; inView: boolean; slices: readonly Slice[]; memoryKey: string }) {
  const { rows, animation } = useDrawn(memoryKey, [slices.map(({ value }) => value)], inView);
  const radius = radiusOf(size);
  return (
    <PieChart
      width={size.width}
      height={size.height}
      margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
      accessibilityLayer={false}
    >
      {rows !== null && (
        <Pie
          data={slices.map(({ name, colour }, index) => ({ name, value: rows[0]?.[index] ?? 0, fill: `var(--${colour})` }))}
          dataKey="value"
          nameKey="name"
          startAngle={90}
          endAngle={-270}
          innerRadius={radius * HOLE}
          outerRadius={radius}
          stroke="var(--color-surface)"
          strokeWidth={3}
          rootTabIndex={-1}
          shape={slice}
          {...animation}
        />
      )}
    </PieChart>
  );
}
