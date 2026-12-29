import { useRef, useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { groupsOf, type Group, type GroupKind } from "@/domain/groups";
import styles from "./groups.module.css";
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
  const [open, setOpen] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const groups = groupsOf(data, company, kind);
  const { form, field } = useForm({
    save: (valueOf) => addGroup(kind, valueOf("name")),
    onSaved({ name }, element) {
      showSuccess(`${name} added`);
      element.reset();
    },
  });
  // The row goes away, or takes another place, and focus with it.
  const land = () => heading.current?.focus({ preventScroll: true });
  return (
    <Panel span={6}>
      <h2 ref={heading} tabIndex={-1} className={layout.landing}>
        {title}
      </h2>
      {groups.length === 0 && <p>None yet.</p>}
      <ItemList>
        {groups.map((group) => (
          <GroupRow
            key={group.name}
            kind={kind}
            group={group}
            open={open === group.name}
            onToggle={() => {
              setOpen(open === group.name ? null : group.name);
            }}
            onRenamed={() => {
              showSuccess("Renamed");
              setOpen(null);
              land();
            }}
            onDelete={() => {
              const result = deleteGroup(kind, group.name);
              if (!result.ok) {
                showError(result);
                return;
              }
              showSuccess(`${group.name} deleted`);
              land();
            }}
          />
        ))}
      </ItemList>
      <form {...form} className={`${styles.add} ${styles.new}`}>
        <Field label={`New ${kind}`} maxLength={LONGEST} autoComplete="off" {...field("name")} />
        <Button type="submit" variant="primary" aria-label={`Add ${kind}`}>
          Add
        </Button>
      </form>
    </Panel>
  );
}

function GroupRow({
  kind,
  group: { name, people, canDelete },
  open,
  onToggle,
  onRenamed,
  onDelete,
}: {
  kind: GroupKind;
  group: Group;
  open: boolean;
  onToggle: () => void;
  onRenamed: () => void;
  onDelete: () => void;
}) {
  return (
    <Item
      action={
        <>
          <div className={layout.row}>
            <Button variant="text" aria-expanded={open} aria-label={`Rename ${name}`} onClick={onToggle}>
              Rename
            </Button>
            {canDelete && (
              <Button variant="text" aria-label={`Delete ${name}`} onClick={onDelete}>
                Delete
              </Button>
            )}
          </div>
          {open && <RenameForm kind={kind} name={name} onRenamed={onRenamed} />}
        </>
      }
    >
      <strong>{name}</strong>
      <span className="muted small">{people} in the directory</span>
    </Item>
  );
}

function RenameForm({ kind, name, onRenamed }: { kind: GroupKind; name: string; onRenamed: () => void }) {
  const { form, field } = useForm({ save: (valueOf) => renameGroup(kind, name, valueOf("name")), onSaved: onRenamed });
  return (
    <form {...form} className={`${layout.box} ${styles.add} ${styles.box}`}>
      <Field label="New name" defaultValue={name} maxLength={LONGEST} autoComplete="off" {...field("name")} />
      <Button type="submit" variant="primary">
        Save name
      </Button>
    </form>
  );
}
