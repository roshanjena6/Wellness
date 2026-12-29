import { useState } from "react";
import { ExerciseFigure, hasFigure } from "@/components/ExerciseFigure";
import { Select } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { PageGrid, PageRow, Panel } from "@/components/Panel";
import { useDataStore } from "@/data/stores/dataStore";
import { gearName } from "@/domain/programs";
import styles from "./train.module.css";
import { VideoLink } from "./VideoLink";

export function ExercisesPage() {
  const exercises = useDataStore((state) => state.data.exercises);
  const [group, setGroup] = useState("");
  const groups = [...new Set(exercises.map((exercise) => exercise.muscleGroup))];
  return (
    <PageGrid>
      <Panel>
        <div className={layout.between}>
          <div className={styles.muscleGroup}>
            <Select
              label="Muscle group"
              value={group}
              options={[{ value: "", label: "All" }, ...groups.map((value) => ({ value, label: value }))]}
              onChange={({ target }) => {
                setGroup(target.value);
              }}
            />
          </div>
          <InfoNote note="video" />
        </div>
      </Panel>
      <PageRow>
        <ul className={layout.tiles} aria-label="Exercises">
          {exercises
            .filter((exercise) => !group || exercise.muscleGroup === group)
            .map((exercise) => (
              <li key={exercise.id} className={layout.tile}>
                {hasFigure(exercise.id) && (
                  <div className={styles.tileFigure}>
                    <ExerciseFigure exerciseId={exercise.id} name={exercise.name} size="medium" />
                  </div>
                )}
                <h2 className={styles.exerciseName}>{exercise.name}</h2>
                <p className="muted small">
                  {exercise.muscleGroup}. {gearName(exercise.equipment)}. {exercise.level}.
                </p>
                <p>{exercise.instructions}</p>
                {exercise.safety && (
                  <p className="small">
                    <strong>Safety:</strong> {exercise.safety}
                  </p>
                )}
                <VideoLink exercise={exercise} />
              </li>
            ))}
        </ul>
      </PageRow>
    </PageGrid>
  );
}
