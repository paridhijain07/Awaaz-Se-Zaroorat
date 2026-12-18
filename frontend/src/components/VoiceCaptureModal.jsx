import React, { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Upload, MapPin, Crosshair, X, Sparkles, ShieldAlert, Send } from "lucide-react";

const SAMPLE_VOICE_SCENARIOS = [
  {
    id: "new_spot",
    label: "New Spot (Hinglish)",
    tag: "Creates new_pin",
    lat: 22.7261,
    lng: 75.8648,
    transcript:
      "Bada Ganpati flyover ke neeche kuch 5-6 log hain, do bachche bhi hain, kambal aur khana chahiye.",
  },
  {
    id: "partial_bhawarkua",
    label: "Partial Delivery (Near Bhawarkua)",
    tag: "Context AI -> partial_delivery",
    lat: 22.6924,
    lng: 75.8678,
    transcript:
      "Bhawarkua square wale spot pe 2 kambal de diye, abhi 3-4 log aur bache hain jinko kambal chahiye.",
  },
  {
    id: "empty_palasia",
    label: "Spot Empty (Near Palasia)",
    tag: "Context AI -> spot_empty",
    lat: 22.7245,
    lng: 75.884,
    transcript: "Palasia square footover ke neeche ab koi nahi hai, sab rain basera chale gaye.",
  },
  {
    id: "devanagari_new",
    label: "Hindi Devanagari (MY Gate)",
    tag: "Devanagari + Medical",
    lat: 22.7082,
    lng: 75.8741,
    transcript:
      "नवलखा चौराहा के पास 3 बुजुर्ग बैठे हैं, ठंड बहुत है, कंबल और गरम कपड़े चाहिए।",
  },
];

