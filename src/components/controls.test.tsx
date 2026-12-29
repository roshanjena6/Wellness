import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { ColourField } from "./ColourField";
import { CompanyLogo } from "./CompanyLogo";
import { Field } from "./Field";
import { Pager } from "./Pager";

it("ties a field to its label and error", () => {
  render(<Field label="Work email" error="Enter your work email" />);
  const input = screen.getByLabelText("Work email");
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription("Enter your work email");
});

it("pages through a long list", async () => {
  const onChange = vi.fn();
  const { rerender } = render(<Pager page={0} size={10} total={258} noun="entries" onChange={onChange} />);
  expect(screen.getByText("Showing 1 to 10 of 258 entries")).toBeVisible();
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(onChange).toHaveBeenLastCalledWith(1);
  await userEvent.click(screen.getByRole("button", { name: "Page 26" }));
  expect(onChange).toHaveBeenLastCalledWith(25);
  rerender(<Pager page={99} size={10} total={258} noun="entries" onChange={onChange} />);
  expect(screen.getByText("Showing 251 to 258 of 258 entries")).toBeVisible();
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
});
it("needs no buttons for one page and shows nothing for none", () => {
  const { container, rerender } = render(<Pager page={0} size={10} total={8} noun="people" onChange={vi.fn()} />);
  expect(screen.getByText("Showing all 8 people")).toBeVisible();
  expect(screen.queryByRole("button")).toBeNull();
  rerender(<Pager page={0} size={10} total={0} noun="people" onChange={vi.fn()} />);
  expect(container).toBeEmptyDOMElement();
});

function Colour() {
  const [value, setValue] = useState("#2C7965");
  return <ColourField label="Main colour" description="Buttons" value={value} onChange={setValue} showContrast />;
}
it("keeps what was typed in a colour field and explains a mistake", async () => {
  const user = userEvent.setup();
  render(<Colour />);
  const input = screen.getByRole("textbox", { name: "Main colour" });
  await user.clear(input);
  await user.type(input, "zz");
  expect(input).toHaveValue("zz");
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription("Enter a HEX colour, such as #2C7965");
  await user.clear(input);
  await user.type(input, "abc");
  await user.tab();
  expect(input).toHaveValue("#AABBCC");
  fireEvent.change(screen.getByLabelText("Main colour, colour picker"), { target: { value: "#123456" } });
  expect(input).toHaveValue("#123456");
});

it("falls back to initials when a logo is missing, wide in a small menu, or broken", () => {
  const wide = { dataUrl: "data:image/png;base64,AA", aspectRatio: 4 };
  const { container, rerender } = render(<CompanyLogo name="Red Gum Logistics" logo={null} />);
  expect(screen.getByText("RG")).toBeInTheDocument();
  rerender(<CompanyLogo name="Red Gum Logistics" logo={wide} />);
  expect(container.querySelector("img")).toHaveAttribute("src", wide.dataUrl);
  rerender(<CompanyLogo name="Red Gum Logistics" logo={wide} compact />);
  expect(screen.getByText("RG")).toBeInTheDocument();
  rerender(<CompanyLogo name="Red Gum Logistics" logo={wide} />);
  fireEvent.error(container.querySelector("img") as HTMLImageElement);
  expect(screen.getByText("RG")).toBeInTheDocument();
});
