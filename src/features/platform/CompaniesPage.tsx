import { useId, useRef, useState } from "react";
import { useBranding } from "@/app/shell/useBranding";
import { Button } from "@/components/Button";
import { ColourField } from "@/components/ColourField";
import { CompanyLogo } from "@/components/CompanyLogo";
import { Field, Select } from "@/components/Field";
import controls from "@/components/Field.module.css";
import { FormRow } from "@/components/FormRow";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, PageRow, Panel } from "@/components/Panel";
import { StatusTag } from "@/components/Tags";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { monthIndexOf } from "@/domain/analytics";
import { NEW_COMPANY_COLOURS } from "@/domain/branding";
import { TIME_ZONES } from "@/domain/companies";
import { monthName } from "@/domain/reportText";
import type { Company, Id, TimeZoneName } from "@/domain/types";
import styles from "./platform.module.css";
import { addCompany, editCompany, switchCompany } from "./service";

const zones = TIME_ZONES.map((value) => ({ value, label: value }));
const zoneFrom = (value: string): TimeZoneName => TIME_ZONES.find((zone) => zone === value) ?? "Sydney";

export function CompaniesPage() {
  const companies = useDataStore((state) => state.data.companies);
  const [open, setOpen] = useState<Id | null>(null);
  return (
    <PageGrid>
      <PageRow>
        <ul className={layout.tiles} aria-label="Companies">
          {companies.map((company) => (
            <CompanyTile
              key={company.id}
              company={company}
              open={open === company.id}
              onToggle={(next) => {
                setOpen(next ? company.id : null);
              }}
            />
          ))}
        </ul>
      </PageRow>
      <AddCompany />
    </PageGrid>
  );
}

function CompanyTile({
  company,
  open,
  onToggle,
}: {
  company: Company;
  open: boolean;
  onToggle: (open: boolean) => void;
}) {
  const { id, name, logo, timeZone, joinedMonth, status } = company;
  const tile = useRef<HTMLLIElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useBranding(company, tile);
  const access = status === "active" ? "Suspend" : "Reactivate";
  return (
    <li ref={tile} className={layout.tile}>
      <div className={styles.logo}>
        <CompanyLogo name={name} logo={logo} />
      </div>
      <p className={`muted ${styles.about}`}>
        {timeZone} time. Joined {monthName(monthIndexOf(joinedMonth), true)}.
      </p>
      <div>
        <StatusTag status={status === "active" ? "Active" : "Suspended"} />
      </div>
      {open && (
        <EditCompany
          company={company}
          onSaved={() => {
            onToggle(false);
            toggle.current?.focus({ preventScroll: true });
          }}
        />
      )}
      <div className={`${layout.row} ${styles.actions}`}>
        <Button
          ref={toggle}
          aria-expanded={open}
          aria-label={`${open ? "Close" : "Edit"} ${name}`}
          onClick={() => {
            onToggle(!open);
          }}
        >
          {open ? "Close" : "Edit"}
        </Button>
        <Button
          aria-label={`${access} ${name}`}
          onClick={() => {
            const result = switchCompany(id);
            if (result.ok) showSuccess(result.message);
            else showError(result);
          }}
        >
          {access}
        </Button>
      </div>
    </li>
  );
}

function EditCompany({ company, onSaved }: { company: Company; onSaved: () => void }) {
  const { form, field } = useForm({
    save: (valueOf) => editCompany(company.id, { name: valueOf("name"), timeZone: zoneFrom(valueOf("timeZone")) }),
    onSaved() {
      showSuccess("Company saved");
      onSaved();
    },
  });
  return (
    <form {...form} className={`${layout.box} ${styles.edit}`}>
      <Field label="Name" maxLength={40} autoComplete="off" defaultValue={company.name} {...field("name")} />
      <Select label="Time zone" options={zones} defaultValue={company.timeZone} {...field("timeZone")} />
      <Button type="submit" variant="primary">
        Save company
      </Button>
    </form>
  );
}

function AddCompany() {
  const id = useId();
  const [colour, setColour] = useState<string>(NEW_COMPANY_COLOURS.primary);
  const { form, field } = useForm({
    save: (valueOf) => addCompany({ name: valueOf("name"), timeZone: zoneFrom(valueOf("timeZone")), colour }),
    onSaved({ name }, element) {
      showSuccess(`${name} added`);
      element.reset();
      setColour(NEW_COMPANY_COLOURS.primary);
    },
  });
  return (
    <Panel>
      <h2>
        Add a company <InfoNote note="tenants" />
      </h2>
      <form {...form}>
        <div className={styles.rows}>
          <FormRow id={`${id}-name`} label="Name">
            <input {...field("name")} id={`${id}-name`} className={controls.control} maxLength={40} autoComplete="off" />
          </FormRow>
          <FormRow id={`${id}-zone`} label="Time zone">
            <Select {...field("timeZone")} id={`${id}-zone`} label="Time zone" hideLabel options={zones} defaultValue="Sydney" />
          </FormRow>
          <ColourField
            label="Main colour"
            name="colour"
            description="They can change this later"
            value={colour}
            onChange={setColour}
            showContrast
          />
        </div>
        <Button type="submit" variant="primary" className={styles.submit ?? ""}>
          Add company
        </Button>
      </form>
    </Panel>
  );
}
