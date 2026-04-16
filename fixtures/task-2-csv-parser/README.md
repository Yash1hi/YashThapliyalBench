# Task: RFC-4180-ish CSV parser

Implement `parseCSV(input)` in `solution.mjs` so that every test in `test.mjs` passes.

## Contract

- Input: a string containing a CSV document. The first non-empty line is the header row.
- Output: an array of plain objects keyed by the header names.
- Must handle:
  - Quoted fields (`"..."`)
  - Escaped double quotes inside a quoted field (`""` -> `"`)
  - Commas inside quoted fields
  - Newlines (`\n`) inside quoted fields
  - `\r\n` and `\n` line endings
  - Trailing newline at end of file
- Empty unquoted fields become the empty string `""`.
- Do NOT trim whitespace inside fields.

## Verify

```
node --test test.mjs
```

All tests must pass.
