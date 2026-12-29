import { describe, expect, it } from "vitest";
import { seed } from "@/test/fixtures";
import { exercisesOf, findPrograms, isFiltered, noFilters, sortPrograms, weekBlocks, type ProgramFilters } from "./programs";

const { programs, exercises } = seed();
const find = (change: Partial<ProgramFilters>, list = programs) =>
  findPrograms(list, exercises, { ...noFilters, ...change }).map((program) => program.id);

describe("finding programs", () => {
  it.each([
    ["everything", {}, ["p1", "p2", "p3", "p4", "p5"]],
    ["name, whatever the capitals and spaces", { search: " UNWIND " }, ["p2"]],
    ["description", { search: "steel caps" }, ["p3"]],
    ["level as text", { search: "intermediate" }, ["p4"]],
    ["gear as text", { search: "no gear" }, ["p2", "p3", "p5"]],
    ["exercise name", { search: "cat-cow" }, ["p2", "p4"]],
    ["level", { level: "Intermediate" }, ["p4"]],
    ["no gear", { gear: "none" }, ["p2", "p3", "p5"]],
    ["gear", { gear: "some" }, ["p1", "p4"]],
    ["up to 3 sessions", { week: "upTo3" }, ["p1", "p4"]],
    ["4 or more sessions", { week: "4orMore" }, ["p2", "p3", "p5"]],
    ["several at once", { search: "row", level: "Beginner", gear: "some" }, ["p1"]],
    ["nothing", { level: "Advanced" }, []],
  ] satisfies [string, Partial<ProgramFilters>, string[]][])("by %s", (_, filters, ids) => {
    expect(find(filters)).toEqual(ids);
  });
  it("leaves out hidden programs", () => {
    const list = programs.map((program) => ({ ...program, published: program.id !== "p1" }));
    expect(find({}, list)).toEqual(["p2", "p3", "p4", "p5"]);
  });
  it("knows when something is filtered", () => {
    expect(isFiltered(noFilters)).toBe(false);
    expect(isFiltered({ ...noFilters, search: "  " })).toBe(false);
    expect(isFiltered({ ...noFilters, week: "upTo3" })).toBe(true);
  });
});

it.each([
  ["recommended", "p3", ["p3", "p1", "p2", "p4", "p5"]],
  ["recommended", null, ["p1", "p2", "p3", "p4", "p5"]],
  ["shortest", "p1", ["p2", "p3", "p1", "p5", "p4"]],
  ["fewest", "p1", ["p1", "p4", "p3", "p5", "p2"]],
  ["name", "p1", ["p4", "p3", "p1", "p2", "p5"]],
] as const)("sorts by %s when their program is %s", (sort, own, ids) => {
  expect(sortPrograms(programs, sort, own).map((program) => program.id)).toEqual(ids);
});

it("skips exercises that no longer exist", () => {
  const [program] = programs;
  if (!program) throw new Error("No programs");
  expect(exercisesOf({ ...program, exerciseIds: ["push", "gone", "squat"] }, exercises).map(({ id }) => id)).toEqual([
    "push",
    "squat",
  ]);
});

it("spreads sessions through the week", () => {
  const drawn = (sessions: number) => weekBlocks(sessions).map(Number).join("");
  expect(drawn(3)).toBe("0010101");
  expect(drawn(5)).toBe("0110111");
  expect(drawn(7)).toBe("1111111");
});
