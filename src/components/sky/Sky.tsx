import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { formatMinutes } from "@/domain/time";
import { skyColours } from "../illustration-palette";
import { durations, skyEase, springs } from "../motion/presets";
import { hills, skyGradient, skyLayout, stars, type SkyDay, type SkyLayout } from "./geometry";
import styles from "./Sky.module.css";

interface SkyProps {
  /** Local time in hours since any fixed local midnight, so later is always larger. */
  hours: number;
  full: boolean;
  /** Only ever the signed-in employee's own day. */
  day: SkyDay | null;
  /** Says the picture in words. */
  description: string;
  children: ReactNode;
}

/** Stays mounted between pages. It changes height and the drawing glides. */
export function Sky({ hours, full, day, description, children }: SkyProps) {
  const reduced = useReducedMotion();
  const header = useRef<HTMLElement>(null);
  const target = full ? 1 : 0;
  const width = useMotionValue(1082);
  const shownHours = useMotionValue(hours - 9);
  const fullness = useMotionValue(target);
  const drawn = useMotionValue(0);

  useLayoutEffect(() => {
    const element = header.current;
    if (!element) return;
    const measure = () => {
      if (element.clientWidth) width.set(element.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [width]);

  useEffect(() => {
    if (reduced) {
      shownHours.set(hours);
      fullness.set(target);
      drawn.set(1);
      return;
    }
    const first = drawn.get() === 0;
    const from = { hours: shownHours.get(), fullness: fullness.get(), drawn: drawn.get() };
    if (Math.abs(hours - from.hours) > 26) from.hours = hours - 6; // A jump of days still moves only a little.
    const pageChange = from.fullness !== target;
    const controls = animate(0, 1, {
      duration: first ? durations.firstSky : pageChange ? durations.pageSky : durations.clockSky,
      ease: skyEase,
      onUpdate: (t) => {
        shownHours.set(from.hours + (hours - from.hours) * t);
        fullness.set(from.fullness + (target - from.fullness) * t);
        drawn.set(from.drawn + (1 - from.drawn) * t);
      },
    });
    return () => {
      controls.stop();
    };
  }, [hours, target, reduced, shownHours, fullness, drawn]);

  const layout = useTransform(
    [shownHours, fullness, drawn, width],
    ([h = 0, m = 0, d = 0, w = 0]: number[]) => skyLayout({ hours: h, fullness: m, drawn: d, width: w }, day),
  );
  const height = useTransform(layout, (value) => value.height);
  const background = useTransform(shownHours, skyGradient);
  const glow = useTransform(layout, (value) => value.glow);
  const night = useTransform(layout, (value) => 1 - value.light);
  const hillHeight = useTransform(layout, (value) => value.hillHeight);

  const pointer = useMotionValue(0);
  const hillsX = useSpring(useTransform(pointer, (value) => value * -26), springs.hills);
  const starsX = useSpring(useTransform(pointer, (value) => value * 14), springs.stars);
  const onPointerMove = (event: PointerEvent) => {
    if (!reduced && event.pointerType === "mouse") pointer.set(event.clientX / window.innerWidth - 0.5);
  };

  return (
    <motion.header ref={header} className={styles.sky} style={{ height, background }} onPointerMove={onPointerMove}>
      <motion.div className={styles.layer} style={{ background: glow }} aria-hidden="true" />
      <motion.div className={styles.layer} style={{ opacity: night, x: starsX }} aria-hidden="true">
        {stars.map((star, index) => (
          <i
            key={index}
            className={styles.star}
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
            }}
          />
        ))}
      </motion.div>
      <motion.svg
        className={styles.hills}
        style={{ height: hillHeight, x: hillsX }}
        viewBox="0 0 1200 150"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {hills.map((hill) => (
          <path key={hill.opacity} d={hill.path} fill={skyColours.hill} fillOpacity={hill.opacity} />
        ))}
      </motion.svg>
      <SkyArc layout={layout} day={day} description={description} />
      {children}
    </motion.header>
  );
}

function SkyArc({ layout, day, description }: { layout: MotionValue<SkyLayout>; day: SkyDay | null; description: string }) {
  const arc = useTransform(layout, (value) => value.arc);
  const opacity = useTransform(layout, (value) => value.arcOpacity);
  const detail = useTransform(layout, (value) => value.detail);
  const marks = useTransform(layout, (value) => value.detail * value.drawn);
  return (
    <motion.svg className={styles.arc} style={{ opacity }} role="img" aria-label={description}>
      <motion.path d={arc} fill="none" stroke={skyColours.white} strokeOpacity={0.34} strokeWidth={2} />
      <Band layout={layout} kind="sleep" />
      <Band layout={layout} kind="shift" />
      {day && (
        <>
          <motion.g opacity={marks}>
            {day.foods.map((minutes, index) => (
              <Mark key={`food-${index}`} layout={layout} minutes={minutes} kind="food" />
            ))}
            {day.workouts.map((minutes, index) => (
              <Mark key={`workout-${index}`} layout={layout} minutes={minutes} kind="workout" />
            ))}
          </motion.g>
          <motion.g opacity={detail} className={styles.hours}>
            {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
              <HourLabel key={fraction} layout={layout} fraction={fraction} dayStart={day.dayStart} />
            ))}
          </motion.g>
        </>
      )}
      <SunMoon layout={layout} />
    </motion.svg>
  );
}

