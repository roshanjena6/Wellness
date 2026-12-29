import { motion } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { NavLink, useLocation } from "react-router";
import { Icon, type IconName } from "./Icon";
import { springs } from "./motion/presets";
import styles from "./Tabs.module.css";

/** Keeps the chosen item visible when the row scrolls sideways on phones. */
function useScrollToCurrent(current: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = ref.current;
    const item = row?.querySelector<HTMLElement>("[aria-current],[aria-pressed=true]");
    if (row && item && row.scrollWidth > row.clientWidth)
      row.scrollLeft = item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2;
  }, [current]);
  return ref;
}

/** Tabs that are pages, so the back button works. */
export function LinkTabs({ label, tabs }: { label: string; tabs: readonly { to: string; label: string }[] }) {
  const id = useId();
  const ref = useScrollToCurrent(useLocation().pathname);
  return (
    <motion.nav ref={ref} layoutScroll layoutRoot className={styles.tabs} aria-label={label}>
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} className={styles.tab}>
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  layoutId={id}
                  className={styles.tabPill}
                  style={{ borderRadius: 12 }}
                  transition={springs.highlight}
                />
              )}
              <span className={styles.text}>{tab.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </motion.nav>
  );
}

export interface Segment<T extends string> {
  value: T;
  label: string;
  /** Shows the icon only. The label is still read out. */
  icon?: IconName;
}

interface SegmentedProps<T extends string> {
  label: string;
  options: readonly Segment<T>[];
  value: T;
  /** `button` is the one pressed. */
  onChange: (value: T, button: HTMLButtonElement) => void;
  /** "tabs" is the larger style used for choices inside a panel. */
  look?: "segment" | "tabs";
}

export function SegmentedButtons<T extends string>({
  label,
  options,
  value,
  onChange,
  look = "segment",
}: SegmentedProps<T>) {
  const id = useId();
  const ref = useScrollToCurrent(value);
  const tabs = look === "tabs";
  return (
    <motion.div
      ref={ref}
      layoutScroll
      layoutRoot
      role="group"
      aria-label={label}
      className={tabs ? `${styles.tabs} ${styles.inPanel}` : styles.segments}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={tabs ? styles.tab : styles.segment}
          aria-pressed={option.value === value}
          aria-label={option.icon ? option.label : undefined}
          onClick={({ currentTarget }) => {
            onChange(option.value, currentTarget);
          }}
        >
          {option.value === value && (
            <motion.span
              layoutId={id}
              className={tabs ? styles.tabPill : styles.segmentPill}
              style={{ borderRadius: tabs ? 12 : 10 }}
              transition={springs.highlight}
            />
          )}
          <span className={styles.text}>{option.icon ? <Icon name={option.icon} /> : option.label}</span>
        </button>
      ))}
    </motion.div>
  );
}
