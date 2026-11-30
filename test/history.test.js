import assert from "node:assert/strict";
import { test } from "node:test";
import { addToHistory, loadHistory, removeFromHistory } from "../history.js";

function fakeStorage(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  };
}

const entry = (code) => ({ key: "a@b.co", name: "Maria", amount: "10.00", code });

test("loadHistory is empty when nothing was saved", () => {
  assert.deepEqual(loadHistory(fakeStorage()), []);
});

test("loadHistory ignores corrupted data", () => {
  assert.deepEqual(loadHistory(fakeStorage({ "pix-history": "{not json" })), []);
  assert.deepEqual(loadHistory(fakeStorage({ "pix-history": '{"a":1}' })), []);
});

test("addToHistory persists entries from newest to oldest", () => {
  const storage = fakeStorage();

  addToHistory(storage, entry("first"));
  addToHistory(storage, entry("second"));

  assert.deepEqual(loadHistory(storage), [entry("second"), entry("first")]);
});

test("addToHistory moves a repeated code to the top instead of duplicating it", () => {
  const storage = fakeStorage();

  addToHistory(storage, entry("first"));
  addToHistory(storage, entry("second"));
  const entries = addToHistory(storage, entry("first"));

  assert.deepEqual(entries, [entry("first"), entry("second")]);
});

test("addToHistory drops the oldest entries beyond the limit", () => {
  const storage = fakeStorage();

  for (let i = 0; i < 51; i++) addToHistory(storage, entry(`code-${i}`));
  const entries = loadHistory(storage);

  assert.equal(entries.length, 50);
  assert.equal(entries.at(-1).code, "code-1");
});

test("removeFromHistory deletes only the matching entry", () => {
  const storage = fakeStorage();
  addToHistory(storage, entry("first"));
  addToHistory(storage, entry("second"));

  const entries = removeFromHistory(storage, "first");

  assert.deepEqual(entries, [entry("second")]);
  assert.deepEqual(loadHistory(storage), [entry("second")]);
});

test("the history degrades to empty when storage is unavailable", () => {
  assert.deepEqual(loadHistory(null), []);
  assert.deepEqual(addToHistory(null, entry("first")), [entry("first")]);
});
