import { motion, type Variants } from "motion/react";
import { useEffect, useRef } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { ExerciseFigure, ExercisePose, hasFigure } from "@/components/ExerciseFigure";
import { Icon } from "@/components/Icon";
import layout from "@/components/layout.module.css";
import { listItemMotion, spring } from "@/components/motion/presets";
import { Tag } from "@/components/Tags";
import { gearName, weekBlocks } from "@/domain/programs";
import type { Exercise, Program } from "@/domain/types";
import styles from "./programs.module.css";
import train from "./train.module.css";

interface ProgramItemProps {
  program: Program;
  exercises: readonly Exercise[];
  own: boolean;
  open: boolean;
  onToggle: () => void;
  /** Answers whether it started. */
  onStart: () => boolean;
}

const count = (amount: number, noun: string) => `${amount} ${noun}${amount === 1 ? "" : "s"}`;

/** Start becomes Open once it is their program. Keyboard focus follows it. */
function StartOrOpen({ program, own, onStart }: Pick<ProgramItemProps, "program" | "own" | "onStart">) {
  const started = useRef(false);
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (own && started.current) link.current?.focus({ preventScroll: true });
    started.current = false;
  }, [own]);
  if (own)
    return (
      <ButtonLink ref={link} to="/train/program" variant="accent" aria-label="Open your program">
        Open
      </ButtonLink>
    );
  return (
    <Button
      variant="primary"
      aria-label={`Start ${program.title}`}
      onClick={() => {
        started.current = onStart();
      }}
    >
      Start
    </Button>
  );
}

function Exercises({ exercises }: Pick<ProgramItemProps, "exercises">) {
  return (
    <motion.div className={styles.details} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {exercises.map((exercise) => (
        <div key={exercise.id} className={train.withFigure}>
          <ExerciseFigure exerciseId={exercise.id} name={exercise.name} />
          <div>
            <h3>{exercise.name}</h3>
            <p className="small muted">{exercise.muscleGroup}</p>
            <p className="small">{exercise.instructions}</p>
          </div>
        </div>
      ))}
    </motion.div>
  );
}

export function ProgramRow({ program, exercises, own, open, onToggle, onStart }: ProgramItemProps) {
  const pictured = exercises.find((exercise) => hasFigure(exercise.id));
  const sessions = `${count(program.sessionsPerWeek, "session")} a week`;
  return (
    <motion.li className={`${styles.row} ${own ? styles.own : ""}`} {...listItemMotion}>
      <div className={styles.picture} aria-hidden="true">
        {pictured ? <ExercisePose exerciseId={pictured.id} /> : <Icon name="train" />}
      </div>
      <div className={styles.about}>
        <div className={styles.name}>
          <h2>{program.title}</h2>
          {own && <Tag highlight>Your program</Tag>}
        </div>
        <p>{program.description}</p>
        <ul className={styles.facts}>
          <li>
            <Icon name="cal" />
            {count(program.weeks, "week")}
          </li>
          <li>
            <Icon name="rep" />
            {count(exercises.length, "exercise")}
          </li>
          <li>
            <Icon name="train" />
            {gearName(program.equipment)}
          </li>
        </ul>
      </div>
      <div className={styles.week}>
        <Tag>{program.level}</Tag>
        <span className={styles.blocks} aria-hidden="true">
          {weekBlocks(program.sessionsPerWeek).map((on, day) => (
            <i key={day} className={on ? styles.on : ""} />
          ))}
        </span>
        <span className="small muted">{sessions}</span>
      </div>
      <div className={styles.actions}>
        <StartOrOpen program={program} own={own} onStart={onStart} />
        <Button
          variant="text"
          aria-expanded={open}
          aria-label={`${open ? "Close details of" : "Details of"} ${program.title}`}
          onClick={onToggle}
        >
          {open ? "Close" : "Details"}
        </Button>
      </div>
      {open && <Exercises exercises={exercises} />}
    </motion.li>
  );
}

const MOST_WEEKS = 14;
const lift: Variants = { rest: { y: 0 }, hover: { y: -3, transition: spring(0.3, 0.35) } };
const light: Variants = {
  rest: { opacity: 0.25 },
  hover: (week: number) => ({ opacity: 1, transition: { duration: 0.3, delay: week * 0.022 } }),
};

export function ProgramCard({ program, exercises, own, open, onToggle, onStart }: ProgramItemProps) {
  const weeks = Math.min(program.weeks, MOST_WEEKS);
  const details = useRef<HTMLButtonElement>(null);
  return (
    <motion.li className={open ? styles.openCard : ""} {...listItemMotion}>
      <motion.div
        className={`${layout.tile} ${styles.card}`}
        variants={open ? {} : lift}
        initial="rest"
        animate="rest"
        whileHover="hover"
      >
        <div className={styles.dots} aria-hidden="true" style={{ gridTemplateColumns: `repeat(${weeks}, 9px)` }}>
          {Array.from({ length: weeks * program.sessionsPerWeek }, (_, index) => (
            <motion.i key={index} variants={light} custom={index % weeks} />
          ))}
        </div>
        <h2>{program.title}</h2>
        <p>{program.description}</p>
        <p className="muted small">
          {program.level}. {count(program.weeks, "week")}, {count(program.sessionsPerWeek, "session")} a week. Gear:{" "}
          {program.equipment.toLowerCase()}.
        </p>
        {open && <Exercises exercises={exercises} />}
        <div className={styles.cardActions}>
          {own ? (
            <Tag highlight>Your program</Tag>
          ) : (
            <Button
              variant="primary"
              aria-label={`Start program: ${program.title}`}
              onClick={() => {
                // The button is about to go, so keyboard focus moves to the one beside it.
                if (onStart()) details.current?.focus({ preventScroll: true });
              }}
            >
              Start program
            </Button>
          )}
          <Button
            ref={details}
            aria-expanded={open}
            aria-label={`${open ? "Close details of" : "Details of"} ${program.title}`}
            onClick={onToggle}
          >
            {open ? "Close" : "Details"}
          </Button>
        </div>
      </motion.div>
    </motion.li>
  );
}
