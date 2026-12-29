import { getNow } from "@/data/stores/clockStore";
import { sendAnnouncement as send } from "@/domain/broadcast";
import { refuse, type Result } from "@/domain/result";
import { changeAndRecord, publisher } from "../admin";

export function sendAnnouncement(input: { title: string; body: string }): Result<{ recipients: number }> {
  const can = publisher("sendAnnouncements");
  if (!can.ok) return can;
  const title = input.title.trim();
  const body = input.body.trim();
  if (!title || !body) return refuse("Add a title and a message", undefined, title ? "body" : "title");
  let recipients = 0;
  changeAndRecord(can, can.scope, `Sent announcement “${title}”`, (data) => {
    const sent = send(data, can.scope, getNow(), { title, body });
    recipients = sent.recipients;
    return sent.data;
  });
  return { ok: true, recipients };
}
