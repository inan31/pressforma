import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechCtor(): (new () => SpeechRec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useVoiceInput(onTranscript: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"en-US" | "bn-BD">("en-US");
  const [error, setError] = useState("");
  const recRef = useRef<SpeechRec | null>(null);
  const supported = getSpeechCtor() !== null;

  useEffect(() => () => { try { recRef.current?.stop(); } catch { /* ignore */ } }, []);

  const toggle = useCallback(() => {
    setError("");
    if (listening) {
      try { recRef.current?.stop(); } catch { /* ignore */ }
      setListening(false);
      return;
    }
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setError("Voice input is not supported in this browser.");
      return;
    }
    const rec = new Ctor();
    rec.lang = voiceLang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const parts: string[] = [];
      for (let i = 0; i < e.results.length; i++) {
        const t = e.results[i]?.[0]?.transcript;
        if (t) parts.push(t);
      }
      const spoken = parts.join(" ").trim();
      if (spoken) onTranscript(spoken);
    };
    rec.onerror = (e) => {
      setError(e.error === "not-allowed" ? "Microphone permission was denied." : "Could not capture voice.");
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
      setError("Could not start microphone.");
    }
  }, [listening, voiceLang, onTranscript]);

  return { supported, listening, voiceLang, setVoiceLang, error, toggle };
}