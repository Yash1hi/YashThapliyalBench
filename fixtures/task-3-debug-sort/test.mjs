import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeSort } from "./solution.mjs";

test("empty array", () => {
  assert.deepEqual(mergeSort([]), []);
});

test("single element", () => {
  assert.deepEqual(mergeSort([42]), [42]);
});

test("already sorted", () => {
  assert.deepEqual(mergeSort([1, 2, 3, 4, 5]), [1, 2, 3, 4, 5]);
});

test("reverse sorted", () => {
  assert.deepEqual(mergeSort([5, 4, 3, 2, 1]), [1, 2, 3, 4, 5]);
});

test("duplicates", () => {
  assert.deepEqual(mergeSort([3, 1, 2, 1, 3, 2]), [1, 1, 2, 2, 3, 3]);
});

test("odd length requires correct pivot", () => {
  assert.deepEqual(mergeSort([4, 2, 7, 1, 9]), [1, 2, 4, 7, 9]);
});

test("large-ish random", () => {
  const input = [10, 3, 15, 7, 8, 23, 74, 18, 2, 99, 0, -1];
  const expected = [...input].sort((a, b) => a - b);
  assert.deepEqual(mergeSort(input), expected);
});

test("does not mutate input", () => {
  const input = [3, 1, 2];
  const snapshot = [...input];
  mergeSort(input);
  assert.deepEqual(input, snapshot);
});
