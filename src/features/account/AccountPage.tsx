import { useState } from "react";
import { rolePages } from "@/app/navigation";
import { usePageHeader } from "@/app/shell/pageHeader";
import { useShell } from "@/app/shell/useShell";
import { Button, ButtonLink } from "@/components/Button";
import { downloadFile } from "@/components/downloadFile";
import { Field } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { Switch } from "@/components/Switch";
import { useForm } from "@/components/useForm";
import { useIsPhone } from "@/components/useIsPhone";
import type { Role } from "@/domain/types";
import { signOut, signOutEverywhere } from "../auth/service";
import { changePassword, clearMyData, exportMyData, setEmailCodes } from "./service";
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
      {profile && <DataPanel key={profile.id} />}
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

function DataPanel() {
  const [asking, setAsking] = useState(false);
  return (
    <Panel>
      <h2>
        Your data <InfoNote note="privacy" />
      </h2>
      <p>Your employer can’t see your food, workouts, body details or shifts.</p>
      <div className={styles.row}>
        <Button
          onClick={() => {
            const result = exportMyData();
            if (result.ok) downloadFile(result.fileName, result.content);
            else showError(result);
          }}
        >
          Export my data
        </Button>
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
    </Panel>
  );
}
