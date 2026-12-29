import type { Ref } from "react";
import { Field, FieldRow, Select, TextArea } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { GEAR, LEVELS } from "@/domain/content";
import type { Exercise } from "@/domain/types";
import styles from "./coach.module.css";
import { chosen, EditButton, FormButtons, optionsFrom } from "./parts";
import { saveExercise } from "./service";

export function ExerciseContentPage() {
  const exercises = useDataStore((state) => state.data.exercises);
  const added = exercises.filter((exercise) => !exercise.builtIn);
  const { id, key, form, heading, edit, done } = useEditor();
  const editing = added.find((item) => item.id === id) ?? null;
  return (
    <PageGrid>
      <Panel>
        <h2 ref={heading} tabIndex={-1} className={layout.landing}>
          {editing ? "Edit exercise" : "New exercise"} <InfoNote note="video" />
        </h2>
        <ExerciseForm key={key} ref={form} exercise={editing} onDone={done} />
      </Panel>
      <Panel>
        <h2>Added by coaches</h2>
        {added.length === 0 && (
          <p>None yet. The library starts with {exercises.length} built-in exercises.</p>
        )}
        <ItemList>
          {added.map((exercise) => (
            <Item
              key={exercise.id}
              action={
                <EditButton
                  title={exercise.name}
                  onClick={() => {
                    edit(exercise.id);
                  }}
                />
              }
            >
              <strong>{exercise.name}</strong>
            </Item>
          ))}
        </ItemList>
      </Panel>
    </PageGrid>
  );
}

function ExerciseForm({
  ref,
  exercise,
  onDone,
}: {
  ref: Ref<HTMLFormElement>;
  exercise: Exercise | null;
  onDone: () => void;
}) {
  const { form, field } = useForm({
    save: (valueOf) =>
      saveExercise(exercise?.id ?? null, {
        name: valueOf("name"),
        muscleGroup: valueOf("muscleGroup"),
        equipment: chosen(GEAR, valueOf("equipment"), "None"),
        level: chosen(LEVELS, valueOf("level"), "Beginner"),
        instructions: valueOf("instructions"),
        safety: valueOf("safety"),
        videoUrl: valueOf("videoUrl"),
      }),
    onSaved() {
      showSuccess("Exercise saved");
      onDone();
    },
  });
  return (
    <form {...form} ref={ref}>
      <div className={styles.fields}>
        <FieldRow>
          <Field label="Name" maxLength={60} autoComplete="off" defaultValue={exercise?.name} {...field("name")} />
          <Field
            label="Muscle group"
            maxLength={40}
            autoComplete="off"
            defaultValue={exercise?.muscleGroup}
            {...field("muscleGroup")}
          />
          <Select label="Gear" options={optionsFrom(GEAR)} defaultValue={exercise?.equipment} {...field("equipment")} />
          <Select label="Level" options={optionsFrom(LEVELS)} defaultValue={exercise?.level} {...field("level")} />
        </FieldRow>
        <TextArea label="Instructions" rows={2} defaultValue={exercise?.instructions} {...field("instructions")} />
        <TextArea label="Safety note" rows={2} defaultValue={exercise?.safety} {...field("safety")} />
        <Field
          label="Video link (optional)"
          inputMode="url"
          placeholder="https://"
          autoComplete="off"
          defaultValue={exercise?.videoUrl ?? ""}
          {...field("videoUrl")}
        />
      </div>
      <FormButtons submit="Save exercise" onCancel={exercise && onDone} />
    </form>
  );
}