function Band({ layout, kind }: { layout: MotionValue<SkyLayout>; kind: "shift" | "sleep" }) {
  return (
    <>
      <BandPart layout={layout} kind={kind} part={0} />
      <BandPart layout={layout} kind={kind} part={1} />
      <BandLabel layout={layout} kind={kind} />
    </>
  );
}

const line = { fill: "none", strokeLinecap: "round" } as const;

function BandPart({ layout, kind, part }: { layout: MotionValue<SkyLayout>; kind: "shift" | "sleep"; part: number }) {
  const d = useTransform(layout, (value) => value[kind]?.paths[part] ?? "");
  const width = useTransform(layout, (value) => value.bandWidth);
  const paint = useTransform(width, (value) => value * 0.36);
  const stripe = useTransform(width, (value) => value * 0.2);
  if (kind === "sleep")
    return <motion.path d={d} {...line} stroke={skyColours.sleep} strokeOpacity={0.62} strokeWidth={width} />;
  return (
    <>
      <motion.path d={d} {...line} stroke={skyColours.shift} strokeWidth={width} />
      <motion.path d={d} fill="none" stroke={skyColours.white} strokeWidth={paint} />
      <motion.path d={d} fill="none" stroke={skyColours.shiftStripe} strokeWidth={stripe} />
    </>
  );
}

function BandLabel({ layout, kind }: { layout: MotionValue<SkyLayout>; kind: "shift" | "sleep" }) {
  const text = useTransform(layout, (value) => value[kind]?.label.text ?? "");
  const x = useTransform(layout, (value) => value[kind]?.label.x ?? 0);
  const y = useTransform(layout, (value) => value[kind]?.label.y ?? 0);
  const opacity = useTransform(layout, (value) => value[kind]?.label.opacity ?? 0);
  return (
    <motion.text style={{ x, y }} opacity={opacity} className={styles.label}>
      {text}
    </motion.text>
  );
}

function Mark({ layout, minutes, kind }: { layout: MotionValue<SkyLayout>; minutes: number; kind: "food" | "workout" }) {
  const cx = useTransform(layout, (value) => value.mark(minutes).x);
  const cy = useTransform(layout, (value) => value.mark(minutes).y - 9);
  const x = useTransform(cx, (value) => value - 6);
  const y = useTransform(cy, (value) => value - 24);
  return kind === "food" ? (
    <motion.circle cx={cx} cy={cy} r={6} fill={skyColours.white} />
  ) : (
    <motion.rect style={{ x, y }} width={12} height={12} rx={3} fill={skyColours.shift} />
  );
}

function HourLabel({ layout, fraction, dayStart }: { layout: MotionValue<SkyLayout>; fraction: number; dayStart: number }) {
  const x = useTransform(layout, (value) => value.hour(fraction).x);
  const y = useTransform(layout, (value) => value.hour(fraction).y);
  const anchor = fraction === 0 ? "start" : fraction === 1 ? "end" : "middle";
  return (
    <motion.text style={{ x, y }} textAnchor={anchor}>
      {formatMinutes(dayStart + fraction * 1440).replace(":00", "")}
    </motion.text>
  );
}

function SunMoon({ layout }: { layout: MotionValue<SkyLayout> }) {
  const x = useTransform(layout, (value) => value.body.x);
  const y = useTransform(layout, (value) => value.body.y);
  const radius = useTransform(layout, (value) => value.body.radius);
  const sun = useTransform(layout, (value) => value.light);
  const moon = useTransform(layout, (value) => 1 - value.light);
  const labelY = useTransform(radius, (value) => -value - 17);
  const labelOpacity = useTransform(layout, (value) => value.detail);
  const part = (factor: number) => (value: number) => value * factor;
  const halo = useTransform(radius, (value) => value + 7);
  const craterX = useTransform(radius, part(-0.3));
  const craterY = useTransform(radius, part(-0.2));
  const craterR = useTransform(radius, part(0.24));
  const lightX = useTransform(radius, part(0.32));
  const lightY = useTransform(radius, part(0.3));
  return (
    <motion.g style={{ x, y }}>
      <motion.circle r={halo} fill={skyColours.white} fillOpacity={0.2} />
      <motion.circle r={radius} fill={skyColours.sun} opacity={sun} />
      <motion.g opacity={moon}>
        <motion.circle r={radius} fill={skyColours.moon} />
        <motion.circle cx={craterX} cy={craterY} r={craterR} fill={skyColours.moonCrater} />
        <motion.circle cx={lightX} cy={lightY} r={lightX} fill={skyColours.moonCraterLight} />
      </motion.g>
      <motion.text style={{ y: labelY }} opacity={labelOpacity} className={styles.label}>
        Now
      </motion.text>
    </motion.g>
  );
}
