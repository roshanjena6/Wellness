import { useState } from "react";
import { initialsOf } from "@/domain/branding";
import type { CompanyLogo as Logo } from "@/domain/types";
import styles from "./CompanyLogo.module.css";

const WIDE_RATIO = 1.9;

interface CompanyLogoProps {
  name: string;
  logo: Logo | null;
  /** Collapsed menu: no name, and a wide logo becomes initials. */
  compact?: boolean;
}

export function CompanyLogo({ name, logo, compact = false }: CompanyLogoProps) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const wide = !!logo && logo.aspectRatio > WIDE_RATIO;
  const usable = logo && logo.dataUrl !== brokenUrl && !(wide && compact) ? logo : null;
  return (
    <div className={[styles.company, usable && wide ? styles.wide : "", compact ? styles.compact : ""].join(" ")}>
      {usable ? (
        <span className={styles.plate}>
          <img
            src={usable.dataUrl}
            alt=""
            onError={() => {
              setBrokenUrl(usable.dataUrl);
            }}
          />
        </span>
      ) : (
        <span className={styles.mark} aria-hidden="true">
          {initialsOf(name)}
        </span>
      )}
      <b>{name}</b>
    </div>
  );
}
