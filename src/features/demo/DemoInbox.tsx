import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { usePageHeader } from "@/app/shell/pageHeader";
import { useShell } from "@/app/shell/useShell";
import { ButtonLink } from "@/components/Button";
import { InfoNote } from "@/components/InfoNote";
import { Item, ItemList } from "@/components/ItemList";
import { PageGrid, Panel } from "@/components/Panel";
import { useDataStore } from "@/data/stores/dataStore";

/** Every email the app would have sent, newest first. */
export function DemoInbox({ scrollHere = false }: { scrollHere?: boolean }) {
  const emails = useDataStore((state) => state.data.demoInbox);
  const panel = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (scrollHere) panel.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }, [scrollHere, reduced]);
  return (
    <Panel ref={panel}>
      <h2>
        Demo inbox <InfoNote note="email" />
      </h2>
      <p className="muted">Every email the app would have sent.</p>
      {emails.length === 0 && <p>No emails yet. Try “Forgot password”, or invite someone as a company admin.</p>}
      <ItemList>
        {emails.map(({ id, subject, to, body, action }) => (
          <Item
            key={id}
            action={
              action &&
              (action.used ? (
                <span className="muted">Used</span>
              ) : (
                <ButtonLink to={`/set-password/${id}`} variant="primary">
                  {action.label}
                </ButtonLink>
              ))
            }
          >
            <strong>{subject}</strong>
            <span className="muted small">To {to}</span>
            <span>{body}</span>
          </Item>
        ))}
      </ItemList>
    </Panel>
  );
}

export function DemoInboxPage() {
  usePageHeader("Demo inbox", "Every email the app would have sent.");
  return (
    <PageGrid>
      <DemoInbox />
      <BackToSignIn />
    </PageGrid>
  );
}

/** Signed-out people have no menu to leave by. */
export function BackToSignIn() {
  if (useShell().person) return null;
  return (
    <div>
      <ButtonLink to="/login">Back to sign in</ButtonLink>
    </div>
  );
}
