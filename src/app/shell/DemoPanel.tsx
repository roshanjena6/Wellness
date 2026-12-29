import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { Button, ButtonLink } from "@/components/Button";
import { Dropdown, type DropdownOption } from "@/components/Dropdown";
import { Icon } from "@/components/Icon";
import { showError, showSuccess } from "@/components/messages/store";
import { Switch } from "@/components/Switch";
import { useIsPhone } from "@/components/useIsPhone";
import type { ChartData } from "@/data/analytics";
import { resetDemo } from "@/data/stores";
import { setChartData, useChartDataStore } from "@/data/stores/chartDataStore";
import { moveClock, setRealTime } from "@/data/stores/clockStore";
import { useDataStore } from "@/data/stores/dataStore";
import { demoAccounts } from "@/domain/accounts";
import { formatDate, formatMinutes } from "@/domain/time";
import type { Person } from "@/domain/types";
import { setInboxOpen } from "@/features/auth/authStore";
import { signInAsDemo } from "@/features/auth/service";
import { isSignedOutPath, roleNames } from "../navigation";
import { chooseCompany, companyOptions } from "./HeaderControls";
import type { Shell } from "./useShell";
import styles from "./DemoPanel.module.css";

const chartOptions: DropdownOption<ChartData>[] = [
  { value: "ok", label: "Loads normally", icon: "reports" },
  { value: "loading", label: "Still loading", description: "Shows chart loading states", icon: "reports" },
  { value: "empty", label: "No data yet", description: "Shows empty states", icon: "reports" },
  { value: "error", label: "Request fails", description: "Shows error states", icon: "reports" },
];
const accountOption = (person: Person): DropdownOption<string> => ({
  value: person.id,
  label: `${person.firstName} ${person.lastName}`,
  description: person.canUseAllCompanies ? "All four roles" : person.roles.map((role) => roleNames[role]).join(", "),
  icon: "you",
});

const LabelledRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={styles.field}>
    {label}
    {children}
  </div>
);

export function DemoPanel({
  shell,
  signedOut,
  showsCompany,
  onClose,
}: {
  shell: Shell;
  signedOut: boolean;
  showsCompany: boolean;
  onClose: () => void;
}) {
  const phone = useIsPhone();
  const panel = useRef<HTMLDivElement>(null);
  const { company, companies, local, person, realTime } = shell;
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      ref={panel}
      role="dialog"
      aria-label="Demo controls"
      tabIndex={-1}
      className={styles.panel}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div className={styles.top}>
        <h2>Demo controls</h2>
        <Button variant="text" onClick={onClose}>
          Close
        </Button>
      </div>
      {!signedOut && person && <AccountSwitch person={person} />}
      {showsCompany && !signedOut && phone && (
        <LabelledRow label="Company">
          <Dropdown
            label="Company"
            heading="Company"
            className={styles.dropdown}
            options={companyOptions(companies)}
            value={company.id}
            onChange={chooseCompany}
          />
        </LabelledRow>
      )}
      {!signedOut && (
        <>
          <ChartDataSwitch />
          <Switch
            checked={realTime}
            onChange={(event) => {
              setRealTime(event.target.checked);
            }}
          >
            Use the real time
          </Switch>
        </>
      )}
      {!realTime && (
        <>
          <p className="small muted">
            {formatDate(local)}, {formatMinutes(local.minuteOfDay)}
          </p>
          <div className={styles.row}>
            <Button
              onClick={() => {
                moveClock(1);
              }}
            >
              +1 hour
            </Button>
            <Button
              onClick={() => {
                moveClock(6);
              }}
            >
              +6 hours
            </Button>
          </div>
        </>
      )}
      <div className={styles.row}>
        <InboxButton onClose={onClose} />
        <ButtonLink to="/demo/whats-real" variant="text" onClick={onClose}>
          What’s real
        </ButtonLink>
      </div>
      <p className={`small muted ${styles.saved}`}>
        <Icon name="info" /> Changes are saved in this browser.
      </p>
      <ResetDemo />
    </div>
  );
}

function AccountSwitch({ person }: { person: Person }) {
  const people = useDataStore((state) => state.data.people);
  const navigate = useNavigate();
  const accounts = demoAccounts(people);
  const listed = accounts.some((account) => account.id === person.id) ? accounts : [person, ...accounts];
  return (
    <LabelledRow label="Signed in as">
      <Dropdown
        label="Signed in as"
        heading="Switch demo account"
        className={styles.dropdown}
        options={listed.map(accountOption)}
        value={person.id}
        onChange={(id) => {
          const result = signInAsDemo(id);
          if (result.ok) void navigate("/");
          else showError(result);
        }}
      />
    </LabelledRow>
  );
}

function ChartDataSwitch() {
  const chartData = useChartDataStore((state) => state.chartData);
  return (
    <LabelledRow label="Chart data">
      <Dropdown
        label="Chart data"
        heading="Chart data"
        className={styles.dropdown}
        options={chartOptions}
        value={chartData}
        onChange={setChartData}
      />
    </LabelledRow>
  );
}

/** On the signed-out pages the inbox opens under the form, so a code can be read while it is typed. */
function InboxButton({ onClose }: { onClose: () => void }) {
  const count = useDataStore((state) => state.data.demoInbox.length);
  const inPlace = isSignedOutPath(useLocation().pathname);
  const label = `Demo inbox (${count})`;
  if (!inPlace)
    return (
      <ButtonLink to="/demo/inbox" onClick={onClose}>
        {label}
      </ButtonLink>
    );
  return (
    <Button
      onClick={() => {
        setInboxOpen(true);
        onClose();
      }}
    >
      {label}
    </Button>
  );
}

function ResetDemo() {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <Button
        key="ask"
        variant="text"
        onClick={() => {
          setAsking(true);
        }}
      >
        Reset demo
      </Button>
    );
  return (
    <>
      <p className="small">Reset everything?</p>
      <div className={styles.row}>
        <Button
          key="yes"
          autoFocus
          variant="primary"
          onClick={() => {
            void resetDemo().then(() => {
              showSuccess("Demo reset");
            });
            setAsking(false);
          }}
        >
          Yes, reset
        </Button>
        <Button
          variant="text"
          onClick={() => {
            setAsking(false);
          }}
        >
          Keep my changes
        </Button>
      </div>
    </>
  );
}
