import prisma from "@/lib/prisma/prisma";

export interface DictationTermPair {
  heard: string | null;
  correct: string;
}

export const MAX_TERM_LENGTH = 80;
// Keeps the transcription prompt within what the engines actually read
const MAX_PROMPT_TERMS = 120;
const MAX_PROMPT_CHARS = 1200;

/** Never throws — dictation must keep working even if the dictionary can't load. */
export async function loadDictationTerms(): Promise<DictationTermPair[]> {
  try {
    return await prisma.dictationTerm.findMany({
      select: { heard: true, correct: true },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Failed to load dictation terms:", error);
    return [];
  }
}

function uniqueCorrectTerms(terms: DictationTermPair[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const term of terms) {
    const key = term.correct.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(term.correct);
  }
  return out;
}

/**
 * Prompt for the transcription engine: the context hint plus the author's
 * vocabulary, so names and technical terms are recognised on the first pass.
 */
export function buildTranscriptionPrompt(
  terms: DictationTermPair[],
  contextHint?: string
): string {
  const picked: string[] = [];
  let chars = 0;
  for (const term of uniqueCorrectTerms(terms).slice(0, MAX_PROMPT_TERMS)) {
    if (chars + term.length + 2 > MAX_PROMPT_CHARS) break;
    picked.push(term);
    chars += term.length + 2;
  }
  const parts: string[] = [];
  if (contextHint?.trim()) parts.push(contextHint.trim().slice(0, 500));
  if (picked.length > 0) {
    parts.push(`Names and terms that may appear: ${picked.join(", ")}.`);
  }
  return parts.join("\n");
}

/**
 * Section appended to the polish / proofreading system prompts so the model
 * keeps the author's spellings instead of "correcting" them.
 */
export function buildGlossaryInstructions(terms: DictationTermPair[]): string {
  if (terms.length === 0) return "";
  const vocabulary = uniqueCorrectTerms(terms);
  const pairs = terms.filter((term) => term.heard);
  const lines = [
    "",
    "",
    "AUTHOR'S GLOSSARY — these spellings are verified by the author and are always correct. Never change, translate, transliterate or \"fix\" them. If a word in the transcript is clearly a mishearing of one of them, write the glossary spelling:",
    ...vocabulary.map((term) => `- ${term}`),
  ];
  if (pairs.length > 0) {
    lines.push(
      "",
      "Known mishearings (wrong => right). Always replace the wrong form with the right one:",
      ...pairs.map((term) => `- ${term.heard} => ${term.correct}`)
    );
  }
  return lines.join("\n");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Deterministically replaces every known mishearing. Matches whole words only
 * (Unicode-aware, so it works for Hebrew) and longest phrases first.
 */
export function applyDictationTerms(
  text: string,
  terms: DictationTermPair[]
): string {
  const pairs = terms
    .filter(
      (term): term is { heard: string; correct: string } =>
        !!term.heard && term.heard !== term.correct
    )
    .sort((a, b) => b.heard.length - a.heard.length);

  let result = text;
  for (const { heard, correct } of pairs) {
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(heard)}(?![\\p{L}\\p{N}])`,
      "giu"
    );
    result = result.replace(pattern, () => correct);
  }
  return result;
}

export function cleanTerm(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, MAX_TERM_LENGTH);
}
