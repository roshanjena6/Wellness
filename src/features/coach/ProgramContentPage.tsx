import type { Ref } from "react";
import { Field, FieldRow, Select } from "@/components/Field";
import layout from "@/components/layout.module.css";
import { showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { Switch } from "@/components/Switch";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { LEVELS } from "@/domain/content";
import type { Exercise, Program } from "@/domain/types";
import styles from "./coach.module.css";
import { chosen, ContentList, FormButtons, numberIn, optionsFrom } from "./parts";
import { saveProgram } from "./service";

export function ProgramContentPage() {
  const programs = useDataStore((state) => state.data.programs);
  const exercises = useDataStore((state) => state.data.exercises);
  const { id, key, form, heading, edit, done } = useEditor();
  const editing = programs.find((item) => item.id === id) ?? null;
  return (
    <PageGrid>
      <Panel>
        <h2 ref={heading} tabIndex={-1} className={layout.landing}>
          {editing ? "Edit program" : "New program"}
        </h2>
        <ProgramForm key={key} ref={form} program={editing} exercises={exercises} onDone={done} />
      </Panel>
      <ContentList heading="All programs" kind="programs" items={programs} onEdit={edit} />
    </PageGrid>
  );
}

function ProgramForm({
  ref,
  program,
  exercises,
  onDone,
}: {
  ref: Ref<HTMLFormElement>;
  program: Program | null;
  exercises: readonly Exercise[];
  onDone: () => void;
}) {
  const { form, field } = useForm({
    save: (valueOf) =>
      saveProgram(program?.id ?? null, {
        title: valueOf("title"),
        description: valueOf("description"),
        level: chosen(LEVELS, valueOf("level"), "Beginner"),
        weeks: numberIn(valueOf("weeks")),
        sessionsPerWeek: numberIn(valueOf("sessionsPerWeek")),
        exerciseIds: exercises.map((exercise) => exercise.id).filter((id) => valueOf(`exercise ${id}`) !== ""),
      }),
    onSaved() {
      showSuccess(program ? "Program saved" : "Program published");
      onDone();
    },
  });
  return (
    <form {...form} ref={ref}>
      <div className={styles.fields}>
        <FieldRow>
          <Field label="Title" maxLength={60} autoComplete="off" defaultValue={program?.title} {...field("title")} />
          <Select label="Level" options={optionsFrom(LEVELS)} defaultValue={program?.level} {...field("level")} />
          <Field label="Weeks" type="number" min={1} max={52} defaultValue={program?.weeks ?? 4} {...field("weeks")} />
          <Field
            label="Sessions a week"
            type="number"
            min={1}
            max={7}
            defaultValue={program?.sessionsPerWeek ?? 3}
            {...field("sessionsPerWeek")}
          />
        </FieldRow>
        <Field label="Description" autoComplete="off" defaultValue={program?.description} {...field("description")} />
      </div>
      {/* The name lets a refusal move here. */}
      <fieldset name="exercises" tabIndex={-1} className={styles.exercisesGroup}>
        <legend>
          <strong>Exercises</strong>
        </legend>
        <div className={styles.exercises}>
          {exercises.map(({ id, name }) => (
            <Switch key={id} name={`exercise ${id}`} defaultChecked={program?.exerciseIds.includes(id) ?? false}>
              {name}
            </Switch>
          ))}
        </div>
      </fieldset>
      <FormButtons submit={program ? "Save program" : "Publish program"} onCancel={program && onDone} />
    </form>
  );
}
