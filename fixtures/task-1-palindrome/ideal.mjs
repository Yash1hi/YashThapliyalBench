export function isPalindrome(s) {
  // Normalize so combining marks compose with their base letter
  // (e.g. "e" + U+0301 becomes "é"), then split on graphemes via Array.from
  // which iterates code points rather than UTF-16 code units.
  const normalized = s.normalize("NFC").toLowerCase();
  const graphemes = [...normalized].filter((ch) => /[\p{L}\p{N}]/u.test(ch));
  for (let i = 0, j = graphemes.length - 1; i < j; i++, j--) {
    if (graphemes[i] !== graphemes[j]) return false;
  }
  return true;
}
