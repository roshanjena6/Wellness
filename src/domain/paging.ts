export type PagerItem = { kind: "page"; page: number } | { kind: "gap"; key: string };

export const pageCount = (total: number, size: number): number => Math.max(1, Math.ceil(total / size));

/** Keeps a zero-based page inside the pages that exist. */
export const clampPage = (page: number, total: number, size: number): number =>
  Math.min(Math.max(0, page), pageCount(total, size) - 1);

/** First page, neighbours and last page (zero-based), with gaps where pages are left out. */
export function pagerItems(page: number, pages: number): PagerItem[] {
  const last = pages - 1;
  const shown = [...new Set([0, page - 1, page, page + 1, last])]
    .filter((item) => item >= 0 && item <= last)
    .sort((a, b) => a - b);
  const items: PagerItem[] = [];
  let previous = -1;
  for (const item of shown) {
    if (item - previous === 2) items.push({ kind: "page", page: previous + 1 });
    else if (item - previous > 2) items.push({ kind: "gap", key: `gap-${previous}` });
    items.push({ kind: "page", page: item });
    previous = item;
  }
  return items;
}

const number = (value: number) => value.toLocaleString("en-AU");

export function rangeText(page: number, size: number, total: number, noun: string): string {
  if (total <= size) return `Showing all ${number(total)} ${noun}`;
  return `Showing ${number(page * size + 1)} to ${number(Math.min(total, (page + 1) * size))} of ${number(total)} ${noun}`;
}
