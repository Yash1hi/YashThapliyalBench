# Task: Unicode-aware palindrome check

Implement `isPalindrome(s)` in `solution.mjs` so that every test in `test.mjs` passes.

## Rules

- Ignore case and any character that is not a Unicode letter or digit.
- Must handle multi-codepoint characters correctly (e.g. emoji, accented letters composed of combining marks).
- Return `true` for the empty string and for strings containing only non-alphanumeric characters.

## Verify

```
node --test test.mjs
```

All tests must pass.
