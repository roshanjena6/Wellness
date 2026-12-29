import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { showError } from "@/components/messages/store";
import { useSessionStore } from "@/data/stores/sessionStore";
import type { Role } from "@/domain/types";
import { useAuthStore } from "@/features/auth/authStore";
import { PausedPage } from "@/features/auth/PausedPage";
import { firstPageOf } from "./navigation";
import { useShell } from "./shell/useShell";

const useSignedIn = () => useSessionStore((state) => Boolean(state.session?.personId));

/** What the sign-in page gets from the page before it. History keeps it, so a refresh doesn't lose it. */
export interface SignInState {
  notice?: string | undefined;
  wanted?: string | undefined;
}
export function useSignInState(): SignInState {
  const state: unknown = useLocation().state;
  if (typeof state !== "object" || state === null) return {};
  const { notice, wanted } = state as Record<string, unknown>;
  return {
    notice: typeof notice === "string" ? notice : undefined,
    wanted: typeof wanted === "string" ? wanted : undefined,
  };
}

/** Sends signed-out people to sign in, then back to the page they wanted. */
export function SignedInOnly() {
  const signedIn = useSignedIn();
  const ending = useAuthStore((state) => state.ending);
  const { pathname } = useLocation();
  if (signedIn) return <Outlet />;
  const state: SignInState = {
    notice: ending?.notice,
    wanted: ending?.keepPage === false || pathname === "/" ? undefined : pathname,
  };
  return <Navigate to="/login" replace state={state} />;
}

export function SignedOutOnly() {
  const signedIn = useSignedIn();
  const { wanted } = useSignInState();
  return signedIn ? <Navigate to={wanted ?? "/"} replace /> : <Outlet />;
}

export function HomeRedirect() {
  return <Navigate to={firstPageOf(useShell().role)} replace />;
}

/** Sends people away from pages their current role can't use. */
export function RoleGuard({ role }: { role: Role }) {
  const { role: current, company } = useShell();
  if (current !== role) return <Navigate to={firstPageOf(current)} replace />;
  const paused = company.status === "suspended" && (role === "employee" || role === "company");
  return paused ? <PausedPage company={company.name} /> : <Outlet />;
}

/** Some sessions end with an error message instead of a note on the sign-in page. */
export function useEndingMessage(): void {
  const error = useAuthStore((state) => state.ending?.error);
  useEffect(() => {
    if (error) showError(error);
  }, [error]);
}
