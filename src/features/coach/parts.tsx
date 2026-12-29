import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { Panel } from "@/components/Panel";
import type { Id } from "@/domain/types";
import { switchPublished, type ContentKind } from "./service";

const names: Record<ContentKind, string> = { programs: "Program", recipes: "Recipe", mealPlans: "Meal plan" };

export const EditButton = ({ title, onClick }: { title: string; onClick: () => void }) => (
  <Button aria-haspopup="dialog" aria-label={`Edit ${title}`} onClick={onClick}>
    Edit
  </Button>
);

export const ListTop = ({ heading, add, onAdd }: { heading: string; add: string; onAdd: () => void }) => (
  <div className={`${layout.between} ${layout.top}`}>
    <h2>{heading}</h2>
    <Button variant="primary" aria-haspopup="dialog" onClick={onAdd}>
      {add}
    </Button>
  </div>
);

/** Everything of one kind, hidden or not. */
export const ContentList = ({
  heading,
  kind,
  items,
  add,
  onAdd,
  onEdit,
  children,
}: {
  heading: string;
  kind: ContentKind;
  items: readonly { id: Id; title: string; published: boolean }[];
  /** The button that adds one, such as "New recipe". */
  add: string;
  onAdd: () => void;
  onEdit: (id: Id) => void;
  /** The dialog. */
  children: ReactNode;
}) => (
  <Panel>
    <ListTop heading={heading} add={add} onAdd={onAdd} />
    {items.length === 0 && <p>None yet. Choose {add} to publish one.</p>}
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
    {children}
  </Panel>
);

/** What a number field holds. Empty is NaN, so it is never taken for 0. */
export const numberIn = (text: string): number => (text.trim() ? Number(text) : Number.NaN);

export const optionsFrom = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/** The chosen value, if it is one of the choices. */
export const chosen = <Value extends string>(values: readonly Value[], value: string, fallback: Value): Value =>
  values.find((item) => item === value) ?? fallback;
