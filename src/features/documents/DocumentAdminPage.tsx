import { useRef, useState, type Ref } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import editorStyles from "@/components/editor.module.css";
import { Field, FieldRow, Select, TextArea } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { Switch } from "@/components/Switch";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { groupNames } from "@/domain/groups";
import type { LibraryDocument } from "@/domain/types";
import { removeDocument, saveDocument } from "./adminService";

const kinds = ["Company resource", "Guide", "Training", "Policy", "Video"].map((value) => ({ value, label: value }));
const readers = [
  { value: "", label: "Any role" },
  { value: "company", label: "Company admins only" },
];

function describe({ kind, file, audience, role, opens }: LibraryDocument): string {
  const who = role === "company" ? "Company admins only" : audience ? `${audience} only` : "Everyone";
  const where = role === "company" && audience ? `, ${audience}` : "";
  return `${kind}${file ? `, ${file.name}` : ""}. ${who}${where}. Opened ${opens} ${opens === 1 ? "time" : "times"}.`;
}

/** For one company, or for everyone when a Platform admin opens it. */
export function DocumentAdminPage() {
  const { role, company } = useShell();
  const data = useDataStore((state) => state.data);
  const { id, key, form, heading, edit, done } = useEditor();
  const listHeading = useRef<HTMLHeadingElement>(null);
  const scope = role === "super" ? "all" : company.id;
  const own = data.documents.filter((item) => item.scope === scope);
  const editing = own.find((item) => item.id === id) ?? null;
  const departments = groupNames(data, company, "department");
  const teams = groupNames(data, company, "team");
  // Its group may have been deleted since. It still has to show, or saving would open the document to everyone.
  const lost = editing && ![...departments, ...teams, ""].includes(editing.audience) ? [editing.audience] : [];
  const audiences = [
    { value: "", label: "Everyone at the company" },
    ...[...departments, ...lost].map((name) => ({ value: name, label: `${name} only` })),
    ...teams.map((name) => ({ value: name, label: `Team ${name} only` })),
  ];
  return (
    <PageGrid>
      <Panel>
        <h2 ref={heading} tabIndex={-1} className={layout.landing}>
          {editing ? "Edit document" : "Add a document"} <InfoNote note="files" />
        </h2>
        <DocumentForm
          key={key}
          ref={form}
          document={editing}
          audiences={scope === "all" ? null : audiences}
          onDone={done}
        />
      </Panel>
      <Panel>
        <h2 ref={listHeading} tabIndex={-1} className={layout.landing}>
          {scope === "all" ? "Shared documents" : "Your documents"}
        </h2>
        {own.length === 0 && <p>No documents yet.</p>}
        <ItemList>
          {own.map((document) => (
            <Item
              key={document.id}
              action={
                <div className={layout.row}>
                  <Button
                    variant="text"
                    aria-label={`Edit ${document.title}`}
                    onClick={() => {
                      edit(document.id);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="text"
                    aria-label={`Remove ${document.title}`}
                    onClick={() => {
                      void removeDocument(document.id).then((result) => {
                        if (!result.ok) {
                          showError(result);
                          return;
                        }
                        showSuccess("Document removed");
                        if (document.id === id) done();
                        else listHeading.current?.focus({ preventScroll: true });
                      });
                    }}
                  >
                    Remove
                  </Button>
                </div>
              }
            >
              <strong>{document.title}</strong>
              <span className="muted">{describe(document)}</span>
            </Item>
          ))}
        </ItemList>
      </Panel>
    </PageGrid>
  );
}

function DocumentForm({
  ref,
  document,
  audiences,
  onDone,
}: {
  ref: Ref<HTMLFormElement>;
  document: LibraryDocument | null;
  /** Null for documents everyone on WorkWell can see. */
  audiences: { value: string; label: string }[] | null;
  onDone: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const { form, field } = useForm({
    save: (valueOf) =>
      saveDocument(document?.id ?? null, {
        title: valueOf("title"),
        kind: valueOf("kind"),
        audience: valueOf("audience"),
        role: valueOf("role") === "company" ? "company" : "",
        body: valueOf("body"),
        link: valueOf("link"),
        allowDownload: valueOf("allowDownload") !== "",
        file,
      }),
    onSaved() {
      showSuccess(document ? "Document saved" : "Document added");
      onDone();
    },
  });
  return (
    <form {...form} ref={ref}>
      <FieldRow>
        <Field label="Title" autoComplete="off" defaultValue={document?.title} {...field("title")} />
        <Select label="Type" options={kinds} defaultValue={document?.kind} {...field("kind")} />
        {audiences && (
          <Select label="Who can see it" options={audiences} defaultValue={document?.audience} {...field("audience")} />
        )}
        <Select label="Role" options={readers} defaultValue={document?.role} {...field("role")} />
      </FieldRow>
      <FieldRow>
        <Field
          label="File"
          type="file"
          accept=".pdf,image/*,.txt,.csv,.doc,.docx,.xls,.xlsx"
          {...field("file")}
          onChange={({ target }) => {
            setFile(target.files?.[0] ?? null);
          }}
        />
        <Field
          label="Link (optional)"
          inputMode="url"
          placeholder="https://"
          defaultValue={document?.link}
          {...field("link")}
        />
      </FieldRow>
      <div className={editorStyles.area}>
        <TextArea label="Text (optional)" defaultValue={document?.body} {...field("body")} />
      </div>
      <Switch name="allowDownload" defaultChecked={document?.allowDownload ?? true}>
        Allow downloads
      </Switch>
      <div className={layout.row}>
        <Button type="submit" variant="primary">
          {document ? "Save document" : "Add document"}
        </Button>
        {document && (
          <Button variant="text" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
