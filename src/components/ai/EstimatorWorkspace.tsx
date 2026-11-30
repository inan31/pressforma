import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowDown, ArrowRight, ArrowUp, Calculator, History, Mic, MicOff, Plus, RefreshCw, Trash2, WifiOff } from "lucide-react";
import pressformaLogo from "@/assets/brand-logo.png";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputButton,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AiInlineDiagram } from "@/components/press/PressDiagrams";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import {
  checkOnDeviceReadiness,
  isFirebaseConfigured,
  type OnDeviceReadiness,
} from "@/lib/ai/firebase";
import { useAiChats, type ChatMessage } from "@/lib/ai/chatStore";
import { parseJobRequest, type ChatTurn } from "@/lib/ai/estimator/parse";
import { isRenderableItemCard, toEnglishDigits, visibleFollowUpQuestions } from "@/lib/ai/estimator/normalize";
import { PAGE_CONTEXT_INFO, ROUTE_LABELS } from "@/lib/ai/knowledge/appGuide";
import {
  stashAiAutoGangBridge,
  stashAiBridge,
  stashAiDiaryBridge,
  stashAiDigitalBridge,
  stashAiLaserBridge,
  stashAiMagazineBridge,
  type AiAutoGangBridge,
  type AiDiaryBridge,
  type AiDigitalBridge,
  type AiJobBridge,
  type AiLaserBridge,
  type AiMagazineBridge,
} from "@/lib/ai/estimator/apply";
import { useVoiceInput } from "@/lib/ai/estimator/useVoice";
import type {
  DiagramKey,
  HybridPreference,
  InferenceSourceKind,
  JobSpec,
  SuggestedRoute,
} from "@/lib/ai/estimator/schema";
import EstimatorResultCard from "./EstimatorResultCard";
import MultiFlatGroupCard from "./MultiFlatGroupCard";
import FirebaseSetupDialog from "./FirebaseSetupDialog";
import SourceBadge from "./SourceBadge";

type Props = {
  compact?: boolean;
  pageContext?: string;
  initialPrompt?: string;
  autoSend?: boolean;
  promptNonce?: number;
  onApply?: (bridge: AiJobBridge) => void;
  onApplyAutoGang?: (bridge: AiAutoGangBridge) => void;
  onNavigated?: () => void;
};

