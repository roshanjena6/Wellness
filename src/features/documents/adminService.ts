import { getData, repository } from "@/data/stores/dataStore";
import { checkDocument } from "@/domain/documents";
import { newId } from "@/domain/id";
import type { Viewer } from "@/domain/permissions";
import { refuse, type Result } from "@/domain/result";
import type { Id, LibraryDocument } from "@/domain/types";
import { changeAndRecord, publisher } from "../admin";

export type DocumentInput = Pick<
  LibraryDocument,
  "title" | "kind" | "audience" | "role" | "body" | "link" | "allowDownload"
> & { file: File | null };
const admin = () => publisher("manageDocuments");

function findOwn(id: Id): Result<{ viewer: Viewer; scope: Id | "all"; document: LibraryDocument }> {
  const can = admin();
  if (!can.ok) return can;
  const document = getData().documents.find((item) => item.id === id && item.scope === can.scope);
  return document ? { ...can, document } : refuse("That document is no longer there.", "No longer available");
}

/** The document no longer points at the file, so one that can't be deleted only takes up room. */
async function dropFile(id: Id | undefined): Promise<void> {
  if (id !== undefined) await repository.deleteFile(id).catch(() => undefined);
}

/** Adds one when `id` is null. */
export async function saveDocument(id: Id | null, input: DocumentInput): Promise<Result> {
  const target = () => (id === null ? admin() : findOwn(id));
  const before = target();
  if (!before.ok) return before;
  const { file, ...typed } = input;
  const details = { ...typed, title: typed.title.trim(), body: typed.body.trim(), link: typed.link.trim() };
  const oldFile = getData().documents.find((item) => item.id === id)?.file ?? null;
  const good = checkDocument({ ...details, file, hasFile: oldFile !== null });
  if (!good.ok) return good;

  const fileId = newId();
  if (file) {
    try {
      await repository.putFile(fileId, file);
    } catch {
      return refuse("That file couldn’t be stored in this browser", undefined, "file");
    }
  }
  // Someone may have signed out, or removed the document, while the file was being stored.
  const can = target();
  if (!can.ok) {
    if (file) await dropFile(fileId);
    return can;
  }
  const saved = { ...details, ...(file && { file: { fileId, name: file.name, mimeType: file.type } }) };
  changeAndRecord(can, can.scope, `${id === null ? "Added" : "Edited"} document “${details.title}”`, (data) => ({
    ...data,
    documents:
      id === null
        ? [...data.documents, { file: null, ...saved, id: newId(), scope: can.scope, opens: 0 }]
        : data.documents.map((item) => (item.id === id ? { ...item, ...saved } : item)),
  }));
  if (file) await dropFile(oldFile?.fileId);
  return good;
}

export async function removeDocument(id: Id): Promise<Result> {
  const found = findOwn(id);
  if (!found.ok) return found;
  const { document, scope } = found;
  changeAndRecord(found, scope, `Removed document “${document.title}”`, (data) => ({
    ...data,
    documents: data.documents.filter((item) => item.id !== id),
  }));
  await dropFile(document.file?.fileId);
  return found;
}
