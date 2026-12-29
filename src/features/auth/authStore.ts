import { create } from "zustand";
import type { EmailCode } from "@/domain/accounts";
import type { Refusal } from "@/domain/result";
import type { Id } from "@/domain/types";

/** Why the last session ended. */
export interface Ending {
  /** Shown on the sign-in page. */
  notice?: string;
  /** Shown as an error message instead. */
  error?: Refusal;
  /** Signing in again goes back to the page they were on. */
  keepPage: boolean;
}

interface AuthState {
  /** Someone whose password was right and who still has to type their email code. In memory only. */
  pending: { personId: Id; email: string; code: EmailCode | null; wanted: string | undefined } | null;
  ending: Ending | null;
  /** The demo inbox under the signed-out pages. */
  inboxOpen: boolean;
}
export const useAuthStore = create<AuthState>(() => ({ pending: null, ending: null, inboxOpen: false }));

export const setInboxOpen = (inboxOpen: boolean): void => {
  useAuthStore.setState({ inboxOpen });
};
