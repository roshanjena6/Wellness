import { useEffect, useRef } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { Dropdown } from "@/components/Dropdown";
import { Switch } from "@/components/Switch";
import { useIsPhone } from "@/components/useIsPhone";
import { moveClock, setRealTime } from "@/data/stores/clockStore";
import { formatDate, formatMinutes } from "@/domain/time";
import { companyOptions } from "./HeaderControls";
import { setCompany } from "./previewSession";
import type { Shell } from "./useShell";
import styles from "./DemoPanel.module.css";

/** Phase 3 adds the account switch, chart data and Reset demo, with the sign-in they belong to. */
export function DemoPanel({
  shell,
  showsCompany,
  onClose,
}: {
  shell: Shell;
  showsCompany: boolean;
  onClose: () => void;
}) {
  const phone = useIsPhone();
  const panel = useRef<HTMLDivElement>(null);
  const { company, companies, local, realTime } = shell;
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
      {showsCompany && phone && (
        <div className={styles.field}>
          Company
          <Dropdown
            label="Company"
            heading="Company"
            className={styles.dropdown}
            options={companyOptions(companies)}
            value={company.id}
            onChange={setCompany}
          />
        </div>
      )}
      <Switch
        checked={realTime}
        onChange={(event) => {
          setRealTime(event.target.checked);
        }}
      >
        Use the real time
      </Switch>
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
        <ButtonLink to="/demo/inbox" onClick={onClose}>
          Demo inbox
        </ButtonLink>
        <ButtonLink to="/demo/whats-real" variant="text" onClick={onClose}>
          What’s real
        </ButtonLink>
      </div>
    </div>
  );
}
