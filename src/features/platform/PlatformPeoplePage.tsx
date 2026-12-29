import { usePageHeader } from "@/app/shell/pageHeader";
import { useShell } from "@/app/shell/useShell";
import { PeoplePage } from "../people/PeoplePage";

/** The company's own People page, for the company chosen at the top. */
export function PlatformPeoplePage() {
  const { company } = useShell();
  usePageHeader("People", `Managing ${company.name}. Switch company at the top.`);
  return <PeoplePage key={company.id} />;
}
