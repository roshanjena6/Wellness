import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Field, TextArea } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { clearErrors, showError, showSuccess } from "@/components/messages/store";
import { Panel } from "@/components/Panel";
import { ScrollTable } from "@/components/ScrollTable";
import type { ImportRow } from "@/domain/peopleImport";
import styles from "./people.module.css";
import samplePeople from "./sample-people.json";
import { checkRows, importRows, readPeopleFile } from "./service";

const SHOWN = 40;

export function ImportPanels() {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const change = (next: string) => {
    setText(next);
    setRows(null);
  };
  const check = (next: string) => {
    const result = checkRows(next);
    if (!result.ok) {
      showError(result);
      setRows(null);
      return;
    }
    clearErrors();
    setRows(result.rows);
  };
  return (
    <>
      <Panel span={8}>
        <h2 ref={heading} tabIndex={-1} className={layout.landing}>
          Import from CSV <InfoNote note="email" />
        </h2>
        <p className="muted">
          Columns: first_name, last_name, email, and optionally department, employee_id and team. Rows with problems are
          skipped and the rest still import.
        </p>
        <div className={styles.csv}>
          <Field
            label="Choose a CSV file"
            type="file"
            accept=".csv,text/csv"
            onClick={({ currentTarget }) => {
              currentTarget.value = ""; // The same file can be chosen again after it is fixed.
            }}
            onChange={({ target }) => {
              const file = target.files?.[0];
              if (!file) return;
              void readPeopleFile(file).then((result) => {
                if (!result.ok) {
                  showError(result);
                  return;
                }
                change(result.text);
                check(result.text);
              });
            }}
          />
          <TextArea
            label="Or paste CSV text"
            rows={4}
            value={text}
            spellCheck={false}
            onChange={({ target }) => {
              change(target.value);
            }}
          />
          <div className={layout.row}>
            <Button
              variant="primary"
              onClick={() => {
                check(text);
              }}
            >
              Check rows
            </Button>
            <Button
              onClick={() => {
                change(samplePeople.csv);
                check(samplePeople.csv);
              }}
            >
              Use sample data
            </Button>
          </div>
        </div>
      </Panel>
      {rows && (
        <RowsPanel
          rows={rows}
          onImport={() => {
            const result = importRows(text);
            if (!result.ok) {
              showError(result);
              return;
            }
            change("");
            showSuccess(result.message);
            heading.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </>
  );
}

function RowsPanel({ rows, onImport }: { rows: readonly ImportRow[]; onImport: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [rows]);
  const ready = rows.filter((row) => !row.problem);
  const shown = [...rows.filter((row) => row.problem), ...ready].slice(0, SHOWN);
  return (
    <Panel>
      <div className={`${layout.between} ${styles.top}`}>
        <h2 ref={heading} tabIndex={-1} className={layout.landing}>
          Ready to import
        </h2>
        <Button variant="primary" disabled={!ready.length} onClick={onImport}>
          Import {ready.length} {ready.length === 1 ? "person" : "people"}
        </Button>
      </div>
      <ScrollTable label="Rows to import" headings={["Row", "Name", "Email", "Department", "ID", "Team", "Result"]}>
        {shown.map(({ number, values, problem }) => (
          <tr key={number}>
            <td>{number}</td>
            <td>
              {values.firstName} {values.lastName}
            </td>
            <td>{values.email}</td>
            <td>{values.department}</td>
            <td>{values.employeeId}</td>
            <td>{values.team}</td>
            <td className={problem ? styles.problem : styles.ready}>
              <strong>{problem ?? "Ready"}</strong>
            </td>
          </tr>
        ))}
      </ScrollTable>
      {rows.length > SHOWN && (
        <p className="muted">
          Showing {SHOWN} of {rows.length} rows, problems first.
        </p>
      )}
    </Panel>
  );
}
