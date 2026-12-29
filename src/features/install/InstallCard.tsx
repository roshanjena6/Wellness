import { AnimatePresence } from "motion/react";
import { Button } from "@/components/Button";
import { Icon, type IconName } from "@/components/Icon";
import layout from "@/components/layout.module.css";
import { durations } from "@/components/motion/presets";
import { Panel } from "@/components/Panel";
import { ExportButton } from "../account/ExportButton";
import { closeInstallCard, install, useInstallCard } from "./installStore";
import styles from "./install.module.css";

const appleSteps: readonly { icon: IconName; text: string }[] = [
  { icon: "share", text: "Tap Share." },
  { icon: "addhome", text: "Tap Add to Home Screen." },
  { icon: "tick", text: "Tap Add." },
];

/** Shows only when WorkWell can be installed here. `canExport` is for people with their own wellness data. */
export function InstallCard({ place, canExport }: { place: "today" | "account"; canExport: boolean }) {
  const card = useInstallCard(place);
  return (
    <AnimatePresence>
      {card && (
        <Panel key={card} exit={{ opacity: 0, transition: { duration: durations.exit } }}>
          <h2>{card === "offer" ? "Install WorkWell" : "Add WorkWell to your Home Screen"}</h2>
          {card === "offer" ? (
            <p>It opens full screen from its own icon, and works without internet.</p>
          ) : (
            <>
              <ol className={styles.steps}>
                {appleSteps.map(({ icon, text }) => (
                  <li key={icon}>
                    <span className={styles.icon}>
                      <Icon name={icon} />
                    </span>
                    {text}
                  </li>
                ))}
              </ol>
              <p>
                The installed app keeps its own data. What you’ve logged in this browser won’t move across.
                {canExport && " To take it with you, export it here, then import it from Your account in the installed app."}
              </p>
            </>
          )}
          <div className={layout.row}>
            {card === "offer" && (
              <Button variant="primary" onClick={() => void install()}>
                Install
              </Button>
            )}
            {card === "apple" && canExport && <ExportButton />}
            {place === "today" && (
              <Button
                variant="text"
                onClick={() => {
                  closeInstallCard();
                  // The button goes with the card, so keyboard focus moves to the title.
                  document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
                }}
              >
                Not now
              </Button>
            )}
          </div>
        </Panel>
      )}
    </AnimatePresence>
  );
}
