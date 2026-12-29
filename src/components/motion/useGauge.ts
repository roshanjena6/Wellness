import { animate, useInView, useMotionValue, useReducedMotion, type MotionValue, type Transition } from "motion/react";
import { useEffect, useRef, type RefObject } from "react";

/** The last value shown for each key, so numbers and bars continue from where they were. */
const lastValues = new Map<string, number>();
export const forgetLastValues = () => {
  lastValues.clear();
};

/**
 * A motion value that moves from the last value shown under `memoryKey` to `target`,
 * once the element is on screen. With reduced motion it goes straight there.
 */
export function useGauge<T extends Element>(
  target: number,
  memoryKey: string,
  transition: Transition,
): { ref: RefObject<T | null>; value: MotionValue<number> } {
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();
  const inView = useInView(ref, { once: true });
  const value = useMotionValue(reduced ? target : (lastValues.get(memoryKey) ?? 0));

  useEffect(() => {
    if (reduced) {
      value.jump(target);
      lastValues.set(memoryKey, target);
      return;
    }
    if (!inView) return;
    lastValues.set(memoryKey, target);
    const controls = animate(value, target, transition);
    return () => {
      controls.stop();
    };
    // Presets are constants, so a new transition object must not restart the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, memoryKey, inView, reduced, value]);

  return { ref, value };
}
