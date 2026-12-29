import { AnimatePresence } from "motion/react";
import { useRef, useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { Field, Select } from "@/components/Field";
import { FilterChips } from "@/components/FilterChips";
import { Icon } from "@/components/Icon";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, PageRow, Panel } from "@/components/Panel";
import { Pager } from "@/components/Pager";
import { SegmentedButtons } from "@/components/Tabs";
import { useDataStore } from "@/data/stores/dataStore";
import { clampPage } from "@/domain/paging";
import {
  exercisesOf,
  findPrograms,
  isFiltered,
  noFilters,
  PROGRAMS_PER_PAGE,
  sortPrograms,
  type ProgramFilters,
  type ProgramSort,
} from "@/domain/programs";
import type { Id } from "@/domain/types";
import { ProgramCard, ProgramRow } from "./ProgramItems";
import styles from "./programs.module.css";
import { startProgram } from "./service";
import { usePreference } from "./usePreference";

const sorts: readonly { value: ProgramSort; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "shortest", label: "Shortest first" },
  { value: "fewest", label: "Fewest sessions" },
  { value: "name", label: "A to Z" },
];

export function ProgramsPage() {
  const { profile } = useShell();
  const programs = useDataStore((state) => state.data.programs);
  const exercises = useDataStore((state) => state.data.exercises);
  const [view, setView] = usePreference("programView");
  const [filters, setFilters] = useState(noFilters);
  const [sort, setSort] = useState<ProgramSort>("recommended");
  const [wantedPage, setPage] = useState(0);
  const [open, setOpen] = useState<Id | null>(null);
  const search = useRef<HTMLInputElement>(null);
  if (!profile) return null;

  const change = (next: Partial<ProgramFilters>) => {
    setFilters({ ...filters, ...next });
    setPage(0);
  };
  const clear = () => {
    change(noFilters);
    setOpen(null);
    search.current?.focus();
  };
  const found = findPrograms(programs, exercises, filters);
  const filtered = isFiltered(filters);
  const page = clampPage(wantedPage, found.length, PROGRAMS_PER_PAGE);
  const start = page * PROGRAMS_PER_PAGE;
  const items = sortPrograms(found, sort, profile.programId)
    .slice(start, start + PROGRAMS_PER_PAGE)
    .map((program) => ({
      program,
      exercises: exercisesOf(program, exercises),
      own: program.id === profile.programId,
      open: program.id === open,
      onToggle: () => {
        setOpen(program.id === open ? null : program.id);
      },
      onStart: () => {
        const result = startProgram(program.id);
        if (result.ok) showSuccess("Program started");
        else showError(result);
        return result.ok;
      },
    }));

  return (
    <PageGrid>
      <Panel className={styles.finder}>
        <div className={styles.searchRow}>
          <div className={styles.search}>
            <Icon name="find" />
            <Field
              ref={search}
              label="Search programs"
              hideLabel
              placeholder="Search by name, goal or gear"
              autoComplete="off"
              value={filters.search}
              onChange={({ target }) => {
                change({ search: target.value });
              }}
            />
          </div>
          <div className={styles.sort}>
            <Select
              label="Sort by"
              hideLabel
              options={sorts}
              value={sort}
              onChange={({ target }) => {
                setSort(sorts.find((item) => item.value === target.value)?.value ?? "recommended");
                setPage(0);
              }}
            />
          </div>
          <div className={styles.view}>
            <SegmentedButtons
              label="View"
              value={view}
              options={[
                { value: "list", label: "List view", icon: "list" },
                { value: "cards", label: "Cards view", icon: "grid" },
              ]}
              onChange={(next) => {
                setView(next);
                setOpen(null);
              }}
            />
          </div>
        </div>
        <div className={styles.filters}>
          <FilterChips
            label="Level"
            value={filters.level}
            options={[
              { value: "", label: "Any level" },
              { value: "Beginner", label: "Beginner" },
              { value: "Intermediate", label: "Intermediate" },
              { value: "Advanced", label: "Advanced" },
            ]}
            onChange={(level) => {
              change({ level });
            }}
          />
          <FilterChips
            label="Gear"
            value={filters.gear}
            options={[
              { value: "", label: "Any gear" },
              { value: "none", label: "No gear" },
              { value: "some", label: "Dumbbells" },
            ]}
            onChange={(gear) => {
              change({ gear });
            }}
          />
          <FilterChips
            label="Sessions a week"
            value={filters.week}
            options={[
              { value: "", label: "Any week" },
              { value: "upTo3", label: "Up to 3 sessions" },
              { value: "4orMore", label: "4 or more" },
            ]}
            onChange={(week) => {
              change({ week });
            }}
          />
        </div>
      </Panel>
      <PageRow>
        <div className={styles.count}>
          <span aria-live="polite">
            <strong>{found.length}</strong> {found.length === 1 ? "program" : "programs"}
            {filtered && ` of ${programs.filter((program) => program.published).length}`}
          </span>
          {filtered && (
            <Button variant="text" onClick={clear}>
              Clear search and filters
            </Button>
          )}
        </div>
        {!found.length ? (
          <div className={styles.none}>
            <h2>No programs match</h2>
            <p>Try fewer filters, or search for something broader like “back” or “dumbbells”.</p>
            <Button variant="primary" onClick={clear}>
              Clear search and filters
            </Button>
          </div>
        ) : (
          <ul key={`${view} ${page}`} className={view === "list" ? styles.list : styles.cards} aria-label="Programs">
            <AnimatePresence initial={false}>
              {items.map((item) =>
                view === "list" ? (
                  <ProgramRow key={item.program.id} {...item} />
                ) : (
                  <ProgramCard key={item.program.id} {...item} />
                ),
              )}
            </AnimatePresence>
          </ul>
        )}
        <div className={styles.pager}>
          <Pager page={page} size={PROGRAMS_PER_PAGE} total={found.length} noun="programs" onChange={setPage} />
        </div>
      </PageRow>
    </PageGrid>
  );
}
