import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Mic, Loader2, Sparkles, CheckCircle2, MapPin } from "lucide-react";

import * as api from "./api.js";
import { fetchIndoreLiveWeather } from "./utils/weather.js";
import { speakHindiSummary, stopSpeaking } from "./utils/hindiSpeech.js";
import AuthGate from "./components/AuthGate.jsx";
import TopBar from "./components/TopBar.jsx";
import FilterBar from "./components/FilterBar.jsx";
import ReliefSidebar from "./components/ReliefSidebar.jsx";
import IndoreMap from "./components/IndoreMap.jsx";
import PinDetailSheet from "./components/PinDetailSheet.jsx";
import VoiceCaptureModal from "./components/VoiceCaptureModal.jsx";
import AiReviewModal from "./components/AiReviewModal.jsx";
import TrunkPlannerDrawer from "./components/TrunkPlannerDrawer.jsx";
import NightBriefModal from "./components/NightBriefModal.jsx";
import AwsStackModal from "./components/AwsStackModal.jsx";

const STORAGE_KEY = "awaaz_volunteer_v1";
const INDORE_DEFAULT = { lat: 22.7196, lng: 75.8577 };

export default function App() {
  const [volunteer, setVolunteer] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [pins, setPins] = useState([]);
  const [liveTempC, setLiveTempC] = useState(9);
  const [weatherLive, setWeatherLive] = useState(false);
  const [coldWaveActive, setColdWaveActive] = useState(false);
  const [backendMode, setBackendMode] = useState("local");
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedPinId, setSelectedPinId] = useState(null);
  const [focusRequest, setFocusRequest] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Dispatch sidebar (open by default on desktop)
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  // Hindi voice readback state
  const [speakingPinId, setSpeakingPinId] = useState(null);

  // Voice capture + fire-and-forget job polling
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [pickLocationMode, setPickLocationMode] = useState(false);
  const [draftLocation, setDraftLocation] = useState(INDORE_DEFAULT);
  const [pendingJob, setPendingJob] = useState(null);
  const [reviewJob, setReviewJob] = useState(null);

  // "My Trunk Tonight" Planner
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [plannerLoading, setPlannerLoading] = useState(false);
  const [plannerClaiming, setPlannerClaiming] = useState(false);
  const [runPlan, setRunPlan] = useState(null);

  // Fog-of-Warmth Privacy Shield, Tonight's AI Brief & AWS Stack Modal
  const [privacyShield, setPrivacyShield] = useState(true);
  const [briefOpen, setBriefOpen] = useState(false);
  const [briefLoading, setBriefLoading] = useState(false);
  const [nightBrief, setNightBrief] = useState(null);
  const [awsModalOpen, setAwsModalOpen] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState(null);

  const effectiveTempC = coldWaveActive ? 4 : liveTempC;

  const showToast = useCallback((message, tone = "info") => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  // Fetch backend health + live Indore temperature
  useEffect(() => {
    api
      .getHealth()
      .then((h) => {
        if (h.mode) setBackendMode(h.mode);
      })
      .catch(() => {});

    fetchIndoreLiveWeather().then((w) => {
      setLiveTempC(w.tempCelsius);
      setWeatherLive(w.isLive);
    });

    return () => stopSpeaking();
  }, []);

  const loadPins = useCallback(async () => {
    if (!volunteer) return;
    try {
      const data = await api.fetchPins(volunteer, { status: "all", tempC: effectiveTempC });
      setPins(data.pins || []);
    } catch (err) {
      showToast(err.message || "Could not load Indore pins", "error");
    }
  }, [volunteer, effectiveTempC, showToast]);

  useEffect(() => {
    if (!volunteer) return;
    loadPins();
    const interval = setInterval(loadPins, 20_000);
    return () => clearInterval(interval);
  }, [volunteer, loadPins]);

  // Poll fire-and-forget async voice job (Transcribe -> Bedrock)
  useEffect(() => {
    if (!pendingJob || !volunteer) return;

    let cancelled = false;
    const poll = async () => {
      try {
        const jobData = await api.pollVoiceJob(volunteer, pendingJob.jobId);
        if (cancelled) return;
        if (jobData.status === "ready") {
          setPendingJob(null);
          setReviewJob(jobData);
          showToast("Voice note understood! Review before saving.", "success");
        } else if (jobData.status === "failed") {
          setPendingJob(null);
          showToast("Voice transcription failed — please try again.", "error");
        } else {
          setPendingJob((prev) => (prev ? { ...prev, status: jobData.status } : null));
        }
      } catch {
        // retry on next tick
      }
    };

    const timer = setInterval(poll, 700);
    poll();
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pendingJob?.jobId, volunteer, showToast]);

  const handleJoin = async (name, inviteCode) => {
    const joined = await api.joinVolunteer(name, inviteCode);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(joined));
    setVolunteer(joined);
  };

  const handleLogout = () => {
    stopSpeaking();
    localStorage.removeItem(STORAGE_KEY);
    setVolunteer(null);
    setSelectedPinId(null);
    setRunPlan(null);
  };

  const handleToggleColdWave = () => {
    setColdWaveActive((prev) => {
      const next = !prev;
      showToast(
        next
          ? "Cold-Wave Simulator ON (4°C): priority scores & urgency zones intensified!"
          : `Restored live Indore temperature (${liveTempC}°C).`,
        "info"
      );
      return next;
    });
  };

  const handleSpeakItem = useCallback(
    (item, prefix = "") => {
      if (speakingPinId === item.pinId) {
        stopSpeaking();
        setSpeakingPinId(null);
        return;
      }
      setSpeakingPinId(item.pinId);
      const ok = speakHindiSummary(item, {
        prefix,
        onEnd: () => setSpeakingPinId(null),
      });
      if (!ok) {
        setSpeakingPinId(null);
        showToast("Browser speech synthesis unavailable on this device.", "error");
      }
    },
    [speakingPinId, showToast]
  );

  const handleSelectPinAndFocus = useCallback((pin) => {
    if (!pin) return;
    setPlannerOpen(false);
    setSelectedPinId(pin.pinId);
    setFocusRequest({ lat: pin.lat, lng: pin.lng, ts: Date.now() });
  }, []);

  const filteredPins = useMemo(() => {
    return pins.filter((p) => {
      if (p.effectiveStatus === "cleared") return false;
      if (activeFilter === "all") return true;
      if (activeFilter === "high_priority") {
        return (p.effectiveStatus === "open" || p.effectiveStatus === "partial") && p.priorityScore >= 65;
      }
      return p.effectiveStatus === activeFilter;
    });
  }, [pins, activeFilter]);

  const filterCounts = useMemo(() => {
    const active = pins.filter((p) => p.effectiveStatus !== "cleared");
    return {
      all: active.length,
      high_priority: active.filter(
        (p) => (p.effectiveStatus === "open" || p.effectiveStatus === "partial") && p.priorityScore >= 65
      ).length,
      open: active.filter((p) => p.effectiveStatus === "open").length,
      partial: active.filter((p) => p.effectiveStatus === "partial").length,
      claimed: active.filter((p) => p.effectiveStatus === "claimed").length,
      served: active.filter((p) => p.effectiveStatus === "served").length,
    };
  }, [pins]);

  const selectedPin = useMemo(
    () => pins.find((p) => p.pinId === selectedPinId) || null,
    [pins, selectedPinId]
  );

  const runPinAction = async (fn, successMsg) => {
    setActionBusy(true);
    try {
      const res = await fn();
      await loadPins();
      if (res?.pin?.pinId) setSelectedPinId(res.pin.pinId);
      showToast(successMsg, "success");
    } catch (err) {
      showToast(err.message || "Action failed", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSubmitAudioJob = async (payload) => {
    const { jobId } = await api.uploadVoiceNote(volunteer, payload);
    setVoiceModalOpen(false);
    setPickLocationMode(false);
    setPendingJob({ jobId, status: "transcribing" });
    showToast("Voice note uploaded! Transcribing & analyzing nearby pins...", "info");
  };

  const handleGeneratePlan = async (input) => {
    setPlannerLoading(true);
    try {
      const plan = await api.requestNightRunPlan(volunteer, { ...input, tempCelsius: effectiveTempC });
      setRunPlan(plan);
      setSelectedPinId(null);
      showToast(
        plan.stops.length > 0
          ? `Planned ${plan.stops.length}-stop Indore route covering ~${plan.summary.peopleCoveredMin}–${plan.summary.peopleCoveredMax} people!`
          : "No matching open stops found for this inventory.",
        "success"
      );
    } catch (err) {
      showToast(err.message || "Could not plan night run", "error");
    } finally {
      setPlannerLoading(false);
    }
  };

  const handleClaimEntireRun = async (stops) => {
    setPlannerClaiming(true);
    try {
      const payload = stops.map((s) => ({ pinId: s.pinId, etaMinutes: s.suggestedEtaMinutes }));
      const res = await api.claimNightRun(volunteer, payload);
      await loadPins();
      setPlannerOpen(false);
      showToast(`Claimed all ${res.claimedCount} stops with staggered ETAs! Safe run tonight.`, "success");
    } catch (err) {
      showToast(err.message || "Could not claim run", "error");
    } finally {
      setPlannerClaiming(false);
    }
  };

  const handleResetSeed = async () => {
    try {
      await api.resetDemoSeed(volunteer);
      setRunPlan(null);
      setSelectedPinId(null);
      await loadPins();
      showToast("Indore demo pins refreshed with tonight's timestamps.", "info");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleOpenNightBrief = async () => {
    setBriefOpen(true);
    setBriefLoading(true);
    try {
      const data = await api.fetchTonightBrief(volunteer, { tempCelsius: effectiveTempC });
      setNightBrief(data);
    } catch (err) {
      showToast(err.message || "Could not generate tonight's brief", "error");
      setBriefOpen(false);
    } finally {
      setBriefLoading(false);
    }
  };

  if (!volunteer) {
    return <AuthGate onJoin={handleJoin} />;
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0B1120]">
      <TopBar
        volunteer={volunteer}
        tempCelsius={effectiveTempC}
        weatherLive={weatherLive}
        coldWaveActive={coldWaveActive}
        onToggleColdWave={handleToggleColdWave}
        privacyShield={privacyShield}
        onTogglePrivacyShield={() => {
          setPrivacyShield((prev) => {
            const next = !prev;
            showToast(
              next
                ? "Fog of Warmth ON: exact landmarks locked until a volunteer claims the spot."
                : "Fog of Warmth OFF: showing exact landmarks on all pins.",
              "info"
            );
            return next;
          });
        }}
        mode={backendMode}
        onOpenAwsStack={() => setAwsModalOpen(true)}
        onOpenNightBrief={handleOpenNightBrief}
        stats={{
          open: filterCounts.open + filterCounts.partial,
          claimed: filterCounts.claimed,
          served: filterCounts.served,
        }}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => {
          setPlannerOpen(false);
          setSidebarOpen((v) => !v);
        }}
        plannerActive={plannerOpen || Boolean(runPlan)}
        onOpenPlanner={() => {
          setSelectedPinId(null);
          setSidebarOpen(false);
          setPlannerOpen((v) => !v);
        }}
        onResetSeed={handleResetSeed}
        onLogout={handleLogout}
      />

      <main className="relative flex-1 overflow-hidden">
        <FilterBar
          activeFilter={activeFilter}
          onSelect={setActiveFilter}
          counts={filterCounts}
          sidebarOpen={sidebarOpen}
        />

        {/* Tonight's Dispatch & Activity Sidebar */}
        <ReliefSidebar
          open={sidebarOpen}
          pins={filteredPins}
          selectedPinId={selectedPinId}
          speakingPinId={speakingPinId}
          onClose={() => setSidebarOpen(false)}
          onSelectPin={handleSelectPinAndFocus}
          onQuickConfirm={(id) =>
            runPinAction(() => api.confirmPin(volunteer, id), "Spot confirmed! Confidence raised.")
          }
          onSpeakPin={(pin) => handleSpeakItem(pin)}
        />

        {/* Pick-on-Map Instruction Banner */}
        {pickLocationMode && (
          <div className="absolute top-16 left-1/2 z-[1050] flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-amber-400 bg-[#0F172A]/95 px-4 py-2.5 text-xs font-bold text-amber-200 shadow-2xl">
            <MapPin className="h-4 w-4 text-amber-400" />
            <span>Tap anywhere on the Indore map to drop the report pin</span>
            <button
              type="button"
              onClick={() => {
                setPickLocationMode(false);
                setVoiceModalOpen(true);
              }}
              className="rounded-lg bg-amber-400 px-2.5 py-1 text-slate-950"
            >
              Done
            </button>
          </div>
        )}

        <IndoreMap
          pins={filteredPins}
          selectedPinId={selectedPinId}
          focusRequest={focusRequest}
          onSelectPin={(pin) => {
            setPlannerOpen(false);
            setSelectedPinId(pin.pinId);
          }}
          pickLocationMode={pickLocationMode}
          draftLocation={draftLocation}
          onPickLocation={(coords) => {
            setDraftLocation(coords);
            setPickLocationMode(false);
            setVoiceModalOpen(true);
            showToast(`Spot set to ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`, "info");
          }}
          runPlan={runPlan}
          sidebarOpen={sidebarOpen}
          coldWaveActive={coldWaveActive}
          privacyShield={privacyShield}
        />

        {/* Fire-and-Forget Async Voice Job Processing Banner */}
        {pendingJob && (
          <div className="fixed bottom-24 left-1/2 z-[1100] flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-amber-500/40 bg-[#0F172A]/95 px-4 py-3 text-xs text-amber-100 shadow-2xl backdrop-blur-md">
            <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
            <div>
              <div className="font-bold text-white">
                {pendingJob.status === "extracting"
                  ? "Amazon Bedrock extracting needs & checking 300m pins..."
                  : "Amazon Transcribe processing Hindi/Hinglish voice note..."}
              </div>
              <div className="text-[11px] text-slate-400">Fire-and-forget: keep browsing while it finishes</div>
            </div>
          </div>
        )}

        {/* Toast Banner */}
        {toast && (
          <div
            className={`fixed top-20 left-1/2 z-[1300] flex -translate-x-1/2 items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold shadow-2xl backdrop-blur-md ${
              toast.tone === "error"
                ? "border-rose-500/50 bg-rose-950/95 text-rose-100"
                : toast.tone === "success"
                ? "border-emerald-500/50 bg-emerald-950/95 text-emerald-100"
                : "border-slate-700 bg-slate-900/95 text-slate-100"
            }`}
          >
            {toast.tone === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <Sparkles className="h-4 w-4 text-amber-400" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {/* Primary Floating Voice CTA */}
        {!pickLocationMode && (
          <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[1000] flex justify-center px-4">
            <button
              type="button"
              onClick={() => {
                setSelectedPinId(null);
                setPlannerOpen(false);
                setVoiceModalOpen(true);
              }}
              className="pointer-events-auto inline-flex h-14 items-center gap-2.5 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 px-6 text-sm font-extrabold text-slate-950 shadow-2xl shadow-orange-500/35 ring-4 ring-[#0B1120]/80 transition hover:scale-[1.02] active:scale-[0.98]"
            >
              <Mic className="h-5 w-5" strokeWidth={2.5} />
              <span>Record / Import Voice Note</span>
            </button>
          </div>
        )}

        {/* Pin Detail Sheet */}
        <PinDetailSheet
          pin={selectedPin}
          volunteer={volunteer}
          busy={actionBusy}
          privacyShield={privacyShield}
          isSpeaking={speakingPinId === selectedPin?.pinId}
          onSpeak={(pin) => handleSpeakItem(pin)}
          onClose={() => setSelectedPinId(null)}
          onConfirm={(id) => runPinAction(() => api.confirmPin(volunteer, id), "Spot confirmed! Confidence raised.")}
          onClaim={(id, eta) =>
            runPinAction(() => api.claimPin(volunteer, id, eta), `Claimed for ${eta} min (auto-expires if delayed).`)
          }
          onUnclaim={(id) => runPinAction(() => api.unclaimPin(volunteer, id), "Claim released back to open.")}
          onPartial={(id, payload) =>
            runPinAction(
              () => api.partialDeliverPin(volunteer, id, payload),
              "Partial delivery logged! Remaining need stays visible."
            )
          }
          onServed={(id) =>
            runPinAction(() => api.markPinServed(volunteer, id), "Marked Served — pin turned green! Thank you.")
          }
          onCleared={(id) =>
            runPinAction(() => {
              setSelectedPinId(null);
              return api.markPinCleared(volunteer, id);
            }, "Spot marked empty / moved to shelter.")
          }
        />

        {/* "My Trunk Tonight" Planner Drawer */}
        <TrunkPlannerDrawer
          open={plannerOpen}
          plan={runPlan}
          loading={plannerLoading}
          claiming={plannerClaiming}
          speakingPinId={speakingPinId}
          onSpeakStop={(stop) => handleSpeakItem(stop, `Stop number ${stop.order}.`)}
          onClose={() => setPlannerOpen(false)}
          onGeneratePlan={handleGeneratePlan}
          onClaimEntireRun={handleClaimEntireRun}
          onClearPlan={() => setRunPlan(null)}
          onSelectStopPin={(pinId) => {
            const match = pins.find((p) => p.pinId === pinId);
            if (match) handleSelectPinAndFocus(match);
          }}
        />

        {/* Voice Capture & WhatsApp Import Modal */}
        <VoiceCaptureModal
          open={voiceModalOpen}
          draftLocation={draftLocation}
          onUpdateLocation={setDraftLocation}
          onStartPickOnMap={() => {
            setVoiceModalOpen(false);
            setPickLocationMode(true);
          }}
          onClose={() => setVoiceModalOpen(false)}
          onSubmitAudioJob={handleSubmitAudioJob}
        />

        {/* Context-Aware AI Review & Merge Modal */}
        <AiReviewModal
          job={reviewJob}
          onClose={() => setReviewJob(null)}
          onReanalyze={(payload) => api.analyzeTranscript(volunteer, payload)}
          onSaveNewPin={async (payload) => {
            const res = await api.createPin(volunteer, payload);
            setReviewJob(null);
            await loadPins();
            if (res?.pin?.pinId) handleSelectPinAndFocus(res.pin);
            showToast("New Indore relief pin added to tonight's map!", "success");
          }}
          onMergeConfirm={async (pinId, payload) => {
            await api.confirmPin(volunteer, pinId, payload);
            setReviewJob(null);
            await loadPins();
            const match = pins.find((p) => p.pinId === pinId);
            if (match) handleSelectPinAndFocus(match);
            else setSelectedPinId(pinId);
            showToast("Merged as confirmation! Confidence raised.", "success");
          }}
          onApplyPartial={async (pinId, payload) => {
            await api.partialDeliverPin(volunteer, pinId, payload);
            setReviewJob(null);
            await loadPins();
            setSelectedPinId(pinId);
            showToast("Context-aware partial delivery logged!", "success");
          }}
          onApplyCleared={async (pinId) => {
            await api.markPinCleared(volunteer, pinId);
            setReviewJob(null);
            await loadPins();
            showToast("Matched spot marked empty / moved.", "info");
          }}
        />

        {/* Tonight's AI Dispatch Brief Modal */}
        <NightBriefModal
          open={briefOpen}
          loading={briefLoading}
          brief={nightBrief}
          onClose={() => setBriefOpen(false)}
        />

        {/* AWS Serverless Architecture & Privacy Modal */}
        <AwsStackModal
          open={awsModalOpen}
          mode={backendMode}
          pinCount={pins.length}
          onClose={() => setAwsModalOpen(false)}
        />
      </main>
    </div>
  );
}
