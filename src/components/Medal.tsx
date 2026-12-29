import type { Badge } from "@/domain/types";
import styles from "./Medal.module.css";

/** Drawn on a 100 by 100 grid, in the order of Badge.icon. */
const drawings: Record<Badge["icon"], string> = {
  0: "M34 50h32M30 40v20M70 40v20M24 45v10M76 45v10",
  1: "M30 58l12-14 10 8 18-22",
  2: "M36 30v18a6 6 0 0 0 12 0V30M42 54v18M62 30c-7 8-7 20 0 24v18",
  3: "M34 72V28h32l-8 11 8 11H34",
  4: "M30 34h40v26H50L38 70V60h-8z",
};

export const Medal = ({ icon, earned }: { icon: Badge["icon"]; earned: boolean }) => (
  <svg viewBox="0 0 100 100" className={`${styles.medal} ${earned ? styles.earned : ""}`} aria-hidden="true">
    <circle cx="50" cy="50" r="46" />
    <path d={drawings[icon]} />
  </svg>
);
