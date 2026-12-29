/** Services and rules answer with one of these. They never show messages themselves. */
export interface Refusal {
  ok: false;
  title: string;
  message: string;
  /** The field to move to, when one is at fault. */
  field?: string;
  /** The message has no timer. */
  stays?: true;
  /** The person is moved to another page too, so the message survives that one change of page. */
  leavesPage?: true;
}
export type Result<Value extends object = object> = ({ ok: true } & Value) | Refusal;

export const refuse = (message: string, title = "Something needs fixing", field?: string): Refusal => ({
  ok: false,
  title,
  message,
  ...(field === undefined ? {} : { field }),
});
