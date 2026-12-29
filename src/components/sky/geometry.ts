import palette from "./sky-palette.json";
import { skyColours } from "../illustration-palette";

/** What the arc shows for an employee. All times are minutes after midnight. */
export interface SkyDay {
  dayStart: number;
  shift: { start: number; end: number; label: string } | null;
  sleep: { from: number; until: number };
  foods: readonly number[];
  workouts: readonly number[];
}

export interface SkyState {
  /** Local time in hours. It may run past 24. */
  hours: number;
  /** 0 compact, 1 full. */
  fullness: number;
  /** 0 to 1: how much of the bands is drawn. */
  drawn: number;
  width: number;
}

const DAY_MINUTES = 1440;
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const wrap = (value: number, size: number) => ((value % size) + size) % size;
const round = (value: number) => Math.round(value * 10) / 10;

const channels = (hex: string) => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
function mix(from: string, to: string, t: number): string {
  const target = channels(to);
  return `rgb(${channels(from)
    .map((value, index) => Math.round(lerp(value, target[index] ?? value, t)))
    .join(",")})`;
}

export function skyGradient(hours: number): string {
  const hour = wrap(hours, 24);
  const next = Math.max(
    1,
    palette.findIndex((stop) => stop.hour >= hour),
  );
  const to = palette[next];
  const from = palette[next - 1];
  if (!from || !to) return "";
  const t = (hour - from.hour) / (to.hour - from.hour);
  const { top, middle, bottom } = {
    top: mix(from.top, to.top, t),
    middle: mix(from.middle, to.middle, t),
    bottom: mix(from.bottom, to.bottom, t),
  };
  return `linear-gradient(180deg,${top},${middle} 58%,${bottom})`;
}

/** 0 at night, 1 by day. Fades between 5:24 and 6:24 am, and 6:06 and 7:06 pm. */
export function daylight(hours: number): number {
  const hour = wrap(hours, 24);
  return clamp(hour - 5.4) * clamp(19.1 - hour);
}

/** Where a time falls in a day that begins at `start`, from 0 to 1. */
export const dayFraction = (minutes: number, start: number): number => wrap(minutes - start, DAY_MINUTES) / DAY_MINUTES;

/** One stretch, or two when it crosses the day start. */
export function bandParts(from: number, to: number): [number, number][] {
  const parts: [number, number][] = to > from ? [[from, to]] : [[from, 1], [0, to]];
  return parts.filter(([start, end]) => end - start > 0.003);
}

export function skyLayout({ hours, fullness: m, drawn, width }: SkyState, day: SkyDay | null) {
  const phone = width < 620;
  const height = lerp(phone ? 224 : 226, phone ? 560 : 570, m);
  const left = phone ? 26 : lerp(width * 0.58, 58, m);
  const right = width - (phone ? 26 : lerp(48, 58, m));
  const base = height - lerp(54, 88, m);
  const rise = phone ? lerp(20, 130, m) : lerp(74, 206, m);
  const x = (fraction: number) => lerp(left, right, fraction);
  const y = (fraction: number) => base - Math.sin(Math.PI * fraction) * rise;
  const path = (from: number, to: number) =>
    Array.from({ length: 45 }, (_, index) => {
      const fraction = lerp(from, to, index / 44);
      return `${index ? "L" : "M"}${round(x(fraction))} ${round(y(fraction))}`;
    }).join("");

  const detail = clamp(m * 2 - 1);
  const bandWidth = lerp(9, 20, m);
  const dayStart = day?.dayStart ?? 240;
  const now = wrap(hours - dayStart / 60, 24) / 24;
  const light = daylight(hours);
  const arcOpacity = phone ? detail : 1;

  const band = (from: number, to: number, label: string) => {
    const parts = bandParts(dayFraction(from, dayStart), dayFraction(to, dayStart));
    const [longest = [0, 0]] = [...parts].sort((a, b) => b[1] - b[0] - (a[1] - a[0]));
    const centre = (longest[0] + longest[1]) / 2;
    const nudge = centre > 0.6 ? (0.5 - centre) * 150 : centre < 0.4 ? (0.5 - centre) * 150 : 0;
    return {
      paths: [0, 1].map((index) => {
        const part = parts[index];
        return part && drawn > 0 ? path(part[0], lerp(part[0], part[1], drawn)) : "";
      }),
      label: {
        text: label,
        x: x(centre) + nudge,
        y: y(centre) + bandWidth + (label.length > 8 ? 38 : 26),
        opacity: (longest[1] - longest[0]) * width < 90 ? 0 : detail * drawn,
      },
    };
  };

  return {
    height,
    phone,
    arc: path(0, 1),
    arcOpacity,
    bandWidth,
    detail,
    drawn,
    light,
    body: { x: x(now), y: y(now), radius: lerp(13, 23, m) },
    glow: `radial-gradient(${lerp(200, 420, m)}px circle at ${x(now)}px ${y(now)}px,rgba(${
      light > 0.5 ? skyColours.dayGlow : skyColours.nightGlow
    },${(light * 0.5 + 0.24) * (arcOpacity * 0.7 + 0.3)}),transparent)`,
    hillHeight: lerp(84, 150, m),
    shift: day?.shift ? band(day.shift.start, day.shift.end, phone ? "Shift" : day.shift.label) : null,
    sleep: day ? band(day.sleep.from, day.sleep.until, "Sleep") : null,
    mark: (minutes: number) => {
      const fraction = dayFraction(minutes, dayStart);
      return { x: x(fraction), y: y(fraction) - bandWidth };
    },
    hour: (fraction: number) => ({
      x: x(fraction) + (fraction === 0 ? -14 : fraction === 1 ? 14 : 0),
      y: height - 26,
    }),
  };
}
export type SkyLayout = ReturnType<typeof skyLayout>;

/** The same 90 stars every time. */
export const stars = (() => {
  let state = 7;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  return Array.from({ length: 90 }, () => {
    const size = 1 + random() * 1.7;
    return { size, left: random() * 100, top: random() * 76, opacity: 0.35 + random() * 0.65 };
  });
})();

function hill(top: number, swell: number, stretch: number): string {
  let path = `M0 150V${top}`;
  for (let x = 0; x <= 1200; x += 20)
    path += `L${x} ${round(top + Math.sin(x / stretch) * swell + Math.sin((x / stretch) * 2.7 + 1) * swell * 0.4)}`;
  return `${path}V150Z`;
}
export const hills = [
  { path: hill(62, 13, 150), opacity: 0.34 },
  { path: hill(88, 9, 95), opacity: 0.62 },
];
