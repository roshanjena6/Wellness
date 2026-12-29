import { create } from "zustand";

export interface ErrorMessage {
  id: number;
  title: string;
  message: string;
  /** Has no timer. Stays until closed, a success, or a page change. */
  stays: boolean;
  /** Goes up when the same message is raised again: the toast shakes and its timer restarts. */
  repeats: number;
  /** Survives the next page change, for an error that also moves the person to another page. */
  leavesPage: boolean;
}

interface MessagesState {
  errors: ErrorMessage[];
  success: { id: number; message: string } | null;
}

const MOST_ERRORS = 3;
let nextId = 1;

export const useMessages = create<MessagesState>(() => ({ errors: [], success: null }));

export function showError({
  message,
  title = "Something needs fixing",
  stays = false,
  leavesPage = false,
}: {
  message: string;
  title?: string;
  stays?: boolean;
  leavesPage?: boolean;
}): void {
  useMessages.setState(({ errors }) => {
    if (errors.some((error) => error.message === message))
      return {
        errors: errors.map((error) => (error.message === message ? { ...error, repeats: error.repeats + 1, leavesPage } : error)),
      };
    return { errors: [...errors, { id: nextId++, title, message, stays, leavesPage, repeats: 0 }].slice(-MOST_ERRORS) };
  });
}

export function closeError(id: number): void {
  useMessages.setState(({ errors }) => ({ errors: errors.filter((error) => error.id !== id) }));
}

export function clearErrors(): void {
  if (useMessages.getState().errors.length) useMessages.setState({ errors: [] });
}

/** Moving to another page clears the errors, except those raised by the move itself. */
export function clearErrorsOnPageChange(): void {
  useMessages.setState(({ errors }) => ({
    errors: errors.filter((error) => error.leavesPage).map((error) => ({ ...error, leavesPage: false })),
  }));
}

/** Anything that goes right also clears the errors. */
export function showSuccess(message: string): void {
  useMessages.setState({ errors: [], success: { id: nextId++, message } });
}

export function closeSuccess(id: number): void {
  useMessages.setState(({ success }) => (success?.id === id ? { success: null } : {}));
}
