import type { ReactNode } from "react";
import { showDemo } from "@/app/config";
import { roleNames } from "@/app/navigation";
import { useSignInState } from "@/app/guards";
import { usePageHeader } from "@/app/shell/pageHeader";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";
import { showError } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { useDataStore } from "@/data/stores/dataStore";
import { DEMO_PASSWORD, demoAccounts } from "@/domain/accounts";
import type { Company, Person } from "@/domain/types";
import { DemoInbox } from "../demo/DemoInbox";
import { setInboxOpen, useAuthStore } from "./authStore";
import { signInAsDemo } from "./service";
import styles from "./auth.module.css";

/** The frame of every signed-out page: its form, the demo accounts, and the demo inbox when it is open. */
export function SignedOutPage({ children }: { children: ReactNode }) {
  usePageHeader("WorkWell", "Wellness that fits around your shift.");
  const inboxOpen = useAuthStore((state) => state.inboxOpen);
  return (
    <PageGrid>
      <Panel span={showDemo ? 5 : 12}>{children}</Panel>
      {showDemo && <DemoAccounts inboxOpen={inboxOpen} />}
      {showDemo && inboxOpen && <DemoInbox scrollHere />}
    </PageGrid>
  );
}

export const Notice = ({ children }: { children: ReactNode }) => (
  <div className={styles.notice} role="status">
    <Icon name="info" />
    <p>{children}</p>
  </div>
);

function describe(person: Person, companies: readonly Company[]): string {
  const roles = person.canUseAllCompanies ? "All four roles" : person.roles.map((role) => roleNames[role]).join(" and ");
  const company = companies.find((item) => item.id === person.companyId);
  return company ? `${roles}, ${company.name}` : roles;
}

function DemoAccounts({ inboxOpen }: { inboxOpen: boolean }) {
  const people = useDataStore((state) => state.data.people);
  const companies = useDataStore((state) => state.data.companies);
  const { wanted } = useSignInState();
  return (
    <Panel span={7}>
      <div className={`${styles.row} ${styles.between}`}>
        <h2>Demo accounts</h2>
        <Button
          variant="text"
          aria-expanded={inboxOpen}
          onClick={() => {
            setInboxOpen(!inboxOpen);
          }}
        >
          {inboxOpen ? "Close demo inbox" : "Open demo inbox"}
        </Button>
      </div>
      <p className="muted">
        Password for each: <strong>{DEMO_PASSWORD}</strong>. Choose one to sign in straight away.
      </p>
      <ul className={styles.accounts}>
        {demoAccounts(people).map((person) => (
          <li key={person.id}>
            <Button
              className={styles.account ?? ""}
              onClick={() => {
                const result = signInAsDemo(person.id, wanted);
                if (!result.ok) showError(result);
              }}
            >
              <Avatar name={person.firstName} />
              <span>
                <strong>
                  {person.firstName} {person.lastName}
                </strong>
                <small>{describe(person, companies)}</small>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
