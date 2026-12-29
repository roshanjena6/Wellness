import { useId, useRef, useState } from "react";
import { useBranding } from "@/app/shell/useBranding";
import { Button } from "@/components/Button";
import { ColourField } from "@/components/ColourField";
import { CompanyLogo } from "@/components/CompanyLogo";
import { Dialog, FormActions } from "@/components/Dialog";
import { Field, Select } from "@/components/Field";
import controls from "@/components/Field.module.css";
import { FormRow } from "@/components/FormRow";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, PageRow } from "@/components/Panel";
import { StatusTag } from "@/components/Tags";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { monthIndexOf } from "@/domain/analytics";
import { NEW_COMPANY_COLOURS } from "@/domain/branding";
import { TIME_ZONES } from "@/domain/companies";
import { peopleOf } from "@/domain/groups";
import { monthName } from "@/domain/reportText";
import type { Company, Person, TimeZoneName } from "@/domain/types";
import styles from "./platform.module.css";
import { addCompany, editCompany, switchCompany } from "./service";

const zones = TIME_ZONES.map((value) => ({ value, label: value }));
const zoneFrom = (value: string): TimeZoneName => TIME_ZONES.find((zone) => zone === value) ?? "Sydney";

export function CompaniesPage() {
  const data = useDataStore((state) => state.data);
  const { companies } = data;
  const { id, adding, add, edit, close } = useEditor();
  const editing = companies.find((company) => company.id === id) ?? null;
  return (
    <PageGrid>
      <PageRow className={layout.between}>
        <h2>Companies</h2>
        <Button variant="primary" aria-haspopup="dialog" onClick={add}>
          Add a company
        </Button>
      </PageRow>
      <PageRow>
        <ul className={layout.tiles} aria-label="Companies">
          {companies.map((company) => (
            <CompanyTile
              key={company.id}
              company={company}
              people={peopleOf(data, company.id)}
              onEdit={() => {
                edit(company.id);
              }}
            />
          ))}
        </ul>
      </PageRow>
      <Dialog narrow open={!!editing} title={`Edit ${editing?.name ?? ""}`} onClose={close}>
        {editing && <EditCompany company={editing} onDone={close} />}
      </Dialog>
      <Dialog open={adding} title="Add a company" note={<InfoNote note="tenants" />} onClose={close}>
        <AddCompany onDone={close} />
      </Dialog>
    </PageGrid>
  );
}

function CompanyTile({
  company,
  people,
  onEdit,
}: {
  company: Company;
  people: readonly Person[];
  onEdit: () => void;
}) {
  const { id, name, logo, timeZone, joinedMonth, status } = company;
  const tile = useRef<HTMLLIElement>(null);
  useBranding(company, tile);
  const active = people.filter((person) => person.status === "Active").length;
  const access = status === "active" ? "Suspend" : "Reactivate";
  return (
    <li ref={tile} className={layout.tile}>
      <div className={styles.logo}>
        <CompanyLogo name={name} logo={logo} />
      </div>
      <p className={styles.people}>
        <strong>
          {people.length} {people.length === 1 ? "person" : "people"}
        </strong>
        , {active} active
      </p>
      <p className={`muted ${styles.about}`}>
        {timeZone} time. Joined {monthName(monthIndexOf(joinedMonth), true)}.
      </p>
      <div>
        <StatusTag status={status === "active" ? "Active" : "Suspended"} />
      </div>
      <div className={`${layout.row} ${styles.actions}`}>
        <Button
          aria-haspopup="dialog"
          aria-label={`Edit ${name}`}
          onClick={onEdit}
        >
          Edit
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

function EditCompany({ company, onDone }: { company: Company; onDone: () => void }) {
  const { form, field } = useForm({
    save: (valueOf) => editCompany(company.id, { name: valueOf("name"), timeZone: zoneFrom(valueOf("timeZone")) }),
    onSaved() {
      showSuccess("Company saved");
      onDone();
    },
  });
  return (
    <form {...form} className={styles.edit}>
      <Field label="Name" maxLength={40} autoComplete="off" defaultValue={company.name} {...field("name")} />
      <Select label="Time zone" options={zones} defaultValue={company.timeZone} {...field("timeZone")} />
      <FormActions submit="Save company" />
    </form>
  );
}

function AddCompany({ onDone }: { onDone: () => void }) {
  const id = useId();
  const [colour, setColour] = useState<string>(NEW_COMPANY_COLOURS.primary);
  const { form, field } = useForm({
    save: (valueOf) => addCompany({ name: valueOf("name"), timeZone: zoneFrom(valueOf("timeZone")), colour }),
    onSaved({ name }) {
      showSuccess(`${name} added`);
      onDone();
    },
  });
  return (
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
      <FormActions submit="Add company" />
    </form>
  );
}
