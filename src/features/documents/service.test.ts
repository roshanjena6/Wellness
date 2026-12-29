import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startStores } from "@/data/stores";
import { getData, repository, updateData } from "@/data/stores/dataStore";
import { closeSession, openSession } from "@/data/stores/sessionStore";
import { documentsFor } from "@/domain/documents";
import type { LibraryDocument, Role } from "@/domain/types";
import { personIn, profileIn } from "@/test/fixtures";
import { downloadDocument, loadDocumentImage, openDocument } from "./service";

const signInAs = (id: string, role: Role = "employee") => {
  openSession(personIn(getData(), id), role);
};
const add = (change: Partial<LibraryDocument>) => {
  updateData((data) => ({
    ...data,
    documents: [
      ...data.documents,
      {
        id: "new",
        title: "Roster: map (2026)",
        kind: "Guide",
        scope: "all",
        audience: "",
        role: "",
        body: "Turn left.",
        link: "",
        file: null,
        allowDownload: true,
        opens: 0,
        ...change,
      },
    ],
  }));
};
const picture = { fileId: "f1", name: "map.png", mimeType: "image/png" };
let stop: () => void;

beforeEach(async () => {
  localStorage.clear();
  stop = await startStores();
  signInAs("jordan");
});
afterEach(async () => {
  closeSession();
  stop();
  await repository.deleteFile("f1");
});

describe("access", () => {
  it("shows shared guides and the person’s own company’s", () => {
    const ids = documentsFor(getData(), "profile-a", personIn(getData(), "jordan"), "a").map(({ id }) => id);
    expect(ids).toEqual(["d1", "d2", "d3"]);
  });
  it("gives the reviewer what the person whose profile they use would see", () => {
    add({ audience: "Warehouse" });
    add({ id: "admins", role: "company" });
    const ids = documentsFor(getData(), "profile-a", personIn(getData(), "rev"), "a").map(({ id }) => id);
    expect(ids).toEqual(["d1", "d2", "d3", "new"]);
  });
  it.each([
    ["another company", { scope: "b" }],
    ["another department", { audience: "Linehaul" }],
    ["admins", { role: "company" as const }],
  ])("refuses a document for %s, even by its id", async (_, change) => {
    add({ ...change, file: picture });
    await repository.putFile("f1", new Blob(["png"]));
    const before = getData();
    expect(openDocument("new").ok).toBe(false);
    expect((await loadDocumentImage("new")).ok).toBe(false);
    expect((await downloadDocument("new")).ok).toBe(false);
    expect(getData()).toBe(before);
  });
  it.each(["company", "coach", "super"] as const)("refuses the %s role", async (role) => {
    signInAs("rev", role);
    expect(openDocument("d1")).toMatchObject({ title: "Not allowed" });
    expect(await downloadDocument("d1")).toMatchObject({ title: "Not allowed" });
  });
});

it("counts every opening and marks it opened once", () => {
  openDocument("d1");
  openDocument("d1");
  expect(getData().documents.find(({ id }) => id === "d1")?.opens).toBe(2);
  expect(profileIn(getData(), "profile-a").openedDocumentIds.filter((id) => id === "d1")).toHaveLength(1);
});

describe("downloading", () => {
  it("makes a text file when there is no upload", async () => {
    add({ link: "https://example.com/map" });
    expect(await downloadDocument("new")).toMatchObject({
      ok: true,
      fileName: "Roster map 2026.txt",
      content: "Roster: map (2026)\n\nTurn left.\nhttps://example.com/map",
    });
  });
  it("shows a picture but doesn’t download it when downloads are off", async () => {
    add({ file: picture, allowDownload: false });
    await repository.putFile("f1", new Blob(["png"]));
    expect((await loadDocumentImage("new")).ok).toBe(true);
    expect(await downloadDocument("new")).toMatchObject({ ok: false, title: "Not allowed" });
  });
  it("gives the uploaded file its own name", async () => {
    add({ file: picture });
    await repository.putFile("f1", new Blob(["png"]));
    expect(await downloadDocument("new")).toMatchObject({ ok: true, fileName: "map.png" });
  });
  it("says so when the file isn’t in this browser", async () => {
    add({ file: picture });
    expect(await downloadDocument("new")).toMatchObject({
      title: "File not available",
      message: "This file was added in another browser, so it can’t be opened here",
    });
  });
});
