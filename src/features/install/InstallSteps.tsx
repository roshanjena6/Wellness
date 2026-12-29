import { Icon, type IconName } from "@/components/Icon";
import styles from "./install.module.css";

const steps: Record<"apple" | "android", readonly { icon: IconName; text: string }[]> = {
  apple: [
    { icon: "share", text: "Tap Share." },
    { icon: "addhome", text: "Tap Add to Home Screen." },
    { icon: "tick", text: "Tap Add." },
  ],
  android: [
    { icon: "dots", text: "Open your browser’s menu." },
    { icon: "addhome", text: "Tap Install app or Add to Home screen." },
    { icon: "tick", text: "Tap Install." },
  ],
};

/** For browsers that can't open the install question themselves. */
export const InstallSteps = ({ phone }: { phone: keyof typeof steps }) => (
  <ol className={styles.steps}>
    {steps[phone].map(({ icon, text }) => (
      <li key={icon}>
        <span className={styles.icon}>
          <Icon name={icon} />
        </span>
        {text}
      </li>
    ))}
  </ol>
);
