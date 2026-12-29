import { useEffect, useState } from "react";
import { rolePages } from "@/app/navigation";
import { usePageHeader } from "@/app/shell/pageHeader";
import { useShell } from "@/app/shell/useShell";
import { Button, ButtonLink } from "@/components/Button";
import { Field } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { clearErrors, showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { Switch } from "@/components/Switch";
import { useForm } from "@/components/useForm";
import { useIsPhone } from "@/components/useIsPhone";
import { readStorageState, type StorageState } from "@/data/storageCare";
import { useDataStore } from "@/data/stores/dataStore";
import { formatBytes, type DataChange } from "@/domain/myData";
import { dayIn, formatFullDay } from "@/domain/time";
import type { EmployeeProfile, Role } from "@/domain/types";
import { signOut, signOutEverywhere } from "../auth/service";
import { AppearancePanel } from "../appearance/AppearancePanel";
import { InstallCard } from "../install/InstallCard";
import { ExportButton } from "./ExportButton";
import { changePassword, checkImport, clearMyData, importMyData, setEmailCodes } from "./service";
import styles from "./AccountPage.module.css";

export function AccountPage() {
  const phone = useIsPhone();
  const { person, role, profile } = useShell();
  usePageHeader("Your account", person?.email ?? "");
  if (!person) return null;
  return (
    <PageGrid>
      {phone && <MorePages role={role} />}
      <PasswordPanel />
      <SecurityPanel emailCodes={person.mfaEnabled} />
      <AppearancePanel />
      {profile && <DataPanel key={profile.id} profile={profile} />}
      <StoragePanel canExport={!!profile} />
      <InstallCard place="account" canExport={!!profile} />
    </PageGrid>
  );
}

function MorePages({ role }: { role: Role }) {
  const pages = rolePages[role].filter((page) => page.more);
  return (
    <Panel>
      <h2>More pages</h2>
      {pages.length ? (
        <div className={styles.row}>
          {pages.map((page) => (
            <ButtonLink key={page.path} to={page.path}>
              {page.path === "/you" ? "Shift and preferences" : page.label}
            </ButtonLink>
          ))}
        </div>
      ) : (
        <p>Every page is in the menu below.</p>
      )}
    </Panel>
  );
}

function PasswordPanel() {
  const { form, field } = useForm({
    save: (valueOf) => changePassword(valueOf("current"), valueOf("password"), valueOf("repeated")),
    onSaved(_, element) {
      element.reset();
      showSuccess("Password changed. Other devices are signed out.");
    },
  });
  return (
    <Panel span={6}>
      <h2>
        Password <InfoNote note="login" />
      </h2>
      <form {...form}>
        <div className={styles.fields}>
          <Field label="Current password" type="password" autoComplete="current-password" {...field("current")} />
          <Field label="New password" type="password" autoComplete="new-password" {...field("password")} />
          <Field label="Type it again" type="password" autoComplete="new-password" {...field("repeated")} />
        </div>
        <Button type="submit" variant="primary">
          Change password
        </Button>
      </form>
    </Panel>
  );
}

function SecurityPanel({ emailCodes }: { emailCodes: boolean }) {
  return (
    <Panel span={6}>
      <h2>Sign-in security</h2>
      <Switch
        checked={emailCodes}
        onChange={({ target }) => {
          const result = setEmailCodes(target.checked);
          if (result.ok) showSuccess(target.checked ? "You’ll need an email code next time" : "Email codes are off");
          else showError(result);
        }}
      >
        Ask for an email code each time I sign in
      </Switch>
      <p className="muted">You’re signed out after 30 minutes without activity.</p>
      <div className={`${styles.row} ${styles.signOut}`}>
        <Button variant="primary" onClick={signOut}>
          Sign out
        </Button>
        <Button
          onClick={() => {
            const result = signOutEverywhere();
            if (!result.ok) showError(result);
          }}
        >
          Sign out on every device
        </Button>
      </div>
    </Panel>
  );
}

interface Waiting {
  content: string;
  exportedAt: string;
  changes: DataChange[];
}

function ImportData({ timeZone }: Pick<EmployeeProfile, "timeZone">) {
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  return (
    <div className={styles.import}>
      <Field
        label="Import my data"
        hint="Choose a file you made with Export my data."
        type="file"
        accept=".json,application/json"
        onClick={({ currentTarget }) => {
          currentTarget.value = ""; // The same file can be chosen again.
        }}
        onChange={({ target }) => {
          const file = target.files?.[0];
          if (!file) return;
          setWaiting(null);
          void checkImport(file).then((result) => {
            if (result.ok) {
              clearErrors();
              setWaiting(result);
            } else showError(result);
          });
        }}
      />
      {waiting && (
        <div className={layout.box} role="group" aria-label="Check this import">
          <p>
            <strong>Replace your data on this device?</strong>
          </p>
          <p>
            This file was exported on {formatFullDay(dayIn(waiting.exportedAt, timeZone))}. Your logs, targets, plans,
            shift times, preferences and notifications here will be replaced. This can’t be undone. Your display name
            and community choices stay as they are.
          </p>
          <ul className={styles.changes}>
            {waiting.changes.map(({ label, now, next }) => (
              <li key={label}>
                {label}: {now === next ? `${now}, no change in number` : `${now} now, ${next} after`}
              </li>
            ))}
          </ul>
          <div className={styles.row}>
            <Button
              autoFocus
              variant="primary"
              onClick={() => {
                const result = importMyData(waiting.content);
                if (result.ok) showSuccess("Your data is imported");
                else showError(result);
                setWaiting(null);
              }}
            >
              Replace my data
            </Button>
            <Button
              variant="text"
              onClick={() => {
                setWaiting(null);
              }}
            >
              Keep what’s here
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function StoragePanel({ canExport }: { canExport: boolean }) {
  const [storage, setStorage] = useState<StorageState | null>(null);
  const data = useDataStore((state) => state.data);
  useEffect(() => {
    let current = true;
    void readStorageState().then((next) => {
      if (current) setStorage(next);
    });
    return () => {
      current = false;
    };
  }, [data]);
  return (
    <Panel>
      <h2>Storage</h2>
      <p>{storage ? `WorkWell uses about ${formatBytes(storage.bytes)} on this device.` : "Checking storage…"}</p>
      {storage?.refused && (
        <p>
          This browser may clear your saved data if the device runs low on space.
          {canExport && " Use Export my data now and then to keep a copy."}
        </p>
      )}
    </Panel>
  );
}

function DataPanel({ profile }: { profile: EmployeeProfile }) {
  const [asking, setAsking] = useState(false);
  return (
    <Panel>
      <h2>
        Your data <InfoNote note="privacy" />
      </h2>
      <p>Your employer can’t see your food, workouts, body details or shifts.</p>
      <div className={styles.row}>
        <ExportButton />
        {asking ? (
          <>
            <span>Clear all your logs and targets?</span>
            <Button
              key="clear"
              autoFocus
              variant="primary"
              onClick={() => {
                const result = clearMyData();
                if (result.ok) showSuccess("Your logs and targets are cleared");
                else showError(result);
                setAsking(false);
              }}
            >
              Clear my data
            </Button>
            <Button
              key="keep"
              variant="text"
              onClick={() => {
                setAsking(false);
              }}
            >
              Keep it
            </Button>
          </>
        ) : (
          <Button
            key="ask"
            variant="text"
            onClick={() => {
              setAsking(true);
            }}
          >
            Clear my data
          </Button>
        )}
      </div>
      <ImportData timeZone={profile.timeZone} />
    </Panel>
  );
}
