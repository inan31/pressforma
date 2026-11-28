export type AskAiOpenDetail = {
  pageContext?: string;
  initialPrompt?: string;
  autoSend?: boolean;
};

const EVENT_NAME = "pf-open-ask-ai";

export function openAskAi(detail: AskAiOpenDetail = {}) {
  window.dispatchEvent(new CustomEvent<AskAiOpenDetail>(EVENT_NAME, { detail }));
}

export function subscribeAskAi(handler: (detail: AskAiOpenDetail) => void): () => void {
  const listener = (ev: Event) => {
    handler((ev as CustomEvent<AskAiOpenDetail>).detail ?? {});
  };
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}