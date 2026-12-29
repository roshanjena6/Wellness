import { Button } from "@/components/Button";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { Panel } from "@/components/Panel";
import type { Id } from "@/domain/types";
import { switchPublished, type ContentKind } from "./service";

const names: Record<ContentKind, string> = { programs: "Program", recipes: "Recipe", mealPlans: "Meal plan" };

/** Saves the form above the list. Cancel shows only while editing. */
export const FormButtons = ({ submit, onCancel }: { submit: string; onCancel: (() => void) | null }) => (
  <div className={layout.row}>
    <Button type="submit" variant="primary">
      {submit}
    </Button>
    {onCancel && (
      <Button variant="text" onClick={onCancel}>
        Cancel
      </Button>
    )}
  </div>
);

export const EditButton = ({ title, onClick }: { title: string; onClick: () => void }) => (
  <Button aria-label={`Edit ${title}`} onClick={onClick}>
    Edit
  </Button>
);

/** Everything of one kind, hidden or not. */
export const ContentList = ({
  heading,
  kind,
  items,
  onEdit,
}: {
  heading: string;
  kind: ContentKind;
  items: readonly { id: Id; title: string; published: boolean }[];
  onEdit: (id: Id) => void;
}) => (
  <Panel>
    <h2>{heading}</h2>
    {items.length === 0 && <p>None yet. Publish one above.</p>}
    <ItemList>
      {items.map(({ id, title, published }) => (
        <Item
          key={id}
          action={
            <div className={layout.row}>
              <EditButton
                title={title}
                onClick={() => {
                  onEdit(id);
                }}
              />
              <Button
                aria-label={`${published ? "Hide" : "Publish"} ${title}`}
                onClick={() => {
                  const result = switchPublished(kind, id);
                  if (result.ok) showSuccess(`${names[kind]} ${published ? "hidden" : "published"}`);
                  else showError(result);
                }}
              >
                {published ? "Hide" : "Publish"}
              </Button>
            </div>
          }
        >
          <strong>{title}</strong>
          <span className="muted">{published ? "Published" : "Hidden"}</span>
        </Item>
      ))}
    </ItemList>
  </Panel>
);

/** What a number field holds. Empty is NaN, so it is never taken for 0. */
export const numberIn = (text: string): number => (text.trim() ? Number(text) : Number.NaN);

export const optionsFrom = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/** The chosen value, if it is one of the choices. */
export const chosen = <Value extends string>(values: readonly Value[], value: string, fallback: Value): Value =>
  values.find((item) => item === value) ?? fallback;
