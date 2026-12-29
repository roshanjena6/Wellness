import { avatarColours } from "./illustration-palette";
import styles from "./Avatar.module.css";

export function Avatar({ name }: { name: string }) {
  let hash = 0;
  for (const character of name) hash = (hash * 31 + character.charCodeAt(0)) % 997;
  return (
    <span
      className={styles.avatar}
      style={{ background: avatarColours[hash % avatarColours.length] }}
      aria-hidden="true"
    >
      {name.charAt(0) || "?"}
    </span>
  );
}
