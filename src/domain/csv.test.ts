import { describe, expect, it } from "vitest";
import { seed } from "@/test/fixtures";
import { parseCsv, toCsv } from "./csv";
import { checkPeopleCsv } from "./peopleImport";

describe("reading", () => {
  it("handles quotes, commas, line ends and a BOM", () => {
    expect(parseCsv('\uFEFFa,b\r\n"Silva, Jr","says ""hi"""\n\n , \n"two\nlines",x')).toEqual([
      ["a", "b"],
      ["Silva, Jr", 'says "hi"'],
      ["two\nlines", "x"],
    ]);
  });
});

describe("writing", () => {
  it.each(["=1+1", "+1", "-1", "@x", "\tx", "\rx"])("guards against a formula: %j", (value) => {
    expect(toCsv([[value]]).replace(/^\uFEFF"?/, "").startsWith(`'${value}`)).toBe(true);
  });
  it("starts with a BOM and quotes what it must", () => {
    expect(toCsv([["name", "count"], ['Silva, "Jr"', 2], [null, "a\nb"]])).toBe(
      '\uFEFFname,count\r\n"Silva, ""Jr""",2\r\n,"a\nb"',
    );
  });
  it("reads back what it wrote", () => {
    const rows = [
      ["a,b", 'c"d'],
      ["e", "f"],
    ];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe("importing people", () => {
  const { people } = seed();
  const check = (text: string) => checkPeopleCsv(text, people, "a");
  it("gives the reasons, in order", () => {
    const result = check(
      [
        "Email,Last Name,FIRST_NAME,Department,employee_id,Team",
        "mei.tran@company.example,Tran,Mei,Warehouse,E1,Nights",
        "bad,,Sam,,,",
        "dan.kelly@company,Kelly,Dan,,,",
        "JORDAN.PIKE@redgum.example,Pike,Jordan,,,",
        "tess.nguyen@harbourline.example,Nguyen,Tess,,,",
        "MEI.TRAN@company.example,Tran,Mei,,,",
      ].join("\r\n"),
    );
    if (!result.ok) throw new Error(result.message);
    expect(result.rows.map((row) => row.problem)).toEqual([
      null,
      "Name is missing",
      "Email isn’t valid",
      "Already in your directory",
      "Email is used by another account",
      "Repeated in this file",
    ]);
    expect(result.rows[0]).toEqual({
      number: 2,
      problem: null,
      values: {
        firstName: "Mei",
        lastName: "Tran",
        email: "mei.tran@company.example",
        department: "Warehouse",
        employeeId: "E1",
        team: "Nights",
      },
    });
  });
  const headings = "first_name,last_name,email\n";
  const rows = (count: number) =>
    headings + Array.from({ length: count }, (_, index) => `A,B,p${index}@x.example`).join("\n");
  it("takes up to 500 rows", () => {
    expect(check(rows(500)).ok).toBe(true);
    expect(check(rows(501))).toMatchObject({ message: "Import up to 500 rows at a time" });
  });
  it.each([
    ["", "The first row needs first_name, last_name and email"],
    ["first_name,email\nA,a@b.example", "The first row needs first_name, last_name and email"],
    [headings, "There are no rows under the headings"],
    [headings + "x".repeat(1024 * 1024), "That file is over 1 MB. Choose a smaller one."],
  ])("refuses the file (%#)", (text, message) => {
    expect(check(text)).toMatchObject({ ok: false, title: "File not checked", message });
  });
});
