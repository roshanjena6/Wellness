import { useShell } from "@/app/shell/useShell";
import { PageGrid, Panel } from "@/components/Panel";
import { useDataStore } from "@/data/stores/dataStore";
import { AuditTable } from "./AuditTable";

export function ActivityPage() {
  const { company, zone } = useShell();
  const audit = useDataStore((state) => state.data.audit);
  return (
    <PageGrid>
      <Panel>
        <AuditTable entries={audit.filter((entry) => entry.companyId === company.id)} companies={[company]} zone={zone} />
      </Panel>
    </PageGrid>
  );
}
