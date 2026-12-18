import React, { useEffect, useState } from "react";
import { X, Volume2, Square, Copy, Check, Share2, ShieldCheck, Loader2 } from "lucide-react";
import { speakRawHindiText, stopSpeaking } from "../utils/hindiSpeech.js";

export default function NightBriefModal({ open, loading, brief, onClose }) {
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      setSpeaking(false);
      setCopied(false);
    }
  }, [open]);

  if (!open) return null;

  const handleToggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    if (!brief?.spokenHindi) return;
    setSpeaking(true);
    speakRawHindiText(brief.spokenHindi, { onEnd: () => setSpeaking(false) });
  };

  const handleCopy = async () => {
    if (!brief?.whatsappMessage) return;
    try {
      await navigator.clipboard.writeText(brief.whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const whatsappUrl = brief?.whatsappMessage
    ? `https://wa.me/?text=${encodeURIComponent(brief.whatsappMessage)}`
    : "#";

  return (
    <div className="fixed inset-0 z-[1250] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-[#13161C] shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E89143]">
              Dispatch Synthesis
            </div>
            <h2 className="font-serif-brand mt-1 text-[22px] font-medium text-[#F4F1EA]">
              Tonight’s Indore Brief
            </h2>
            <p className="mt-0.5 text-xs text-[#9B968D]">
              Spoken Hindi briefing + privacy-safe WhatsApp summary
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

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {loading || !brief ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-xs text-[#9B968D]">
              <Loader2 className="h-6 w-6 animate-spin text-[#E89143]" />
              <span>Preparing tonight’s Hindi dispatch brief…</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-4 divide-x divide-white/[0.07] rounded-2xl border border-white/[0.07] bg-[#181C24] py-3 text-center">
                <div>
                  <div className="font-mono-num text-sm font-semibold text-[#F4F1EA]">{brief.tempCelsius}°C</div>
                  <div className="mt-0.5 text-[10px] text-[#847F76]">Indore</div>
                </div>
                <div>
                  <div className="font-mono-num text-sm font-semibold text-[#F4F1EA]">{brief.stats.openSpots}</div>
                  <div className="mt-0.5 text-[10px] text-[#847F76]">Open</div>
                </div>
                <div>
                  <div className="font-mono-num text-sm font-semibold text-[#E89143]">~{brief.stats.blanketsNeeded}</div>
                  <div className="mt-0.5 text-[10px] text-[#847F76]">Blankets</div>
                </div>
                <div>
                  <div className="font-mono-num text-sm font-semibold text-[#F4F1EA]">~{brief.stats.foodNeeded}</div>
                  <div className="mt-0.5 text-[10px] text-[#847F76]">Meals</div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#181C24] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F4F1EA]">Spoken Hindi Dispatch</span>
                  <button
                    type="button"
                    onClick={handleToggleSpeak}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      speaking
                        ? "bg-[#E05A47] text-white"
                        : "bg-[#E89143] text-[#0C0E12] hover:bg-[#F4B678]"
                    }`}
                  >
                    {speaking ? <Square className="h-3 w-3 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>{speaking ? "Stop" : "Play Hindi"}</span>
                  </button>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#C5C0B6]">“{brief.spokenHindi}”</p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#0F1217] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F4F1EA]">WhatsApp Group Message</span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#3FB979]">
                    <ShieldCheck className="h-3 w-3" /> Area-level only
                  </span>
                </div>
                <pre className="mt-2.5 max-h-52 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/[0.06] bg-[#0C0E12] p-3 font-sans text-xs leading-relaxed text-[#D8D3C8]">
                  {brief.whatsappMessage}
                </pre>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#181C24] text-xs font-medium text-[#F4F1EA] hover:bg-[#212631]"
                  >
                    {copied ? <Check className="h-4 w-4 text-[#3FB979]" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? "Copied" : "Copy Text"}</span>
                  </button>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#F4F1EA] text-xs font-semibold text-[#0C0E12] transition hover:bg-[#E89143]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Open WhatsApp</span>
                  </a>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
