import { Button } from "@/components/Button";
import { Dialog, FormActions } from "@/components/Dialog";
import { Field, FieldRow, Select } from "@/components/Field";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { Panel } from "@/components/Panel";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { addBadge, switchBadge } from "./service";

const rules = [
  { value: "workout", label: "Days with a workout" },
  { value: "streak", label: "Days in a row with a workout" },
  { value: "food", label: "Days with food logged" },
  { value: "post", label: "Community posts" },
] as const;

function BadgeForm({ onDone }: { onDone: () => void }) {
  const { form, field } = useForm({
    save: (valueOf) =>
      addBadge({
        name: valueOf("name"),
        rule: rules.find(({ value }) => value === valueOf("rule"))?.value ?? "workout",
        threshold: Number(valueOf("threshold")),
      }),
    onSaved() {
      showSuccess("Badge added");
      onDone();
    },
  });
  return (
    <form {...form}>
      <FieldRow>
        <Field label="Name" maxLength={40} autoComplete="off" {...field("name")} />
        <Select label="Earned for" options={rules} {...field("rule")} />
        <Field label="How many" type="number" min={1} max={365} defaultValue={10} {...field("threshold")} />
      </FieldRow>
      <FormActions submit="Add badge" />
    </form>
  );
}

export function BadgePanel() {
  const badges = useDataStore((state) => state.data.badges);
  const { adding, add, close } = useEditor();
  return (
    <Panel>
      <div className={`${layout.between} ${layout.top}`}>
        <h2>Badges</h2>
        <Button variant="primary" aria-haspopup="dialog" onClick={add}>
          New badge
        </Button>
      </div>
      <ItemList>
        {badges.map(({ id, name, description, visible }) => (
          <Item
            key={id}
            action={
              <Button
                variant="text"
                aria-label={`${visible ? "Hide" : "Show"} ${name}`}
                onClick={() => {
                  const result = switchBadge(id);
                  if (result.ok) showSuccess(`Badge ${result.badge.visible ? "shown" : "hidden"}`);
                  else showError(result);
                }}
              >
                {visible ? "Hide" : "Show"}
              </Button>
            }
          >
            <strong>{name}</strong>
            <span className="muted">{description}</span>
          </Item>
        ))}
      </ItemList>
      <Dialog open={adding} title="New badge" onClose={close}>
        <BadgeForm onDone={close} />
      </Dialog>
    </Panel>
  );
}
