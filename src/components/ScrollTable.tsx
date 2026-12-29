import type { ReactNode } from "react";
import layout from "./layout.module.css";
import { VisuallyHidden } from "./VisuallyHidden";
import styles from "./ScrollTable.module.css";

/** A wide table that scrolls inside its own box. Pass null for a column of buttons. */
export function ScrollTable({
  label,
  headings,
  children,
}: {
  label: string;
  headings: readonly (string | null)[];
  children: ReactNode;
}) {
  return (
    <div className={styles.scroll} role="region" aria-label={label} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col">
                {heading ?? <VisuallyHidden>Actions</VisuallyHidden>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** What opens under a row of the table. */
export const OpenedRow = ({ columns, children }: { columns: number; children: ReactNode }) => (
  <tr>
    <td colSpan={columns}>
      <div className={styles.opened}>
        <div className={layout.box}>{children}</div>
      </div>
    </td>
  </tr>
);
