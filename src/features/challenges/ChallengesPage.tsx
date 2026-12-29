import { motion } from "motion/react";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { AnimatedNumber, ProgressBar } from "@/components/Gauges";
import { InfoNote } from "@/components/InfoNote";
import { Medal } from "@/components/Medal";
import { showError, showSuccess } from "@/components/messages/store";
import { springs } from "@/components/motion/presets";
import { PageGrid, Panel, type Span } from "@/components/Panel";
import { Switch } from "@/components/Switch";
import { Tag } from "@/components/Tags";
import { VisuallyHidden } from "@/components/VisuallyHidden";
import { useDataStore } from "@/data/stores/dataStore";
import { reportMonthOf } from "@/domain/analytics";
import {
  challengeState,
  challengeStateText,
  countedDays,
  isOpenTo,
  rankingFor,
  type RankingRow,
} from "@/domain/challenges";
import { formatDate, formatShortDay, toLocalTime } from "@/domain/time";
import type { Challenge, EmployeeProfile, WellnessDay } from "@/domain/types";
import styles from "./challenges.module.css";
import { placePanels } from "./panelOrder";
import { joinChallenge, leaveChallenge, showOnLeaderboards } from "./service";

export function ChallengesPage() {
  const { profile, wellnessDay, company } = useShell();
  const challenges = useDataStore((state) => state.data.challenges);
  if (!profile || !wellnessDay) return null;
  const placed = placePanels(challenges.filter((challenge) => isOpenTo(challenge, company.id)));
  return (
    <PageGrid>
      {placed.length === 0 && (
        <Panel>
          <h2>No challenges yet</h2>
          <p>When one is published, you can join it here.</p>
        </Panel>
      )}
      {placed.map(({ challenge, span }) => {
        const Shown = challenge.type === "goal" ? GoalPanel : RankingPanel;
        return <Shown key={challenge.id} challenge={challenge} span={span} profile={profile} today={wellnessDay} />;
      })}
      <BadgesPanel profile={profile} />
    </PageGrid>
  );
}

interface ChallengeProps {
  challenge: Challenge;
  span: Span;
  profile: EmployeeProfile;
  today: WellnessDay;
}

/** What it is, who it's for and when. */
function useAbout(challenge: Challenge, today: WellnessDay): string {
  const { company } = useShell();
  const who = challenge.scope === "all" ? "Everyone on WorkWell" : company.name;
  const dates = `${formatShortDay(challenge.startDay)} to ${formatShortDay(challenge.endDay)}`;
  const state = challengeState(challenge, today) === "running" ? "" : ` ${challengeStateText(challenge, today)}.`;
  return `${challenge.description} ${who}, ${dates}.${state}`;
}

function JoinButton({ challenge, profile, today }: Omit<ChallengeProps, "span">) {
  if (challengeState(challenge, today) === "ended") return <Tag>Ended</Tag>;
  const joined = profile.joinedChallengeIds.includes(challenge.id);
  const dark = challenge.type === "goal";
  return (
    <Button
      variant={joined ? (dark ? "default" : "text") : dark ? "accent" : "primary"}
      aria-label={`${joined ? "Leave" : "Join challenge:"} ${challenge.title}`}
      onClick={() => {
        const result = joined ? leaveChallenge(challenge.id) : joinChallenge(challenge.id);
        if (result.ok) showSuccess(joined ? "You’ve left the challenge" : "You’ve joined the challenge");
        else showError(result);
      }}
    >
      {joined ? "Leave" : "Join challenge"}
    </Button>
  );
}

