import { useCallback, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Dropdown, type DropdownOption } from "@/components/Dropdown";
import { Icon, type IconName } from "@/components/Icon";
import { Popover } from "@/components/Popover";
import { showError } from "@/components/messages/store";
import { useIsPhone } from "@/components/useIsPhone";
import { useOnline } from "@/components/useOnline";
import { moveClock } from "@/data/stores/clockStore";
import { initialsOf } from "@/domain/branding";
import { formatDate, formatMinutes } from "@/domain/time";
import type { Company, Role } from "@/domain/types";
import { changeCompany, changeRole } from "@/features/auth/service";
import { showDemo } from "../config";
import { roleNames } from "../navigation";
import { DemoPanel } from "./DemoPanel";
import type { Shell } from "./useShell";
import styles from "./HeaderControls.module.css";

const roleDetails: Record<Role, { description: string; icon: IconName }> = {
  employee: { description: "Your own wellness", icon: "you" },
  company: { description: "People, reports and branding", icon: "comps" },
  coach: { description: "Programs and recipes", icon: "clip" },
  super: { description: "Every company", icon: "shield" },
};

export const chooseCompany = (companyId: string): void => {
  const result = changeCompany(companyId);
  if (!result.ok) showError(result);
};

export const companyOptions = (companies: readonly Company[]): DropdownOption<string>[] =>
  companies.map((company) => ({
    value: company.id,
    label: company.name,
    description: company.status === "active" ? `${company.timeZone} time` : "Suspended",
    icon: "comps",
  }));

export function HeaderControls({
  shell,
  signedOut,
  showsCompany,
}: {
  shell: Shell;
  signedOut: boolean;
  showsCompany: boolean;
}) {
  const phone = useIsPhone();
  const navigate = useNavigate();
  const { role, roles, company, companies, local, realTime, unread, personName } = shell;

  if (signedOut)
    return (
      <div className={styles.controls}>
        <OfflineLabel />
        {showDemo && <DemoButton shell={shell} signedOut />}
      </div>
    );
  return (
    <div className={styles.controls}>
      <Dropdown
        label="Role"
        heading="Switch role"
        className={styles.control}
        options={roles.map((value) => ({ value, label: roleNames[value], ...roleDetails[value] }))}
        value={role}
        onChange={(next) => {
          const result = changeRole(next);
          if (result.ok) void navigate(result.firstPage);
          else showError(result);
        }}
      />
      {showsCompany && !phone && (
        <Dropdown
          label="Company"
          heading="Company"
          className={styles.control}
          options={companyOptions(companies)}
          value={company.id}
          onChange={chooseCompany}
        />
      )}
      <OfflineLabel />
      <span className={styles.now}>
        {formatDate(local, true)}, {formatMinutes(local.minuteOfDay)}
      </span>
      {showDemo && !phone && !realTime && (
        <button
          type="button"
          className={`${styles.control} ${styles.skip}`}
          onClick={() => {
            moveClock(6);
          }}
        >
          +6 hours
        </button>
      )}
      {showDemo && <DemoButton shell={shell} showsCompany={showsCompany} />}
      <Link
        to="/notifications"
        className={`${styles.control} ${styles.square}`}
        aria-label={`Notifications, ${unread} unread`}
      >
        <Icon name="bell" />
        {unread > 0 && <span className={styles.count}>{unread > 9 ? "9+" : unread}</span>}
      </Link>
      <Link
        to="/account"
        className={`${styles.control} ${styles.square} ${styles.account}`}
        aria-label={`Your account, ${initialsOf(personName)}`}
      >
        {initialsOf(personName)}
      </Link>
    </div>
  );
}

function OfflineLabel() {
  const online = useOnline();
  // Always there, so screen readers announce the change.
  return (
    <span role="status" className={styles.connection}>
      {!online && <span className={styles.offline}>Offline</span>}
    </span>
  );
}

function DemoButton({
  shell,
  signedOut = false,
  showsCompany = false,
}: {
  shell: Shell;
  signedOut?: boolean;
  showsCompany?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const dismiss = useCallback(() => {
    setOpen(false);
  }, []);
  return (
    <>
      <button
        ref={button}
        type="button"
        className={`${styles.control} ${signedOut ? "" : styles.demo}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={signedOut ? "Demo inbox and controls" : "Demo controls"}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <Icon name="sliders" />
        <span>{signedOut ? "Demo inbox and controls" : "Demo"}</span>
      </button>
      <Popover open={open} anchor={button} onDismiss={dismiss} align="edge" className={styles.panel}>
        <DemoPanel
          shell={shell}
          signedOut={signedOut}
          showsCompany={showsCompany}
          onClose={() => {
            setOpen(false);
            button.current?.focus({ preventScroll: true });
          }}
        />
      </Popover>
    </>
  );
}
