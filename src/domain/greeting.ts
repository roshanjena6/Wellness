import type { EmployeeProfile } from "./types";
import { minutesOf } from "./time";

export function isOnShift(minuteOfDay: number, shift: EmployeeProfile["shift"]): boolean {
  if (!shift.enabled) return false;
  const start = minutesOf(shift.start);
  const end = minutesOf(shift.end);
  return start < end ? minuteOfDay >= start && minuteOfDay < end : minuteOfDay >= start || minuteOfDay < end;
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
