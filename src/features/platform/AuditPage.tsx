import { useShell } from "@/app/shell/useShell";
import { PageGrid, Panel } from "@/components/Panel";
import { useDataStore } from "@/data/stores/dataStore";
import { AuditTable } from "../activity/AuditTable";

export function AuditPage() {
  const { zone } = useShell();
  const audit = useDataStore((state) => state.data.audit);
  const companies = useDataStore((state) => state.data.companies);
  return (
    <PageGrid>
      <Panel>
        <AuditTable entries={audit} companies={companies} zone={zone} />
      </Panel>
    </PageGrid>
  );
}
