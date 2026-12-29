import { expect, it } from "vitest";
import { NOW, seed } from "@/test/fixtures";
import { recordAudit } from "./audit";

it("puts the newest action first, with the role and not the name", () => {
  const { audit } = recordAudit(seed(), NOW, { role: "super", companyId: null, action: "Suspended company" });
  expect(audit).toHaveLength(2);
  expect(audit[0]).toMatchObject({ at: NOW, actor: "Platform admin", companyId: null, action: "Suspended company" });
});
