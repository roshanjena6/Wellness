import { motion, useMotionValueEvent, useTransform } from "motion/react";
import { countEase, durations, springs } from "./motion/presets";
import { useGauge } from "./motion/useGauge";
import styles from "./Gauges.module.css";

const countTransition = { duration: durations.count, ease: countEase };
const percentOf = (value: number, max: number) => (max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0);
const whole = (value: number) => Math.round(value).toLocaleString("en-AU");

/** `memoryKey` should name the person, role and metric, so the count continues from the last value. */
export function AnimatedNumber({
  value,
  memoryKey,
  format = whole,
}: {
  value: number;
  memoryKey: string;
  format?: (value: number) => string;
}) {
  const { ref, value: shown } = useGauge<HTMLSpanElement>(value, memoryKey, countTransition);
  useMotionValueEvent(shown, "change", (latest) => {
    if (ref.current) ref.current.textContent = format(latest);
  });
  // The moving digits are hidden from screen readers, which get the final figure.
  return (
    <span className={styles.number}>
      <span className={styles.final}>{format(value)}</span>
      <span ref={ref} aria-hidden="true">
        {format(shown.get())}
      </span>
    </span>
  );
}

/** Set `label` to null when the figure is already written beside the bar. */
export function ProgressBar({
  value,
  max = 100,
  label,
  memoryKey,
  colour,
}: {
  value: number;
  max?: number;
  label: string | null;
  memoryKey: string;
  colour?: "chart-1" | "chart-2" | "chart-3";
}) {
  const percent = percentOf(value, max);
  const { ref, value: shown } = useGauge<HTMLDivElement>(percent, memoryKey, springs.gauge);
  const width = useTransform(shown, (latest) => `${Math.max(0, latest)}%`);
  const meter = label
    ? { role: "progressbar", "aria-label": label, "aria-valuenow": Math.round(percent), "aria-valuemin": 0, "aria-valuemax": 100 }
    : { "aria-hidden": true };
  return (
    <div ref={ref} className={styles.bar} {...meter}>
      <motion.div className={styles.fill} style={{ width, ...(colour && { background: `var(--${colour})` }) }} />
    </div>
  );
}

export function ProgressRing({ value, max, memoryKey }: { value: number; max: number; memoryKey: string }) {
  const percent = percentOf(value, max);
  const { ref, value: shown } = useGauge<SVGSVGElement>(percent, memoryKey, springs.gauge);
  const offset = useTransform(shown, (latest) => 100 - Math.min(100, Math.max(0, latest)));
  const opacity = useTransform(shown, (latest) => (latest < 0.5 ? 0 : 1));
  return (
    <svg ref={ref} className={styles.ring} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="52" className={styles.ringTrack} />
      <motion.circle
        cx="60"
        cy="60"
        r="52"
        className={styles.ringFill}
        pathLength={100}
        strokeDasharray="100 200"
        style={{ strokeDashoffset: offset, opacity }}
      />
    </svg>
  );
}
