import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { Dropdown } from "./Dropdown";

const options = [
  { value: "employee", label: "Employee", icon: "you" },
  { value: "company", label: "Company admin", icon: "comps" },
  { value: "coach", label: "Coach", icon: "clip" },
] as const;
type Value = (typeof options)[number]["value"];
const onChange = vi.fn();

function Example() {
  const [value, setValue] = useState<Value>("employee");
  return (
    <Dropdown
      label="Role"
      heading="Switch role"
      options={options}
      value={value}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}
const button = () => screen.getByRole("button", { name: /^Role/ });
const activeOption = () =>
  document.getElementById(screen.getByRole("listbox").getAttribute("aria-activedescendant") ?? "")?.textContent;

beforeEach(() => {
  onChange.mockClear();
  render(<Example />);
});

it("opens on the current option and chooses with the keyboard", async () => {
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard("{ArrowDown}");
  expect(activeOption()).toContain("Employee");
  await user.keyboard("{ArrowDown}{Enter}");
  expect(onChange).toHaveBeenCalledExactlyOnceWith("company");
  expect(button()).toHaveFocus();
  expect(button()).toHaveAccessibleName("Role: Company admin");
});
it("supports wrap, Home, End and typing a name", async () => {
  const user = userEvent.setup();
  await user.click(button());
  await user.keyboard("{ArrowUp}");
  expect(activeOption()).toContain("Coach");
  await user.keyboard("{Home}");
  expect(activeOption()).toContain("Employee");
  await user.keyboard("{End}");
  expect(activeOption()).toContain("Coach");
  await user.keyboard("com");
  expect(activeOption()).toContain("Company admin");
});
it("closes with Escape and returns focus without choosing", async () => {
  const user = userEvent.setup();
  await user.click(button());
  await user.keyboard("{ArrowDown}{Escape}");
  expect(button()).toHaveFocus();
  expect(button()).toHaveAttribute("aria-expanded", "false");
  expect(onChange).not.toHaveBeenCalled();
});
it("chooses with a click and closes with a press outside", async () => {
  const user = userEvent.setup();
  await user.click(button());
  await user.click(screen.getByRole("option", { name: /Coach/ }));
  expect(onChange).toHaveBeenCalledWith("coach");
  await user.click(button());
  await user.click(document.body);
  expect(button()).toHaveAttribute("aria-expanded", "false");
});
