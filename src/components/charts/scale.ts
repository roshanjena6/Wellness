/** Round steps for an axis from zero, with about four lines. Give `fixedMax` for percentages. */
export function axisFor(values: readonly number[], fixedMax?: number): { max: number; ticks: number[] } {
  const highest = Math.max(0, ...values);
  const step = fixedMax === undefined ? roundStep(highest) : fixedMax / 4;
  const max = fixedMax ?? (Math.ceil(highest / step) * step || step);
  return { max, ticks: Array.from({ length: Math.round(max / step) + 1 }, (_, index) => index * step) };
}

function roundStep(highest: number): number {
  const wanted = highest / 4 || 1;
  const power = 10 ** Math.floor(Math.log10(wanted));
  const nice = [1, 2, 2.5, 5, 10].find((step) => step * power >= wanted) ?? 10;
  return Math.max(1, nice * power);
}

const LABEL_WIDTH = 44;
/** Which labels fit along the bottom. The latest one always shows. */
export function labelsThatFit(count: number, width: number): number[] {
  const every = Math.ceil(count / Math.max(1, Math.floor(width / LABEL_WIDTH)));
  return Array.from({ length: count }, (_, index) => index).filter((index) => (count - 1 - index) % every === 0);
}

/** The slice of a donut at an angle, from 0 at the top and going clockwise to 1. */
export function sliceAt(values: readonly number[], turn: number): number {
  const total = values.reduce((sum, value) => sum + value, 0);
  let passed = 0;
  return values.findIndex((value) => {
    passed += value;
    return value > 0 && turn * total < passed;
  });
}