function RankingPanel({ challenge, span, profile, today }: ChallengeProps) {
  const data = useDataStore((state) => state.data);
  const { company, local } = useShell();
  const viewer = { profileId: profile.id, companyId: company.id };
  const { rows, hasSamples } = rankingFor(data, challenge, viewer, reportMonthOf(local));
  const about = useAbout(challenge, today);
  return (
    <Panel span={span}>
      <div className={styles.top}>
        <h2>
          {challenge.title} {hasSamples && <InfoNote note="sample" />}
        </h2>
        <JoinButton challenge={challenge} profile={profile} today={today} />
      </div>
      <p className="muted">{about}</p>
      {rows.length ? (
        <Race rows={rows} challenge={challenge} memoryKey={`${profile.id} ${challenge.id}`} />
      ) : (
        <p>No one has joined yet. Be the first.</p>
      )}
      {challenge.type === "points" && profile.joinedChallengeIds.includes(challenge.id) && (
        <Switch
          checked={profile.showOnLeaderboards}
          onChange={({ target }) => {
            const result = showOnLeaderboards(target.checked);
            if (!result.ok) showError(result);
          }}
        >
          Show me on leaderboards
        </Switch>
      )}
    </Panel>
  );
}

const yours = { points: "(you)", team: "(your department)", company: "(your company)", goal: "" } as const;

function Race({ rows, challenge, memoryKey }: { rows: readonly RankingRow[]; challenge: Challenge; memoryKey: string }) {
  const most = Math.max(...rows.map((row) => row.points));
  const seen = new Map<string, number>();
  return (
    <ol className={styles.race} aria-label={`${challenge.title} ranking`}>
      {rows.map(({ name, points, isYours }, index) => {
        // Two people can have the same name, such as "New member".
        const nth = seen.get(name) ?? 0;
        seen.set(name, nth + 1);
        const key = isYours ? "yours" : `${name} ${nth}`;
        return (
          <motion.li key={key} layout="position" transition={springs.reorder} className={isYours ? styles.yours : ""}>
            <span>{index + 1}</span>
            <span className={styles.name}>
              {name}
              {isYours && challenge.type === "points" && ` ${yours.points}`}
              {isYours && challenge.type !== "points" && <VisuallyHidden> {yours[challenge.type]}</VisuallyHidden>}
            </span>
            <ProgressBar value={points} max={most} label={null} memoryKey={`${memoryKey} ${key}`} />
            <span className={styles.points}>
              {points}
              <VisuallyHidden> points</VisuallyHidden>
            </span>
          </motion.li>
        );
      })}
    </ol>
  );
}

/** Private: only the person themselves sees this. */
function GoalPanel({ challenge, span, profile, today }: ChallengeProps) {
  const about = useAbout(challenge, today);
  const goal = challenge.goalDays ?? 1;
  const joined = profile.joinedChallengeIds.includes(challenge.id);
  const done = joined ? Math.min(goal, countedDays(profile, challenge)) : 0;
  const key = `${profile.id} goal ${challenge.id}`;
  return (
    <Panel span={span} dark className={styles.goal}>
      <div className={styles.top}>
        <h2>{challenge.title}</h2>
        <JoinButton challenge={challenge} profile={profile} today={today} />
      </div>
      <p className="muted">{about} Only you can see your progress.</p>
      <div className={styles.push}>
        <span className="figure">
          <AnimatedNumber value={done} memoryKey={key} />
        </span>
        <p className="muted">of {goal} days</p>
        <ProgressBar value={done} max={goal} label={null} memoryKey={`${key} bar`} />
      </div>
    </Panel>
  );
}

function BadgesPanel({ profile }: Pick<ChallengeProps, "profile">) {
  const badges = useDataStore((state) => state.data.badges).filter((badge) => badge.visible);
  return (
    <Panel>
      <h2>Badges</h2>
      {badges.length === 0 && <p>There are no badges to earn yet.</p>}
      <ul className={styles.badges}>
        {badges.map(({ id, name, description, icon }) => {
          const at = profile.badges[id];
          return (
            <li key={id}>
              <Medal icon={icon} earned={at !== undefined} />
              <h3>{name}</h3>
              <p className="muted">{at ? `Earned ${formatDate(toLocalTime(at, profile.timeZone))}` : description}</p>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
