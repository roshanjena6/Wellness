import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Messages } from "./Messages";
import { clearErrors, showError, showSuccess, useMessages } from "./store";

const errors = () => useMessages.getState().errors.map((error) => error.message);
const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};
const raise = (...messages: string[]) => {
  act(() => {
    messages.forEach((message) => {
      showError({ message });
    });
  });
};

beforeEach(() => {
  vi.useFakeTimers();
  useMessages.setState({ errors: [], success: null });
  render(<Messages />);
});
afterEach(() => {
  vi.useRealTimers();
});

it("shows the title and message, and closes on request", () => {
  raise("Enter your password");
  expect(screen.getByRole("alert")).toHaveTextContent("Something needs fixing");
  fireEvent.click(screen.getByRole("button", { name: "Close this message" }));
  expect(errors()).toEqual([]);
});
it("goes away after nine seconds", () => {
  raise("One");
  wait(8900);
  expect(errors()).toEqual(["One"]);
  wait(200);
  expect(errors()).toEqual([]);
});
it("pauses while pointed at and then carries on", () => {
  raise("One");
  wait(5000);
  fireEvent.mouseEnter(screen.getByRole("alert"));
  wait(20000);
  expect(errors()).toEqual(["One"]);
  fireEvent.mouseLeave(screen.getByRole("alert"));
  wait(4200);
  expect(errors()).toEqual([]);
});
it("restarts the time for a repeat instead of stacking", () => {
  raise("One");
  wait(8000);
  raise("One");
  expect(errors()).toEqual(["One"]);
  wait(8000);
  expect(errors()).toEqual(["One"]);
  wait(1200);
  expect(errors()).toEqual([]);
});
it("shows three at most, newest last", () => {
  raise("One", "Two", "Three", "Four");
  expect(errors()).toEqual(["Two", "Three", "Four"]);
});
it("keeps a stubborn error until something goes right", () => {
  act(() => {
    showError({ message: "Deactivated", stays: true });
  });
  wait(60000);
  expect(errors()).toEqual(["Deactivated"]);
  act(() => {
    showSuccess("Changes saved");
  });
  expect(errors()).toEqual([]);
  expect(screen.getByRole("status")).toHaveTextContent("Changes saved");
  wait(4300);
  expect(useMessages.getState().success).toBeNull();
});
it("clears on request", () => {
  raise("One");
  act(clearErrors);
  expect(errors()).toEqual([]);
});
