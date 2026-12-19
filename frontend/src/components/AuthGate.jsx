import React, { useState } from "react";
import { ShieldCheck, ArrowRight, Car, Bike, Footprints, Mic, Route, Lock } from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";

const CIRCLES = [
  "Robin Hood Army Indore",
  "IET DAVV Relief",
  "SGSITS NSS",
  "Vijay Nagar Riders",
  "Independent",
];

const ZONES = [
  { id: "vijay_nagar", label: "Vijay Nagar" },
  { id: "rajwada", label: "Rajwada" },
  { id: "palasia", label: "Palasia" },
  { id: "bhawarkua", label: "Bhawarkua" },
  { id: "station", label: "Station / Sarwate" },
];

const TRANSPORTS = [
  { id: "car", label: "Car", sub: "8 blankets", icon: Car },
  { id: "two_wheeler", label: "2-Wheeler", sub: "3 blankets", icon: Bike },
  { id: "on_foot", label: "On Foot", sub: "2 blankets", icon: Footprints },
];

const PILLARS = [
  {
    icon: Mic,
    title: "10-Second Hinglish Voice",
    desc: "Speak on the move or drop forwarded WhatsApp audio — AI extracts ranges, groups, and needs.",
  },
  {
    icon: Lock,
    title: "Fog-of-Warmth Privacy",
    desc: "Zero photos or beneficiary names. Exact street landmarks unlock only after a volunteer claims the spot.",
  },
  {
    icon: Route,
    title: "Smart Trunk Routing",
    desc: "Tell us what’s in your trunk — get an optimal 2–3 stop Indore run with auto-expiring ETAs.",
  },
];

