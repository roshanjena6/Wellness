import { motion, type HTMLMotionProps } from "motion/react";
import { pageVariants, panelVariants } from "./motion/presets";
import styles from "./Panel.module.css";

/** The 12-column page area. Its children rise in one after another when the page opens. */
export function PageGrid({ children, ...rest }: HTMLMotionProps<"div">) {
  return (
    <motion.div className={styles.grid} variants={pageVariants} initial="hidden" animate="shown" {...rest}>
      {children}
    </motion.div>
  );
}

export type Span = 3 | 4 | 5 | 6 | 7 | 8 | 12;

const spanClass = (span: Span) => styles[`span${span}`] ?? "";

interface PanelProps extends HTMLMotionProps<"section"> {
  span?: Span;
  /** One dark panel per page at most. */
  dark?: boolean;
}

export function Panel({ span = 12, dark = false, className = "", ...rest }: PanelProps) {
  return (
    <motion.section
      variants={panelVariants}
      className={[styles.panel, spanClass(span), dark ? styles.dark : "", className].filter(Boolean).join(" ")}
      {...rest}
    />
  );
}

/** A page row without a panel behind it, such as tabs. */
export function PageRow({ span = 12, className = "", ...rest }: HTMLMotionProps<"div"> & { span?: Span }) {
  return <motion.div variants={panelVariants} className={`${spanClass(span)} ${className}`} {...rest} />;
}
