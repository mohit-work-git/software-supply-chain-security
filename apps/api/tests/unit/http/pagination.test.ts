import assert from "node:assert/strict";
import test from "node:test";
import { paginationQuerySchema, toPageSlice, toPaginated } from "../../../src/http/pagination.js";

test("pagination query defaults to the first page of fifty items", () => {
  const query = paginationQuerySchema.parse({});
  assert.deepEqual(query, { page: 1, limit: 50 });
  assert.deepEqual(toPageSlice(query), { skip: 0, take: 50 });
});

test("pagination query rejects a limit above the maximum", () => {
  const parsed = paginationQuerySchema.safeParse({ limit: 101 });
  assert.equal(parsed.success, false);
});

test("toPaginated copies page metadata onto the item page", () => {
  const paginated = toPaginated({ items: ["a"], total: 3 }, { page: 2, limit: 1 });
  assert.deepEqual(paginated, { items: ["a"], page: 2, limit: 1, total: 3 });
});
