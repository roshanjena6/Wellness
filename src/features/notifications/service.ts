import { getNow } from "@/data/stores/clockStore";
import { getData, updateData } from "@/data/stores/dataStore";
import { currentViewer } from "@/data/stores/sessionStore";
import { inboxKeyFor, markRead } from "@/domain/notifications";
import { authorise } from "@/domain/permissions";
import type { Result } from "@/domain/result";
import type { Id } from "@/domain/types";

/** Marks one of the person's own notifications as read, or all of them. */
export function markAsRead(id?: Id): Result {
  const viewer = currentViewer();
  const allowed = authorise(viewer, "useOwnAccount", getData().companies);
  if (allowed.ok && viewer) updateData((data) => markRead(data, inboxKeyFor(data, viewer), getNow(), id));
  return allowed;
}
