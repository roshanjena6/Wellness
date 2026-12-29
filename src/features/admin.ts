import { getNow } from "@/data/stores/clockStore";
import { getData, updateData } from "@/data/stores/dataStore";
import { currentViewer } from "@/data/stores/sessionStore";
import { recordAudit } from "@/domain/audit";
import { authorise, notAllowed, type Action, type Viewer } from "@/domain/permissions";
import type { Result } from "@/domain/result";
import type { AppData, Company, Id } from "@/domain/types";

export interface Admin {
  viewer: Viewer;
  company: Company;
}
/** For what an admin changes in the company they have chosen. Checks the action too. */
export function companyAdmin(action: Action): Result<Admin> {
  const { companies } = getData();
  const viewer = currentViewer();
  const allowed = authorise(viewer, action, companies, viewer?.companyId);
  if (!allowed.ok) return allowed;
  const company = companies.find((item) => item.id === viewer?.companyId);
  return viewer && company ? { ok: true, viewer, company } : notAllowed();
}

/** For what is published to one company by its admin, or to everyone by a Platform admin. */
export function publisher(action: Action): Result<{ viewer: Viewer; scope: Id | "all" }> {
  const viewer = currentViewer();
  const scope = viewer?.role === "super" ? "all" : (viewer?.companyId ?? "all");
  const allowed = authorise(viewer, action, getData().companies, scope);
  if (!allowed.ok) return allowed;
  return viewer ? { ok: true, viewer, scope } : notAllowed();
}

/** For what every company shares, such as content and badges, and for the companies themselves. */
export function platformWide(action: Action): Result<{ viewer: Viewer }> {
  const viewer = currentViewer();
  const allowed = authorise(viewer, action, getData().companies);
  if (!allowed.ok) return allowed;
  return viewer ? { ok: true, viewer } : notAllowed();
}

/** Makes the change and records it, in one step. */
export function changeAndRecord(
  { viewer }: { viewer: Viewer },
  scope: Id | "all",
  action: string,
  change: (data: AppData) => AppData = (data) => data,
): void {
  updateData((data) =>
    recordAudit(change(data), getNow(), { role: viewer.role, companyId: scope === "all" ? null : scope, action }),
  );
}
