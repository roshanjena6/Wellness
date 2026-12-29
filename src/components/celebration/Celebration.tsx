import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect } from "react";
import { showSuccess } from "../messages/store";
import { Medal } from "../Medal";
import { spring } from "../motion/presets";
import { VisuallyHidden } from "../VisuallyHidden";
import { endCelebration, useCelebration } from "./store";
import styles from "./Celebration.module.css";

const SHOWN_MS = 2300;
const STRIPS = Array.from({ length: 18 }, (_, index) => {
  const angle = (index / 18) * Math.PI * 2;
  const reach = 170 + (index % 3) * 50;
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, turn: (angle * 180) / Math.PI + 90 };
});
const textMotion = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { ...spring(0.2, 0.5), delay: 0.3 },
} as const;

/** The badge moment. Render once, near the root. With reduced motion it is a normal success message. */
export function Celebration() {
  const badge = useCelebration((state) => state.badge);
  const reduced = useReducedMotion();
  const message = badge ? `Badge earned: ${badge.name}` : "";

  useEffect(() => {
    if (!badge) return;
    if (reduced) {
      showSuccess(message);
      endCelebration(badge.key);
      return;
    }
    const timer = window.setTimeout(() => {
      endCelebration(badge.key);
    }, SHOWN_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [badge, message, reduced]);

  return (
    <>
      <div role="status">
        <VisuallyHidden>{reduced ? "" : message}</VisuallyHidden>
      </div>
      <AnimatePresence>
        {badge && !reduced && (
          <motion.div
            key={badge.key}
            className={styles.celebration}
            aria-hidden="true"
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
          >
            <motion.div
              className={styles.shade}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
            />
            <div className={styles.medal}>
              {STRIPS.map(({ x, y, turn }, index) => (
                <motion.i
                  key={index}
                  initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                  animate={{ x, y, rotate: turn, opacity: [1, 1, 0] }}
                  transition={{ duration: 1.25, delay: 0.12, ease: [0.1, 0.8, 0.3, 1] }}
                />
              ))}
              <motion.div initial={{ scale: 0, rotate: -140 }} animate={{ scale: 1, rotate: 0 }} transition={spring(0.42, 0.7)}>
                <Medal icon={badge.icon} earned />
              </motion.div>
            </div>
            <motion.strong {...textMotion}>{badge.name}</motion.strong>
            <motion.p {...textMotion}>Badge earned</motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
