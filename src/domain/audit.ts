import { newId } from "./id";
import type { AppData, Id, IsoInstant, Role } from "./types";

const actors: Record<Role, string> = {
  employee: "Employee",
  company: "Company admin",
  coach: "Coach",
  super: "Platform admin",
};

/** Newest first. Records the role, never the person's name. */
export const recordAudit = (
  data: AppData,
  now: IsoInstant,
  { role, companyId, action }: { role: Role; companyId: Id | null; action: string },
): AppData => ({
  ...data,
  audit: [{ id: newId(), at: now, companyId, actor: actors[role], action }, ...data.audit],
});
