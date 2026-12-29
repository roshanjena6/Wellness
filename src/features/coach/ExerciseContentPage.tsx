import { Dialog, FormActions } from "@/components/Dialog";
import { Field, FieldRow, Select, TextArea } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import { Item, ItemList } from "@/components/ItemList";
import { showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { GEAR, LEVELS } from "@/domain/content";
import type { Exercise } from "@/domain/types";
import styles from "./coach.module.css";
import { chosen, EditButton, ListTop, optionsFrom } from "./parts";
import { saveExercise } from "./service";

export function ExerciseContentPage() {
  const exercises = useDataStore((state) => state.data.exercises);
  const added = exercises.filter((exercise) => !exercise.builtIn);
  const { id, adding, add, edit, close } = useEditor();
  const editing = added.find((item) => item.id === id) ?? null;
  return (
    <PageGrid>
      <Panel>
        <ListTop heading="Added by coaches" add="New exercise" onAdd={add} />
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
        <Dialog
          open={adding || !!editing}
          title={editing ? "Edit exercise" : "New exercise"}
          note={<InfoNote note="video" />}
          onClose={close}
        >
          <ExerciseForm exercise={editing} onDone={close} />
        </Dialog>
      </Panel>
    </PageGrid>
  );
}

function ExerciseForm({
  exercise,
  onDone,
}: {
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
    <form {...form}>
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
      <FormActions submit="Save exercise" />
    </form>
  );
}
