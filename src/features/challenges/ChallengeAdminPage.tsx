import { useRef } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { Dialog, FormActions } from "@/components/Dialog";
import editorStyles from "@/components/editor.module.css";
import { Field, FieldRow, Select, TextArea } from "@/components/Field";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { Tag } from "@/components/Tags";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { challengeStateText, joinedCount } from "@/domain/challenges";
import { addDays, dayIn, formatFullDay } from "@/domain/time";
import type { Challenge, WellnessDay } from "@/domain/types";
import { BadgePanel } from "../platform/BadgePanels";
import { deleteChallenge, saveChallenge, switchPublished } from "./adminService";

const rankings = [
  { value: "points", label: "Each person" },
  { value: "team", label: "Department totals" },
  { value: "company", label: "Company averages" },
  { value: "goal", label: "Personal goal, private" },
] as const;
const kinds = [
  { value: "both", label: "Workouts and food logs" },
  { value: "workout", label: "Workouts only" },
  { value: "food", label: "Food logs only" },
] as const;
const chosen = <Value extends string>(options: readonly { value: Value }[], value: string, fallback: Value): Value =>
  options.find((option) => option.value === value)?.value ?? fallback;

/** For one company, or for everyone when a Platform admin opens it. */
export function ChallengeAdminPage() {
  const { role, company, now, zone } = useShell();
  const data = useDataStore((state) => state.data);
  const { id, adding, add, edit, close } = useEditor();
  const listHeading = useRef<HTMLHeadingElement>(null);
  const scope = role === "super" ? "all" : company.id;
  const today = dayIn(now, zone);
  const own = data.challenges.filter((item) => item.scope === scope);
  const editing = own.find((item) => item.id === id) ?? null;
  return (
    <PageGrid>
      <Panel>
        <div className={`${layout.between} ${layout.top}`}>
          <h2 ref={listHeading} tabIndex={-1} className={layout.landing}>
            {scope === "all" ? "Platform challenges" : "Your challenges"}
          </h2>
          <Button variant="primary" aria-haspopup="dialog" onClick={add}>
            New challenge
          </Button>
        </div>
        {own.length === 0 && <p>None yet. Choose New challenge to publish one.</p>}
        <ItemList>
          {own.map((challenge) => {
            const { title, startDay, endDay, published } = challenge;
            const joined = joinedCount(data, challenge);
            return (
              <Item
                key={challenge.id}
                action={
                  <div className={layout.row}>
                    <Button
                      variant="text"
                      aria-haspopup="dialog"
                      aria-label={`Edit ${title}`}
                      onClick={() => {
                        edit(challenge.id);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="text"
                      aria-label={`${published ? "Hide" : "Publish"} ${title}`}
                      onClick={() => {
                        const result = switchPublished(challenge.id);
                        if (result.ok) showSuccess(published ? "Challenge hidden" : "Challenge published");
                        else showError(result);
                      }}
                    >
                      {published ? "Hide" : "Publish"}
                    </Button>
                    <Button
                      variant="text"
                      aria-label={`Delete ${title}`}
                      onClick={() => {
                        const result = deleteChallenge(challenge.id);
                        if (!result.ok) {
                          showError(result);
                          return;
                        }
                        showSuccess("Challenge deleted");
                        listHeading.current?.focus({ preventScroll: true });
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                }
              >
                <div className={editorStyles.title}>
                  <strong>{title}</strong>
                  <Tag>{published ? challengeStateText(challenge, today) : "Hidden"}</Tag>
                </div>
                <span className="muted">
                  {formatFullDay(startDay)} to {formatFullDay(endDay)}. {joined}{" "}
                  {joined === 1 ? "account has" : "accounts have"} joined.
                </span>
              </Item>
            );
          })}
        </ItemList>
        <Dialog open={adding || !!editing} title={editing ? "Edit challenge" : "New challenge"} onClose={close}>
          <ChallengeForm challenge={editing} forEveryone={scope === "all"} today={today} onDone={close} />
        </Dialog>
      </Panel>
      {scope === "all" && <BadgePanel />}
    </PageGrid>
  );
}

function ChallengeForm({
  challenge,
  forEveryone,
  today,
  onDone,
}: {
  challenge: Challenge | null;
  forEveryone: boolean;
  today: WellnessDay;
  onDone: () => void;
}) {
  const { form, field } = useForm({
    save: (valueOf) =>
      saveChallenge(challenge?.id ?? null, {
        title: valueOf("title"),
        description: valueOf("description"),
        type: chosen(rankings, valueOf("type"), "points"),
        counts: chosen(kinds, valueOf("counts"), "both"),
        startDay: valueOf("startDay"),
        endDay: valueOf("endDay"),
        goalDays: valueOf("goalDays") ? Number(valueOf("goalDays")) : null,
      }),
    onSaved() {
      showSuccess(challenge ? "Challenge saved" : "Challenge published");
      onDone();
    },
  });
  return (
    <form {...form}>
      <FieldRow>
        <Field label="Title" maxLength={60} autoComplete="off" defaultValue={challenge?.title} {...field("title")} />
        <Select
          label="How it’s ranked"
          options={rankings.filter((item) => forEveryone || item.value !== "company")}
          defaultValue={challenge?.type}
          {...field("type")}
        />
        <Select label="What counts" options={kinds} defaultValue={challenge?.counts} {...field("counts")} />
      </FieldRow>
      <FieldRow>
        <Field label="Starts" type="date" defaultValue={challenge?.startDay ?? today} {...field("startDay")} />
        <Field label="Ends" type="date" defaultValue={challenge?.endDay ?? addDays(today, 27)} {...field("endDay")} />
        <Field
          label="Days to reach (goal only)"
          type="number"
          min={1}
          max={60}
          defaultValue={challenge?.goalDays ?? 5}
          {...field("goalDays")}
        />
      </FieldRow>
      <div className={editorStyles.area}>
        <TextArea label="Description and rules" rows={2} defaultValue={challenge?.description} {...field("description")} />
      </div>
      <FormActions submit={challenge ? "Save challenge" : "Publish challenge"} />
    </form>
  );
}
