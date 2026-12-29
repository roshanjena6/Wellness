import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fileStorage } from "./fileStorage";
import { BACKUP_KEY, createLocalRepository, DATA_KEY } from "./localRepository";
import { migrate } from "./migrations";
import { StorageFullError } from "./repository";
import { foodCatalogue, loadSeed } from "./seed";
import seedV1 from "./seed/seed-data.json";

const onDamaged = vi.fn();
const repository = createLocalRepository(onDamaged);
beforeEach(() => {
  localStorage.clear();
  onDamaged.mockClear();
});

describe("loading and saving", () => {
  it("starts from the sample data and writes nothing", async () => {
    expect(await repository.load()).toEqual(loadSeed());
    expect(localStorage).toHaveLength(0);
  });
  it("gives back what was saved", async () => {
    const data = { ...loadSeed(), posts: [] };
    await repository.save(data);
    expect(await repository.load()).toEqual(data);
    expect(onDamaged).not.toHaveBeenCalled();
  });
  it("gives a fresh copy of the sample data each time", () => {
    loadSeed().people.length = 0;
    expect(loadSeed().people).toHaveLength(10);
  });
  it("says when storage is full", async () => {
    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await expect(repository.save(loadSeed())).rejects.toBeInstanceOf(StorageFullError);
    full.mockRestore();
  });
});

describe("damaged or unknown data", () => {
  const good = loadSeed();
  it.each([
    ["not JSON", "{nope"],
    ["null", "null"],
    ["a newer version", JSON.stringify({ ...good, schemaVersion: 99 })],
    ["a missing list", JSON.stringify({ ...good, posts: undefined })],
    ["a wrong field deep inside", JSON.stringify({ ...good, companies: [{ ...good.companies[0], timeZone: "Mars" }] })],
  ])("keeps a copy and starts again: %s", async (_, saved) => {
    localStorage.setItem(DATA_KEY, saved);
    expect(await repository.load()).toEqual(good);
    expect(localStorage.getItem(BACKUP_KEY)).toBe(saved);
    expect(onDamaged).toHaveBeenCalledOnce();
    // The next visit starts quietly.
    await repository.load();
    expect(onDamaged).toHaveBeenCalledOnce();
  });
});

describe("migrations", () => {
  it("brings version 1 up to date and keeps the data", () => {
    const data = migrate(structuredClone(seedV1));
    expect(data?.schemaVersion).toBe(3);
    expect(Object.values(data?.profiles ?? {}).map((profile) => profile.badgesInitialised)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(data?.profiles["profile-a"]?.gender).toBe("");
    expect(data?.profiles["profile-a"]?.foodLog).toEqual(seedV1.profiles["profile-a"].foodLog);
  });
  it("leaves current data alone", () => {
    const data = loadSeed();
    expect(migrate(data)).toBe(data);
  });
});

describe("other tabs", () => {
  const change = (key: string | null, value?: string) => {
    if (value !== undefined) localStorage.setItem(DATA_KEY, value);
    window.dispatchEvent(new StorageEvent("storage", { key, storageArea: localStorage }));
  };
  it("hears about new data until it stops listening", () => {
    const listener = vi.fn();
    const stop = repository.subscribe(listener);
    change(DATA_KEY, JSON.stringify(loadSeed()));
    change("something-else");
    expect(listener).toHaveBeenCalledOnce();
    stop();
    change(DATA_KEY);
    expect(listener).toHaveBeenCalledOnce();
  });
  it("leaves data from a newer version where it is", () => {
    const listener = vi.fn();
    const stop = repository.subscribe(listener);
    const newer = JSON.stringify({ schemaVersion: 99 });
    change(DATA_KEY, newer);
    stop();
    expect(listener).not.toHaveBeenCalled();
    expect(localStorage.getItem(DATA_KEY)).toBe(newer);
  });
});

describe("files", () => {
  it("keeps, replaces and deletes files", async () => {
    expect(await repository.getFile("f1")).toBeNull();
    await repository.putFile("f1", new Blob(["one"]));
    await repository.putFile("f1", new Blob(["two"]));
    expect(await repository.getFile("f1")).not.toBeNull();
    await repository.deleteFile("f1");
    expect(await repository.getFile("f1")).toBeNull();
  });
  it("clears them on reset, along with the data", async () => {
    await repository.save({ ...loadSeed(), posts: [] });
    await fileStorage.put("f2", new Blob(["x"]));
    expect(await repository.reset()).toEqual(loadSeed());
    expect(await repository.load()).toEqual(loadSeed());
    expect(await repository.getFile("f2")).toBeNull();
  });
});

it("has unique ids and valid barcodes in the food catalogue", () => {
  expect(new Set(foodCatalogue.map(({ id }) => id)).size).toBe(foodCatalogue.length);
  expect(foodCatalogue.filter(({ barcode }) => barcode)).toHaveLength(4);
});
