import { useId, useRef, useState } from "react";
import { useBranding } from "@/app/shell/useBranding";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { ColourField } from "@/components/ColourField";
import { CompanyLogo } from "@/components/CompanyLogo";
import controls from "@/components/Field.module.css";
import { FormRow } from "@/components/FormRow";
import { Icon } from "@/components/Icon";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { clearErrors, showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { useForm } from "@/components/useForm";
import { normaliseHex } from "@/domain/branding";
import type { CompanyLogo as Logo } from "@/domain/types";
import styles from "./branding.module.css";
import { logoTypes, readLogo, sampleLogo } from "./readLogo";
import { saveBranding } from "./service";

/** Nothing changes for the company until Save branding. */
export function BrandingPage() {
  const { company } = useShell();
  const [name, setName] = useState(company.name);
  const [logo, setLogo] = useState<Logo | null>(company.logo);
  const [logoProblem, setLogoProblem] = useState<string | null>(null);
  const [primary, setPrimary] = useState(company.primaryColor);
  const [highlight, setHighlight] = useState(company.highlightColor);
  const logoInput = useRef<HTMLInputElement>(null);
  /** Only the last picture chosen counts, however long an earlier one takes to read. */
  const choice = useRef(0);
  const id = useId();
  const { form, field } = useForm({
    save: () => saveBranding({ name, logo, primary, highlight }),
    onSaved() {
      setName(name.trim());
      showSuccess("Branding saved");
    },
  });
  const choose = (next: Logo | null) => {
    choice.current++;
    setLogo(next);
    setLogoProblem(null);
    clearErrors();
    if (logoInput.current) logoInput.current.value = "";
  };
  const chooseFile = async (file: File) => {
    const turn = ++choice.current;
    const result = await readLogo(file);
    if (turn !== choice.current) return;
    if (!result.ok) {
      showError(result);
      setLogoProblem(result.message);
      return;
    }
    clearErrors();
    setLogoProblem(null);
    setLogo(result.logo);
  };
  return (
    <PageGrid>
      <Panel span={8}>
        <h2>
          Company identity <InfoNote note="tenants" />
        </h2>
        <form {...form}>
          <div className={styles.rows}>
            <FormRow id={`${id}-name`} label="Display name">
              <input
                {...field("name")}
                id={`${id}-name`}
                className={controls.control}
                value={name}
                maxLength={40}
                autoComplete="off"
                onChange={({ target }) => {
                  setName(target.value);
                }}
              />
            </FormRow>
            <FormRow id={`${id}-logo`} label="Logo" description="PNG, JPG, WebP or SVG, up to 300 KB">
              <input
                ref={logoInput}
                id={`${id}-logo`}
                className={controls.control}
                type="file"
                accept={logoTypes}
                aria-describedby={`${id}-logo-note`}
                aria-invalid={logoProblem ? true : undefined}
                onChange={({ target }) => {
                  const file = target.files?.[0];
                  if (file) void chooseFile(file);
                }}
              />
              <span id={`${id}-logo-note`} className={`${styles.hint} ${logoProblem ? styles.wrong : ""}`}>
                {logoProblem ?? "Any shape works. It’s never stretched or cropped."}
              </span>
              <div className={layout.row}>
                <Button
                  onClick={() => {
                    choose(sampleLogo("wide"));
                  }}
                >
                  Try a wide logo
                </Button>
                <Button
                  onClick={() => {
                    choose(sampleLogo("tall"));
                  }}
                >
                  Try a tall logo
                </Button>
                {logo && (
                  <Button
                    variant="text"
                    onClick={() => {
                      choose(null);
                      logoInput.current?.focus();
                    }}
                  >
                    Remove logo
                  </Button>
                )}
              </div>
            </FormRow>
            <ColourField
              label="Main colour"
              name="primary"
              description="Logo tile and main buttons"
              value={primary}
              onChange={setPrimary}
              showContrast
            />
            <ColourField
              label="Highlight colour"
              name="highlight"
              description="Marks the current page in the menu"
              value={highlight}
              onChange={setHighlight}
              hint="Used as a marker only, never behind text"
            />
          </div>
          <Button type="submit" variant="primary" className={styles.save ?? ""}>
            Save branding
          </Button>
        </form>
      </Panel>
      <Panel span={4}>
        <h2>Preview</h2>
        <Preview
          name={name}
          logo={logo}
          primary={normaliseHex(primary) ?? company.primaryColor}
          highlight={normaliseHex(highlight) ?? company.highlightColor}
        />
        <p className={`small muted ${styles.note}`}>
          Success, warning and error colours stay the same for every company, so their meaning never changes.
        </p>
      </Panel>
    </PageGrid>
  );
}

function Preview({ name, logo, primary, highlight }: { name: string; logo: Logo | null; primary: string; highlight: string }) {
  const box = useRef<HTMLDivElement>(null);
  useBranding({ primaryColor: primary, highlightColor: highlight }, box);
  return (
    <div ref={box} className={styles.preview} role="group" aria-label="Preview">
      <div className={styles.logo}>
        <CompanyLogo name={name} logo={logo} />
      </div>
      <div className={styles.item}>
        <span className={styles.marker} />
        <Icon name="people" />
        People
      </div>
      <span className={styles.button}>Log food</span>
    </div>
  );
}
