import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import layout from "@/components/layout.module.css";
import { closeInstallPopup, install, useInstallPopup } from "./installStore";
import { InstallSteps } from "./InstallSteps";
import styles from "./install.module.css";

/** Long enough to see what WorkWell is first, in milliseconds. */
const FIRST_LOOK = 900;

/** Asks people on a phone to install WorkWell, once each time they open it in a browser. */
export function InstallPopup() {
  const kind = useInstallPopup();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSeen(true);
    }, FIRST_LOOK);
    return () => {
      window.clearTimeout(timer);
    };
  }, []);
  return (
    <Dialog narrow open={seen && kind !== null} title="Install WorkWell" onClose={closeInstallPopup}>
      <p>It opens full screen from its own icon, and works without internet.</p>
      {kind !== null && kind !== "offer" && (
        <>
          <InstallSteps phone={kind} />
          <p className="muted">
            Can’t find it? Open this page in {kind === "apple" ? "Safari" : "Chrome"}.
            {kind === "apple" &&
              " The installed app keeps its own data. What you’ve logged in this browser won’t move across. To take it with you, use Export my data in Your account."}
          </p>
        </>
      )}
      <div className={`${layout.row} ${styles.popupActions}`}>
        {kind === "offer" && (
          <Button
            variant="primary"
            onClick={() => {
              closeInstallPopup();
              void install();
            }}
          >
            Install
          </Button>
        )}
        <Button variant={kind === "offer" ? "text" : "primary"} onClick={closeInstallPopup}>
          {kind === "offer" ? "Not now" : "Got it"}
        </Button>
      </div>
    </Dialog>
  );
}