export default function VoiceCaptureModal({
  open,
  draftLocation,
  onStartPickOnMap,
  onUpdateLocation,
  onClose,
  onSubmitAudioJob,
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioSource, setAudioSource] = useState("mic");
  const [fileName, setFileName] = useState("");
  const [transcriptHint, setTranscriptHint] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const speechRef = useRef(null);
  const fileInputRef = useRef(null);

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    if (speechRef.current) {
      try {
        speechRef.current.stop();
      } catch {
        // ignore
      }
      speechRef.current = null;
    }
    setRecording(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopRecording();
      setError("");
    }
  }, [open, stopRecording]);

  if (!open) return null;

  const startRecording = async () => {
    setError("");
    setAudioBlob(null);
    setFileName("");
    setAudioSource("mic");
    setSeconds(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);

      // Optional browser SpeechRecognition hint for crisp local testing
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const recog = new SpeechRecognition();
          recog.lang = "hi-IN";
          recog.continuous = true;
          recog.interimResults = true;
          recog.onresult = (ev) => {
            const combined = Array.from(ev.results)
              .map((r) => r[0]?.transcript || "")
              .join(" ")
              .trim();
            if (combined) setTranscriptHint(combined);
          };
          recog.start();
          speechRef.current = recog;
        } catch {
          // SpeechRecognition is purely optional
        }
      }

      timerRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s >= 14) {
            stopRecording();
            return 15;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setError(
        "Microphone permission unavailable. You can import a WhatsApp voice note (.ogg/.mp3) or test with a sample Hinglish clip below."
      );
    }
  };

  const handleFileChange = (e) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const isAudio =
      file.type.startsWith("audio/") || ["ogg", "opus", "mp3", "m4a", "wav", "webm"].includes(ext);

    if (!isAudio) {
      setError("Audio files only (.ogg, .opus, .mp3, .m4a, .wav). Photos are strictly blocked for privacy.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Audio clip must be under 5 MB (~10-30s recommended).");
      return;
    }

    setAudioBlob(file);
    setFileName(file.name);
    setAudioSource("whatsapp_import");
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError("Browser GPS unavailable; tap 'Pick on Map' to drop pin.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onUpdateLocation({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
      },
      () => setError("GPS denied — tap 'Pick on Map' to place the Indore spot manually.")
    );
  };

  const handleSend = async (override = null) => {
    setSubmitting(true);
    setError("");
    try {
      const targetLat = override?.lat ?? draftLocation.lat;
      const targetLng = override?.lng ?? draftLocation.lng;
      const blob =
        override?.blob ||
        audioBlob ||
        new Blob([override?.transcript || transcriptHint || "voice note"], { type: "audio/webm" });

      const ext = fileName ? (fileName.split(".").pop() || "ogg").toLowerCase() : "webm";
      const contentType = blob.type || (ext === "ogg" || ext === "opus" ? "audio/ogg" : "audio/webm");

      await onSubmitAudioJob({
        blob,
        contentType,
        ext,
        lat: targetLat,
        lng: targetLng,
        source: override ? "mic" : audioSource,
        transcriptHint: override?.transcript ?? transcriptHint,
        fileName: fileName || (override ? `${override.id}.webm` : "voice-note.webm"),
      });

      setAudioBlob(null);
      setFileName("");
      setTranscriptHint("");
      setSeconds(0);
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-700/80 bg-[#0F172A] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-base font-extrabold text-white">10-Second Voice Report</h2>
            <p className="text-xs text-slate-400">Speak in Hindi / Hinglish or import a forwarded WhatsApp note</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Location Strip */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="h-4 w-4 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">Spot Location (Indore)</div>
                <div className="font-mono-num truncate text-[11px] text-slate-400">
                  {draftLocation.lat.toFixed(4)}, {draftLocation.lng.toFixed(4)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-amber-500/50"
              >
                <Crosshair className="h-3.5 w-3.5 text-sky-400" /> GPS
              </button>
              <button
                type="button"
                onClick={onStartPickOnMap}
                className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25"
              >
                Pick on Map
              </button>
            </div>
          </div>

          {/* Primary Voice Recorder + WhatsApp Import */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-5 transition ${
                recording
                  ? "border-rose-500 bg-rose-500/15 text-rose-200 shadow-lg shadow-rose-500/20"
                  : "border-amber-500/40 bg-gradient-to-b from-amber-500/15 to-orange-500/10 text-amber-200 hover:border-amber-400"
              }`}
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-full ${
                  recording ? "bg-rose-500 text-white" : "bg-amber-400 text-slate-950"
                }`}
              >
                {recording ? <Square className="h-5 w-5 fill-current" /> : <Mic className="h-6 w-6" />}
              </div>
              {recording ? (
                <>
                  <div className="flex h-4 items-center gap-1">
                    {[0, 120, 240, 80, 180].map((delay, i) => (
                      <span
                        key={i}
                        className="voice-bar h-4 w-1 rounded-full bg-rose-400"
                        style={{ animationDelay: `${delay}ms` }}
                      />
                    ))}
                  </div>
                  <span className="font-mono-num text-xs font-bold text-rose-200">
                    Recording · 0:{String(seconds).padStart(2, "0")} / 0:15 (Tap Stop)
                  </span>
                </>
              ) : (
                <>
                  <span className="text-sm font-extrabold text-white">Record Voice Note</span>
                  <span className="text-[11px] text-slate-400">~10s Hindi / Hinglish</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/90 p-5 text-slate-200 transition hover:border-emerald-500/50 hover:bg-emerald-500/5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
                <Upload className="h-5 w-5" />
              </div>
              <span className="text-sm font-extrabold text-white">Import WhatsApp Audio</span>
              <span className="text-[11px] text-slate-400">.ogg · .opus · .mp3 · .m4a</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.ogg,.opus,.m4a,.mp3,.wav"
                onChange={handleFileChange}
                className="hidden"
              />
            </button>
          </div>

          {/* Ready Audio Preview + Optional Text Note */}
          {(audioBlob || transcriptHint) && (
            <div className="space-y-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-300">
                  {audioSource === "whatsapp_import"
                    ? `WhatsApp Clip Ready: ${fileName}`
                    : `Voice Clip Captured (${seconds || 1}s)`}
                </span>
                <span className="font-mono-num text-[11px] text-slate-400">
                  {audioBlob ? `${Math.max(1, Math.round(audioBlob.size / 1024))} KB` : "ready"}
                </span>
              </div>
              <textarea
                rows={2}
                value={transcriptHint}
                onChange={(e) => setTranscriptHint(e.target.value)}
                placeholder="Optional: spoken Hinglish preview (auto-transcribed by Amazon Transcribe in AWS mode)"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSend()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Uploading to Pipeline..." : "Send & Extract (Fire-and-Forget)"}
              </button>
            </div>
          )}

          {/* Quick Indore Sample Voice Triggers for Instant Testing / Demo */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-300">
              <Sparkles className="h-3.5 w-3.5" /> Quick Indore Hinglish Test Clips (1-Tap Demo)
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SAMPLE_VOICE_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSend(sc)}
                  className="rounded-xl border border-slate-800 bg-slate-950/90 p-2.5 text-left transition hover:border-amber-500/50 hover:bg-slate-900"
                >
                  <div className="text-xs font-bold text-white">{sc.label}</div>
                  <div className="mt-0.5 text-[10px] font-semibold text-amber-400">{sc.tag}</div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">“{sc.transcript}”</p>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
