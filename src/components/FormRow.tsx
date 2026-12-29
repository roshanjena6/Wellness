import type { ReactNode } from "react";
import styles from "./FormRow.module.css";

/** A label on the left with its control on the right. On phones the label goes on top. */
export const FormRow = ({
  id,
  label,
  description,
  children,
}: {
  /** The control's id. */
  id: string;
  label: string;
  description?: string;
  children: ReactNode;
}) => (
  <div className={styles.row}>
    <div className={styles.label}>
      <label htmlFor={id}>{label}</label>
      {description && <small>{description}</small>}
    </div>
    <div>{children}</div>
  </div>
);
