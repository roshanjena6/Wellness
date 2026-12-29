import type { ReactNode } from "react";
import { showError } from "./messages/store";

/** Opens another website in a new tab, or says why it can't without internet. */
export const OutsideLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    onClick={(event) => {
      if (navigator.onLine) return;
      event.preventDefault();
      showError({ title: "You’re offline", message: "This opens when you’re connected." });
    }}
  >
    {children}
  </a>
);
