import type { ReactNode } from "react";
import styles from "./Tags.module.css";

export type Status = "Active" | "Invited" | "Deactivated" | "Suspended";

const tone: Record<Status, string | undefined> = {
  Active: styles.ok,
  Invited: styles.warn,
  Deactivated: styles.bad,
  Suspended: styles.bad,
};

export const StatusTag = ({ status }: { status: Status }) => (
  <span className={`${styles.status} ${tone[status] ?? ""}`}>{status}</span>
);

export const Tag = ({ children, highlight = false }: { children: ReactNode; highlight?: boolean }) => (
  <span className={`${styles.tag} ${highlight ? styles.highlight : ""}`}>{children}</span>
);
