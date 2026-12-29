import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { Button } from "./Button";
import styles from "./Dialog.module.css";
import { Icon } from "./Icon";
import { durations, springs } from "./motion/presets";
import { useIsPhone } from "./useIsPhone";

const FIELDS = "input:not([type=hidden]):enabled, select:enabled, textarea:enabled";
const STOPS = `a[href], button:enabled, summary, [tabindex="0"], ${FIELDS}`;

/** Longer than anything takes to fade out, in milliseconds. */
const FADED = 400;

/** Closes the dialog a form is in. Null when the form is on the page itself. */
const CloseContext = createContext<(() => void) | null>(null);

interface DialogProps {
  open: boolean;
  title: string;
  /** Sits beside the title, such as an InfoNote. */
  note?: ReactNode;
  /** For one or two fields. */
  narrow?: boolean;
  onClose: () => void;
  /** Takes focus when the button that opened the dialog has gone. Without it, the page title does. */
  returnTo?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

/** The page behind keeps its place and can't scroll. Padding stands in for the scrollbar, so nothing shifts. */
function lockPage(): () => void {
  const { style, clientWidth } = document.documentElement;
  const { overflow, paddingRight } = style;
  style.paddingRight = `${window.innerWidth - clientWidth}px`;
  style.overflow = "hidden";
  return () => {
    style.overflow = overflow;
    style.paddingRight = paddingRight;
  };
}

/** A form over the page: in the middle on computers, a sheet at the bottom on phones. */
export function Dialog({ open, returnTo, ...rest }: DialogProps) {
  const surface = useRef<HTMLDivElement>(null);
  const phone = useIsPhone();
  // Counts openings, so opening again during the fade out never shows the last form.
  const [last, setLast] = useState({ open, count: 0 });
  if (last.open !== open) setLast({ open, count: last.count + (open ? 1 : 0) });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    const unlock = lockPage();
    // On a phone, going to the first field would open the keyboard over the form.
    const field = window.matchMedia("(max-width: 760px)").matches ? null : surface.current?.querySelector<HTMLElement>(FIELDS);
    (field ?? surface.current)?.focus({ preventScroll: true });
    return () => {
      unlock();
      // Read now on purpose: what it names can change while the dialog is open.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const land = () => (returnTo?.current ?? document.querySelector("h1"))?.focus({ preventScroll: true });
      if (!(opener instanceof HTMLElement) || opener === document.body || !opener.isConnected) {
        land();
        return;
      }
      opener.focus({ preventScroll: true });
      // A renamed row fades out and takes its button with it, so focus may need another place a moment later.
      window.setTimeout(() => {
        if (!opener.isConnected && document.activeElement === document.body) land();
      }, FADED);
    };
  }, [open, returnTo]);

  return createPortal(
    <AnimatePresence>{open && <Surface key={last.count} surface={surface} phone={phone} {...rest} />}</AnimatePresence>,
    document.body,
  );
}

function Surface({
  surface,
  phone,
  title,
  note,
  narrow = false,
  onClose,
  children,
}: Omit<DialogProps, "open" | "returnTo"> & { surface: RefObject<HTMLDivElement | null>; phone: boolean }) {
  const id = useId();
  const changed = useRef(false);
  const pressedShade = useRef(false);
  const [asking, setAsking] = useState(false);
  /** Esc, the close button and a press outside. What was typed is never lost without asking. */
  const leave = () => {
    if (changed.current) setAsking(true);
    else onClose();
  };
  const keepEditing = () => {
    setAsking(false);
    surface.current?.focus({ preventScroll: true });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      if (asking) keepEditing();
      else leave();
    } else if (event.key === "Tab") {
      // Focus goes round inside the dialog.
      const stops = [...event.currentTarget.querySelectorAll<HTMLElement>(STOPS)].filter((item) => item.tabIndex >= 0);
      const at = stops.findIndex((item) => item === document.activeElement);
      const next = event.shiftKey ? (at <= 0 ? stops.at(-1) : null) : at === stops.length - 1 ? stops[0] : null;
      if (!next) return;
      event.preventDefault();
      next.focus();
    }
  };
  const hidden = phone ? { opacity: 0, y: 60 } : { opacity: 0, scale: 0.95, y: 16 };
  const fade = { opacity: 0, transition: { duration: durations.exit } };
  return (
    <motion.div
      className={styles.shade}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={fade}
      onPointerDown={(event) => {
        pressedShade.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // Selecting text and letting go outside is not a press outside.
        if (event.target === event.currentTarget && pressedShade.current) leave();
      }}
    >
      <motion.div
        ref={surface}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className={`${styles.surface} ${narrow ? styles.narrow : ""}`}
        initial={hidden}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={fade}
        transition={springs.popover}
        onKeyDown={onKeyDown}
        onInput={() => {
          changed.current = true;
        }}
      >
        <div className={styles.top}>
          <div className={styles.title}>
            <h2 id={id}>{title}</h2>
            {note}
          </div>
          <button type="button" className={styles.close} aria-label="Close" onClick={leave}>
            <Icon name="x" />
          </button>
        </div>
        {asking && (
          <div className={styles.asking} role="alertdialog" aria-label="Discard your changes?">
            <strong>Discard your changes?</strong>
            <div className={styles.choices}>
              <Button autoFocus onClick={keepEditing}>
                Keep editing
              </Button>
              <Button variant="text" onClick={onClose}>
                Discard
              </Button>
            </div>
          </div>
        )}
        <div className={styles.body}>
          <CloseContext value={onClose}>{children}</CloseContext>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** The save button of a form. In a dialog it stays in view at the bottom, with Cancel beside it. */
export function FormActions({ submit }: { submit: string }) {
  const close = useContext(CloseContext);
  return (
    <div className={close ? styles.actions : styles.plain}>
      <Button type="submit" variant="primary">
        {submit}
      </Button>
      {close && (
        <Button variant="text" onClick={close}>
          Cancel
        </Button>
      )}
    </div>
  );
}
