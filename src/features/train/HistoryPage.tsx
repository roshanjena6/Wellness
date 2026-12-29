import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button, ButtonLink } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { Select } from "@/components/Field";
import { showError, showSuccess } from "@/components/messages/store";
import { durations } from "@/components/motion/presets";
import { PageGrid, Panel } from "@/components/Panel";
import { Pager } from "@/components/Pager";
import { useEditor } from "@/components/useEditor";
import { VisuallyHidden } from "@/components/VisuallyHidden";
import { useDataStore } from "@/data/stores/dataStore";
import { clampPage } from "@/domain/paging";
import { formatDate, formatMinutes, toLocalTime } from "@/domain/time";
import type { Id, TimeZoneName, WorkoutEntry } from "@/domain/types";
import { describeWorkout, newestFirst } from "@/domain/workouts";
import { deleteWorkout, editWorkout } from "./service";
import styles from "./train.module.css";
import { usePreference } from "./usePreference";
import { WorkoutForm } from "./WorkoutForm";

const pageSizes = [10, 25, 50] as const;

export function HistoryPage() {
  const { profile } = useShell();
  const exercises = useDataStore((state) => state.data.exercises);
  const [size, setSize] = usePreference("historyPageSize");
  const [chosen, setChosen] = useState("");
  const [wantedPage, setPage] = useState(0);
  const { id: editingId, edit, close } = useEditor();
  const heading = useRef<HTMLHeadingElement>(null);
  if (!profile) return null;

  const log = newestFirst(profile.workoutLog);
  if (!log.length)
    return (
      <PageGrid>
        <Panel>
          <h2 ref={heading}>No workouts yet</h2>
          <p>Open a session and log an exercise. It will be listed here.</p>
          <ButtonLink to="/train/program" variant="primary">
            Open my program
          </ButtonLink>
        </Panel>
      </PageGrid>
    );

  const nameOf = (id: Id) => exercises.find((exercise) => exercise.id === id)?.name ?? "Exercise";
  const used = [...new Set(log.map((entry) => entry.exerciseId))]
    .map((value) => ({ value, label: nameOf(value) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  // Deleting the last entry of the chosen exercise shows all of them again.
  const filter = used.some((item) => item.value === chosen) ? chosen : "";
  const shown = log.filter((entry) => !filter || entry.exerciseId === filter);
  const page = clampPage(wantedPage, shown.length, size);
  const days = new Set(log.map((entry) => entry.wellnessDay)).size;
  const editing = log.find((entry) => entry.id === editingId) ?? null;
  return (
    <PageGrid>
      <Panel>
        <div className={styles.historyTop}>
          <div>
            <h2 ref={heading} tabIndex={-1}>
              Your history
            </h2>
            <p className="muted">
              {log.length} {log.length === 1 ? "entry" : "entries"} over {days} wellness {days === 1 ? "day" : "days"}
            </p>
          </div>
          <div className={styles.historyChoices}>
            <Select
              label="Exercise"
              hideLabel
              value={filter}
              options={[{ value: "", label: "All exercises" }, ...used]}
              onChange={({ target }) => {
                setChosen(target.value);
                setPage(0);
              }}
            />
            <Select
              label="Rows on each page"
              hideLabel
              value={size}
              options={pageSizes.map((value) => ({ value: String(value), label: `${value} a page` }))}
              onChange={({ target }) => {
                setSize(pageSizes.find((value) => String(value) === target.value) ?? 10);
                setPage(0);
              }}
            />
          </div>
        </div>
        {/* The roles keep it a table for screen readers when phones show each row as a card. */}
        <table className={styles.history} role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader">Exercise</th>
              <th role="columnheader">Result</th>
              <th role="columnheader">Date</th>
              <th role="columnheader">Notes</th>
              <th role="columnheader">
                <VisuallyHidden>Actions</VisuallyHidden>
              </th>
            </tr>
          </thead>
          {/* The key stops rows fading when the whole page of them changes. */}
          <tbody role="rowgroup" key={`${filter} ${size} ${page}`}>
            <AnimatePresence initial={false}>
              {shown.slice(page * size, (page + 1) * size).map((entry) => (
                <HistoryRow
                  key={entry.id}
                  entry={entry}
                  name={nameOf(entry.exerciseId)}
                  zone={profile.timeZone}
                  onEdit={() => {
                    edit(entry.id);
                  }}
                  onDeleted={() => heading.current?.focus({ preventScroll: true })}
                />
              ))}
            </AnimatePresence>
          </tbody>
        </table>
        <Pager page={page} size={size} total={shown.length} noun="entries" onChange={setPage} />
        <Dialog open={!!editing} title={`Edit ${editing ? nameOf(editing.exerciseId) : ""}`} onClose={close}>
          {editing && (
            <WorkoutForm
              start={editing}
              submit="Save changes"
              save={(details) => editWorkout(editing.id, details)}
              onSaved={() => {
                showSuccess("Changes saved");
                close();
              }}
            />
          )}
        </Dialog>
      </Panel>
    </PageGrid>
  );
}

const rowMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: durations.exit } },
} as const;

function HistoryRow({
  entry,
  name,
  zone,
  onEdit,
  onDeleted,
}: {
  entry: WorkoutEntry;
  name: string;
  zone: TimeZoneName;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const time = toLocalTime(entry.loggedAt, zone);
  const date = formatDate(time, true);
  return (
    <motion.tr role="row" {...rowMotion}>
      <td role="cell">
        <strong>{name}</strong>
      </td>
      <td role="cell" data-label="Result">
        {describeWorkout(entry)}
      </td>
      <td role="cell" data-label="Date">
        {date}
        <span className="muted">, {formatMinutes(time.minuteOfDay)}</span>
      </td>
      <td role="cell" data-label="Notes" className={entry.notes ? styles.notes : styles.noNotes}>
        {entry.notes || <span className="muted">None</span>}
      </td>
      <td role="cell" className={styles.actions}>
        <Button variant="text" aria-haspopup="dialog" aria-label={`Edit ${name}, ${date}`} onClick={onEdit}>
          Edit
        </Button>
        <Button
          variant="text"
          aria-label={`Delete ${name}, ${date}`}
          onClick={() => {
            const result = deleteWorkout(entry.id);
            if (!result.ok) {
              showError(result);
              return;
            }
            showSuccess("Exercise deleted");
            onDeleted();
          }}
        >
          Delete
        </Button>
      </td>
    </motion.tr>
  );
}
