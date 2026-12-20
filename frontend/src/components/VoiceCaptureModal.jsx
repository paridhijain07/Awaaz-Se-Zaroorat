import React, { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Upload, MapPin, Crosshair, X, ShieldAlert, Send } from "lucide-react";

const SAMPLE_VOICE_SCENARIOS = [
  {
    id: "new_spot",
    label: "New Spot · Hinglish",
    tag: "new_pin",
    lat: 22.7261,
    lng: 75.8648,
    transcript:
      "Bada Ganpati flyover ke neeche kuch 5-6 log hain, do bachche bhi hain, kambal aur khana chahiye.",
  },
  {
    id: "partial_bhawarkua",
    label: "Partial Delivery · Bhawarkua",
    tag: "partial_delivery",
    lat: 22.6924,
    lng: 75.8678,
    transcript:
      "Bhawarkua square wale spot pe 2 kambal de diye, abhi 3-4 log aur bache hain jinko kambal chahiye.",
  },
  {
    id: "empty_palasia",
    label: "Spot Empty · Palasia",
    tag: "spot_empty",
    lat: 22.7245,
    lng: 75.884,
    transcript: "Palasia square footover ke neeche ab koi nahi hai, sab rain basera chale gaye.",
  },
  {
    id: "devanagari_new",
    label: "Devanagari · Navlakha",
    tag: "hi-IN script",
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
  onSubmitSampleTranscript,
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
          // optional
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
        "Microphone unavailable — import a forwarded WhatsApp audio file (.ogg/.mp3) or test with a sample Indore clip below."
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
      setError("Audio clip must be under 5 MB.");
      return;
    }

    setAudioBlob(file);
    setFileName(file.name);
    setAudioSource("whatsapp_import");
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError("Browser GPS unavailable; tap 'Pick on Map' to place the spot.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onUpdateLocation({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
      },
      () => setError("GPS denied — tap 'Pick on Map' to choose the Indore spot manually.")
    );
  };

  const handleSend = async (override = null) => {
    setSubmitting(true);
    setError("");
    try {
      const targetLat = override?.lat ?? draftLocation.lat;
      const targetLng = override?.lng ?? draftLocation.lng;

      // Sample demo clips have real Hinglish text without an audio binary — send directly to live Bedrock!
      if (override?.transcript && !override?.blob && onSubmitSampleTranscript) {
        await onSubmitSampleTranscript({
          transcript: override.transcript,
          lat: targetLat,
          lng: targetLng,
        });
        return;
      }

      const blob = override?.blob || audioBlob;
      if (!blob) {
        setError("Please record a voice note or import an audio file first.");
        return;
      }

      const ext = fileName ? (fileName.split(".").pop() || "ogg").toLowerCase() : "webm";
      const contentType = blob.type || (ext === "ogg" || ext === "opus" ? "audio/ogg" : "audio/webm");

      await onSubmitAudioJob({
        blob,
        contentType,
        ext,
        lat: targetLat,
        lng: targetLng,
        source: audioSource,
        transcriptHint,
        fileName: fileName || "voice-note.webm",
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
    <div className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-[#13161C] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/[0.07] px-5 py-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E89143]">
              Voice Capture
            </div>
            <h2 className="font-serif-brand mt-1 text-[22px] font-medium text-[#F4F1EA]">
              10-Second Voice Report
            </h2>
            <p className="mt-0.5 text-xs text-[#9B968D]">
              Speak in Hindi or Hinglish, or import a forwarded WhatsApp note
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
          {/* Location Strip */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#181C24] p-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <MapPin className="h-4 w-4 shrink-0 text-[#E89143]" />
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#F4F1EA]">Spot Location</div>
                <div className="font-mono-num truncate text-[11px] text-[#847F76]">
                  {draftLocation.lat.toFixed(4)}, {draftLocation.lng.toFixed(4)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] px-2.5 py-1.5 text-[11px] font-medium text-[#C5C0B6] hover:text-[#F4F1EA]"
              >
                <Crosshair className="h-3 w-3" /> GPS
              </button>
              <button
                type="button"
                onClick={onStartPickOnMap}
                className="rounded-lg bg-[#232833] px-2.5 py-1.5 text-[11px] font-medium text-[#F4F1EA] hover:bg-[#2C3240]"
              >
                Pick on Map
              </button>
            </div>
          </div>

          {/* Recorder + WhatsApp Import */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              className={`flex flex-col items-center justify-center gap-2.5 rounded-2xl border p-5 transition ${
                recording
                  ? "border-[#E05A47]/60 bg-[#E05A47]/10"
                  : "border-white/[0.1] bg-[#181C24] hover:border-[#E89143]/50"
              }`}
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-full ${
                  recording ? "bg-[#E05A47] text-white" : "bg-[#E89143] text-[#0C0E12]"
                }`}
              >
                {recording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-5 w-5" />}
              </div>
              {recording ? (
                <>
                  <div className="flex h-4 items-center gap-1">
                    {[0, 120, 240, 80, 180].map((delay, i) => (
                      <span
                        key={i}
                        className="voice-bar h-4 w-1 rounded-full bg-[#E05A47]"
                        style={{ animationDelay: `${delay}ms` }}
                      />
                    ))}
                  </div>
                  <span className="font-mono-num text-xs font-medium text-[#F6B4AA]">
                    0:{String(seconds).padStart(2, "0")} / 0:15 · Tap Stop
                  </span>
                </>
              ) : (
                <>
                  <span className="text-sm font-semibold text-[#F4F1EA]">Record Voice</span>
                  <span className="text-[11px] text-[#847F76]">Hindi · Hinglish · English</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-white/[0.1] bg-[#181C24] p-5 transition hover:border-white/25"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#232833] text-[#F4F1EA]">
                <Upload className="h-5 w-5" />
              </div>
              <span className="text-sm font-semibold text-[#F4F1EA]">Import WhatsApp Note</span>
              <span className="text-[11px] text-[#847F76]">.ogg · .opus · .mp3 · .m4a</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.ogg,.opus,.m4a,.mp3,.wav"
                onChange={handleFileChange}
                className="hidden"
              />
            </button>
          </div>

          {/* Ready Audio Preview */}
          {(audioBlob || transcriptHint) && (
            <div className="space-y-2.5 rounded-2xl border border-[#E89143]/35 bg-[#181C24] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#F4B678]">
                  {audioSource === "whatsapp_import" ? fileName : `Voice note captured (${seconds || 1}s)`}
                </span>
                <span className="font-mono-num text-[11px] text-[#847F76]">
                  {audioBlob ? `${Math.max(1, Math.round(audioBlob.size / 1024))} KB` : "ready"}
                </span>
              </div>
              <textarea
                rows={2}
                value={transcriptHint}
                onChange={(e) => setTranscriptHint(e.target.value)}
                placeholder="Optional transcript preview (auto-filled by Amazon Transcribe on AWS)"
                className="w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 py-2 text-xs text-[#F4F1EA] placeholder:text-[#5F5B53]"
              />
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSend()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E89143] text-sm font-semibold text-[#0C0E12] transition hover:bg-[#F4B678] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Uploading…" : "Send & Extract"}
              </button>
            </div>
          )}

          {/* Sample Indore Voice Clips */}
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7D7870]">
              Sample Indore Hinglish Clips
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SAMPLE_VOICE_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSend(sc)}
                  className="rounded-xl border border-white/[0.07] bg-[#181C24] p-3 text-left transition hover:border-white/20 hover:bg-[#1E232D]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F4F1EA]">{sc.label}</span>
                    <span className="font-mono-num text-[10px] text-[#E89143]">{sc.tag}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#847F76]">
                    “{sc.transcript}”
                  </p>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#E05A47]/35 bg-[#E05A47]/10 p-3 text-xs text-[#F6B4AA]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E05A47]" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
