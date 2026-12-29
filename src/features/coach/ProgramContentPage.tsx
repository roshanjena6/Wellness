import { Dialog, FormActions } from "@/components/Dialog";
import { Field, FieldRow, Select } from "@/components/Field";
import { showSuccess } from "@/components/messages/store";
import { PageGrid } from "@/components/Panel";
import { Switch } from "@/components/Switch";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { LEVELS } from "@/domain/content";
import type { Exercise, Program } from "@/domain/types";
import styles from "./coach.module.css";
import { chosen, ContentList, numberIn, optionsFrom } from "./parts";
import { saveProgram } from "./service";

export function ProgramContentPage() {
  const programs = useDataStore((state) => state.data.programs);
  const exercises = useDataStore((state) => state.data.exercises);
  const { id, adding, add, edit, close } = useEditor();
  const editing = programs.find((item) => item.id === id) ?? null;
  return (
    <PageGrid>
      <ContentList
        heading="All programs"
        kind="programs"
        items={programs}
        add="New program"
        onAdd={add}
        onEdit={edit}
      >
        <Dialog
          open={adding || !!editing}
          title={editing ? "Edit program" : "New program"}
          onClose={close}
        >
          <ProgramForm program={editing} exercises={exercises} onDone={close} />
        </Dialog>
      </ContentList>
    </PageGrid>
  );
}

function ProgramForm({
  program,
  exercises,
  onDone,
}: {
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
    <form {...form}>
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
      <FormActions submit={program ? "Save program" : "Publish program"} />
    </form>
  );
}
