import { getData } from "@/data/stores/dataStore";
import { normaliseHex, NOT_A_COLOUR } from "@/domain/branding";
import { changeCompany } from "@/domain/groups";
import { refuse, type Result } from "@/domain/result";
import type { CompanyLogo } from "@/domain/types";
import { changeAndRecord, companyAdmin } from "../admin";

const TITLE = "Branding not saved";

export function saveBranding(input: {
  name: string;
  primary: string;
  highlight: string;
  logo: CompanyLogo | null;
}): Result {
  const can = companyAdmin("changeBranding");
  if (!can.ok) return can;
  const { id } = can.company;
  const name = input.name.trim();
  if (!name) return refuse("Enter a name", TITLE, "name");
  if (getData().companies.some((item) => item.id !== id && item.name.toLowerCase() === name.toLowerCase()))
    return refuse("A company with that name already exists", TITLE, "name");
  const primaryColor = normaliseHex(input.primary);
  const highlightColor = normaliseHex(input.highlight);
  if (!primaryColor || !highlightColor)
    return refuse(NOT_A_COLOUR, TITLE, primaryColor ? "highlight" : "primary");
  changeAndRecord(can, id, "Updated branding", (data) =>
    changeCompany(data, id, (company) => ({ ...company, name, primaryColor, highlightColor, logo: input.logo })),
  );
  return can;
}
