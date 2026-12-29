import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { Icon } from "../Icon";
import { springs } from "../motion/presets";
import { closeError, closeSuccess, useMessages, type ErrorMessage } from "./store";
import styles from "./Messages.module.css";

const ERROR_MS = 9000;
const SUCCESS_MS = 4200;

/** The error toaster and the success message. Render once, near the root. */
export function Messages() {
  const errors = useMessages((state) => state.errors);
  const success = useMessages((state) => state.success);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => {
      closeSuccess(success.id);
    }, SUCCESS_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [success]);

  return (
    <>
      <div className={styles.errors}>
        <AnimatePresence>
          {errors.map((error) => (
            <ErrorToast key={error.id} error={error} />
          ))}
        </AnimatePresence>
      </div>
      <div className={styles.successArea} role="status">
        <AnimatePresence>
          {success && (
            <motion.div
              key={success.id}
              className={styles.success}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={springs.toast}
            >
              {success.message}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

function ErrorToast({ error }: { error: ErrorMessage }) {
  const { id, title, message, stays, repeats } = error;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const reduced = useReducedMotion();
  const remaining = useRef(ERROR_MS);
  const paused = hovered || focused;

  // A repeat gets the full time again. This runs before the timer below.
  useEffect(() => {
    remaining.current = ERROR_MS;
    if (repeats && !reduced) void animate(scope.current, { x: [0, -7, 7, -4, 0] }, { duration: 0.35 });
  }, [repeats, reduced, animate, scope]);

  useEffect(() => {
    if (stays || paused) return;
    const started = performance.now();
    const timer = window.setTimeout(() => {
      closeError(id);
    }, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= performance.now() - started;
    };
  }, [id, stays, paused, repeats]);

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
      transition={springs.toast}
    >
      <div
        ref={scope}
        role="alert"
        className={styles.error}
        onMouseEnter={() => {
          setHovered(true);
        }}
        onMouseLeave={() => {
          setHovered(false);
        }}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
      >
        <Icon name="alert" className={styles.errorIcon ?? ""} />
        <div>
          <strong>{title}</strong>
          <p>{message}</p>
        </div>
        <button
          type="button"
          aria-label="Close this message"
          onClick={() => {
            closeError(id);
          }}
        >
          <Icon name="x" />
        </button>
        {!stays && (
          <i key={repeats} className={styles.timer} style={{ animationPlayState: paused ? "paused" : "running" }} />
        )}
      </div>
    </motion.div>
  );
}
