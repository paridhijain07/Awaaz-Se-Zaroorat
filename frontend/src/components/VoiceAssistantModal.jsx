import React, { useEffect, useRef, useState } from "react";
import { X, Mic, Square, Send, Volume2, MapPin, Route, Sparkles, Loader2 } from "lucide-react";
import { speakRawHindiText, stopSpeaking } from "../utils/hindiSpeech.js";

const QUICK_PROMPTS = [
  "Sabse urgent spot kahan hai?",
  "Mere paas 6 kambal aur 4 khana hai, route banao",
  "Medical emergency kahan hai?",
  "Bachche kahan hain aaj raat?",
  "Aaj raat ka brief sunao",
];

export default function VoiceAssistantModal({
  open,
  onClose,
  onAsk,
  onFocusPin,
  onLaunchPlan,
  onOpenNightBrief,
}) {
  const [listening, setListening] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([
    {
      role: "assistant",
      replyHindi: "Namaste! Main Awaaz Copilot hoon. Boliye — sabse urgent spot chahiye ya trunk ke hisaab se route banana hai?",
      replyEnglish: "Hello! Ask me for the most urgent Indore spot, medical alerts, or a custom trunk route.",
      intent: "general",
    },
  ]);

  const recogRef = useRef(null);

  useEffect(() => {
    if (!open) {
      stopListening();
      stopSpeaking();
      setSpeaking(false);
      setError("");
    }
  }, [open]);

  if (!open) return null;

  function stopListening() {
    if (recogRef.current) {
      try {
        recogRef.current.stop();
      } catch {
        // ignore
      }
      recogRef.current = null;
    }
    setListening(false);
  }

  const handleAsk = async (queryText) => {
    const clean = String(queryText || "").trim();
    if (!clean || busy) return;
    setError("");
    setInput("");
    setBusy(true);
    setHistory((prev) => [...prev, { role: "user", text: clean }]);

    try {
      const res = await onAsk(clean);
      setHistory((prev) => [...prev, { role: "assistant", ...res }]);

      // Speak Hindi reply aloud automatically for hands-free field use
      if (res.replyHindi) {
        setSpeaking(true);
        speakRawHindiText(res.replyHindi, { onEnd: () => setSpeaking(false) });
      }
    } catch (err) {
      setError(err.message || "Could not reach Awaaz Copilot.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMic = () => {
    setError("");
    if (listening) {
      stopListening();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Live voice recognition requires Chrome/Edge. Type your question or tap a quick prompt below.");
      return;
    }

    stopSpeaking();
    setSpeaking(false);
    const recog = new SpeechRecognition();
    recog.lang = "hi-IN";
    recog.continuous = false;
    recog.interimResults = true;

    let finalTranscript = "";
    recog.onresult = (ev) => {
      const combined = Array.from(ev.results)
        .map((r) => r[0]?.transcript || "")
        .join(" ")
        .trim();
      setInput(combined);
      if (ev.results[ev.results.length - 1]?.isFinal) {
        finalTranscript = combined;
      }
    };

    recog.onerror = () => {
      setListening(false);
      setError("Could not hear voice clearly — try again or tap a prompt below.");
    };

    recog.onend = () => {
      setListening(false);
      const toSend = finalTranscript.trim();
      if (toSend) handleAsk(toSend);
    };

    recogRef.current = recog;
    setListening(true);
    recog.start();
  };

  const handleActionClick = (msg) => {
    stopSpeaking();
    if (msg.intent === "plan_run" && msg.suggestedPlan) {
      onClose();
      onLaunchPlan(msg.suggestedPlan);
    } else if (msg.intent === "night_brief") {
      onClose();
      onOpenNightBrief();
    } else if (msg.targetPinId) {
      onClose();
      onFocusPin(msg.targetPinId);
    }
  };

  return (
    <div className="fixed inset-0 z-[1260] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="glass-panel animate-panel-enter flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E89143]">
              <Sparkles className="h-3 w-3" /> Hands-Free Hindi Copilot
            </div>
            <h2 className="font-serif-brand mt-1 text-[22px] font-medium text-[#F4F1EA]">
              Ask Awaaz Assistant
            </h2>
            <p className="mt-0.5 text-xs text-[#9B968D]">
              Speak in Hindi or Hinglish while on a night run — replies aloud & controls the map
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-[#9B968D] hover:text-[#F4F1EA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Conversation Feed */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {history.map((msg, i) =>
            msg.role === "user" ? (
              <div key={i} className="flex justify-end">
                <div className="max-w-[82%] rounded-2xl rounded-br-md bg-[#E89143] px-3.5 py-2.5 text-xs font-medium text-[#090B0F]">
                  {msg.text}
                </div>
              </div>
            ) : (
              <div key={i} className="space-y-2 rounded-2xl border border-white/[0.08] bg-[#161A23] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium leading-relaxed text-[#F4F1EA]">“{msg.replyHindi}”</p>
                  <button
                    type="button"
                    onClick={() => {
                      if (speaking) {
                        stopSpeaking();
                        setSpeaking(false);
                      } else {
                        setSpeaking(true);
                        speakRawHindiText(msg.replyHindi, { onEnd: () => setSpeaking(false) });
                      }
                    }}
                    title="Replay Hindi audio"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-[#E89143] hover:bg-white/[0.06]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {msg.replyEnglish && (
                  <p className="text-[11px] text-[#847F76]">{msg.replyEnglish}</p>
                )}

                {/* Executable Map / Route Action Button */}
                {(msg.targetPinId || msg.intent === "plan_run" || msg.intent === "night_brief") && (
                  <button
                    type="button"
                    onClick={() => handleActionClick(msg)}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-[#F4F1EA] px-3 py-1.5 text-[11px] font-semibold text-[#090B0F] transition hover:bg-[#E89143]"
                  >
                    {msg.intent === "plan_run" ? (
                      <>
                        <Route className="h-3.5 w-3.5" />
                        <span>
                          Plan Run ({msg.suggestedPlan?.blankets || 6}B · {msg.suggestedPlan?.food || 4}F)
                        </span>
                      </>
                    ) : msg.intent === "night_brief" ? (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Open Full Night Brief</span>
                      </>
                    ) : (
                      <>
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Fly to Spot on Map</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )
          )}

          {busy && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#161A23] px-3 py-2 text-xs text-[#9B968D]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E89143]" />
              <span>Checking live Indore spots…</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-[#E05A47]/35 bg-[#E05A47]/10 px-3 py-2 text-xs text-[#F6B4AA]">
              {error}
            </div>
          )}
        </div>

        {/* Quick Voice Prompt Chips */}
        <div className="flex gap-1.5 overflow-x-auto border-t border-white/[0.06] px-5 py-2.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={busy}
              onClick={() => handleAsk(q)}
              className="shrink-0 rounded-full border border-white/[0.09] bg-[#161A23] px-3 py-1 text-[11px] text-[#C5C0B6] transition hover:border-[#E89143]/50 hover:text-[#F4F1EA]"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Voice Orb + Text Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(input);
          }}
          className="flex items-center gap-2 border-t border-white/[0.07] bg-[#0D1016] px-4 py-3"
        >
          <button
            type="button"
            onClick={handleToggleMic}
            title={listening ? "Stop listening" : "Tap to speak in Hindi / Hinglish"}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition ${
              listening
                ? "bg-[#E05A47] text-white shadow-lg shadow-[#E05A47]/40"
                : "bg-gradient-to-br from-[#E89143] to-[#D97228] text-[#090B0F] shadow-lg shadow-[#E89143]/25 hover:brightness-110"
            }`}
          >
            {listening ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-5 w-5" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? "Listening in Hindi / Hinglish…" : "Ask in Hindi, Hinglish, or English…"}
            className="h-11 flex-1 rounded-xl border border-white/[0.1] bg-[#090B0F] px-3.5 text-xs text-[#F4F1EA] placeholder:text-[#6B675F] focus:border-[#E89143] focus:outline-none"
          />

          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F4F1EA] text-[#090B0F] transition hover:bg-[#E89143] disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