export default function AuthGate({ onRegister, onLogin }) {
  const [mode, setMode] = useState("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [circle, setCircle] = useState("IET DAVV Relief");
  const [customCircle, setCustomCircle] = useState("");
  const [zone, setZone] = useState("vijay_nagar");
  const [transport, setTransport] = useState("two_wheeler");
  const [inviteCode, setInviteCode] = useState("INDORE2026");
  const [pledgeAccepted, setPledgeAccepted] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "register") {
        const finalCircle = circle === "__custom__" ? customCircle.trim() || "Independent" : circle;
        await onRegister({
          name: name.trim(),
          email: email.trim(),
          circle: finalCircle,
          zone,
          transport,
          inviteCode: inviteCode.trim(),
          pledgeAccepted,
        });
      } else {
        await onLogin({
          email: email.trim(),
          name: name.trim(),
          inviteCode: inviteCode.trim(),
        });
      }
    } catch (err) {
      setError(err.message || "Could not verify volunteer access");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-y-auto bg-[#090B0F] p-4 py-8 sm:p-8">
      {/* Warm Atmospheric Diya Glow */}
      <div
        className="pointer-events-none fixed -top-24 left-1/4 h-[520px] w-[520px] rounded-full opacity-[0.14] blur-[140px]"
        style={{ background: "radial-gradient(circle, #E89143 0%, transparent 70%)" }}
      />
      <div
        className="pointer-events-none fixed bottom-0 right-1/4 h-[400px] w-[400px] rounded-full opacity-[0.08] blur-[130px]"
        style={{ background: "radial-gradient(circle, #D96424 0%, transparent 70%)" }}
      />

      <div className="animate-panel-enter relative grid w-full max-w-[980px] grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left Editorial Storytelling Column */}
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-3">
            <BrandLogo size={48} />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E89143]">
                Indore Winter Relief
              </div>
              <div className="font-serif-brand text-xl font-medium text-[#F4F1EA]">
                Awaaz Se Zaroorat
              </div>
            </div>
          </div>

          <h1 className="font-serif-brand text-3xl font-medium leading-[1.15] text-[#F4F1EA] sm:text-[42px]">
            Volunteers don’t lack blankets.{" "}
            <span className="text-[#F5BC82]">They lack a trusted picture of tonight.</span>
          </h1>

          <p className="max-w-md text-sm leading-relaxed text-[#9B968D]">
            Turn scattered night-time voice notes into a live, privacy-safe map of Indore—so no spot gets
            visited twice and no one is missed in the cold.
          </p>

          <div className="hidden space-y-3.5 pt-2 sm:block">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#131720] text-[#E89143]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#F4F1EA]">{item.title}</div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#847F76]">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Registration / Sign-In Card */}
        <div className="glass-panel w-full rounded-3xl p-6 sm:p-7 lg:col-span-6">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 rounded-xl bg-[#0A0C10] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === "register" ? "bg-[#202531] text-[#F4F1EA] shadow-sm" : "text-[#847F76] hover:text-[#D8D3C8]"
              }`}
            >
              Register Volunteer
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === "login" ? "bg-[#202531] text-[#F4F1EA] shadow-sm" : "text-[#847F76] hover:text-[#D8D3C8]"
              }`}
            >
              Returning Volunteer
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {mode === "register" ? (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-[#C5C0B6]">
                    Full name
                    <input
                      type="text"
                      required
                      autoFocus
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Paridhi Jain"
                      className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0A0C10] px-3 text-sm text-[#F4F1EA] placeholder:text-[#5F5B53] transition focus:border-[#E89143] focus:outline-none"
                    />
                  </label>

                  <label className="block text-xs font-medium text-[#C5C0B6]">
                    Email <span className="text-[#6B675F]">(private)</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@email.com"
                      className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0A0C10] px-3 text-sm text-[#F4F1EA] placeholder:text-[#5F5B53] transition focus:border-[#E89143] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-[#C5C0B6]">
                    Volunteer circle / campus
                    <select
                      value={circle}
                      onChange={(e) => setCircle(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0A0C10] px-2.5 text-xs font-medium text-[#F4F1EA] focus:border-[#E89143] focus:outline-none"
                    >
                      {CIRCLES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="__custom__">+ Other NGO / Club</option>
                    </select>
                  </label>

                  <label className="block text-xs font-medium text-[#C5C0B6]">
                    Indore home zone
                    <select
                      value={zone}
                      onChange={(e) => setZone(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0A0C10] px-2.5 text-xs font-medium text-[#F4F1EA] focus:border-[#E89143] focus:outline-none"
                    >
                      {ZONES.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {circle === "__custom__" && (
                  <input
                    type="text"
                    required
                    value={customCircle}
                    onChange={(e) => setCustomCircle(e.target.value)}
                    placeholder="Enter your college club or NGO name"
                    className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#0A0C10] px-3 text-xs text-[#F4F1EA] placeholder:text-[#5F5B53] focus:border-[#E89143] focus:outline-none"
                  />
                )}

                <div>
                  <div className="text-xs font-medium text-[#C5C0B6]">
                    Transport <span className="text-[11px] text-[#6B675F]">(sets My Trunk defaults)</span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {TRANSPORTS.map((t) => {
                      const Icon = t.icon;
                      const active = transport === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTransport(t.id)}
                          className={`flex flex-col items-center rounded-xl border py-2 px-2 text-center transition active:scale-[0.98] ${
                            active
                              ? "border-[#E89143] bg-[#E89143]/14 text-[#F4F1EA]"
                              : "border-white/[0.08] bg-[#0A0C10] text-[#847F76] hover:text-[#D8D3C8]"
                          }`}
                        >
                          <Icon className={`h-4 w-4 ${active ? "text-[#E89143]" : ""}`} />
                          <span className="mt-1 text-[11px] font-semibold">{t.label}</span>
                          <span className="text-[10px] opacity-70">{t.sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block text-xs font-medium text-[#C5C0B6]">
                  Circle invite code
                  <input
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    className="font-mono-num mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0A0C10] px-3 text-sm font-medium tracking-widest text-[#F5BC82] focus:border-[#E89143] focus:outline-none"
                  />
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/[0.07] bg-[#0C0F14] p-3 text-[11px] leading-relaxed text-[#B8B2A7]">
                  <input
                    type="checkbox"
                    checked={pledgeAccepted}
                    onChange={(e) => setPledgeAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#E89143]"
                  />
                  <span>
                    <strong className="text-[#F4F1EA]">Dignity Pledge:</strong> I will never photograph or record
                    personal names/identities of people sleeping outside.
                  </span>
                </label>
              </>
            ) : (
              <>
                <label className="block text-xs font-medium text-[#C5C0B6]">
                  Registered email
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g., priya@indorerelief.example"
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#0A0C10] px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#5F5B53] focus:border-[#E89143] focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-medium text-[#C5C0B6]">
                  Or volunteer name
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Priya Verma"
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#0A0C10] px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#5F5B53] focus:border-[#E89143] focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-medium text-[#C5C0B6]">
                  Circle invite code
                  <input
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    className="font-mono-num mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#0A0C10] px-3.5 text-sm font-medium tracking-widest text-[#F5BC82] focus:border-[#E89143] focus:outline-none"
                  />
                  <span className="mt-1.5 block text-[11px] text-[#6B675F]">
                    Demo code: <span className="font-mono-num text-[#9B968D]">INDORE2026</span> · Try{" "}
                    <span className="font-mono-num text-[#9B968D]">priya@indorerelief.example</span>
                  </span>
                </label>
              </>
            )}

            {error && (
              <div className="rounded-xl border border-[#E05A47]/35 bg-[#E05A47]/10 px-3 py-2 text-xs text-[#F2A69B]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E89143] to-[#DF7A2E] text-sm font-semibold text-[#090B0F] shadow-lg shadow-[#E89143]/20 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
            >
              <span>
                {loading
                  ? "Verifying…"
                  : mode === "register"
                  ? "Register & Enter Night Map"
                  : "Sign In to Night Map"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-3.5 text-[11px] text-[#6B675F]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#3FB979]" />
            <span>Volunteer-only access · Reports score points only after peer verification.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
