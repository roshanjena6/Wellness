import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import poses from "./exercise-figures.json";
import { Button } from "./Button";
import styles from "./ExerciseFigure.module.css";

type Pose = readonly number[];
const figures: Readonly<Record<string, readonly Pose[]>> = poses;

export const hasFigure = (exerciseId: string): boolean => exerciseId in figures;

/** Joints in order: head, neck, hip, knee, foot, elbow, hand. A 15th number curves the back. */
function drawPose(from: Pose, to: Pose, progress: number) {
  const at = (index: number) => (from[index] ?? 0) + ((to[index] ?? 0) - (from[index] ?? 0)) * progress;
  const joint = (index: number) => `${at(index * 2)} ${at(index * 2 + 1)}`;
  const back = from.length > 14 ? `Q46 ${at(14)} ${joint(2)}` : `L${joint(2)}`;
  return {
    body: `M${joint(1)}${back}L${joint(3)}L${joint(4)}`,
    arm: `M${joint(1)}L${joint(5)}L${joint(6)}`,
    headX: at(0),
    headY: at(1),
  };
}

type FigureSize = "small" | "medium" | "large";

interface FigureProps {
  exerciseId: string;
  name: string;
  size?: FigureSize;
}

export function ExerciseFigure({ exerciseId, name, size = "small" }: FigureProps) {
  const [from, to] = figures[exerciseId] ?? [];
  if (!from || !to) return null;
  return <MovingFigure from={from} to={to} name={name} size={size} />;
}

/** A still picture part-way through the movement. Decoration only. */
export function ExercisePose({ exerciseId }: { exerciseId: string }) {
  const [from, to] = figures[exerciseId] ?? [];
  if (!from || !to) return null;
  const { body, arm, headX, headY } = drawPose(from, to, 0.55);
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M4 95H96" className={styles.floor} />
      <path d={body} className={styles.body} />
      <path d={arm} className={styles.arm} />
      <circle cx={headX} cy={headY} r="7" className={styles.head} />
    </svg>
  );
}

function MovingFigure({ from, to, name, size }: { from: Pose; to: Pose; name: string; size: FigureSize }) {
  const progress = useMotionValue(0);
  const reduced = useReducedMotion();
  const running = useRef<ReturnType<typeof animate> | null>(null);
  const pose = useTransform(progress, (value) => drawPose(from, to, value));
  const body = useTransform(pose, (value) => value.body);
  const arm = useTransform(pose, (value) => value.arm);
  const headX = useTransform(pose, (value) => value.headX);
  const headY = useTransform(pose, (value) => value.headY);

  useEffect(() => () => running.current?.stop(), []);

  const play = () => {
    running.current?.stop();
    if (reduced) {
      progress.set(progress.get() === 1 ? 0 : 1); // Shows the other position, without movement.
      return;
    }
    progress.set(0);
    running.current = animate(progress, 1, { duration: 1.05, repeat: 3, repeatType: "reverse", ease: "easeInOut" });
  };

  return (
    <div className={`${styles.figure} ${styles[size] ?? ""}`}>
      <svg viewBox="0 0 100 100" role="img" aria-label={`${name} movement`}>
        <path d="M4 95H96" className={styles.floor} />
        <motion.path d={body} className={styles.body} />
        <motion.path d={arm} className={styles.arm} />
        <motion.circle cx={headX} cy={headY} r="7" className={styles.head} />
      </svg>
      <Button variant="text" onClick={play} aria-label={`Play ${name} demonstration`}>
        Play
      </Button>
    </div>
  );
}
