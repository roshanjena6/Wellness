import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/Button";
import { durations, springs } from "@/components/motion/presets";
import { openNewVersion, updateLater, useUpdateStore } from "./updates";
import styles from "./install.module.css";

/** Never reloads by itself, because someone may be typing. */
export function UpdateMessage() {
  const ready = useUpdateStore((state) => state.ready);
  return (
    <div role="status">
      <AnimatePresence>
        {ready && (
          <motion.div
            className={styles.update}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: durations.exit } }}
            transition={springs.toast}
          >
            <p>A new version is ready</p>
            <Button variant="primary" onClick={() => void openNewVersion()}>
              Update
            </Button>
            <Button variant="text" onClick={updateLater}>
              Later
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
