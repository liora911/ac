"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useTranslation } from "@/contexts/Translation/translation.context";
import { useNotification } from "@/contexts/NotificationContext";
import {
  useDeleteDictationTerm,
  useDictationTerms,
  useSaveDictationTerms,
  useUpdateDictationTerm,
} from "@/hooks/useDictationTerms";
import type {
  DictationDictionaryProps,
  DictationTerm,
} from "@/types/Editor/dictation";

const INPUT_CLASS =
  "w-full min-w-0 px-3 py-2 text-base bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const ICON_BUTTON_CLASS =
  "w-9 h-9 shrink-0 rounded-lg flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500";

/** Small screen for adding, editing and deleting dictation dictionary terms. */
export default function DictationDictionary({
  onClose,
}: DictationDictionaryProps) {
  const { t } = useTranslation();
  const { showError } = useNotification();

  const { data: terms = [], isLoading, isError } = useDictationTerms();
  const saveTerms = useSaveDictationTerms();
  const updateTerm = useUpdateDictationTerm();
  const deleteTerm = useDeleteDictationTerm();

  const [newHeard, setNewHeard] = useState("");
  const [newCorrect, setNewCorrect] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editHeard, setEditHeard] = useState("");
  const [editCorrect, setEditCorrect] = useState("");

  const visibleTerms = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return terms;
    return terms.filter(
      (term) =>
        term.correct.toLowerCase().includes(query) ||
        (term.heard || "").toLowerCase().includes(query)
    );
  }, [terms, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const correct = newCorrect.trim();
    if (!correct) return;
    saveTerms.mutate([{ heard: newHeard.trim() || null, correct }], {
      onSuccess: () => {
        setNewHeard("");
        setNewCorrect("");
      },
      onError: () => showError(t("dictation.dictionary.saveFailed")),
    });
  };

  const startEdit = (term: DictationTerm) => {
    setEditingId(term.id);
    setEditHeard(term.heard || "");
    setEditCorrect(term.correct);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const correct = editCorrect.trim();
    if (!editingId || !correct) return;
    updateTerm.mutate(
      { id: editingId, heard: editHeard.trim() || null, correct },
      {
        onSuccess: () => setEditingId(null),
        onError: (error) =>
          showError(
            error.message === "DUPLICATE_HEARD"
              ? t("dictation.dictionary.duplicate")
              : t("dictation.dictionary.saveFailed")
          ),
      }
    );
  };

  const handleDelete = (id: string) => {
    deleteTerm.mutate(id, {
      onError: () => showError(t("dictation.dictionary.deleteFailed")),
    });
  };

  return (
    <div
      className="absolute inset-0 z-10 flex flex-col bg-white dark:bg-gray-900"
      role="region"
      aria-labelledby="dictation-dictionary-title"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-sm">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h2
              id="dictation-dictionary-title"
              className="text-lg font-semibold text-gray-900 dark:text-gray-50 leading-tight"
            >
              {t("dictation.dictionary.title")}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 leading-tight">
              {t("dictation.dictionary.subtitle")}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          title={t("dictation.dictionary.back")}
          aria-label={t("dictation.dictionary.back")}
          className="w-9 h-9 shrink-0 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
        </button>
      </div>

      {/* Add a term */}
      <form
        onSubmit={handleAdd}
        className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 shrink-0"
      >
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <label className="flex-1 min-w-0">
            <span className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              {t("dictation.dictionary.heardLabel")}
            </span>
            <input
              type="text"
              dir="auto"
              value={newHeard}
              onChange={(e) => setNewHeard(e.target.value)}
              placeholder={t("dictation.dictionary.heardPlaceholder")}
              maxLength={80}
              className={INPUT_CLASS}
            />
          </label>
          <ArrowRight className="hidden sm:block w-5 h-5 mb-2.5 shrink-0 text-gray-400 dark:text-gray-500 rtl:rotate-180" />
          <label className="flex-1 min-w-0">
            <span className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              {t("dictation.dictionary.correctLabel")}
            </span>
            <input
              type="text"
              dir="auto"
              value={newCorrect}
              onChange={(e) => setNewCorrect(e.target.value)}
              placeholder={t("dictation.dictionary.correctPlaceholder")}
              maxLength={80}
              required
              className={INPUT_CLASS}
            />
          </label>
          <button
            type="submit"
            disabled={!newCorrect.trim() || saveTerms.isPending}
            className="flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white text-base font-medium transition-colors cursor-pointer"
          >
            {saveTerms.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {t("dictation.dictionary.add")}
          </button>
        </div>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {t("dictation.dictionary.addHint")}
        </p>
      </form>

      {/* Term list */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500 dark:text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            {t("dictation.dictionary.loading")}
          </div>
        ) : isError ? (
          <p className="py-10 text-center text-sm text-red-600 dark:text-red-400">
            {t("dictation.dictionary.loadFailed")}
          </p>
        ) : terms.length === 0 ? (
          <p className="py-10 text-center text-base text-gray-500 dark:text-gray-400">
            {t("dictation.dictionary.empty")}
          </p>
        ) : (
          <>
            {terms.length > 8 && (
              <div className="relative mb-3">
                <Search className="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-gray-400 dark:text-gray-500" />
                <input
                  type="search"
                  dir="auto"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("dictation.dictionary.search")}
                  aria-label={t("dictation.dictionary.search")}
                  className={`${INPUT_CLASS} ps-9`}
                />
              </div>
            )}
            {visibleTerms.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                {t("dictation.dictionary.noMatches")}
              </p>
            ) : (
              <ul className="space-y-2">
                {visibleTerms.map((term) =>
                  editingId === term.id ? (
                    <li key={term.id}>
                      <form
                        onSubmit={handleSaveEdit}
                        className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 rounded-xl border border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-900/10"
                      >
                        <input
                          type="text"
                          dir="auto"
                          value={editHeard}
                          onChange={(e) => setEditHeard(e.target.value)}
                          placeholder={t("dictation.dictionary.heardPlaceholder")}
                          aria-label={t("dictation.dictionary.heardLabel")}
                          maxLength={80}
                          className={INPUT_CLASS}
                        />
                        <ArrowRight className="hidden sm:block w-4 h-4 shrink-0 text-gray-400 dark:text-gray-500 rtl:rotate-180" />
                        <input
                          type="text"
                          dir="auto"
                          value={editCorrect}
                          onChange={(e) => setEditCorrect(e.target.value)}
                          aria-label={t("dictation.dictionary.correctLabel")}
                          maxLength={80}
                          required
                          autoFocus
                          className={INPUT_CLASS}
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={!editCorrect.trim() || updateTerm.isPending}
                            title={t("dictation.dictionary.save")}
                            aria-label={t("dictation.dictionary.save")}
                            className={`${ICON_BUTTON_CLASS} bg-green-600 hover:bg-green-700 text-white`}
                          >
                            {updateTerm.isPending ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Check className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            title={t("dictation.cancel")}
                            aria-label={t("dictation.cancel")}
                            className={`${ICON_BUTTON_CLASS} text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </form>
                    </li>
                  ) : (
                    <li
                      key={term.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                    >
                      <div className="flex-1 min-w-0 flex items-center flex-wrap gap-x-3 gap-y-1 text-base">
                        {term.heard ? (
                          <>
                            <span
                              dir="auto"
                              className="px-1.5 rounded bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 line-through decoration-red-400/60 break-words"
                            >
                              {term.heard}
                            </span>
                            <ArrowRight className="w-4 h-4 shrink-0 text-gray-400 dark:text-gray-500 rtl:rotate-180" />
                          </>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                            {t("dictation.dictionary.vocabularyOnly")}
                          </span>
                        )}
                        <span
                          dir="auto"
                          className="px-1.5 rounded bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 font-medium break-words"
                        >
                          {term.correct}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => startEdit(term)}
                        title={t("dictation.dictionary.edit")}
                        aria-label={t("dictation.dictionary.edit")}
                        className={`${ICON_BUTTON_CLASS} text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(term.id)}
                        disabled={
                          deleteTerm.isPending && deleteTerm.variables === term.id
                        }
                        title={t("dictation.dictionary.delete")}
                        aria-label={t("dictation.dictionary.delete")}
                        className={`${ICON_BUTTON_CLASS} text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  )
                )}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="flex items-center px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/50 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="ms-auto px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          {t("dictation.dictionary.back")}
        </button>
      </div>
    </div>
  );
}
