import React, { useEffect, useState } from "react";
import {
  X,
  Volume2,
  Square,
  Copy,
  Check,
  Share2,
  Sparkles,
  ShieldCheck,
  ThermometerSnowflake,
  Loader2,
} from "lucide-react";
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
    speakRawHindiText(brief.spokenHindi, {
      onEnd: () => setSpeaking(false),
    });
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
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-amber-500/40 bg-[#0F172A] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
              <Sparkles className="h-3 w-3" /> Amazon Bedrock Dispatch Synthesis
            </div>
            <h2 className="mt-1.5 text-lg font-extrabold text-white">Tonight’s AI Dispatch Brief</h2>
            <p className="text-xs text-slate-400">
              Spoken Hindi briefing + privacy-safe WhatsApp blast for volunteer groups
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {loading || !brief ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-xs text-slate-400">
              <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
              <span>Synthesizing tonight’s Indore hotspots into Hindi brief...</span>
            </div>
          ) : (
            <>
              {/* Summary Metrics */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-2.5">
                  <div className="font-mono-num flex items-center justify-center gap-1 text-sm font-extrabold text-sky-200">
                    <ThermometerSnowflake className="h-3.5 w-3.5" />
                    {brief.tempCelsius}°C
                  </div>
                  <div className="text-[10px] text-slate-400">Indore</div>
                </div>
                <div className="rounded-2xl border border-orange-500/30 bg-orange-500/10 p-2.5">
                  <div className="font-mono-num text-sm font-extrabold text-orange-200">
                    {brief.stats.openSpots}
                  </div>
                  <div className="text-[10px] text-slate-400">Open Spots</div>
                </div>
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-2.5">
                  <div className="font-mono-num text-sm font-extrabold text-amber-200">
                    ~{brief.stats.blanketsNeeded}
                  </div>
                  <div className="text-[10px] text-slate-400">Blankets</div>
                </div>
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                  <div className="font-mono-num text-sm font-extrabold text-emerald-200">
                    ~{brief.stats.foodNeeded}
                  </div>
                  <div className="text-[10px] text-slate-400">Meals</div>
                </div>
              </div>

              {/* Spoken Hindi Audio Briefing Card */}
              <div className="rounded-2xl border border-amber-500/35 bg-gradient-to-br from-amber-500/10 to-slate-900 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-amber-300">
                    Spoken Hindi Dispatch (Hands-Free)
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleSpeak}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                      speaking
                        ? "bg-rose-500 text-white"
                        : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                    }`}
                  >
                    {speaking ? <Square className="h-3.5 w-3.5 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>{speaking ? "Stop Audio" : "Play Hindi Brief"}</span>
                  </button>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-200">“{brief.spokenHindi}”</p>
              </div>

              {/* Privacy-Safe WhatsApp Group Blast */}
              <div className="rounded-2xl border border-emerald-500/30 bg-slate-950/80 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-emerald-300">
                    WhatsApp Volunteer Group Message
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                    <ShieldCheck className="h-3 w-3" /> Area-Level Privacy Safe
                  </span>
                </div>
                <pre className="mt-2.5 max-h-52 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-[#0B1120] p-3 font-sans text-xs leading-relaxed text-slate-200">
                  {brief.whatsappMessage}
                </pre>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-white transition hover:border-amber-400"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? "Copied for WhatsApp!" : "Copy Message"}</span>
                  </button>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>Share on WhatsApp</span>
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
