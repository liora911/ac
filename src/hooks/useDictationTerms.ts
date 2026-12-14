import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryCache } from "@/constants/query-cache";
import type {
  DictationTerm,
  DictationTermInput,
} from "@/types/Editor/dictation";

export const dictationTermsKeys = {
  all: ["dictation-terms"] as const,
  lists: () => [...dictationTermsKeys.all, "list"] as const,
};

async function readError(response: Response, fallback: string): Promise<Error> {
  const body = await response.json().catch(() => ({}));
  return new Error((body as { error?: string }).error || fallback);
}

export function useDictationTerms(enabled = true) {
  return useQuery<DictationTerm[], Error>({
    queryKey: dictationTermsKeys.lists(),
    queryFn: async () => {
      const response = await fetch("/api/dictation-terms");
      if (!response.ok) {
        throw await readError(response, "Failed to fetch dictation terms");
      }
      return response.json();
    },
    enabled,
    staleTime: queryCache.default.staleTime,
    gcTime: queryCache.default.gcTime,
  });
}

/** Saves one or more terms; an existing "heard" form is updated in place. */
export function useSaveDictationTerms() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      terms: DictationTermInput[]
    ): Promise<DictationTerm[]> => {
      const response = await fetch("/api/dictation-terms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ terms }),
      });
      if (!response.ok) {
        throw await readError(response, "Failed to save dictation terms");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dictationTermsKeys.all });
    },
  });
}

export function useUpdateDictationTerm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: { id: string } & DictationTermInput): Promise<DictationTerm> => {
      const response = await fetch(`/api/dictation-terms/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!response.ok) {
        throw await readError(response, "Failed to update dictation term");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dictationTermsKeys.all });
    },
  });
}

export function useDeleteDictationTerm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const response = await fetch(`/api/dictation-terms/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw await readError(response, "Failed to delete dictation term");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dictationTermsKeys.all });
    },
  });
}
