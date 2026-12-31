import assert from "node:assert/strict";
import test from "node:test";
import { mapWithConcurrency } from "../../../src/http/map-with-concurrency.js";

test("mapWithConcurrency preserves input order", async () => {
  const mapped = await mapWithConcurrency([3, 1, 2], 2, async (value) => value * 2);
  assert.deepEqual(mapped, [6, 2, 4]);
});

test("mapWithConcurrency never runs more workers than the limit", async () => {
  let active = 0;
  let peak = 0;

  await mapWithConcurrency([1, 2, 3, 4, 5], 2, async (value) => {
    active += 1;
    peak = Math.max(peak, active);
    await Promise.resolve();
    active -= 1;
    return value;
  });

  assert.equal(peak, 2);
});
