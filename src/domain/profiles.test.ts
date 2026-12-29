import { expect, it } from "vitest";
import { companyIn, personIn, profileIn, seed, withCompany } from "@/test/fixtures";
import { activeEmployees, ensureProfile, ownerOf, profileIdFor } from "./profiles";

const data = seed();
const company = companyIn(data, "a");

it("gives the reviewer each company’s sample profile", () => {
  expect(profileIdFor(personIn(data, "rev"), companyIn(data, "b"))).toBe("profile-b");
  expect(profileIdFor(personIn(data, "jordan"), company)).toBe("profile-a");
  expect(profileIdFor(personIn(data, "amara"), company)).toBeNull();
});
it("makes an empty profile the first time only", () => {
  const first = ensureProfile(data, personIn(data, "amara"), company, "new");
  expect(first.profileId).toBe("new");
  expect(profileIn(first.data, "new")).toMatchObject({ name: "Amara", timeZone: "Brisbane", foodLog: [], target: null });
  const again = ensureProfile(first.data, personIn(first.data, "amara"), company, "other");
  expect(again).toEqual({ data: first.data, profileId: "new" });
});
it("calls the reviewer Alex in a company without a sample profile", () => {
  const empty = withCompany(data, "d", { sampleProfileId: null });
  const made = ensureProfile(empty, personIn(empty, "rev"), companyIn(empty, "d"), "alex");
  expect(profileIn(made.data, "alex")).toMatchObject({ name: "Alex", timeZone: "Adelaide" });
  expect(companyIn(made.data, "d").sampleProfileId).toBe("alex");
  expect(personIn(made.data, "rev").profileId).toBeNull();
  expect(ownerOf(made.data, "alex")).toEqual({ companyId: "d", person: null });
});
it("finds active employees, not admins or invited people", () => {
  expect(activeEmployees(data, "a").map(({ id }) => id)).toEqual(["jordan", "amara"]);
  expect(activeEmployees(data, "all")).toHaveLength(6);
});
