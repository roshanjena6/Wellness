import { getData } from "@/data/stores/dataStore";
import {
  addGroup as add,
  checkGroupName,
  deleteGroup as remove,
  groupsOf,
  renameGroup as rename,
  type GroupKind,
} from "@/domain/groups";
import { refuse, type Result } from "@/domain/result";
import { changeAndRecord, companyAdmin } from "../admin";

const admin = () => companyAdmin("manageGroups");
const gone = () => refuse("That group is no longer there.", "No longer available");

export function addGroup(kind: GroupKind, typed: string): Result<{ name: string }> {
  const can = admin();
  if (!can.ok) return can;
  const name = typed.trim();
  const good = checkGroupName(getData(), can.company, name);
  if (!good.ok) return good;
  changeAndRecord(can, can.company.id, `Added ${kind} ${name}`, (data) => add(data, can.company.id, kind, name));
  return { ok: true, name };
}

export function renameGroup(kind: GroupKind, old: string, typed: string): Result {
  const can = admin();
  if (!can.ok) return can;
  if (!groupsOf(getData(), can.company, kind).some((group) => group.name === old)) return gone();
  const name = typed.trim();
  const good = checkGroupName(getData(), can.company, name, old);
  if (!good.ok || name === old) return good;
  changeAndRecord(can, can.company.id, `Renamed ${old} to ${name}`, (data) =>
    rename(data, can.company.id, kind, old, name),
  );
  return good;
}

export function deleteGroup(kind: GroupKind, name: string): Result {
  const can = admin();
  if (!can.ok) return can;
  const group = groupsOf(getData(), can.company, kind).find((item) => item.name === name);
  if (!group) return gone();
  if (!group.canDelete) return refuse("Only empty groups added here can be deleted.", "Not deleted");
  changeAndRecord(can, can.company.id, `Deleted ${name}`, (data) => remove(data, can.company.id, kind, name));
  return can;
}
