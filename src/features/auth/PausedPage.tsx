import { usePageHeader } from "@/app/shell/pageHeader";
import { PageGrid, Panel } from "@/components/Panel";

export function PausedPage({ company }: { company: string }) {
  usePageHeader("Access is paused", `${company} is suspended.`);
  return (
    <PageGrid>
      <Panel>
        <p>Its employees and admins can’t sign in. A platform admin can reactivate it under Companies.</p>
      </Panel>
    </PageGrid>
  );
}
