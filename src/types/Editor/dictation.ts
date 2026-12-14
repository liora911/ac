export type DictationLanguage = "auto" | "he" | "en";

export interface DictationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApprove: (text: string) => void;
  defaultLanguage?: DictationLanguage;
  /**
   * Optional context prompt sent to the transcription model to bias
   * recognition toward specific vocabulary (e.g. article title/topic).
   */
  contextHint?: string;
}

export interface TranscribeResponse {
  text: string;
  raw: string;
  polished: boolean;
  model: string;
}

export interface TranscribeErrorResponse {
  error: string;
  retryAfter?: number;
}

export interface TranscriptSuggestion {
  original: string;
  suggested: string;
  reason: string;
}

export interface SuggestResponse {
  suggestions: TranscriptSuggestion[];
}

export type DictationPhase =
  | "idle"
  | "requesting-permission"
  | "recording"
  | "paused"
  | "transcribing"
  | "review"
  | "error";

/** An entry in the author's personal dictation dictionary. */
export interface DictationTerm {
  id: string;
  /** What the engine wrote; null for a vocabulary-only term. */
  heard: string | null;
  correct: string;
  createdAt: string;
  updatedAt: string;
}

export interface DictationTermInput {
  heard?: string | null;
  correct: string;
}

/** A correction the author typed during review, detected by diffing. */
export interface LearnedCorrection {
  heard: string;
  correct: string;
}

export interface DictationDictionaryProps {
  onClose: () => void;
}
