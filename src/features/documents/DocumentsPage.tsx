import { useState } from "react";
import { usePageHeader } from "@/app/shell/pageHeader";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { downloadFile } from "@/components/downloadFile";
import { Field } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { clearErrors, showError } from "@/components/messages/store";
import { OutsideLink } from "@/components/OutsideLink";
import { PageGrid, Panel } from "@/components/Panel";
import { useDataStore } from "@/data/stores/dataStore";
import { documentsFor, isSafeLink } from "@/domain/documents";
import type { Id, LibraryDocument } from "@/domain/types";
import styles from "./documents.module.css";
import { downloadDocument, openDocument } from "./service";
import { useDocumentImage } from "./useDocumentImage";

export function DocumentsPage() {
  const { profile, person, company } = useShell();
  const data = useDataStore((state) => state.data);
  usePageHeader("Documents", `Guides for everyone, plus resources from ${company.name}.`);
  if (!profile || !person) return null;
  return <Library key={profile.id} documents={documentsFor(data, profile.id, person, company.id)} />;
}

function Library({ documents }: { documents: readonly LibraryDocument[] }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Id | null>(null);
  const wanted = search.trim().toLowerCase();
  const shown = documents.filter(({ title, kind }) => `${title} ${kind}`.toLowerCase().includes(wanted));
  return (
    <PageGrid>
      <Panel>
        <div className={styles.top}>
          <Field
            label="Search documents"
            hideLabel
            type="search"
            placeholder="Search documents"
            value={search}
            onChange={({ target }) => {
              setSearch(target.value);
            }}
          />
          <InfoNote note="files" />
        </div>
        <div aria-live="polite">
          {documents.length === 0 && <p>No documents yet. Guides and company resources will show here.</p>}
          {documents.length > 0 && shown.length === 0 && <p>No documents match “{search.trim()}”.</p>}
        </div>
        <ul className={styles.list} aria-label="Documents">
          {shown.map((document) => (
            <DocumentRow
              key={document.id}
              document={document}
              open={open === document.id}
              onToggle={() => {
                if (open === document.id) {
                  setOpen(null);
                  return;
                }
                const result = openDocument(document.id);
                if (!result.ok) {
                  showError(result);
                  return;
                }
                clearErrors();
                setOpen(document.id);
              }}
            />
          ))}
        </ul>
      </Panel>
    </PageGrid>
  );
}

function DocumentRow({
  document,
  open,
  onToggle,
}: {
  document: LibraryDocument;
  open: boolean;
  onToggle: () => void;
}) {
  const { id, title, kind, body, link, file, allowDownload } = document;
  return (
    <li>
      <div className={layout.between}>
        <div>
          <h2 className={styles.name}>{title}</h2>
          <span className="muted">
            {kind}
            {file && `, ${file.name}`}
          </span>
        </div>
        <Button aria-expanded={open} aria-label={`${open ? "Close" : "Open"} ${title}`} onClick={onToggle}>
          {open ? "Close" : "Open"}
        </Button>
      </div>
      {open && (
        <div className={layout.box}>
          {body && <p className={styles.body}>{body}</p>}
          {isSafeLink(link) && (
            <p>
              <OutsideLink href={link}>
                Open the link
              </OutsideLink>
            </p>
          )}
          {file?.mimeType.startsWith("image/") && <Picture id={id} fileId={file.fileId} title={title} />}
          {allowDownload ? (
            <Button
              onClick={() => {
                void downloadDocument(id).then((result) => {
                  if (result.ok) downloadFile(result.fileName, result.content, "text/plain;charset=utf-8");
                  else showError(result);
                });
              }}
            >
              {file ? "Download file" : "Download as text"}
            </Button>
          ) : (
            <p className="muted small">Viewing only. Downloads are turned off.</p>
          )}
        </div>
      )}
    </li>
  );
}

function Picture({ id, fileId, title }: { id: Id; fileId: Id; title: string }) {
  const image = useDocumentImage(id, fileId);
  if (image.state === "loading") return <p className="muted">Loading the picture…</p>;
  if (image.state === "failed") return <p>{image.message}</p>;
  return <img className={styles.image} src={image.url} alt={title} />;
}
