import { AnimatePresence } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { usePageHeader } from "@/app/shell/pageHeader";
import { useShell } from "@/app/shell/useShell";
import { ButtonLink } from "@/components/Button";
import { AnimatedNumber, ProgressBar } from "@/components/Gauges";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, PageRow, Panel } from "@/components/Panel";
import { useDataStore } from "@/data/stores/dataStore";
import { reportMonthOf } from "@/domain/analytics";
import { mainChallenge, pointsFor, rankingFor, runningPointsChallenges } from "@/domain/challenges";
import { greetingFor } from "@/domain/greeting";
import { foodOn, formatEnergy } from "@/domain/nutrition";
import { exercisesOf } from "@/domain/programs";
import { suggestedPrograms } from "@/domain/progress";
import { formatClock, formatMinutes, formatShortDay, toLocalTime, weekdayOf } from "@/domain/time";
import type { EmployeeProfile, Id, WellnessDay } from "@/domain/types";
import { newestFirst, sessionsInLastWeek } from "@/domain/workouts";
import { InstallCard } from "../install/InstallCard";
import { ProgramCard } from "../train/ProgramItems";
import { startProgram } from "../train/service";
import { EnergyPanel } from "./EnergyPanel";
import { ProgressPanels } from "./ProgressPanels";
import styles from "./today.module.css";

export interface TodayProps {
  profile: EmployeeProfile;
  today: WellnessDay;
}

export function TodayPage() {
  const { local, profile, wellnessDay } = useShell();
  const start = profile ? formatClock(profile.dayStart) : "";
  usePageHeader(
    profile ? greetingFor(local.minuteOfDay, profile.shift, profile.name) : "Today",
    wellnessDay
      ? `Your day began at ${start} on ${weekdayOf(wellnessDay)}. Everything until ${start} next counts towards it.`
      : "",
  );
  // Starts afresh when the profile changes.
  return profile && wellnessDay ? <Panels key={profile.id} profile={profile} today={wellnessDay} /> : null;
}

function Panels({ profile, today }: TodayProps) {
  const programHeading = useRef<HTMLHeadingElement>(null);
  const { widgets } = profile;
  return (
    <PageGrid>
      <EnergyPanel profile={profile} today={today} />
      <ProgramPanel profile={profile} today={today} headingRef={programHeading} />
      <InstallCard place="today" canExport />
      <LoggedPanel profile={profile} today={today} />
      {widgets.challenge && <ChallengePanel profile={profile} today={today} />}
      <ProgressPanels profile={profile} today={today} />
      {widgets.recommend && (
        <Suggestions
          programId={profile.programId}
          onStarted={() => {
            programHeading.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </PageGrid>
  );
}

function ProgramPanel({
  profile,
  today,
  headingRef,
}: TodayProps & { headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  const program = useDataStore((state) => state.data.programs.find((item) => item.id === profile.programId));
  const sessions = sessionsInLastWeek(profile.workoutLog, today);
  return (
    <Panel span={5} dark className={styles.stack}>
      <h2 ref={headingRef} tabIndex={-1} className={layout.landing}>
        {program ? program.title : "No program yet"}
      </h2>
      {program ? (
        <>
          <p className={styles.number}>
            <span className="figure">
              <AnimatedNumber value={sessions} memoryKey={`${profile.id} sessions`} />
            </span>
          </p>
          <p className="muted">
            {sessions === 1 ? "session" : "sessions"} in the last seven days. Goal: {program.sessionsPerWeek}.
            {profile.programPaused && " Paused."}
          </p>
          <ProgressBar
            value={sessions}
            max={program.sessionsPerWeek}
            label={null}
            memoryKey={`${profile.id} session goal`}
          />
        </>
      ) : (
        <p className="muted">Pick one that fits around your roster.</p>
      )}
      <div className={styles.push}>
        <ButtonLink to="/train/program" variant="accent">
          {program ? "Open workout" : "Choose a program"}
        </ButtonLink>
      </div>
    </Panel>
  );
}

const MOST_FOODS = 4;

function LoggedPanel({ profile, today }: TodayProps) {
  const foods = newestFirst(foodOn(profile.foodLog, today)).slice(0, MOST_FOODS);
  return (
    <Panel span={profile.widgets.challenge ? 7 : 12}>
      <h2>Logged so far</h2>
      {foods.length === 0 && <p>Nothing yet. Your first meal of the day will show here.</p>}
      <ItemList>
        {foods.map((entry) => (
          <Item key={entry.id} action={<span>{formatEnergy(entry.calories * entry.servings, profile.energyUnit)}</span>}>
            <strong>{entry.name}</strong>
            <span className="muted small">
              {entry.meal}, {formatMinutes(toLocalTime(entry.loggedAt, profile.timeZone).minuteOfDay)}
            </span>
          </Item>
        ))}
      </ItemList>
    </Panel>
  );
}

function ChallengePanel({ profile, today }: TodayProps) {
  const data = useDataStore((state) => state.data);
  const { company, local } = useShell();
  const joined = mainChallenge(data, profile, company.id, today);
  const [running] = runningPointsChallenges(data, company.id, today);
  if (!joined)
    return (
      <Panel span={5}>
        <h2>{running?.title ?? "Challenges"}</h2>
        <p>{running ? "You haven’t joined yet." : "No challenges are running."}</p>
      </Panel>
    );
  const viewer = { profileId: profile.id, companyId: company.id };
  const { place, total } = rankingFor(data, joined, viewer, reportMonthOf(local));
  return (
    <Panel span={5} className={styles.stack}>
      <h2>{joined.title}</h2>
      <p className={styles.number}>
        <span className="figure">
          <AnimatedNumber value={pointsFor(profile, joined)} memoryKey={`${profile.id} points`} />
        </span>
      </p>
      <p className="muted">
        points{place !== null && `, and place ${place} of ${total}`}. Ends {formatShortDay(joined.endDay)}.
      </p>
    </Panel>
  );
}

function Suggestions({ programId, onStarted }: { programId: Id | null; onStarted: () => void }) {
  const programs = useDataStore((state) => state.data.programs);
  const exercises = useDataStore((state) => state.data.exercises);
  const [open, setOpen] = useState<Id | null>(null);
  const started = useRef(false);
  // The card goes once its program starts, so keyboard focus moves to the program panel.
  useEffect(() => {
    if (started.current) onStarted();
    started.current = false;
  }, [programId, onStarted]);
  const suggested = suggestedPrograms(programs, programId);
  if (!suggested.length) return null;
  return (
    <PageRow>
      <ul className={layout.tiles} aria-label="Suggested programs">
        <AnimatePresence initial={false}>
          {suggested.map((program) => (
            <ProgramCard
              key={program.id}
              program={program}
              exercises={exercisesOf(program, exercises)}
              own={false}
              open={program.id === open}
              onToggle={() => {
                setOpen(program.id === open ? null : program.id);
              }}
              onStart={() => {
                const result = startProgram(program.id);
                started.current = result.ok;
                if (result.ok) showSuccess("Program started");
                else showError(result);
                return result.ok;
              }}
            />
          ))}
        </AnimatePresence>
      </ul>
    </PageRow>
  );
}
