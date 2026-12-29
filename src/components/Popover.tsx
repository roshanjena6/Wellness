import { AnimatePresence, motion } from "motion/react";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { springs } from "./motion/presets";
import { useIsPhone } from "./useIsPhone";
import styles from "./Popover.module.css";

const EDGE = 8;
const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));

interface PopoverProps {
  open: boolean;
  anchor: RefObject<HTMLElement | null>;
  /** Called for a press outside. The caller decides where focus goes. */
  onDismiss: () => void;
  /** "edge" sits at the right of the window. */
  align?: "start" | "end" | "edge";
  className?: string | undefined;
  children: ReactNode;
}

function Surface({ anchor, onDismiss, align = "end", className = "", children }: Omit<PopoverProps, "open">) {
  const surface = useRef<HTMLDivElement>(null);
  const phone = useIsPhone();

  useLayoutEffect(() => {
    const place = () => {
      const box = surface.current;
      const target = anchor.current?.getBoundingClientRect();
      if (!box || !target) return;
      if (phone) {
        box.style.top = box.style.left = "";
        return;
      }
      const { offsetWidth: width, offsetHeight: height } = box;
      const left = { start: target.left - 20, end: target.right - width, edge: window.innerWidth - width - 30 }[align];
      const below = target.bottom + EDGE;
      const fitsBelow = below + height <= window.innerHeight - EDGE;
      const above = target.top - height - EDGE;
      box.style.left = `${clamp(left, EDGE, window.innerWidth - width - EDGE)}px`;
      box.style.top = `${fitsBelow || above < EDGE ? clamp(below, EDGE, window.innerHeight - height - EDGE) : above}px`;
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [anchor, align, phone]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element;
      const box = surface.current;
      if (!box || box.contains(target) || anchor.current?.contains(target)) return;
      // A list opened from inside this popover sits later in the page. Pressing it, or its shade, is not outside.
      const other = target.closest("[data-popover]");
      const isLater = other && other !== box.parentElement && box.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING;
      if (!isLater) onDismiss();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [anchor, onDismiss]);

  const hidden = phone ? { opacity: 0, y: 60 } : { opacity: 0, scale: 0.95, y: -8 };
  return (
    <motion.div data-popover>
      <motion.div className={styles.shade} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div
        ref={surface}
        className={`${styles.surface} ${className}`}
        style={{ transformOrigin: phone ? "bottom" : `top ${align === "start" ? "left" : "right"}` }}
        initial={hidden}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, transition: { duration: 0.12 } }}
        transition={springs.popover}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/** Floats beside its anchor. On phones it is a sheet at the bottom with a shade behind it. */
export function Popover({ open, children, ...rest }: PopoverProps) {
  // Counts openings. Opening again during the fade out keeps the same surface, but its contents start afresh.
  // Without that they would never take focus, so the keyboard would do nothing.
  const [last, setLast] = useState({ open, count: 0 });
  if (last.open !== open) setLast({ open, count: last.count + (open ? 1 : 0) });
  return createPortal(
    <AnimatePresence>
      {open && (
        <Surface {...rest}>
          <Fragment key={last.count}>{children}</Fragment>
        </Surface>
      )}
    </AnimatePresence>,
    document.body,
  );
}
