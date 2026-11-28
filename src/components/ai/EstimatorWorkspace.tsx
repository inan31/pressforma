import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, MicOff, RotateCcw } from "lucide-react";
import pressformaLogo from "@/assets/brand-logo.png";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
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
import {
  checkOnDeviceReadiness,
  isFirebaseConfigured,
  type OnDeviceReadiness,
} from "@/lib/ai/firebase";
import { parseJobRequest } from "@/lib/ai/estimator/parse";
import {
  stashAiAutoGangBridge,
  stashAiBridge,
  stashAiDiaryBridge,
  stashAiMagazineBridge,
  type AiAutoGangBridge,
  type AiDiaryBridge,
  type AiJobBridge,
  type AiMagazineBridge,
} from "@/lib/ai/estimator/apply";
import { useVoiceInput } from "@/lib/ai/estimator/useVoice";
import type {
  HybridPreference,
  InferenceSourceKind,
  JobSpec,
} from "@/lib/ai/estimator/schema";
import EstimatorResultCard from "./EstimatorResultCard";
import MultiFlatGroupCard from "./MultiFlatGroupCard";
import FirebaseSetupDialog from "./FirebaseSetupDialog";

const PLACEHOLDERS = [
  "Shopping bag 12x14, gusset 3, 2000 pcs...",
  "4 ta cash memo A4: 1000, 2000, 500, 600 pcs...",
  "Sweet box 8x6x3 inch, 3000 pcs, 300 GSM board...",
  "64 page A4 magazine 2000 copies, or wall calendar 6 leaf 1000 pcs...",
];

const SOURCE_LABEL: Record<InferenceSourceKind, string> = {
  on_device: "On-device Gemini Nano",
  firebase_cloud: "Firebase Gemini",
  lovable_cloud: "Cloud AI",
  local_fallback: "Offline parser",
};

type ChatMessage =
  | { id: string; role: "user"; text: string }
  | {
      id: string;
      role: "assistant";
      reply: string;
      questions: string[];
      items: JobSpec[];
      source: InferenceSourceKind;
      latencyMs: number;
      error?: string;
    };

type Props = {
  compact?: boolean;
  preferredTarget?: "single" | "box";
  onApply?: (bridge: AiJobBridge) => void;
};

