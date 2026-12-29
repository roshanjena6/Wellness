import { updateData } from "@/data/stores/dataStore";
import { changeProfile } from "@/domain/profiles";
import type { Result } from "@/domain/result";
import type { EnergyUnit } from "@/domain/types";
import { ownProfile } from "../ownProfile";

/** Applies on every page. */
export function setEnergyUnit(energyUnit: EnergyUnit): Result {
  const own = ownProfile("changeOwnWellness");
  if (!own.ok) return own;
  updateData((data) => changeProfile(data, own.profileId, (profile) => ({ ...profile, energyUnit })));
  return { ok: true };
}
