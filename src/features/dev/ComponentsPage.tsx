import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { usePageHeader } from "@/app/shell/pageHeader";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { AreaChartCard, BarChartCard, CompareBarsCard, DonutCard, KpiCard, KpiGrid, LineChartCard } from "@/components/charts";
import { percent, type ChartState } from "@/components/charts/types";
import { celebrate } from "@/components/celebration/store";
import { ColourField } from "@/components/ColourField";
import { CompanyLogo } from "@/components/CompanyLogo";
import { Dropdown } from "@/components/Dropdown";
import { ExerciseFigure } from "@/components/ExerciseFigure";
import { Field, FieldRow, Select, TextArea } from "@/components/Field";
import { AnimatedNumber, ProgressBar, ProgressRing } from "@/components/Gauges";
import { Icon, type IconName } from "@/components/Icon";
import icons from "@/components/icons.json";
import { FilterChips } from "@/components/FilterChips";
import { InfoNote } from "@/components/InfoNote";
import { Medal } from "@/components/Medal";
import { showError, showSuccess } from "@/components/messages/store";
import { listItemMotion } from "@/components/motion/presets";
import { Pager } from "@/components/Pager";
import { PageGrid, PageRow, Panel } from "@/components/Panel";
import { RecipePicture } from "@/components/RecipePicture";
import { Switch } from "@/components/Switch";
import { SegmentedButtons } from "@/components/Tabs";
import { StatusTag, Tag } from "@/components/Tags";
import type { CompanyLogo as Logo } from "@/domain/types";
import seed from "@/data/seed/seed-data.json";
import styles from "./ComponentsPage.module.css";

