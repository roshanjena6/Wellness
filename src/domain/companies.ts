import { NEW_COMPANY_COLOURS, NOT_A_COLOUR, normaliseHex } from "./branding";
import { newId } from "./id";
import { refuse, type Result } from "./result";
import { dayIn } from "./time";
import type { Company, Id, IsoInstant, TimeZoneName } from "./types";

export const TIME_ZONES: readonly TimeZoneName[] = [
  "Adelaide",
  "Brisbane",
  "Darwin",
  "Hobart",
  "Melbourne",
  "Perth",
  "Sydney",
];

/** Names are unique, whatever the capitals. `ownId` is the company being renamed. */
export function checkCompanyName(
  companies: readonly Company[],
  name: string,
  ownId: Id | null,
  title?: string,
): Result {
  if (!name.trim()) return refuse("Enter a name", title, "name");
  const isTaken = companies.some(
    (company) => company.id !== ownId && company.name.toLowerCase() === name.trim().toLowerCase(),
  );
  return isTaken ? refuse("A company with that name already exists", title, "name") : { ok: true };
}

/** Starts with nobody, no groups and no history. It counts from the month it joins, on the platform’s own clock. */
export function newCompany(
  { name, timeZone, colour }: { name: string; timeZone: TimeZoneName; colour: string },
  now: IsoInstant,
): Result<{ company: Company }> {
  const primaryColor = normaliseHex(colour);
  if (!primaryColor) return refuse(NOT_A_COLOUR, "Company not added", "colour");
  return {
    ok: true,
    company: {
      id: newId(),
      name: name.trim(),
      primaryColor,
      highlightColor: NEW_COMPANY_COLOURS.highlight,
      logo: null,
      joinedMonth: dayIn(now, "Brisbane").slice(0, 7),
      timeZone,
      status: "active",
      minGroupSize: 10,
      sampleDepartments: [],
      extraDepartments: [],
      teams: [],
      sampleProfileId: null,
    },
  };
}
