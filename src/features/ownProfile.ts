import { getData } from "@/data/stores/dataStore";
import { currentViewer } from "@/data/stores/sessionStore";
import { authorise, notAllowed, type Action, type Viewer } from "@/domain/permissions";
import { profileIdFor } from "@/domain/profiles";
import type { Result } from "@/domain/result";
import type { Company, EmployeeProfile, Id } from "@/domain/types";

interface OwnProfile {
  viewer: Viewer;
  company: Company;
  profileId: Id;
  profile: EmployeeProfile;
}

/** Only the person themselves, in the Employee role, can reach their wellness data. Checks the action too. */
export function ownProfile(action: Action): Result<OwnProfile> {
  const { companies, profiles } = getData();
  const viewer = currentViewer();
  const allowed = authorise(viewer, action, companies);
  if (!allowed.ok) return allowed;
  const company = companies.find((item) => item.id === viewer?.companyId);
  if (!viewer || !company || viewer.role !== "employee") return notAllowed();
  const profileId = profileIdFor(viewer.person, company);
  const profile = profileId ? profiles[profileId] : undefined;
  return profileId && profile ? { ok: true, viewer, company, profileId, profile } : notAllowed();
}
