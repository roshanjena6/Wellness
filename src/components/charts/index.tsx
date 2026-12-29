import { CartesianCard, type CartesianCardProps } from "./CartesianCard";

/** Change over time. */
export const LineChartCard = (props: CartesianCardProps) => <CartesianCard kind="line" {...props} />;
/** A running total. */
export const AreaChartCard = (props: CartesianCardProps) => <CartesianCard kind="area" {...props} />;
/** A comparison. */
export const BarChartCard = (props: CartesianCardProps) => <CartesianCard kind="bar" {...props} />;
export { CompareBarsCard } from "./CompareBarsCard";
export { DonutCard } from "./DonutCard";
export { KpiCard, KpiGrid } from "./KpiCard";
