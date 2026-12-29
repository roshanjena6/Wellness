import { describe, expect, it } from "vitest";
import { canSeeDocument, checkDocument, MOST_FILE_BYTES } from "./documents";

const person = { companyId: "a", department: "Warehouse", team: "Nights", roles: ["employee" as const] };

describe("who sees a document", () => {
  it.each([
    ["everyone", { scope: "all" }, true],
    ["own company", { scope: "a" }, true],
    ["another company", { scope: "b" }, false],
    ["own department", { audience: "Warehouse" }, true],
    ["own team", { audience: "Nights" }, true],
    ["another department", { audience: "Linehaul" }, false],
    ["admins only", { role: "company" as const }, false],
  ])("%s", (_, change, seen) => {
    expect(canSeeDocument({ scope: "all", audience: "", role: "", ...change }, person)).toBe(seen);
  });
  it("shows admin documents to people who also have that role", () => {
    const admin = { ...person, roles: ["employee" as const, "company" as const] };
    expect(canSeeDocument({ scope: "all", audience: "", role: "company" }, admin)).toBe(true);
  });
});

describe("the form", () => {
  const form = { title: "Roster map", body: "Text", link: "", file: null, hasFile: false };
  const pdf = { size: 1000, type: "application/pdf" };
  it.each([
    [{ title: "" }, "Add a title"],
    [{ link: "http://example.com" }, "Links need to start with https://"],
    [{ link: "javascript:alert(1)" }, "Links need to start with https://"],
    [{ body: "" }, "Add a file, a link or some text"],
    [{ file: { ...pdf, size: MOST_FILE_BYTES + 1 } }, "That file is over 5 MB. Choose a smaller one."],
    [{ file: { size: 1, type: "application/zip" } }, "Choose a PDF, image, text, Word or Excel file"],
    [{ file: { size: 1, type: "text/html" } }, "Choose a PDF, image, text, Word or Excel file"],
  ])("refuses %o", (change, message) => {
    expect(checkDocument({ ...form, ...change })).toMatchObject({ message });
  });
  it("accepts a file, a link or text", () => {
    expect(checkDocument(form).ok).toBe(true);
    expect(checkDocument({ ...form, body: "", link: "https://example.com/a" }).ok).toBe(true);
    expect(checkDocument({ ...form, body: "", file: { ...pdf, size: MOST_FILE_BYTES } }).ok).toBe(true);
    expect(checkDocument({ ...form, body: "", hasFile: true }).ok).toBe(true);
  });
});
