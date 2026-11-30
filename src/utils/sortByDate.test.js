import assert from "node:assert/strict";
import { test } from "node:test";
import { sortByDate } from "./sortByDate.js";

const records = [
  { id: "middle", createdAt: "2025-03-02T00:00:00.000Z" },
  { id: "latest", createdAt: "2025-03-03T00:00:00.000Z" },
  { id: "earliest", createdAt: "2025-03-01T00:00:00.000Z" },
];

test("sorts dates newest first without mutating input", () => {
  const sorted = sortByDate(records, (record) => record.createdAt);

  assert.deepEqual(
    sorted.map((record) => record.id),
    ["latest", "middle", "earliest"]
  );
  assert.equal(records[0].id, "middle");
});

test("sorts dates oldest first and keeps invalid dates last", () => {
  const sorted = sortByDate(
    [...records, { id: "invalid", createdAt: "invalid" }],
    (record) => record.createdAt,
    "oldest"
  );

  assert.deepEqual(
    sorted.map((record) => record.id),
    ["earliest", "middle", "latest", "invalid"]
  );
});
