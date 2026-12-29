import { useRef } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { Dialog, FormActions } from "@/components/Dialog";
import { Field } from "@/components/Field";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { groupsOf, type Group, type GroupKind } from "@/domain/groups";
import type { Result } from "@/domain/result";
import { addGroup, deleteGroup, renameGroup } from "./service";

const LONGEST = 40;

export function GroupsPage() {
  return (
    <PageGrid>
      <GroupPanel kind="department" title="Departments" />
      <GroupPanel kind="team" title="Teams" />
    </PageGrid>
  );
}

function GroupPanel({ kind, title }: { kind: GroupKind; title: string }) {
  const { company } = useShell();
  const data = useDataStore((state) => state.data);
  const { id, adding, add, edit, close } = useEditor();
  const heading = useRef<HTMLHeadingElement>(null);
  const groups = groupsOf(data, company, kind);
  const renaming = groups.find((group) => group.name === id)?.name ?? null;
  return (
    <Panel span={6}>
      <div className={`${layout.between} ${layout.top}`}>
        <h2 ref={heading} tabIndex={-1} className={layout.landing}>
          {title}
        </h2>
        <Button variant="primary" aria-haspopup="dialog" onClick={add}>
          Add a {kind}
        </Button>
      </div>
      {groups.length === 0 && <p>None yet.</p>}
      <ItemList>
        {groups.map((group) => (
          <GroupRow
            key={group.name}
            group={group}
            onRename={() => {
              edit(group.name);
            }}
            onDelete={() => {
              const result = deleteGroup(kind, group.name);
              if (!result.ok) {
                showError(result);
                return;
              }
              showSuccess(`${group.name} deleted`);
              // The row goes away, and focus with it.
              heading.current?.focus({ preventScroll: true });
            }}
          />
        ))}
      </ItemList>
      <Dialog
        narrow
        open={adding || renaming !== null}
        title={renaming === null ? `Add a ${kind}` : `Rename ${renaming}`}
        onClose={close}
        returnTo={heading}
      >
        <NameForm
          label={renaming === null ? `New ${kind}` : "New name"}
          start={renaming ?? ""}
          submit={renaming === null ? `Add ${kind}` : "Save name"}
          save={(name) => {
            if (renaming === null) return addGroup(kind, name);
            const result = renameGroup(kind, renaming, name);
            return result.ok ? { ok: true, name } : result;
          }}
          onSaved={(name) => {
            showSuccess(renaming === null ? `${name} added` : "Renamed");
            close();
          }}
        />
      </Dialog>
    </Panel>
  );
}

function GroupRow({
  group: { name, people, canDelete },
  onRename,
  onDelete,
}: {
  group: Group;
  onRename: () => void;
  onDelete: () => void;
}) {
  return (
    <Item
      action={
        <div className={layout.row}>
          <Button variant="text" aria-haspopup="dialog" aria-label={`Rename ${name}`} onClick={onRename}>
            Rename
          </Button>
          {canDelete && (
            <Button variant="text" aria-label={`Delete ${name}`} onClick={onDelete}>
              Delete
            </Button>
          )}
        </div>
      }
    >
      <strong>{name}</strong>
      <span className="muted small">{people} in the directory</span>
    </Item>
  );
}

function NameForm({
  label,
  start,
  submit,
  save,
  onSaved,
}: {
  label: string;
  start: string;
  submit: string;
  save: (name: string) => Result<{ name: string }>;
  onSaved: (name: string) => void;
}) {
  const { form, field } = useForm({
    save: (valueOf) => save(valueOf("name")),
    onSaved({ name }) {
      onSaved(name);
    },
  });
  return (
    <form {...form}>
      <Field label={label} defaultValue={start} maxLength={LONGEST} autoComplete="off" {...field("name")} />
      <FormActions submit={submit} />
    </form>
  );
}
