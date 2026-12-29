import type { Exercise, Id, Level, Program } from "./types";

export const PROGRAMS_PER_PAGE = 8;

export interface ProgramFilters {
  search: string;
  level: "" | Level;
  gear: "" | "none" | "some";
  week: "" | "upTo3" | "4orMore";
}
export type ProgramSort = "recommended" | "shortest" | "fewest" | "name";
export const noFilters: ProgramFilters = { search: "", level: "", gear: "", week: "" };

export const isFiltered = ({ search, level, gear, week }: ProgramFilters): boolean =>
  Boolean(search.trim() || level || gear || week);

/** The program's exercises that still exist, in order. */
export const exercisesOf = (program: Program, exercises: readonly Exercise[]): Exercise[] =>
  program.exerciseIds.flatMap((id) => exercises.find((exercise) => exercise.id === id) ?? []);

/** "None" is stored, and "No gear" is shown. */
export const gearName = (equipment: string): string => (equipment === "None" ? "No gear" : equipment);

export function findPrograms(
  programs: readonly Program[],
  exercises: readonly Exercise[],
  { search, level, gear, week }: ProgramFilters,
): Program[] {
  const wanted = search.trim().toLowerCase();
  const matches = (program: Program) =>
    [
      program.title,
      program.description,
      program.level,
      gearName(program.equipment),
      ...exercisesOf(program, exercises).map((exercise) => exercise.name),
    ].some((text) => text.toLowerCase().includes(wanted));
  return programs.filter(
    (program) =>
      program.published &&
      (!level || program.level === level) &&
      (!gear || (program.equipment === "None") === (gear === "none")) &&
      (!week || program.sessionsPerWeek <= 3 === (week === "upTo3")) &&
      matches(program),
  );
}

/** "Recommended" puts the person's own program first. Equal programs keep their order. */
export function sortPrograms(programs: readonly Program[], sort: ProgramSort, ownId: Id | null): Program[] {
  const compare: Record<ProgramSort, (a: Program, b: Program) => number> = {
    recommended: (a, b) => Number(b.id === ownId) - Number(a.id === ownId),
    shortest: (a, b) => a.weeks - b.weeks,
    fewest: (a, b) => a.sessionsPerWeek - b.sessionsPerWeek,
    name: (a, b) => a.title.localeCompare(b.title),
  };
  return [...programs].sort(compare[sort]);
}

/** Seven blocks with the sessions spread evenly through the week. */
export const weekBlocks = (sessions: number): boolean[] =>
  Array.from({ length: 7 }, (_, day) => Math.floor(((day + 1) * sessions) / 7) > Math.floor((day * sessions) / 7));
