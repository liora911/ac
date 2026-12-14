import type { LearnedCorrection } from "@/types/Editor/dictation";

// A dictionary entry is a word or short phrase — longer rewrites are the
// author editing prose, not fixing a mishearing
const MAX_WORDS = 3;
const MAX_CELLS = 4_000_000;
const EDGE_PUNCTUATION = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

function toPhrase(words: string[]): string {
  return words.join(" ").replace(EDGE_PUNCTUATION, "");
}

/**
 * Word-level diff between the transcript as it arrived and as the author
 * left it. Every short substitution is a candidate dictionary pair
 * (what was transcribed -> what the author typed instead).
 */
export function detectCorrections(
  before: string,
  after: string
): LearnedCorrection[] {
  if (before === after) return [];
  const a = before.split(/\s+/).filter(Boolean);
  const b = after.split(/\s+/).filter(Boolean);

  // Edits are local, so trimming the shared head and tail keeps this cheap
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const x = a.slice(start, endA);
  const y = b.slice(start, endB);
  if (x.length === 0 || y.length === 0) return [];
  if (x.length * y.length > MAX_CELLS) return [];

  // Longest-common-subsequence table, filled from the end
  const width = y.length + 1;
  const lcs = new Uint16Array((x.length + 1) * width);
  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = y.length - 1; j >= 0; j--) {
      lcs[i * width + j] =
        x[i] === y[j]
          ? lcs[(i + 1) * width + j + 1] + 1
          : Math.max(lcs[(i + 1) * width + j], lcs[i * width + j + 1]);
    }
  }

  const found = new Map<string, LearnedCorrection>();
  let removed: string[] = [];
  let added: string[] = [];
  const flush = () => {
    if (
      removed.length > 0 &&
      added.length > 0 &&
      removed.length <= MAX_WORDS &&
      added.length <= MAX_WORDS
    ) {
      const heard = toPhrase(removed);
      const correct = toPhrase(added);
      // Words added or dropped next to an untouched word (punctuation moved)
      // are prose edits, not corrections
      const isInsertionOrDeletion =
        correct.startsWith(`${heard} `) ||
        correct.endsWith(` ${heard}`) ||
        heard.startsWith(`${correct} `) ||
        heard.endsWith(` ${correct}`);
      if (
        heard.length >= 2 &&
        correct &&
        heard !== correct &&
        !isInsertionOrDeletion
      ) {
        found.set(heard, { heard, correct });
      }
    }
    removed = [];
    added = [];
  };

  let i = 0;
  let j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) {
      flush();
      i++;
      j++;
    } else if (
      j < y.length &&
      (i === x.length || lcs[i * width + j + 1] >= lcs[(i + 1) * width + j])
    ) {
      added.push(y[j++]);
    } else {
      removed.push(x[i++]);
    }
  }
  flush();

  return [...found.values()];
}
