import { useState } from "react";
import { roleNames } from "@/app/navigation";
import { useShell } from "@/app/shell/useShell";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { downloadFile } from "@/components/downloadFile";
import { Field, FieldRow, Select } from "@/components/Field";
import { AnimatedNumber, ProgressBar } from "@/components/Gauges";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { Pager } from "@/components/Pager";
import { PageGrid, Panel } from "@/components/Panel";
import { ScrollTable } from "@/components/ScrollTable";
import { StatusTag } from "@/components/Tags";
import { useEditor } from "@/components/useEditor";
import { useDataStore } from "@/data/stores/dataStore";
import { peopleOf } from "@/domain/groups";
import { clampPage } from "@/domain/paging";
import { searchPeople } from "@/domain/people";
import type { Company, Id, Person } from "@/domain/types";
import { ImportPanels } from "./ImportPanels";
import styles from "./people.module.css";
import { PersonForm } from "./PersonForm";
import { addPerson, editPerson, exportPeople, resendInvitation, switchAccess } from "./service";

const PAGE_SIZE = 20;
const statuses = ["Active", "Invited", "Deactivated"] as const;

export function PeoplePage() {
  const { company } = useShell();
  const data = useDataStore((state) => state.data);
  const people = peopleOf(data, company.id);
  return (
    <PageGrid>
      <Directory companyId={company.id} people={people} />
      <ImportPanels />
      <Everyone company={company} people={people} />
    </PageGrid>
  );
}

function Directory({ companyId, people }: { companyId: Id; people: readonly Person[] }) {
  const count = (status: Person["status"]) => people.filter((person) => person.status === status).length;
  const active = count("Active");
  const invited = count("Invited");
  const key = `people ${companyId}`;
  return (
    <Panel span={4} dark className={styles.directory ?? ""}>
      <h2>Directory</h2>
      <p className={styles.total}>
        <span className="figure">
          <AnimatedNumber value={people.length} memoryKey={`${key} total`} />
        </span>
      </p>
      <p className="muted">{people.length === 1 ? "person" : "people"}</p>
      <div className={styles.counts}>
        <p>{active} active</p>
        <ProgressBar value={active} max={people.length} label={null} memoryKey={`${key} active`} />
        <p>{invited} invited</p>
        <ProgressBar value={invited} max={people.length} label={null} memoryKey={`${key} invited`} />
      </div>
    </Panel>
  );
}

function Everyone({ company, people }: { company: Company; people: readonly Person[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Person["status"] | "">("");
  const [wantedPage, setPage] = useState(0);
  const { id, adding, add, edit, close } = useEditor();
  const editing = people.find((person) => person.id === id) ?? null;
  const found = searchPeople(people, search, status);
  const page = clampPage(wantedPage, found.length, PAGE_SIZE);
  return (
    <Panel>
      <div className={`${layout.between} ${styles.top}`}>
        <h2>Everyone</h2>
        <div className={layout.row}>
          <Button
            onClick={() => {
              const result = exportPeople();
              if (result.ok) downloadFile(result.fileName, result.content, "text/csv;charset=utf-8");
              else showError(result);
            }}
          >
            Export CSV
          </Button>
          <Button variant="primary" aria-haspopup="dialog" onClick={add}>
            Add a person
          </Button>
        </div>
      </div>
      <FieldRow>
        <Field
          label="Search"
          type="search"
          placeholder="Name, email, department or ID"
          value={search}
          onChange={({ target }) => {
            setSearch(target.value);
            setPage(0);
          }}
        />
        <Select
          label="Status"
          value={status}
          options={[{ value: "", label: "Any status" }, ...statuses.map((value) => ({ value, label: value }))]}
          onChange={({ target }) => {
            setStatus(statuses.find((value) => value === target.value) ?? "");
            setPage(0);
          }}
        />
      </FieldRow>
      {found.length > 0 ? (
        <ScrollTable label="Everyone" headings={["Name", "Department", "Roles", "Status", null]}>
          {found.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((person) => (
            <PersonRow
              key={person.id}
              person={person}
              onEdit={() => {
                edit(person.id);
              }}
            />
          ))}
        </ScrollTable>
      ) : (
        <p role="status">No one matches. Change the search, or add a person.</p>
      )}
      <Pager page={page} size={PAGE_SIZE} total={found.length} noun="people" onChange={setPage} />
      <Dialog
        open={adding || !!editing}
        title={editing ? `Edit ${editing.firstName} ${editing.lastName}` : "Add a person"}
        onClose={close}
      >
        <PersonForm
          company={company}
          person={editing}
          submit={editing ? "Save person" : "Send invitation"}
          save={(details) => (editing ? editPerson(editing.id, details) : addPerson(details))}
          onSaved={() => {
            showSuccess(editing ? "Person saved" : "Invitation sent to the demo inbox");
            close();
          }}
        />
      </Dialog>
    </Panel>
  );
}

function PersonRow({ person, onEdit }: { person: Person; onEdit: () => void }) {
  const { id, firstName, lastName, email, department, team, roles, status } = person;
  const name = `${firstName} ${lastName}`;
  const access = status === "Deactivated" ? "Reactivate" : "Deactivate";
  return (
    <tr>
      <td>
        <div className={styles.person}>
          <Avatar name={firstName} />
          <div>
            <strong>{name}</strong>
            <br />
            <span className="muted small">{email}</span>
          </div>
        </div>
      </td>
      <td>
        {department || "None"}
        {team && (
          <>
            <br />
            <span className="muted small">{team}</span>
          </>
        )}
      </td>
      <td>{roles.map((role) => roleNames[role]).join(", ")}</td>
      <td>
        <StatusTag status={status} />
      </td>
      <td className={styles.actions}>
        {status === "Invited" && (
          <Button
            variant="text"
            aria-label={`Resend invitation to ${name}`}
            onClick={() => {
              const result = resendInvitation(id);
              if (result.ok) showSuccess("Invitation sent to the demo inbox");
              else showError(result);
            }}
          >
            Resend
          </Button>
        )}
        <Button
          variant="text"
          aria-haspopup="dialog"
          aria-label={`Edit ${name}`}
          onClick={onEdit}
        >
          Edit
        </Button>
        <Button
          variant="text"
          aria-label={`${access} ${name}`}
          onClick={() => {
            const result = switchAccess(id);
            if (result.ok) showSuccess(result.message);
            else showError(result);
          }}
        >
          {access}
        </Button>
      </td>
    </tr>
  );
}
