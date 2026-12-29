import { useState } from "react";
import { Pager } from "@/components/Pager";
import { ScrollTable } from "@/components/ScrollTable";
import { clampPage } from "@/domain/paging";
import { formatDate, formatMinutes, toLocalTime } from "@/domain/time";
import type { AuditEntry, Company, TimeZoneName } from "@/domain/types";

const PAGE_SIZE = 20;

export function AuditTable({
  entries,
  companies,
  zone,
}: {
  entries: readonly AuditEntry[];
  companies: readonly Company[];
  zone: TimeZoneName;
}) {
  const [wantedPage, setPage] = useState(0);
  const page = clampPage(wantedPage, entries.length, PAGE_SIZE);
  if (!entries.length) return <p>No actions recorded yet.</p>;
  return (
    <>
      <ScrollTable label="Actions" headings={["When", "Who", "Company", "Action"]}>
        {entries.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(({ id, at, actor, companyId, action }) => {
          const time = toLocalTime(at, zone);
          return (
            <tr key={id}>
              <td>
                {formatDate(time)}, {formatMinutes(time.minuteOfDay)}
              </td>
              <td>{actor}</td>
              <td>{companies.find((company) => company.id === companyId)?.name}</td>
              <td>{action}</td>
            </tr>
          );
        })}
      </ScrollTable>
      <Pager page={page} size={PAGE_SIZE} total={entries.length} noun="actions" onChange={setPage} />
    </>
  );
}