export default function EstimatorWorkspace({ compact = false, preferredTarget, onApply }: Props) {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [pref, setPref] = useState<HybridPreference>("prefer_on_device");
  const [busy, setBusy] = useState(false);
  const [phIdx, setPhIdx] = useState(0);
  const [onDeviceStatus, setOnDeviceStatus] = useState<OnDeviceReadiness>("unavailable");
  const [, setCfgTick] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    void checkOnDeviceReadiness().then(setOnDeviceStatus);
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setPhIdx((i) => (i + 1) % PLACEHOLDERS.length), 5000);
    return () => window.clearInterval(id);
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

  async function sendText(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", text };
    const prevItems = lastAssistantItems();
    setMessages((cur) => [...cur, userMsg]);
    setDraft("");
    setBusy(true);
    try {
      const res = await parseJobRequest(text, pref, prevItems);
      setMessages((cur) => [
        ...cur,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          reply: res.reply,
          questions: res.questions ?? [],
          items: res.items,
          source: res.source,
          latencyMs: res.latencyMs,
        },
      ]);
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : "Could not understand that request.";
      toast.error(errMsg);
      setMessages((cur) => [
        ...cur,
        { id: `e-${Date.now()}`, role: "assistant", reply: "", questions: [], items: [], source: "local_fallback", latencyMs: 0, error: errMsg },
      ]);
    } finally {
      setBusy(false);
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    }
  }

  function handleApply(bridge: AiJobBridge) {
    if (onApply) {
      onApply(bridge);
      return;
    }
    stashAiBridge(bridge);
    navigate(`/job?mode=${bridge.targetMode}`);
  }

  function handleOpenAutoGang(bridge: AiAutoGangBridge) {
    stashAiAutoGangBridge(bridge);
    navigate("/job?mode=auto");
  }

  function handleOpenMagazine(bridge: AiMagazineBridge) {
    stashAiMagazineBridge(bridge);
    navigate("/job?mode=magazine");
  }

  function handleOpenDiary(bridge: AiDiaryBridge) {
    stashAiDiaryBridge(bridge);
    navigate(`/job?mode=${bridge.targetMode}`);
  }

  const firebaseReady = isFirebaseConfigured();

  return (
    <div className={cn("flex min-h-0 flex-col", compact ? "h-[70vh]" : "h-[calc(100dvh-12rem)] min-h-[460px] sm:h-[calc(100dvh-10rem)]")}>
      {/* Slim quiet status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-2.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-success" />
          <span>
            {onDeviceStatus === "available"
              ? "On-device Gemini Nano ready"
              : firebaseReady
              ? "Firebase Gemini connected"
              : "Cloud AI active"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => { setMessages([]); textareaRef.current?.focus(); }}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" /> New chat
            </button>
          )}
          <FirebaseSetupDialog onDeviceStatus={onDeviceStatus} onSaved={() => setCfgTick((n) => n + 1)} />
        </div>
      </div>

      {/* Scrollable chat transcript */}
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-1 py-6 sm:px-2">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center sm:py-20">
              <div className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-border/60 bg-background p-1.5 shadow-sm">
                <img src={pressformaLogo} alt="PressForma" className="h-full w-full rounded-full object-contain" />
              </div>
              <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                What are we planning today?
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                Write in English, Bangla, or Banglish — get packaging open sizes, dielines, or jump straight to Single Job, Auto Gang, Magazine, Diary, or Calendar.
              </p>
            </div>
          ) : (
            messages.map((msg) =>
              msg.role === "user" ? (
                <Message key={msg.id} from="user">
                  <MessageContent className="group-[.is-user]:rounded-2xl group-[.is-user]:bg-navbar group-[.is-user]:px-4 group-[.is-user]:py-2.5 group-[.is-user]:text-navbar-foreground">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
                  </MessageContent>
                </Message>
              ) : (
                <Message key={msg.id} from="assistant" className="max-w-full">
                  <MessageContent className="w-full bg-transparent p-0 text-foreground">
                    {msg.error ? (
                      <p className="text-sm text-destructive">{msg.error}</p>
                    ) : (
                      <div className="space-y-3">
                        {msg.reply && <MessageResponse className="text-sm text-foreground">{msg.reply}</MessageResponse>}
                        {msg.questions.length > 0 && (
                          <div className="rounded-xl border border-border/60 bg-muted/40 px-3.5 py-2.5 text-xs text-foreground">
                            <ul className="list-disc space-y-1 pl-4">
                              {msg.questions.map((q, qi) => (
                                <li key={qi}>{q}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {(() => {
                          const flatItems = msg.items.filter((it) => it.supported && it.productType === "flat_print");
                          const otherItems = msg.items.filter((it) => !(it.supported && it.productType === "flat_print"));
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
                              {(groupFlats ? otherItems : msg.items).map((item, idx, arr) => (
                                <EstimatorResultCard
                                  key={`${msg.id}-${idx}`}
                                  spec={item}
                                  index={idx}
                                  total={arr.length}
                                  preferredTarget={preferredTarget}
                                  onApply={handleApply}
                                  onOpenMagazine={handleOpenMagazine}
                                  onOpenDiary={handleOpenDiary}
                                  onOpenCalculators={() => navigate("/job")}
                                />
                              ))}
                            </>
                          );
                        })()}
                        <p className="text-[11px] text-muted-foreground">
                          {SOURCE_LABEL[msg.source]} · {msg.latencyMs} ms
                        </p>
                      </div>
                    )}
                  </MessageContent>
                </Message>
              ),
            )
          )}

          {busy && (
            <Message from="assistant" className="max-w-full">
              <MessageContent className="bg-transparent p-0">
                <Shimmer className="text-sm">Calculating open size &amp; sheet fit...</Shimmer>
              </MessageContent>
            </Message>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {/* Sticky bottom ChatGPT/Lovable-style composer */}
      <div className="mx-auto w-full max-w-3xl pt-2 pb-1">
        <PromptInput
          onSubmit={({ text }) => void sendText(text)}
          className="rounded-2xl border border-border/80 bg-surface shadow-sm [&_[data-slot=input-group]]:border-0 [&_[data-slot=input-group]]:ring-0"
        >
          <PromptInputTextarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={PLACEHOLDERS[phIdx]}
            className="min-h-[52px] px-4 pt-3.5 text-sm"
          />
          <PromptInputFooter className="px-2.5 pb-2.5 pt-1">
            <PromptInputTools className="gap-1.5">
              {voice.supported && (
                <PromptInputButton
                  onClick={voice.toggle}
                  className={cn(voice.listening && "text-destructive")}
                  aria-label={voice.listening ? "Stop voice input" : "Voice input"}
                >
                  {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </PromptInputButton>
              )}
              <select
                aria-label="Inference mode"
                value={pref}
                onChange={(e) => setPref(e.target.value as HybridPreference)}
                className="h-7 rounded-lg border border-transparent bg-transparent px-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none"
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
              className="rounded-xl bg-navbar text-navbar-foreground hover:bg-navbar/90 hover:text-navbar-foreground"
            />
          </PromptInputFooter>
        </PromptInput>
        {voice.error && <p className="mt-1.5 text-center text-xs text-destructive">{voice.error}</p>}
      </div>
    </div>
  );
}