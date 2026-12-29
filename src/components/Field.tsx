import { useId, type ComponentProps, type ReactNode } from "react";
import styles from "./Field.module.css";

interface Shared {
  label: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  hint?: ReactNode;
  /** Shown under the field, in place of the hint. */
  error?: string | undefined;
}

function FieldShell({
  id,
  label,
  hideLabel,
  hint,
  error,
  children,
}: Shared & { id: string; children: ReactNode }) {
  const note = error ?? hint;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={hideLabel ? styles.hiddenLabel : styles.label}>
        {label}
      </label>
      {children}
      {note && (
        <span id={`${id}-note`} className={error ? styles.error : styles.hint}>
          {note}
        </span>
      )}
    </div>
  );
}

const describe = (id: string, { hint, error }: Shared) => ({
  "aria-describedby": hint || error ? `${id}-note` : undefined,
  "aria-invalid": error ? true : undefined,
});

export function Field({ label, hideLabel, hint, error, className = "", ...rest }: Shared & ComponentProps<"input">) {
  const generated = useId();
  const id = rest.id ?? generated;
  const shared: Shared = { label, hideLabel: !!hideLabel, hint, error };
  return (
    <FieldShell id={id} {...shared}>
      <input {...describe(id, shared)} {...rest} id={id} className={`${styles.control} ${className}`} />
    </FieldShell>
  );
}

export function TextArea({ label, hideLabel, hint, error, rows = 3, ...rest }: Shared & ComponentProps<"textarea">) {
  const generated = useId();
  const id = rest.id ?? generated;
  const shared: Shared = { label, hideLabel: !!hideLabel, hint, error };
  return (
    <FieldShell id={id} {...shared}>
      <textarea {...describe(id, shared)} rows={rows} {...rest} id={id} className={styles.control} />
    </FieldShell>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export function Select({
  label,
  hideLabel,
  hint,
  error,
  options,
  ...rest
}: Shared & Omit<ComponentProps<"select">, "children"> & { options: readonly SelectOption[] }) {
  const generated = useId();
  const id = rest.id ?? generated;
  const shared: Shared = { label, hideLabel: !!hideLabel, hint, error };
  return (
    <FieldShell id={id} {...shared}>
      <select {...describe(id, shared)} {...rest} id={id} className={`${styles.control} ${styles.select}`}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

/** Fields side by side, wrapping when there is no room. */
export const FieldRow = ({ children }: { children: ReactNode }) => <div className={styles.row}>{children}</div>;
