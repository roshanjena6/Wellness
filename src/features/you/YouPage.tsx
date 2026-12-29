import { useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button, ButtonLink } from "@/components/Button";
import { Field, FieldRow, Select } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import { clearErrors, showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { Switch } from "@/components/Switch";
import { SegmentedButtons } from "@/components/Tabs";
import layout from "@/components/layout.module.css";
import { useForm } from "@/components/useForm";
import { bodyLimits } from "@/domain/nutrition";
import type { Result } from "@/domain/result";
import { isClockTime } from "@/domain/time";
import type { EmployeeProfile, Gender, Person, TimeZoneName } from "@/domain/types";
import { DayStrip } from "./DayStrip";
import {
  choosePreset,
  presetNames,
  presetTimes,
  saveDay,
  saveOwnDetails,
  setPreference,
  setQuietHours,
  setShiftEnabled,
  setWidget,
  type DayTimes,
} from "./service";
import styles from "./you.module.css";

const zones: readonly TimeZoneName[] = ["Adelaide", "Brisbane", "Darwin", "Hobart", "Melbourne", "Perth", "Sydney"];
const preferences = [
  ["workout", "Workout reminders"],
  ["challenge", "Challenge updates"],
  ["badge", "New badges"],
  ["community", "Community replies"],
  ["news", "Announcements"],
  ["email", "Also send by email"],
] as const;
const widgets = [
  ["challenge", "Show challenge"],
  ["badges", "Show recent badges"],
  ["recommend", "Show program suggestions"],
] as const;

const genders: readonly { value: Gender; label: string }[] = [
  { value: "", label: "Not answered" },
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "non-binary", label: "Non-binary" },
  { value: "another", label: "Another gender" },
  { value: "not-said", label: "Prefer not to say" },
];

/** A switch shows its own change, so only a refusal needs a message. */
const showRefusal = (result: Result) => {
  if (result.ok) clearErrors();
  else showError(result);
};

export function YouPage() {
  const { person, profile } = useShell();
  if (!person || !profile) return null;
  return (
    <PageGrid>
      <DetailsPanel person={person} profile={profile} />
      <ShiftPanel profile={profile} />
      <NotificationsPanel profile={profile} />
      <Panel>
        <h2>Today page</h2>
        {widgets.map(([key, label]) => (
          <Switch
            key={key}
            checked={profile.widgets[key]}
            onChange={({ target }) => {
              showRefusal(setWidget(key, target.checked));
            }}
          >
            {label}
          </Switch>
        ))}
      </Panel>
    </PageGrid>
  );
}

function DetailsPanel({ person, profile }: { person: Person; profile: EmployeeProfile }) {
  const { form, field } = useForm({
    save: (valueOf) =>
      saveOwnDetails({
        firstName: valueOf("firstName"),
        lastName: valueOf("lastName"),
        name: valueOf("name"),
        gender: genders.find(({ value }) => value === valueOf("gender"))?.value ?? "",
        age: Number(valueOf("age")),
        heightCm: Number(valueOf("heightCm")),
        weightKg: Number(valueOf("weightKg")),
      }),
    onSaved() {
      showSuccess("Your details are saved");
    },
  });
  const numberField = (key: "age" | "heightCm" | "weightKg", label: string) => {
    const [min, max] = bodyLimits[key];
    return (
      <Field
        label={label}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step="any"
        defaultValue={profile.calculator[key]}
        {...field(key)}
      />
    );
  };
  const work = [
    `Work email: ${person.email}.`,
    person.department && `Department: ${person.department}.`,
    person.team && `Team: ${person.team}.`,
  ].filter(Boolean);
  return (
    <Panel>
      <h2>Your details</h2>
      <p className="muted">
        Your company can see your first and last name. Only you can see your gender, age, height and weight.
      </p>
      <form {...form}>
        <FieldRow>
          <Field label="First name" maxLength={60} autoComplete="given-name" defaultValue={person.firstName} {...field("firstName")} />
          <Field label="Last name" maxLength={60} autoComplete="family-name" defaultValue={person.lastName} {...field("lastName")} />
          <Field label="Preferred name" maxLength={40} autoComplete="nickname" defaultValue={profile.name} {...field("name")} />
          <Select label="Gender" options={genders} defaultValue={profile.gender} {...field("gender")} />
          {numberField("age", "Age")}
          {numberField("heightCm", "Height (cm)")}
          {numberField("weightKg", "Weight (kg)")}
        </FieldRow>
        <p className="muted">
          Your greeting uses your preferred name. Targets uses your age, height and weight. A target you’ve already saved
          stays the same until you save a new one.
        </p>
        <div className={layout.row}>
          <Button type="submit" variant="primary">
            Save my details
          </Button>
          <ButtonLink to="/eat/targets">Open Targets</ButtonLink>
        </div>
      </form>
      <p className={`muted ${styles.work}`}>{work.join(" ")} Your company admin can change these.</p>
    </Panel>
  );
}

