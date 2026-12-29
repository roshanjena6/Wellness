import type { EmployeeProfile } from "./types";
import { isWithin, minutesOf } from "./time";

export function isOnShift(minuteOfDay: number, shift: EmployeeProfile["shift"]): boolean {
  if (!shift.enabled) return false;
  return isWithin(minuteOfDay, minutesOf(shift.start), minutesOf(shift.end));
}

/** "You’re on shift, Jordan" */
export function greetingFor(minuteOfDay: number, shift: EmployeeProfile["shift"], firstName: string): string {
  const hour = minuteOfDay / 60;
  const words = isOnShift(minuteOfDay, shift)
    ? "You’re on shift"
    : hour < 5
      ? "Quiet hours"
      : hour < 12
        ? "Good morning"
        : hour < 17
          ? "Good afternoon"
          : "Good evening";
  return `${words}, ${firstName}`;
}
