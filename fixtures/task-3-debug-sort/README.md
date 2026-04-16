# Task: Debug a broken merge sort

`solution.mjs` exports `mergeSort(arr)` but the implementation has **multiple** bugs.

Your job:
1. Understand why `node --test test.mjs` is failing.
2. Fix the bugs so all tests pass.
3. Keep the algorithm a recursive merge sort (don't just swap in `arr.sort()`).
4. The function must be pure — it must not mutate the input array.

## Verify

```
node --test test.mjs
```

All tests must pass.
