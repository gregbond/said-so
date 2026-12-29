/** Same words, whatever the spacing, quote marks, bullets or bold. Names like a_b and signs like > stay as they are. */
const plain = (text) =>
  text
    .normalize("NFKC")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐‑‒–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/^[ \t]*(?:(?:[-•*+>]|#{1,6}|\d+[.)])[ \t]+)+/gm, " ")
    .replace(/\*+|`+|(?<![\p{L}\p{N}])_+|_+(?![\p{L}\p{N}])/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const EDGES = /^[\s"'.,;:!?…-]+|[\s"'.,;:!?…-]+$/g;

export function sentences(text) {
  return text
    .split(/\n+|(?<=[.!?;]["'”’)*]*)\s+(?=[\p{Lu}\p{N}"'“‘`*(-])/u)
    .map((line) => line.trim())
    .filter((line) => /[\p{L}\p{N}]/u.test(line));
}

/**
 * Finds a quote in a text and returns the whole sentence or sentences it comes from, or null.
 * A fragment of one or two words proves nothing ("deploy" is also in "never deploy"), and neither does half the text.
 */
export function locate(quote, text) {
  const wanted = plain(quote).replace(EDGES, "");
  if (!wanted) return null;
  const lines = sentences(text);
  const starts = [];
  let whole = "";
  for (const line of lines) {
    starts.push(whole.length);
    whole += `${plain(line)} `;
  }
  const letter = /[\p{L}\p{N}_]/u;
  for (let at = whole.indexOf(wanted); at >= 0; at = whole.indexOf(wanted, at + 1)) {
    const end = at + wanted.length;
    if (letter.test(whole[at - 1] ?? " ") || letter.test(whole[end] ?? " ")) continue;
    const from = starts.findLastIndex((start) => start <= at);
    const to = starts.findLastIndex((start) => start < end);
    if (to - from > 2) return null;
    const source = lines.slice(from, to + 1).join(" ");
    if (wanted.split(" ").length < 3 && plain(source).replace(EDGES, "") !== wanted) continue;
    return source;
  }
  return null;
}
