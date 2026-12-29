import type { ComponentProps, ReactNode } from "react";
import styles from "./Switch.module.css";

export function Switch({ children, ...rest }: Omit<ComponentProps<"input">, "type"> & { children: ReactNode }) {
  return (
    <label className={styles.label}>
      <input type="checkbox" role="switch" className={styles.input} {...rest} />
      {children}
    </label>
  );
}