function ShiftPanel({ profile }: { profile: EmployeeProfile }) {
  const { wellnessDay, local } = useShell();
  const { shift, sleep, dayStart, timeZone } = profile;
  const [times, setTimes] = useState<DayTimes>({
    start: shift.start,
    end: shift.end,
    sleepFrom: sleep.from,
    sleepUntil: sleep.until,
    dayStart,
  });
  const [zone, setZone] = useState(timeZone);
  const { form, field } = useForm({
    // Hidden shift times can't be put right, so they stay as they were saved.
    save: () => saveDay(shift.enabled ? times : { ...times, start: shift.start, end: shift.end }, zone),
    onSaved() {
      showSuccess("Your day is saved");
    },
  });
  const timeField = (key: keyof DayTimes, label: string) => (
    <Field
      label={label}
      type="time"
      value={times[key]}
      onChange={({ target }) => {
        setTimes({ ...times, [key]: target.value });
      }}
      {...field(key)}
    />
  );
  return (
    <Panel>
      <h2>Your shift</h2>
      <Switch
        checked={shift.enabled}
        onChange={({ target }) => {
          showRefusal(setShiftEnabled(target.checked));
        }}
      >
        Use my shift times to plan my day
      </Switch>
      {shift.enabled && (
        <div className={styles.presets}>
          <SegmentedButtons
            label="Shift"
            look="tabs"
            options={presetNames.map((name) => ({ value: name, label: name }))}
            value={shift.preset}
            onChange={(preset) => {
              const result = choosePreset(preset);
              if (!result.ok) {
                showError(result);
                return;
              }
              setTimes(presetTimes(preset));
              showSuccess(`${preset} shift times set`);
            }}
          />
        </div>
      )}
      <form {...form}>
        <FieldRow>
          {shift.enabled && timeField("start", "Shift starts")}
          {shift.enabled && timeField("end", "Shift ends")}
          {timeField("sleepFrom", "Sleep from")}
          {timeField("sleepUntil", "Sleep until")}
          {timeField("dayStart", "My day starts at")}
          <Select
            label="Time zone"
            value={zone}
            options={zones.map((value) => ({ value, label: value }))}
            onChange={({ target }) => {
              const chosen = zones.find((item) => item === target.value);
              if (chosen) setZone(chosen);
            }}
          />
        </FieldRow>
        <p className="muted">A new start time applies to new entries. Past entries stay on the day they were logged.</p>
        <Button type="submit" variant="primary">
          Save my day
        </Button>
      </form>
      {wellnessDay && <DayStrip profile={profile} today={wellnessDay} now={local.minuteOfDay} />}
    </Panel>
  );
}

function NotificationsPanel({ profile }: { profile: EmployeeProfile }) {
  const [quiet, setQuiet] = useState(profile.quietHours);
  // Saves as soon as both times are complete. A half-typed time is never replaced.
  const quietField = (key: keyof typeof quiet, label: string) => (
    <Field
      label={label}
      type="time"
      value={quiet[key]}
      error={isClockTime(quiet[key]) ? undefined : "Enter a time"}
      onChange={({ target }) => {
        const next = { ...quiet, [key]: target.value };
        setQuiet(next);
        if (isClockTime(next.from) && isClockTime(next.until)) showRefusal(setQuietHours(next));
      }}
    />
  );
  return (
    <Panel>
      <h2>
        Notifications <InfoNote note="push" />
      </h2>
      {preferences.map(([key, label]) => (
        <Switch
          key={key}
          checked={profile.preferences[key]}
          onChange={({ target }) => {
            showRefusal(setPreference(key, target.checked));
          }}
        >
          {label}
        </Switch>
      ))}
      <Switch checked disabled>
        Security alerts (always on)
      </Switch>
      <div className={styles.quiet}>
        <FieldRow>
          {quietField("from", "Quiet from")}
          {quietField("until", "Quiet until")}
        </FieldRow>
      </div>
    </Panel>
  );
}
