import type { AppData, AppNotification, EmployeeProfile } from "@/domain/types";
import { isEmployeeProfile } from "./appDataCheck";
import { instant, number, shape, text, type Check } from "./checks";
import { migrate } from "./migrations";

/** What Export my data writes. */
export interface ExportedData {
  exportedAt: string;
  email: string;
  profile: EmployeeProfile;
  notifications: AppNotification[];
}
export type ReadExport = { state: "ok"; exported: ExportedData } | { state: "damaged" } | { state: "newer" };

interface Outside {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  account: { email: string };
  profile: object;
  notifications: unknown[];
}
const isObject: Check<object> = (value): value is object =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isList: Check<unknown[]> = (value): value is unknown[] => Array.isArray(value);
const isOutside = shape<Outside>({
  app: text,
  schemaVersion: number,
  exportedAt: instant,
  account: shape<Outside["account"]>({ email: text }),
  profile: isObject,
  notifications: isList,
});
const ID = "imported";

/** Reads an exported file from this version or an older one. `current` lends the rest of the data, so the usual migrations and checks apply. */
export function readExport(content: string, current: AppData): ReadExport {
  let file: unknown;
  try {
    file = JSON.parse(content);
  } catch {
    return { state: "damaged" };
  }
  if (!isOutside(file) || file.app !== "WorkWell") return { state: "damaged" };
  if (file.schemaVersion > current.schemaVersion) return { state: "newer" };
  const data = migrate({
    ...current,
    schemaVersion: file.schemaVersion,
    profiles: { [ID]: file.profile },
    notifications: { [ID]: file.notifications },
  });
  const profile = data?.profiles[ID];
  if (!data || !isEmployeeProfile(profile)) return { state: "damaged" };
  return {
    state: "ok",
    exported: {
      exportedAt: file.exportedAt,
      email: file.account.email,
      profile,
      notifications: data.notifications[ID] ?? [],
    },
  };
}
