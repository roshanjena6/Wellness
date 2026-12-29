import type { Transition, Variants } from "motion/react";

export const spring = (bounce: number, visualDuration: number): Transition => ({
  type: "spring",
  bounce,
  visualDuration,
});

export const skyEase = [0.22, 0.8, 0.2, 1] as const;
export const countEase = [0.2, 0.8, 0.2, 1] as const;

export const durations = { firstSky: 2.1, clockSky: 1.25, pageSky: 0.75, count: 0.9, exit: 0.18, theme: 0.75 } as const;

export const springs = {
  title: spring(0.12, 0.7),
  panel: spring(0.14, 0.62),
  highlight: spring(0.22, 0.42),
  listItem: spring(0.2, 0.45),
  reorder: spring(0.16, 0.5),
  gauge: spring(0.14, 0.9),
  popover: spring(0.16, 0.28),
  toast: spring(0.2, 0.4),
  hills: spring(0, 0.9),
  stars: spring(0, 1.1),
} as const;

export const titleVariants: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.055 } },
};
export const wordVariants: Variants = {
  hidden: { y: "105%" },
  shown: { y: "0%", transition: springs.title },
};
export const pageVariants: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.06, delayChildren: 0.06 } },
};
export const panelVariants: Variants = {
  hidden: { opacity: 0, y: 34 },
  shown: { opacity: 1, y: 0, transition: springs.panel },
};

/** Spread on a keyed list item inside AnimatePresence: fades in, glides when the order changes, fades out. */
export const listItemMotion = {
  layout: "position",
  initial: { opacity: 0, scale: 0.96 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, transition: { duration: durations.exit } },
  transition: { ...springs.listItem, layout: springs.reorder },
} as const;
