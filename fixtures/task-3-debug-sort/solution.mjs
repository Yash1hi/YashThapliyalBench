// Intentionally buggy. Fix me.
export function mergeSort(arr) {
  if (arr.length <= 1) return arr;
  const mid = Math.floor(arr.length / 2);
  // BUG 1: off-by-one on the right half slice
  const left = mergeSort(arr.slice(0, mid));
  const right = mergeSort(arr.slice(mid + 1));
  return merge(left, right);
}

function merge(a, b) {
  const out = [];
  let i = 0;
  let j = 0;
  // BUG 2: wrong comparator direction — this produces descending order
  while (i < a.length && j < b.length) {
    if (a[i] > b[j]) {
      out.push(a[i++]);
    } else {
      out.push(b[j++]);
    }
  }
  // BUG 3: only drains one side, loses the rest of the other
  while (i < a.length) out.push(a[i++]);
  return out;
}
