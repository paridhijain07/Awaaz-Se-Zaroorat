import React, { useState } from "react";
import { ShieldCheck, ArrowRight, Car, Bike, Footprints } from "lucide-react";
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
    <div className="relative flex min-h-screen items-center justify-center overflow-y-auto bg-[#0C0E12] p-4 py-8">
      <div
        className="pointer-events-none absolute top-1/4 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-18 blur-[120px]"
        style={{ background: "radial-gradient(circle, #E89143 0%, transparent 70%)" }}
      />

      <div className="relative w-full max-w-[440px] rounded-3xl border border-white/[0.08] bg-[#13161C]/96 p-6 shadow-2xl shadow-black/70 backdrop-blur-xl sm:p-7">
        {/* Brand Header */}
        <div className="flex items-center gap-3.5">
          <BrandLogo size={46} className="shrink-0" />
          <div>
            <h1 className="font-serif-brand text-[24px] font-medium leading-tight text-[#F4F1EA]">
              Awaaz Se Zaroorat
            </h1>
            <p className="mt-0.5 text-xs text-[#9B968D]">Indore Winter-Night Volunteer Network</p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 rounded-xl bg-[#0C0E12] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === "register" ? "bg-[#232833] text-[#F4F1EA]" : "text-[#847F76] hover:text-[#D8D3C8]"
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
              mode === "login" ? "bg-[#232833] text-[#F4F1EA]" : "text-[#847F76] hover:text-[#D8D3C8]"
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
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 text-sm text-[#F4F1EA] placeholder:text-[#5F5B53] focus:border-[#E89143] focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-medium text-[#C5C0B6]">
                  Email <span className="text-[#6B675F]">(private)</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 text-sm text-[#F4F1EA] placeholder:text-[#5F5B53] focus:border-[#E89143] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-[#C5C0B6]">
                  Volunteer circle / campus
                  <select
                    value={circle}
                    onChange={(e) => setCircle(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-2.5 text-xs font-medium text-[#F4F1EA] focus:border-[#E89143] focus:outline-none"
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
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-2.5 text-xs font-medium text-[#F4F1EA] focus:border-[#E89143] focus:outline-none"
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
                  className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 text-xs text-[#F4F1EA] placeholder:text-[#5F5B53] focus:border-[#E89143] focus:outline-none"
                />
              )}

              {/* Transport Mode (auto-configures My Trunk Tonight) */}
              <div>
                <div className="text-xs font-medium text-[#C5C0B6]">
                  How you travel <span className="text-[11px] text-[#6B675F]">(sets My Trunk defaults)</span>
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
                        className={`flex flex-col items-center rounded-xl border py-2 px-2 text-center transition ${
                          active
                            ? "border-[#E89143] bg-[#E89143]/12 text-[#F4F1EA]"
                            : "border-white/[0.08] bg-[#0C0E12] text-[#847F76] hover:text-[#D8D3C8]"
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
                  className="font-mono-num mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3 text-sm font-medium tracking-widest text-[#F4B678] focus:border-[#E89143] focus:outline-none"
                />
              </label>

              {/* Mandatory Dignity & Privacy Pledge */}
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/[0.07] bg-[#0F1217] p-3 text-[11px] leading-relaxed text-[#B8B2A7]">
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
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#5F5B53] focus:border-[#E89143] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-medium text-[#C5C0B6]">
                Or volunteer name
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Priya Verma"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#5F5B53] focus:border-[#E89143] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-medium text-[#C5C0B6]">
                Circle invite code
                <input
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  className="font-mono-num mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3.5 text-sm font-medium tracking-widest text-[#F4B678] focus:border-[#E89143] focus:outline-none"
                />
                <span className="mt-1 block text-[11px] text-[#6B675F]">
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
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E89143] text-sm font-semibold text-[#0C0E12] transition hover:bg-[#F4B678] disabled:opacity-50"
          >
            <span>
              {loading
                ? "Verifying…"
                : mode === "register"
                ? "Register & Open Night Map"
                : "Sign In to Night Map"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-4 flex items-center gap-2 text-[11px] text-[#6B675F]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#3FB979]" />
          <span>Volunteer-only access · Reports score points only after peer verification.</span>
        </div>
      </div>
    </div>
  );
}
