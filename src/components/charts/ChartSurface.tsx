import { useInView } from "motion/react";
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { SeriesColour } from "./types";
import styles from "./charts.module.css";

export interface Size {
  width: number;
  height: number;
}
export interface Point {
  x: number;
  y: number;
}
export interface TipContent {
  heading: string;
  rows: readonly { text: string; name?: string; colour?: SeriesColour }[];
}
/** Where the points are, so the mouse, touch and keyboard all find the same ones. */
export interface Layout {
  /** The point under the pointer, or -1. */
  indexAt: (point: Point, size: Size) => number;
  /** Where its tooltip sits. */
  anchorOf: (index: number, size: Size) => Point;
}

const inWords = ({ heading, rows }: TipContent) =>
  [heading, ...rows.map(({ name, text }) => (name ? `${name}: ${text}` : text))].join(". ");

/** The focusable drawing area. Arrow keys move between points and read them out. Esc hides the tooltip. */
export function ChartSurface({
  title,
  summary = "",
  count,
  layout,
  tip,
  height,
  className = "",
  children,
}: {
  title: string;
  summary?: string;
  count: number;
  layout: Layout;
  tip: (index: number) => TipContent;
  height?: number;
  className?: string;
  children: (view: { size: Size; active: number; inView: boolean }) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [wanted, setActive] = useState(-1);
  const [spoken, setSpoken] = useState("");
  const inView = useInView(ref, { once: true });
  const active = wanted < count ? wanted : -1;

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      setSize({ width: element.clientWidth, height: element.clientHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  const onPointer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = layout.indexAt({ x: event.clientX - box.left, y: event.clientY - box.top }, size);
    setActive(index >= 0 && index < count ? index : -1);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const last = count - 1;
    const forward = active < 0 ? 0 : Math.min(last, active + 1);
    const back = Math.max(0, active - 1);
    const moves: Partial<Record<string, number>> = {
      ArrowRight: forward,
      ArrowDown: forward,
      ArrowLeft: back,
      ArrowUp: back,
      Home: 0,
      End: last,
      Escape: -1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    setSpoken(next < 0 ? "" : inWords(tip(next)));
  };

  return (
    <div
      ref={ref}
      className={`${styles.surface} ${className}`}
      style={height === undefined ? undefined : { height }}
      tabIndex={0}
      role="group"
      aria-roledescription="chart"
      aria-label={[`${title}.`, summary, "Use the arrow keys to read each point."].filter(Boolean).join(" ")}
      onPointerMove={onPointer}
      onPointerDown={onPointer}
      onPointerLeave={(event) => {
        if (document.activeElement !== event.currentTarget) setActive(-1);
      }}
      onBlur={() => {
        setActive(-1);
        setSpoken("");
      }}
      onKeyDown={onKeyDown}
    >
      <div className={styles.drawing} aria-hidden="true">
        {size.width > 0 && children({ size, active, inView })}
        {active >= 0 && <Tip content={tip(active)} at={layout.anchorOf(active, size)} size={size} />}
      </div>
      <span className={styles.spoken} aria-live="polite">
        {spoken}
      </span>
    </div>
  );
}

const GAP = 14;
const within = (value: number, most: number) => Math.min(Math.max(0, value), Math.max(0, most));

/** Beside the point, and always inside the chart. */
function Tip({ content, at, size }: { content: TipContent; at: Point; size: Size }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const { offsetWidth: width, offsetHeight: height } = element;
    const left = at.x + GAP + width > size.width ? at.x - width - GAP : at.x + GAP;
    element.style.left = `${within(left, size.width - width)}px`;
    element.style.top = `${within(at.y - height / 2, size.height - height)}px`;
  });
  return (
    <div ref={ref} className={styles.tip} data-testid="chart-tip">
      <strong>{content.heading}</strong>
      {content.rows.map(({ name, text, colour }) => (
        <div key={name ?? text}>
          {colour && <i style={{ background: `var(--${colour})` }} />}
          {name && `${name}: `}
          {text}
        </div>
      ))}
    </div>
  );
}
