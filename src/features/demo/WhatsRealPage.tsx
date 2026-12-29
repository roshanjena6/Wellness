import { usePageHeader } from "@/app/shell/pageHeader";
import { PageGrid, Panel } from "@/components/Panel";
import notes from "@/data/seed/info-notes.json";
import { BackToSignIn } from "./DemoInbox";
import styles from "./WhatsRealPage.module.css";

export function WhatsRealPage() {
  usePageHeader("What’s real in this prototype", "What works now, and what comes at launch.");
  return (
    <PageGrid>
      <Panel>
        {/* Focusable, so the keyboard can scroll it on narrow screens. */}
        <div className={styles.scroll} role="region" aria-label="What’s real, table" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">Area</th>
                <th scope="col">Works here</th>
                <th scope="col">At launch</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(notes).map(({ title, works, launch }) => (
                <tr key={title}>
                  <th scope="row">{title}</th>
                  <td>{works}</td>
                  <td>{launch}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <BackToSignIn />
    </PageGrid>
  );
}
