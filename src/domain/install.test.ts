import { expect, it } from "vitest";
import { isAndroid, isAppleMobile, showsInstallCard } from "./install";

const now = Date.parse("2026-12-29T00:00:00Z");

it("waits for the second visit", () => {
  expect(showsInstallCard({ visits: 1, closedAt: null }, "today", now)).toBe(false);
  expect(showsInstallCard({ visits: 1, closedAt: null }, "account", now)).toBe(false);
  expect(showsInstallCard({ visits: 2, closedAt: null }, "today", now)).toBe(true);
});
it("stays closed on Today for 30 days, and shows in Your account", () => {
  const closed = { visits: 5, closedAt: "2026-11-29T00:00:01Z" };
  expect(showsInstallCard(closed, "today", now)).toBe(false);
  expect(showsInstallCard(closed, "account", now)).toBe(true);
  expect(showsInstallCard({ visits: 5, closedAt: "2026-11-29T00:00:00Z" }, "today", now)).toBe(true);
});
it("knows iPhones and iPads from Macs and Android", () => {
  expect(isAppleMobile("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5)).toBe(true);
  expect(isAppleMobile("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe(true);
  expect(isAppleMobile("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe(false);
  expect(isAppleMobile("Mozilla/5.0 (Linux; Android 15)", 5)).toBe(false);
  expect(isAndroid("Mozilla/5.0 (Linux; Android 15)")).toBe(true);
  expect(isAndroid("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe(false);
});
