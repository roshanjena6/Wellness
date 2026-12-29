import { getData } from "@/data/stores/dataStore";
import { normaliseHex, NOT_A_COLOUR } from "@/domain/branding";
import { checkCompanyName } from "@/domain/companies";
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
  const good = checkCompanyName(getData().companies, name, id, TITLE);
  if (!good.ok) return good;
  const primaryColor = normaliseHex(input.primary);
  const highlightColor = normaliseHex(input.highlight);
  if (!primaryColor || !highlightColor)
    return refuse(NOT_A_COLOUR, TITLE, primaryColor ? "highlight" : "primary");
  changeAndRecord(can, id, "Updated branding", (data) =>
    changeCompany(data, id, (company) => ({ ...company, name, primaryColor, highlightColor, logo: input.logo })),
  );
  return can;
}
