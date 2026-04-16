import { test } from "node:test";
import assert from "node:assert/strict";
import { isPalindrome } from "./solution.mjs";

test("empty string is a palindrome", () => {
  assert.equal(isPalindrome(""), true);
});

test("single char is a palindrome", () => {
  assert.equal(isPalindrome("a"), true);
});

test("simple even palindrome", () => {
  assert.equal(isPalindrome("abba"), true);
});

test("simple odd palindrome", () => {
  assert.equal(isPalindrome("racecar"), true);
});

test("case-insensitive", () => {
  assert.equal(isPalindrome("RaceCar"), true);
});

test("ignores punctuation and spaces", () => {
  assert.equal(isPalindrome("A man, a plan, a canal: Panama"), true);
});

test("non-palindrome", () => {
  assert.equal(isPalindrome("hello"), false);
});

test("numeric palindrome", () => {
  assert.equal(isPalindrome("12321"), true);
});

test("mixed numeric non-palindrome", () => {
  assert.equal(isPalindrome("abc123"), false);
});

test("only punctuation counts as palindrome", () => {
  assert.equal(isPalindrome("!!!???"), true);
});

test("emoji palindrome (multi-codepoint)", () => {
  // Each emoji is a single grapheme but multiple UTF-16 code units.
  assert.equal(isPalindrome("😀🎉😀"), true);
});

test("combining-mark accented palindrome", () => {
  // "é" written as e + U+0301; reversed naively would break.
  const s = "e\u0301ve";
  const reversed = "eve\u0301";
  // Whichever direction the implementation normalizes, these should agree.
  assert.equal(isPalindrome(s), isPalindrome(reversed));
});
