import { useCallback, useEffect, useId, useRef, useState } from "react";
import notes from "@/data/seed/info-notes.json";
import { showDemo } from "@/app/config";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { Popover } from "./Popover";
import styles from "./InfoNote.module.css";

export type InfoNoteKey = keyof typeof notes;

/** Says what works in the demo and what comes at launch. Hidden when demo features are off. */
export function InfoNote({ note }: { note: InfoNoteKey }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const dismiss = useCallback(() => {
    setOpen(false);
  }, []);
  const { title } = notes[note];
  if (!showDemo) return null;
  return (
    <>
      <button
        ref={button}
        type="button"
        className={styles.button}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Prototype note: ${title}`}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <Icon name="info" />
      </button>
      <Popover open={open} anchor={button} onDismiss={dismiss} align="start" className={styles.note}>
        <NoteBody
          note={note}
          onClose={() => {
            setOpen(false);
            button.current?.focus({ preventScroll: true });
          }}
        />
      </Popover>
    </>
  );
}

function NoteBody({ note, onClose }: { note: InfoNoteKey; onClose: () => void }) {
  const id = useId();
  const close = useRef<HTMLButtonElement>(null);
  const { title, works, launch } = notes[note];
  useEffect(() => {
    close.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={id}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        } else if (event.key === "Tab") event.preventDefault(); // One control, so focus stays on it.
      }}
    >
      <h3 id={id}>{title}</h3>
      <p>
        <strong>Works here:</strong> {works}
      </p>
      <p>
        <strong>At launch:</strong> {launch}
      </p>
      <Button ref={close} variant="primary" onClick={onClose}>
        Got it
      </Button>
    </div>
  );
}
