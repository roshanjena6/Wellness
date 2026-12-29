import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { Values } from "./types";

type Rows = readonly Values[];
/** The last values drawn for each key, so a chart continues from where it was. */
const lastDrawn = new Map<string, Rows>();
const sameShape = (a: Rows, b: Rows) =>
  a.length === b.length && a.every((row, index) => row.length === b[index]?.length);

export interface Drawn {
  /** Null until the chart has been on screen. */
  rows: Rows | null;
  /** Spread on each Recharts mark. */
  animation: { isAnimationActive: boolean; animationBegin: 0; animationDuration: number; animationEasing: "cubic-bezier(0.22,0.8,0.2,1)" };
}

/** What to draw now. The first view takes 1 second, and a change of data 0.6. */
export function useDrawn(memoryKey: string, rows: Rows, inView: boolean): Drawn {
  const reduced = useReducedMotion() ?? false;
  const text = JSON.stringify(rows);
  const [before] = useState(() => lastDrawn.get(memoryKey));
  const [first] = useState(text);
  const [ready, setReady] = useState(false);
  const from = before && sameShape(before, rows) ? before : null;

  useEffect(() => {
    if (!inView) return;
    lastDrawn.set(memoryKey, rows);
    const frame = requestAnimationFrame(() => {
      setReady(true);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [inView, memoryKey, rows]);

  return {
    rows: ready || reduced ? rows : from,
    animation: {
      isAnimationActive: ready && !reduced,
      animationBegin: 0,
      animationDuration: !from && text === first ? 1000 : 600,
      animationEasing: "cubic-bezier(0.22,0.8,0.2,1)",
    },
  };
}
