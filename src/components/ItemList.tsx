import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { listItemMotion } from "./motion/presets";
import styles from "./ItemList.module.css";

/** Rows with text on the left and what you can do with them on the right. */
export const ItemList = ({ children }: { children: ReactNode }) => (
  <ul className={styles.list}>
    <AnimatePresence initial={false}>{children}</AnimatePresence>
  </ul>
);

/** `marked` puts a dot beside the row. Say the same thing in words too. */
export const Item = ({ marked = false, children, action }: { marked?: boolean; children: ReactNode; action?: ReactNode }) => (
  <motion.li className={`${styles.item} ${marked ? styles.marked : ""}`} {...listItemMotion}>
    <div className={styles.text}>{children}</div>
    {action}
  </motion.li>
);
