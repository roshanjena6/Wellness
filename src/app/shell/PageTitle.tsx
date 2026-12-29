import { motion } from "motion/react";
import { titleVariants, wordVariants } from "@/components/motion/presets";
import { usePageHeaderStore } from "./pageHeader";
import styles from "./PageTitle.module.css";

export function PageTitle({ full }: { full: boolean }) {
  const { title, subtitle } = usePageHeaderStore();
  return (
    <div className={`${styles.block} ${full ? "" : styles.compact}`}>
      {/* The heading itself stays, so it can hold focus while its words change. */}
      <h1 tabIndex={-1} aria-label={title}>
        <motion.span key={title} variants={titleVariants} initial="hidden" animate="shown" aria-hidden="true">
          {title.split(" ").map((word, index) => (
            <span key={index}>
              {index > 0 && " "}
              <span className={styles.mask}>
                <motion.span className={styles.word} variants={wordVariants}>
                  {word}
                </motion.span>
              </span>
            </span>
          ))}
        </motion.span>
      </h1>
      <motion.p
        key={title}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.22 }}
      >
        {subtitle}
      </motion.p>
    </div>
  );
}