const svgLogo = (width: number, height: number): Logo => ({
  aspectRatio: width / height,
  dataUrl: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" rx="12" fill="seagreen"/></svg>`,
  )}`,
});
const brokenLogo: Logo = { aspectRatio: 1, dataUrl: "data:image/png;base64,broken" };

const chartData = [
  { value: "ok", label: "Loads normally", icon: "reports" },
  { value: "loading", label: "Still loading", description: "Shows chart loading states", icon: "reports" },
  { value: "empty", label: "No data yet", description: "Shows empty states", icon: "reports" },
  { value: "error", label: "Request fails", description: "Shows error states", icon: "reports" },
] as const;

/** Development only: every shared component in every state. */
export function ComponentsPage() {
  usePageHeader("Components", "Every shared part, in every state.");
  return (
    <PageGrid>
      <Buttons />
      <DarkPanel />
      <Fields />
      <Choices />
      <Colours />
      <Logos />
      <MessagesPanel />
      <Pagers />
      <Gauges />
      <Lists />
      <Panel span={6}>
        <h2>Status, tags and avatars</h2>
        <div className={styles.row}>
          <StatusTag status="Active" />
          <StatusTag status="Invited" />
          <StatusTag status="Deactivated" />
          <StatusTag status="Suspended" />
        </div>
        <div className={styles.row}>
          <Tag>Beginner</Tag>
          <Tag highlight>Your program</Tag>
          {["Demo", "Lin", "Tess", "Jordan"].map((name) => (
            <Avatar key={name} name={name} />
          ))}
        </div>
      </Panel>
      <Panel span={6}>
        <h2>Medals</h2>
        <div className={styles.row}>
          {([0, 1, 2, 3, 4] as const).map((icon) => (
            <Medal key={icon} icon={icon} earned={icon % 2 === 0} />
          ))}
          <Button
            onClick={() => {
              celebrate({ name: "First workout", icon: 0 });
            }}
          >
            Badge earned
          </Button>
        </div>
      </Panel>
      <Charts />
      <Panel>
        <h2>Exercise figures</h2>
        <div className={styles.row}>
          <ExerciseFigure exerciseId="squat" name="Goblet squat, large" size="large" />
          {seed.exercises.map((exercise) => (
            <ExerciseFigure key={exercise.id} exerciseId={exercise.id} name={exercise.name} />
          ))}
        </div>
      </Panel>
      <Panel>
        <h2>Recipe pictures</h2>
        <div className={styles.pictures}>
          {seed.recipes.map((recipe) => (
            <div key={recipe.id}>
              <RecipePicture recipeId={recipe.id} title={recipe.title} />
            </div>
          ))}
        </div>
      </Panel>
      <Panel>
        <h2>Icons</h2>
        <ul className={styles.icons}>
          {(Object.keys(icons) as IconName[]).map((name) => (
            <li key={name}>
              <Icon name={name} /> {name}
            </li>
          ))}
        </ul>
      </Panel>
    </PageGrid>
  );
}

const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Charts() {
  const [state, setState] = useState<ChartState>("ok");
  const [changed, setChanged] = useState(false);
  const shared = {
    description: "Example figures.",
    state,
    onRetry: () => {
      setState("ok");
    },
  };
  const byMonth = { ...shared, xName: "Month", yName: "People", labels: months };
  const last = changed ? 118 : 96;
  const main = { name: "This period", colour: "chart-2", values: [60, 72, null, 81, 90, last] } as const;
  const before = { name: "Period before", colour: "chart-muted", values: [40, 45, 52, 50, 61, 66], dashed: true } as const;
  return (
    <>
      <PageRow className={styles.row}>
        <SegmentedButtons
          label="Chart state"
          value={state}
          options={[
            { value: "ok", label: "Loaded" },
            { value: "loading", label: "Loading" },
            { value: "empty", label: "Empty" },
            { value: "error", label: "Error" },
          ]}
          onChange={setState}
        />
        <Button
          onClick={() => {
            setChanged(!changed);
          }}
        >
          Change data
        </Button>
      </PageRow>
      <LineChartCard {...byMonth} span={7} title="Line with a gap" series={[main, before]} memoryKey="dev line" />
      <LineChartCard
        {...byMonth}
        span={5}
        title="Lime line, percent"
        yName="Share"
        max={100}
        format={percent}
        series={[{ name: "Rate", colour: "chart-3", values: [40, 45, 60, 55, 70, changed ? 90 : 75] }]}
        memoryKey="dev percent"
      />
      <BarChartCard
        {...byMonth}
        span={7}
        title="Bars with a target"
        series={[main, { name: "Joined", colour: "chart-3", values: [20, 30, 28, 40, 44, 51] }]}
        target={{ name: "Target", value: 100 }}
        memoryKey="dev bars"
      />
      <AreaChartCard {...byMonth} span={5} title="Area" series={[{ ...main, values: [5, 9, 14, 22, 30, last / 2] }]} memoryKey="dev area" />
      <CompareBarsCard
        {...shared}
        span={7}
        title="Compare bars"
        xName="Department"
        labels={["Warehouse", "Linehaul", "Maintenance"]}
        series={[
          { name: "Active", colour: "chart-2", values: [82, 64, null] },
          { name: "In a challenge", colour: "chart-3", values: [40, changed ? 60 : 38, 21] },
        ]}
        max={100}
        format={percent}
        memoryKey="dev compare"
      />
      <DonutCard
        {...shared}
        span={5}
        title="Donut"
        xName="Kind"
        yName="People"
        slices={[
          { name: "Workouts", value: last, colour: "chart-1" },
          { name: "Food", value: 60, colour: "chart-2" },
          { name: "Community", value: 34, colour: "chart-3" },
        ]}
        middle={String(last + 94)}
        middleName="people"
        memoryKey="dev donut"
      />
      <PageRow>
        <KpiGrid>
          <KpiCard title="Activation rate" value={last / 1.5} unit="%" note="Up 4 points" state={state} memoryKey="dev kpi" />
          <KpiCard title="Nothing yet" value={null} state={state} memoryKey="dev kpi none" />
        </KpiGrid>
      </PageRow>
    </>
  );
}

function Buttons() {
  return (
    <Panel span={7}>
      <h2>
        Buttons <InfoNote note="login" />
      </h2>
      {([false, true] as const).map((disabled) => (
        <div key={String(disabled)} className={styles.row}>
          <Button disabled={disabled}>Default</Button>
          <Button disabled={disabled} variant="primary">
            Primary
          </Button>
          <Button disabled={disabled} variant="accent" icon="cam">
            Accent
          </Button>
          <Button disabled={disabled} variant="text">
            Text
          </Button>
        </div>
      ))}
    </Panel>
  );
}

function DarkPanel() {
  return (
    <Panel span={5} dark>
      <h2>
        Dark panel <InfoNote note="scan" />
      </h2>
      <p className="muted">sessions in the last seven days. Goal: 3.</p>
      <ProgressBar label="Sessions this week" value={2} max={3} memoryKey="dev-dark" />
      <div className={styles.row}>
        <Button>Default</Button>
        <Button variant="accent">Accent</Button>
        <Button variant="text">Text</Button>
      </div>
      <Field label="Or type the number" inputMode="numeric" />
    </Panel>
  );
}

function Fields() {
  const [name, setName] = useState("");
  return (
    <Panel span={7}>
      <h2>Fields</h2>
      <FieldRow>
        <Field label="Work email" type="email" placeholder="name@company.example" />
        <Field
          label="First name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
          error={name ? undefined : "Enter a first name"}
        />
        <Field label="Disabled" defaultValue="Can’t change" disabled />
      </FieldRow>
      <FieldRow>
        <Select
          label="Meal"
          defaultValue="b"
          options={[
            { value: "a", label: "Before shift" },
            { value: "b", label: "Mid-shift" },
          ]}
        />
        <Field label="Shift starts" type="time" defaultValue="19:00" />
        <Field label="Serves" type="number" min={0.25} max={20} step={0.25} defaultValue={1} hint="0.25 to 20" />
      </FieldRow>
      <TextArea label="Notes" />
    </Panel>
  );
}

function Choices() {
  const [data, setData] = useState<(typeof chartData)[number]["value"]>("ok");
  const [range, setRange] = useState<"7" | "14">("7");
  const [shift, setShift] = useState<"Night" | "Morning" | "Afternoon">("Night");
  const [gear, setGear] = useState<"" | "none">("");
  const [view, setView] = useState<"list" | "grid">("list");
  return (
    <Panel span={5}>
      <h2>Choices</h2>
      <Dropdown label="Chart data" heading="Chart data" options={chartData} value={data} onChange={setData} />
      <div className={styles.row}>
        <SegmentedButtons
          label="Date range"
          value={range}
          onChange={setRange}
          options={[
            { value: "7", label: "7 days" },
            { value: "14", label: "14 days" },
          ]}
        />
      </div>
      <div className={styles.row}>
        <SegmentedButtons
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: "list", label: "List view", icon: "list" },
            { value: "grid", label: "Cards view", icon: "grid" },
          ]}
        />
      </div>
      <div className={styles.row}>
        <SegmentedButtons
          label="Shift"
          look="tabs"
          value={shift}
          onChange={setShift}
          options={(["Night", "Morning", "Afternoon"] as const).map((value) => ({ value, label: value }))}
        />
      </div>
      <div className={styles.row}>
        <FilterChips
          label="Gear"
          value={gear}
          onChange={setGear}
          options={[
            { value: "", label: "Any gear" },
            { value: "none", label: "No gear" },
          ]}
        />
      </div>
      <Switch defaultChecked>Workout reminders</Switch>
      <Switch>Also send by email</Switch>
      <Switch checked disabled readOnly>
        Security alerts (always on)
      </Switch>
    </Panel>
  );
}

function Colours() {
  const [main, setMain] = useState("#2C7965");
  const [highlight, setHighlight] = useState("#C4D");
  const [wrong, setWrong] = useState("#12");
  return (
    <Panel span={7}>
      <h2>Colour fields</h2>
      <ColourField
        label="Main colour"
        description="Logo tile and main buttons"
        value={main}
        onChange={setMain}
        showContrast
      />
      <ColourField
        label="Highlight colour"
        description="Marks the current page in the menu"
        value={highlight}
        onChange={setHighlight}
        hint="Used as a marker only, never behind text"
      />
      <ColourField label="Not a colour" description="Shows the error" value={wrong} onChange={setWrong} />
    </Panel>
  );
}

function Logos() {
  return (
    <Panel span={5}>
      <h2>Company logos</h2>
      <div className={styles.logos}>
        <CompanyLogo name="Red Gum Logistics" logo={null} />
        <CompanyLogo name="Wide logo" logo={svgLogo(420, 90)} />
        <CompanyLogo name="Tall logo" logo={svgLogo(80, 150)} />
        <CompanyLogo name="Broken Image" logo={brokenLogo} />
      </div>
      <div className={styles.row}>
        <CompanyLogo name="Red Gum Logistics" logo={null} compact />
        <CompanyLogo name="Wide Logo" logo={svgLogo(420, 90)} compact />
        <CompanyLogo name="Tall logo" logo={svgLogo(80, 150)} compact />
      </div>
    </Panel>
  );
}

function MessagesPanel() {
  const [count, setCount] = useState(1);
  return (
    <Panel span={6}>
      <h2>Messages</h2>
      <div className={styles.row}>
        <Button
          onClick={() => {
            showError({ title: "Workout not saved", message: "Enter sets and reps, minutes or distance" });
          }}
        >
          Same error
        </Button>
        <Button
          onClick={() => {
            showError({ message: `Example error ${count}` });
            setCount(count + 1);
          }}
        >
          New error
        </Button>
        <Button
          onClick={() => {
            showError({
              title: "You can’t sign in",
              message: "Your account has been deactivated. Contact your company admin.",
              stays: true,
            });
          }}
        >
          Error that stays
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            showSuccess("Changes saved");
          }}
        >
          Success
        </Button>
      </div>
    </Panel>
  );
}

function Pagers() {
  const [page, setPage] = useState(1);
  return (
    <Panel span={6}>
      <h2>Pager</h2>
      <Pager page={page} size={10} total={258} noun="entries" onChange={setPage} />
      <Pager page={0} size={10} total={8} noun="entries" onChange={setPage} />
    </Panel>
  );
}

function Gauges() {
  const [value, setValue] = useState(385);
  return (
    <Panel span={6}>
      <h2>Numbers, bars and ring</h2>
      <div className={styles.gauges}>
        <ProgressRing value={value} max={2200} memoryKey="dev-ring" />
        <div>
          <span className="figure">
            <AnimatedNumber value={value} memoryKey="dev-number" />
          </span>
          <p className="muted">Cal of 2,200</p>
          <ProgressBar label="Energy" value={value} max={2200} memoryKey="dev-bar" colour="chart-2" />
          <ProgressBar label="Carbohydrates" value={value / 2} max={2200} memoryKey="dev-bar-2" colour="chart-3" />
          <div className={styles.row}>
            <Button
              onClick={() => {
                setValue(value + 300);
              }}
            >
              Add 300
            </Button>
            <Button
              variant="text"
              onClick={() => {
                setValue(0);
              }}
            >
              Zero
            </Button>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Lists() {
  const [items, setItems] = useState(["Banana", "Rolled oats", "Flat white"]);
  return (
    <Panel span={6}>
      <h2>List motion</h2>
      <div className={styles.row}>
        <Button
          onClick={() => {
            setItems([`Item ${Date.now() % 1000}`, ...items]);
          }}
        >
          Add
        </Button>
        <Button
          onClick={() => {
            setItems([...items].reverse());
          }}
        >
          Reverse
        </Button>
        <Button
          onClick={() => {
            setItems(items.slice(1));
          }}
        >
          Remove first
        </Button>
      </div>
      <ul className={styles.list}>
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <motion.li key={item} {...listItemMotion}>
              {item}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </Panel>
  );
}
