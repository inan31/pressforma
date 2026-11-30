import { useCallback, useEffect, useState } from "react";
import type { DiagramKey, InferenceSourceKind, JobSpec, SuggestedRoute } from "./estimator/schema";

export type ChatMessage =
  | { id: string; role: "user"; text: string }
  | {
      id: string;
      role: "assistant";
      reply: string;
      questions: string[];
      items: JobSpec[];
      diagram: DiagramKey;
      suggestedRoute: SuggestedRoute;
      source: InferenceSourceKind;
      latencyMs: number;
      note?: string;
      error?: string;
      retryText?: string;
    };

export type AiChatThread = {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
};

export type AiChatState = {
  activeId: string;
  threads: AiChatThread[];
};

export const MAX_CHAT_THREADS = 20;
const SYNC_EVENT = "pf-ai-chats-changed";

export function chatStorageKey(uid?: string | null): string {
  const clean = (uid || "").trim();
  return `pf-ai-chats:${clean || "guest"}`;
}

function makeId(): string {
  return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmptyThread(now = Date.now()): AiChatThread {
  return { id: makeId(), title: "", updatedAt: now, messages: [] };
}

export function deriveThreadTitle(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser || firstUser.role !== "user") return "";
  const clean = firstUser.text.replace(/\s+/g, " ").trim();
  return clean.length > 52 ? `${clean.slice(0, 52)}...` : clean;
}

function trimThreads(threads: AiChatThread[], keepId: string): AiChatThread[] {
  const sorted = [...threads].sort((a, b) => b.updatedAt - a.updatedAt);
  if (sorted.length <= MAX_CHAT_THREADS) return sorted;
  const kept = sorted.slice(0, MAX_CHAT_THREADS);
  if (!kept.some((t) => t.id === keepId)) {
    const active = sorted.find((t) => t.id === keepId);
    if (active) kept[kept.length - 1] = active;
  }
  return kept;
}

function safeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Idempotent read/bootstrap from localStorage — never creates duplicate blank threads. */
export function loadAiChatState(uid?: string | null, storage: Storage | null = safeStorage()): AiChatState {
  const key = chatStorageKey(uid);
  if (storage) {
    try {
      const raw = storage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AiChatState>;
        if (Array.isArray(parsed.threads) && parsed.threads.length > 0) {
          const valid = parsed.threads.filter(
            (t): t is AiChatThread =>
              Boolean(t && typeof t.id === "string" && Array.isArray(t.messages)),
          );
          if (valid.length > 0) {
            const activeId =
              typeof parsed.activeId === "string" && valid.some((t) => t.id === parsed.activeId)
                ? parsed.activeId
                : valid[0].id;
            return { activeId, threads: trimThreads(valid, activeId) };
          }
        }
      }
    } catch {
      /* ignore corrupt storage */
    }
  }
  const fresh = createEmptyThread();
  const initial: AiChatState = { activeId: fresh.id, threads: [fresh] };
  saveAiChatState(uid, initial, storage, false);
  return initial;
}

export function saveAiChatState(
  uid: string | null | undefined,
  state: AiChatState,
  storage: Storage | null = safeStorage(),
  broadcast = true,
): void {
  const key = chatStorageKey(uid);
  if (storage) {
    try {
      storage.setItem(key, JSON.stringify(state));
    } catch {
      /* ignore quota errors */
    }
  }
  if (broadcast && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { key } }));
  }
}

export function appendMessageToState(state: AiChatState, msg: ChatMessage, now = Date.now()): AiChatState {
  const threads = state.threads.map((t) => {
    if (t.id !== state.activeId) return t;
    const messages = [...t.messages, msg];
    return {
      ...t,
      title: t.title || deriveThreadTitle(messages),
      updatedAt: now,
      messages,
    };
  });
  return { activeId: state.activeId, threads: trimThreads(threads, state.activeId) };
}

export function startNewChatInState(state: AiChatState, now = Date.now()): AiChatState {
  const cur = state.threads.find((t) => t.id === state.activeId);
  if (cur && cur.messages.length === 0) return state;
  const nonEmpty = state.threads.filter((t) => t.messages.length > 0);
  const fresh = createEmptyThread(now);
  return { activeId: fresh.id, threads: trimThreads([fresh, ...nonEmpty], fresh.id) };
}

export function selectThreadInState(state: AiChatState, threadId: string): AiChatState {
  if (state.activeId === threadId) return state;
  if (!state.threads.some((t) => t.id === threadId)) return state;
  // Drop unused blank thread when switching to a saved thread
  const cleaned = state.threads.filter((t) => t.id === threadId || t.messages.length > 0);
  return { activeId: threadId, threads: cleaned };
}

export function deleteThreadInState(state: AiChatState, threadId: string, now = Date.now()): AiChatState {
  const remaining = state.threads.filter((t) => t.id !== threadId);
  if (remaining.length === 0) {
    const fresh = createEmptyThread(now);
    return { activeId: fresh.id, threads: [fresh] };
  }
  const nextActive = state.activeId === threadId ? remaining[0].id : state.activeId;
  return { activeId: nextActive, threads: remaining };
}

export function clearAllThreadsState(now = Date.now()): AiChatState {
  const fresh = createEmptyThread(now);
  return { activeId: fresh.id, threads: [fresh] };
}

/** Shared per-user AI chat hook synced between /ai-estimator and Ask AI popups. */
export function useAiChats(uid?: string | null) {
  const [state, setState] = useState<AiChatState>(() => loadAiChatState(uid));

  // Reload cleanly whenever signed-in user changes (strict user isolation)
  useEffect(() => {
    setState(loadAiChatState(uid));
  }, [uid]);

  // Keep page and popup instances in lockstep
  useEffect(() => {
    const key = chatStorageKey(uid);
    const onSync = (ev: Event) => {
      const detail = (ev as CustomEvent<{ key?: string }>).detail;
      if (!detail?.key || detail.key === key) {
        setState(loadAiChatState(uid));
      }
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === key) setState(loadAiChatState(uid));
    };
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener("storage", onStorage);
    };
  }, [uid]);

  const mutate = useCallback(
    (updater: (cur: AiChatState) => AiChatState) => {
      setState((cur) => {
        const next = updater(cur);
        saveAiChatState(uid, next);
        return next;
      });
    },
    [uid],
  );

  const appendMessage = useCallback((msg: ChatMessage) => mutate((s) => appendMessageToState(s, msg)), [mutate]);
  const newChat = useCallback(() => mutate((s) => startNewChatInState(s)), [mutate]);
  const selectThread = useCallback((id: string) => mutate((s) => selectThreadInState(s, id)), [mutate]);
  const deleteThread = useCallback((id: string) => mutate((s) => deleteThreadInState(s, id)), [mutate]);
  const clearAll = useCallback(() => mutate(() => clearAllThreadsState()), [mutate]);

  const activeThread = state.threads.find((t) => t.id === state.activeId) ?? state.threads[0];
  const savedThreads = state.threads.filter((t) => t.messages.length > 0);

  return {
    activeId: activeThread?.id ?? state.activeId,
    messages: activeThread?.messages ?? [],
    savedThreads,
    appendMessage,
    newChat,
    selectThread,
    deleteThread,
    clearAll,
  };
}