export default function EstimatorWorkspace({
  compact = false,
  pageContext,
  initialPrompt,
  autoSend = false,
  promptNonce = 0,
  onApply,
  onApplyAutoGang,
  onNavigated,
}: Props) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lang } = useI18n();
  const bn = lang === "bn";
  const {
    activeId,
    messages,
    savedThreads,
    appendMessage,
    newChat,
    selectThread,
    deleteThread,
    clearAll,
  } = useAiChats(user?.id);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [pref, setPref] = useState<HybridPreference>("prefer_on_device");
  const [busy, setBusy] = useState(false);
  const [onDeviceStatus, setOnDeviceStatus] = useState<OnDeviceReadiness>("unavailable");
  const [isOnline, setIsOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [, setCfgTick] = useState(0);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);
  const lastMsgRef = useRef<HTMLDivElement | null>(null);
  const autoSentRef = useRef<string | null>(null);

  useEffect(() => {
    void checkOnDeviceReadiness().then(setOnDeviceStatus);
    textareaRef.current?.focus();
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Scroll gently to the start of the latest message so long replies are read from the top
  useEffect(() => {
    if (!messages.length && !busy) return;
    const id = window.requestAnimationFrame(() => {
      const last = messages[messages.length - 1];
      if (busy) {
        scrollBoxRef.current?.scrollTo({ top: scrollBoxRef.current.scrollHeight, behavior: "smooth" });
      } else if (last?.role === "assistant" && lastMsgRef.current) {
        lastMsgRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (scrollBoxRef.current) {
        scrollBoxRef.current.scrollTo({ top: scrollBoxRef.current.scrollHeight, behavior: "smooth" });
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [messages.length, busy]);

  const handleScroll = useCallback(() => {
    const el = scrollBoxRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distFromBottom > 120);
  }, []);

  const voice = useVoiceInput((spoken) => {
    setDraft((prev) => (prev ? `${prev} ${spoken}` : spoken));
    textareaRef.current?.focus();
  });

  function lastAssistantItems(): JobSpec[] | undefined {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m && m.role === "assistant" && m.items.length > 0) return m.items;
    }
    return undefined;
  }

  function recentHistory(): ChatTurn[] {
    return messages.slice(-8).map((m) =>
      m.role === "user"
        ? { role: "user", text: m.text }
        : {
            role: "assistant",
            text: m.reply || m.items.map((it) => `${it.productName} ${it.dim1 ?? ""}x${it.dim2 ?? ""}${it.dim3 ? `x${it.dim3}` : ""} ${it.qty ?? ""}`).join("; "),
          },
    );
  }

  async function sendText(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", text };
    const prevItems = lastAssistantItems();
    const history = recentHistory();
    appendMessage(userMsg);
    setDraft("");
    setBusy(true);
    try {
      const res = await parseJobRequest(text, pref, prevItems, { history, pageContext });
      appendMessage({
        id: `a-${Date.now()}`,
        role: "assistant",
        reply: res.reply,
        questions: res.questions ?? [],
        items: res.items,
        diagram: res.diagram ?? "none",
        suggestedRoute: res.suggestedRoute ?? "",
        source: res.source,
        latencyMs: res.latencyMs,
        note: res.note,
      });
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : "Could not understand that request.";
      toast.error(errMsg);
      appendMessage({
        id: `e-${Date.now()}`,
        role: "assistant",
        reply: "",
        questions: [],
        items: [],
        diagram: "none",
        suggestedRoute: "",
        source: "local_fallback",
        latencyMs: 0,
        error: errMsg,
        retryText: text,
      });
    } finally {
      setBusy(false);
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    }
  }

  // Auto-send when triggered from a Tip button or deep prompt
  useEffect(() => {
    if (!initialPrompt?.trim()) return;
    const token = `${promptNonce}:${initialPrompt}`;
    if (autoSend) {
      if (autoSentRef.current === token) return;
      autoSentRef.current = token;
      void sendText(initialPrompt);
    } else {
      setDraft(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt, autoSend, promptNonce]);

  function handleApply(bridge: AiJobBridge) {
    if (onApply) {
      onApply(bridge);
      return;
    }
    stashAiBridge(bridge);
    onNavigated?.();
    navigate(`/job?mode=${bridge.targetMode}`);
  }

  function handleOpenAutoGang(bridge: AiAutoGangBridge) {
    if (onApplyAutoGang) {
      onApplyAutoGang(bridge);
      return;
    }
    stashAiAutoGangBridge(bridge);
    onNavigated?.();
    navigate("/job?mode=auto");
  }

  function handleOpenMagazine(bridge: AiMagazineBridge) {
    stashAiMagazineBridge(bridge);
    onNavigated?.();
    navigate("/job?mode=magazine");
  }

  function handleOpenDiary(bridge: AiDiaryBridge) {
    stashAiDiaryBridge(bridge);
    onNavigated?.();
    navigate(`/job?mode=${bridge.targetMode}`);
  }

  function handleOpenDigital(bridge: AiDigitalBridge) {
    stashAiDigitalBridge(bridge);
    onNavigated?.();
    navigate("/job?mode=digital");
  }

  function handleOpenLaser(bridge: AiLaserBridge) {
    stashAiLaserBridge(bridge);
    onNavigated?.();
    navigate("/job?mode=laser");
  }

  function handleOpenRoute(route: string) {
    onNavigated?.();
    navigate(route);
  }

  function handleFillManually() {
    if (compact && onNavigated) {
      onNavigated();
      return;
    }
    handleOpenRoute("/job");
  }

  const firebaseReady = isFirebaseConfigured();
  const pageInfo = pageContext ? PAGE_CONTEXT_INFO[pageContext] : undefined;

  return (
    <div className={cn("flex min-h-0 flex-col", compact ? "h-[70vh] max-h-[680px]" : "flex-1")}>
      {/* Slim quiet status & history bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-border/40 pb-2 text-xs text-muted-foreground">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className={cn("inline-block h-2 w-2 shrink-0 rounded-full", !isOnline ? "bg-accent" : "bg-success")} />
          <span className="truncate">
            {!isOnline
              ? onDeviceStatus === "available"
                ? "Offline · On-device AI"
                : "Offline · Built-in guide"
              : onDeviceStatus === "available"
              ? "On-device Gemini Nano ready"
              : firebaseReady
              ? "Firebase Hybrid AI connected"
              : "Firebase AI not linked"}
          </span>
          {pageInfo && (
            <span className="hidden rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground sm:inline">
              {pageInfo.label.split(" (")[0]}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {savedThreads.length > 0 && (
            <Popover open={historyOpen} onOpenChange={setHistoryOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-7 shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-border/70 bg-background px-2.5 text-xs font-medium text-foreground transition hover:bg-muted"
                >
                  <History className="h-3.5 w-3.5" />
                  <span>{bn ? "আগের চ্যাট" : "History"}</span>
                  <span className="rounded-full bg-muted px-1.5 text-[10px] font-semibold text-muted-foreground">
                    {savedThreads.length}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72 p-2 sm:w-80">
                <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-border/60 px-1.5 pb-1.5">
                  <span className="text-xs font-semibold text-foreground">
                    {bn ? "আগের চ্যাট (শেষ 20টি)" : "Recent chats (last 20)"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(bn ? "সব আগের চ্যাট মুছে ফেলবেন?" : "Delete all saved chats?")) return;
                      clearAll();
                      setHistoryOpen(false);
                      window.requestAnimationFrame(() => textareaRef.current?.focus());
                    }}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-3 w-3" />
                    {bn ? "সব মুছুন" : "Delete all"}
                  </button>
                </div>
                <div className="max-h-72 space-y-1 overflow-y-auto">
                  {savedThreads.map((thread) => {
                    const isActive = thread.id === activeId;
                    const label = thread.title || (bn ? "পুরোনো চ্যাট" : "Saved chat");
                    return (
                      <div
                        key={thread.id}
                        className={cn(
                          "flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs transition",
                          isActive ? "bg-primary/10 text-foreground" : "hover:bg-muted",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            selectThread(thread.id);
                            setHistoryOpen(false);
                            window.requestAnimationFrame(() => textareaRef.current?.focus());
                          }}
                          className="min-w-0 flex-1 py-1 text-left"
                        >
                          <span className={cn("block truncate", isActive ? "font-semibold" : "font-medium")}>
                            {label}
                          </span>
                          <span className="block text-[10px] text-muted-foreground">
                            {new Date(thread.updatedAt).toLocaleDateString()} · {thread.messages.length} {bn ? "বার্তা" : "msgs"}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={bn ? "চ্যাট মুছুন" : "Delete chat"}
                          onClick={() => {
                            if (!window.confirm(bn ? "এই চ্যাটটা মুছে ফেলবেন?" : "Delete this chat?")) return;
                            deleteThread(thread.id);
                            window.requestAnimationFrame(() => textareaRef.current?.focus());
                          }}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                newChat();
                window.requestAnimationFrame(() => textareaRef.current?.focus());
              }}
              className="inline-flex h-7 shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-border/70 bg-background px-2.5 text-xs font-medium text-foreground transition hover:bg-muted"
            >
              <Plus className="h-3.5 w-3.5" /> {bn ? "নতুন চ্যাট" : "New chat"}
            </button>
          )}
          <FirebaseSetupDialog onDeviceStatus={onDeviceStatus} onSaved={() => setCfgTick((n) => n + 1)} />
        </div>
      </div>

      {/* Scrollable chat transcript */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollBoxRef}
          onScroll={handleScroll}
          role="log"
          className="h-full overflow-y-auto px-2 py-6 sm:px-4"
        >
          <div className="mx-auto flex w-full max-w-[760px] flex-col gap-7">
          {messages.length === 0 ? (
            <div className={cn("flex flex-1 flex-col items-center justify-center text-center", compact ? "py-8 sm:py-12" : "py-6 sm:py-10")}>
              <div className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-border/60 bg-background p-1.5 shadow-sm">
                <img src={pressformaLogo} alt="PressForma" className="h-full w-full rounded-full object-contain" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
                {pageInfo
                  ? (bn ? `${pageInfo.label.split(" (")[0]} — কী জানতে চান?` : `Ask about ${pageInfo.label.split(" (")[0]}`)
                  : (bn ? "আজকে কী জানতে বা হিসাব করতে চান?" : "What are we planning today?")}
              </h2>
              <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
                {bn
                  ? "বাংলা, বাংলিশ বা ইংরেজিতে যেকোনো প্রশ্ন করুন — প্রেসফর্মার কোন পাতা কীভাবে চালাবেন, ছাপার নিয়ম, কিংবা যেকোনো কাজের মাপ, লেআউট ও শিট ফিট সহজভাবে জানুন।"
                  : "Ask anything in English, Bangla, or Banglish — get guided help on any PressForma feature, printing rules, or instant job layouts & sheet fit."}
              </p>
            </div>
          ) : (
            messages.map((msg, mi) =>
              msg.role === "user" ? (
                <Message key={msg.id} from="user">
                  <MessageContent className="group-[.is-user]:max-w-[85%] group-[.is-user]:rounded-3xl group-[.is-user]:bg-navbar group-[.is-user]:px-4 group-[.is-user]:py-2.5 group-[.is-user]:text-navbar-foreground sm:group-[.is-user]:max-w-[76%]">
                    <p className="whitespace-pre-wrap text-[15px] leading-[1.65] sm:text-[15.5px]">{msg.text}</p>
                  </MessageContent>
                </Message>
              ) : (
                <div key={msg.id} ref={mi === messages.length - 1 ? lastMsgRef : undefined} className="scroll-mt-4">
                <Message from="assistant" className="max-w-full">
                  <MessageContent className="w-full bg-transparent p-0 text-foreground">
                    {msg.error ? (
                      <div className="rounded-2xl border border-destructive/35 bg-destructive/5 p-3.5 text-sm">
                        <div className="flex items-start gap-2 text-destructive">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <p className="leading-relaxed">{msg.error}</p>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {msg.retryText && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1.5 text-xs"
                              onClick={() => void sendText(msg.retryText!)}
                            >
                              <RefreshCw className="h-3.5 w-3.5" /> Try again
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="h-8 gap-1.5 text-xs"
                            onClick={handleFillManually}
                          >
                            <Calculator className="h-3.5 w-3.5" /> Fill manually
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        {msg.reply && (
                          <MessageResponse
                            className="space-y-3 text-[15.5px] leading-[1.75] text-foreground sm:text-base sm:leading-[1.75] [&_code]:rounded-md [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.9em] [&_h1]:mt-5 [&_h1]:mb-2 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:mb-1.5 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-3.5 [&_h3]:mb-1 [&_h3]:text-base [&_h3]:font-semibold [&_li]:leading-[1.75] [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-6 [&_p]:leading-[1.75] [&_strong]:font-semibold [&_table]:my-3 [&_table]:w-full [&_table]:text-sm [&_td]:border-b [&_td]:border-border/60 [&_td]:py-2 [&_th]:border-b [&_th]:border-border [&_th]:pb-2 [&_th]:text-left [&_th]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6"
                          >
                            {toEnglishDigits(msg.reply)}
                          </MessageResponse>
                        )}
                        {(() => {
                          const followUps = visibleFollowUpQuestions(msg.reply, msg.questions);
                          if (!followUps.length) return null;
                          return (
                            <ul className="list-disc space-y-2 pl-6 text-[15.5px] leading-[1.75] text-foreground sm:text-base sm:leading-[1.75]">
                              {followUps.map((q, qi) => (
                                <li key={qi}>{toEnglishDigits(q)}</li>
                              ))}
                            </ul>
                          );
                        })()}
                        {msg.diagram && msg.diagram !== "none" && (
                          <AiInlineDiagram diagram={msg.diagram} bn={bn} />
                        )}
                        {msg.suggestedRoute && msg.items.length === 0 && (
                          <div>
                            <Button
                              type="button"
                              variant="soft"
                              size="sm"
                              className="h-8 gap-1.5 px-3 text-xs font-medium"
                              onClick={() => handleOpenRoute(msg.suggestedRoute)}
                            >
                              {bn
                                ? ROUTE_LABELS[msg.suggestedRoute].bn
                                : ROUTE_LABELS[msg.suggestedRoute].en}
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                        {(() => {
                          const cardItems = msg.items.filter(isRenderableItemCard);
                          if (!cardItems.length) return null;
                          const flatItems = cardItems.filter((it) => it.supported && it.productType === "flat_print");
                          const otherItems = cardItems.filter((it) => !(it.supported && it.productType === "flat_print"));
                          const groupFlats = flatItems.length >= 2;
                          return (
                            <>
                              {groupFlats && (
                                <MultiFlatGroupCard
                                  items={flatItems}
                                  onOpenAutoGang={handleOpenAutoGang}
                                  onApplySingle={handleApply}
                                />
                              )}
                              {(groupFlats ? otherItems : cardItems).map((item, idx, arr) => (
                                <EstimatorResultCard
                                  key={`${msg.id}-${idx}`}
                                  spec={item}
                                  index={idx}
                                  total={arr.length}
                                  onApply={handleApply}
                                  onOpenMagazine={handleOpenMagazine}
                                  onOpenDiary={handleOpenDiary}
                                  onOpenDigital={handleOpenDigital}
                                  onOpenLaser={handleOpenLaser}
                                  onOpenCalculators={() => handleOpenRoute("/job")}
                                />
                              ))}
                            </>
                          );
                        })()}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <SourceBadge source={msg.source} latencyMs={msg.latencyMs} />
                          {msg.source === "local_fallback" && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                              <WifiOff className="h-3 w-3" />
                              {msg.note || "Built-in guide answer (not AI) — you can still open the calculator"}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </MessageContent>
                </Message>
                </div>
              ),
            )
          )}

          {busy && (
            <Message from="assistant" className="max-w-full">
              <MessageContent className="bg-transparent p-0">
                <Shimmer className="text-[15.5px]">Thinking...</Shimmer>
              </MessageContent>
            </Message>
          )}
          </div>
        </div>
        {showScrollBtn && (
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Scroll to bottom"
            onClick={() => scrollBoxRef.current?.scrollTo({ top: scrollBoxRef.current.scrollHeight, behavior: "smooth" })}
            className="absolute bottom-3 left-1/2 h-8 w-8 -translate-x-1/2 rounded-full bg-background/95 shadow-md"
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Sticky bottom ChatGPT/Lovable-style composer */}
      <div className={cn("mx-auto w-full max-w-[760px] shrink-0 pt-2", compact ? "pb-1" : "pb-[max(0.875rem,env(safe-area-inset-bottom))]")}>
        <PromptInput
          onSubmit={({ text }) => void sendText(text)}
          className="rounded-[26px] border border-border/80 bg-surface shadow-sm transition-all focus-within:border-foreground/30 focus-within:shadow-md [&_[data-slot=input-group]]:rounded-[26px] [&_[data-slot=input-group]]:border-0 [&_[data-slot=input-group]]:shadow-none [&_[data-slot=input-group]]:!ring-0"
        >
          <PromptInputTextarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask anything..."
            className="min-h-[48px] max-h-[180px] px-4 pt-3.5 pb-1 text-[15.5px] leading-relaxed placeholder:text-muted-foreground/70 sm:text-base"
          />
          <PromptInputFooter className="px-3 pb-2.5 pt-1">
            <PromptInputTools className="gap-1.5">
              {voice.supported && (
                <PromptInputButton
                  onClick={voice.toggle}
                  className={cn("rounded-full", voice.listening && "text-destructive")}
                  aria-label={voice.listening ? "Stop voice input" : "Voice input"}
                >
                  {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </PromptInputButton>
              )}
              <select
                aria-label="Inference mode"
                value={pref}
                onChange={(e) => setPref(e.target.value as HybridPreference)}
                className="h-8 rounded-full border border-transparent bg-transparent px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none"
              >
                <option value="prefer_on_device">Hybrid AI</option>
                <option value="only_on_device">On-device only</option>
                <option value="only_in_cloud">Cloud only</option>
              </select>
            </PromptInputTools>

            <PromptInputSubmit
              variant="ghost"
              status={busy ? "submitted" : "ready"}
              disabled={busy || !draft.trim()}
              className="h-9 w-9 rounded-full bg-navbar text-navbar-foreground transition-opacity hover:bg-navbar/90 hover:text-navbar-foreground disabled:opacity-35"
            >
              {busy ? undefined : <ArrowUp className="h-4 w-4" />}
            </PromptInputSubmit>
          </PromptInputFooter>
        </PromptInput>
        {voice.error && <p className="mt-1.5 text-center text-xs text-destructive">{voice.error}</p>}
      </div>
    </div>
  );
}