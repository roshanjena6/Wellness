import { Button } from "@/components/Button";
import { Field, FieldRow, Select } from "@/components/Field";
import layout from "@/components/layout.module.css";
import { Switch } from "@/components/Switch";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { groupNames, type GroupKind } from "@/domain/groups";
import { grantableRoles } from "@/domain/permissions";
import type { PersonDetails } from "@/domain/people";
import type { Result } from "@/domain/result";
import type { Company, Person } from "@/domain/types";
import { roleNames } from "@/app/navigation";
import styles from "./people.module.css";

export function PersonForm({
  company,
  person,
  submit,
  save,
  onSaved,
}: {
  company: Company;
  person: Person | null;
  submit: string;
  save: (details: PersonDetails) => Result;
  onSaved: () => void;
}) {
  const data = useDataStore((state) => state.data);
  const { form, field } = useForm({
    save: (valueOf) =>
      save({
        firstName: valueOf("firstName"),
        lastName: valueOf("lastName"),
        email: valueOf("email"),
        employeeId: valueOf("employeeId"),
        department: valueOf("department"),
        team: valueOf("team"),
        roles: grantableRoles.filter((role) => valueOf(role) !== ""),
      }),
    onSaved,
  });
  const groups = (kind: GroupKind) => [
    { value: "", label: "None" },
    ...groupNames(data, company, kind).map((name) => ({ value: name, label: name })),
  ];
  const roles = person?.roles ?? ["employee"];
  return (
    <form {...form}>
      <FieldRow>
        <Field label="First name" autoComplete="off" defaultValue={person?.firstName} {...field("firstName")} />
        <Field label="Last name" autoComplete="off" defaultValue={person?.lastName} {...field("lastName")} />
        <Field label="Work email" type="email" autoComplete="off" defaultValue={person?.email} {...field("email")} />
        <Field label="Employee ID" autoComplete="off" defaultValue={person?.employeeId} {...field("employeeId")} />
        <Select label="Department" options={groups("department")} defaultValue={person?.department} {...field("department")} />
        <Select label="Team" options={groups("team")} defaultValue={person?.team} {...field("team")} />
      </FieldRow>
      <fieldset>
        <legend>
          <strong>Roles</strong>
        </legend>
        <div className={`${layout.row} ${styles.roles}`}>
          {grantableRoles.map((role) => (
            <Switch key={role} name={role} defaultChecked={roles.includes(role)}>
              {roleNames[role]}
            </Switch>
          ))}
        </div>
      </fieldset>
      <Button type="submit" variant="primary">
        {submit}
      </Button>
    </form>
  );
}
