import { getData, repository, updateData } from "@/data/stores/dataStore";
import { documentsFor, recordOpening, textFileFor } from "@/domain/documents";
import { notAllowed } from "@/domain/permissions";
import { refuse, type Result } from "@/domain/result";
import type { Id, LibraryDocument } from "@/domain/types";
import { ownProfile } from "../ownProfile";

function visible(id: Id): Result<{ document: LibraryDocument; profileId: Id }> {
  const own = ownProfile("openDocuments");
  if (!own.ok) return own;
  const { profileId, viewer, company } = own;
  const document = documentsFor(getData(), profileId, viewer.person, company.id).find((item) => item.id === id);
  return document ? { ok: true, document, profileId } : refuse("That document is no longer available.", "Not available");
}

export function openDocument(id: Id): Result {
  const found = visible(id);
  if (found.ok) updateData((data) => recordOpening(data, found.profileId, id));
  return found;
}

const FILE_TITLE = "File not available";
async function fileOf({ file }: LibraryDocument): Promise<Result<{ content: Blob }>> {
  try {
    const content = file && (await repository.getFile(file.fileId));
    return content
      ? { ok: true, content }
      : refuse("This file was added in another browser, so it can’t be opened here", FILE_TITLE);
  } catch {
    return refuse("This browser couldn’t read the file. Try again.", FILE_TITLE);
  }
}

/** For showing in the page, so it works when downloads are off. */
export async function loadDocumentImage(id: Id): Promise<Result<{ content: Blob }>> {
  const found = visible(id);
  if (!found.ok) return found;
  return found.document.file?.mimeType.startsWith("image/") ? fileOf(found.document) : notAllowed();
}

/** The uploaded file, or a text file when there isn't one. */
export async function downloadDocument(id: Id): Promise<Result<{ fileName: string; content: Blob | string }>> {
  const found = visible(id);
  if (!found.ok) return found;
  const { document } = found;
  if (!document.allowDownload) return refuse("Downloads are turned off for this document.", "Not allowed");
  if (!document.file) return { ok: true, ...textFileFor(document) };
  const loaded = await fileOf(document);
  return loaded.ok ? { ...loaded, fileName: document.file.name } : loaded;
}
