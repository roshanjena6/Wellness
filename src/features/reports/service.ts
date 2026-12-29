import { getNow } from "@/data/stores/clockStore";
import { getData } from "@/data/stores/dataStore";
import { engagementReport, reportMonthOf, type Period } from "@/domain/analytics";
import { toCsv } from "@/domain/csv";
import { changeCompany } from "@/domain/groups";
import { reportTable } from "@/domain/reportText";
import type { Result } from "@/domain/result";
import { toLocalTime } from "@/domain/time";
import { changeAndRecord, companyAdmin } from "../admin";

export const groupSizes = [5, 10, 15, 20, 25] as const;
export type GroupSize = (typeof groupSizes)[number];

export function setMinGroupSize(size: GroupSize): Result {
  const can = companyAdmin("viewReports");
  if (!can.ok) return can;
  changeAndRecord(can, can.company.id, `Set smallest report group to ${size}`, (data) =>
    changeCompany(data, can.company.id, (company) => ({ ...company, minGroupSize: size })),
  );
  return can;
}

/** The same figures as the page, with small groups left out. */
export function exportReport(period: Period): Result<{ fileName: string; content: string }> {
  const can = companyAdmin("viewReports");
  if (!can.ok) return can;
  const { company } = can;
  const month = reportMonthOf(toLocalTime(getNow(), company.timeZone));
  const content = toCsv(reportTable(engagementReport(getData(), company, month, period)));
  changeAndRecord(can, company.id, "Exported a report");
  return { ok: true, fileName: "workwell-report.csv", content };
}
