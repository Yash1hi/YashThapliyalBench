import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCSV } from "./solution.mjs";

test("basic three-column header and row", () => {
  const out = parseCSV("a,b,c\n1,2,3\n");
  assert.deepEqual(out, [{ a: "1", b: "2", c: "3" }]);
});

test("multiple rows", () => {
  const out = parseCSV("x,y\n1,2\n3,4\n5,6");
  assert.deepEqual(out, [
    { x: "1", y: "2" },
    { x: "3", y: "4" },
    { x: "5", y: "6" },
  ]);
});

test("crlf line endings", () => {
  const out = parseCSV("a,b\r\n1,2\r\n3,4\r\n");
  assert.deepEqual(out, [
    { a: "1", b: "2" },
    { a: "3", b: "4" },
  ]);
});

test("quoted field with comma", () => {
  const out = parseCSV('name,city\n"Doe, John","New York"\n');
  assert.deepEqual(out, [{ name: "Doe, John", city: "New York" }]);
});

test("escaped double quote inside quoted field", () => {
  const out = parseCSV('q,v\n"she said ""hi""","ok"\n');
  assert.deepEqual(out, [{ q: 'she said "hi"', v: "ok" }]);
});

test("newline inside quoted field", () => {
  const out = parseCSV('a,b\n"line1\nline2","x"\n');
  assert.deepEqual(out, [{ a: "line1\nline2", b: "x" }]);
});

test("empty fields", () => {
  const out = parseCSV("a,b,c\n1,,3\n,,\n");
  assert.deepEqual(out, [
    { a: "1", b: "", c: "3" },
    { a: "", b: "", c: "" },
  ]);
});

test("whitespace inside field is preserved", () => {
  const out = parseCSV('a,b\n"  hi  "," bye "\n');
  assert.deepEqual(out, [{ a: "  hi  ", b: " bye " }]);
});

test("no trailing newline", () => {
  const out = parseCSV("a,b\n1,2");
  assert.deepEqual(out, [{ a: "1", b: "2" }]);
});
