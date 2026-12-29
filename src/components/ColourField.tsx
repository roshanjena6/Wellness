import { useId } from "react";
import { contrastHint, normaliseHex } from "@/domain/branding";
import { FormRow } from "./FormRow";
import styles from "./ColourField.module.css";

interface ColourFieldProps {
  label: string;
  /** For a form to find the field at fault. */
  name?: string;
  description: string;
  /** What the person typed. It may not be a colour yet, and is never cleared. */
  value: string;
  onChange: (value: string) => void;
  /** Shows how readable text is on the colour. Use it for the main colour. */
  showContrast?: boolean;
  /** Said under the field when the contrast is not shown. */
  hint?: string;
}

export function ColourField({ label, name, description, value, onChange, showContrast = false, hint = "" }: ColourFieldProps) {
  const id = useId();
  const hex = normaliseHex(value);
  const note = !hex ? "Enter a HEX colour, such as #2C7965" : showContrast ? contrastHint(hex) : hint;
  return (
    <FormRow id={id} label={label} description={description}>
      <div className={styles.inputs}>
        <input
          type="color"
          className={styles.swatch}
          aria-label={`${label}, colour picker`}
          value={(hex ?? "#000000").toLowerCase()}
          onChange={(event) => {
            onChange(event.target.value.toUpperCase());
          }}
        />
        <input
          id={id}
          name={name}
          className={styles.hex}
          value={value}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          aria-describedby={`${id}-note`}
          aria-invalid={!hex}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          onBlur={() => {
            if (hex) onChange(hex);
          }}
        />
      </div>
      <span id={`${id}-note`} className={hex ? styles.hint : styles.error}>
        {note}
      </span>
    </FormRow>
  );
}
