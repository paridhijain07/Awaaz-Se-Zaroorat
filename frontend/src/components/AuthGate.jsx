import React, { useState } from "react";
import { ShieldCheck, ArrowRight } from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";

export default function AuthGate({ onJoin }) {
  const [name, setName] = useState("");
  const [inviteCode, setInviteCode] = useState("INDORE2026");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onJoin(name.trim() || "Paridhi", inviteCode.trim());
    } catch (err) {
      setError(err.message || "Could not verify volunteer access");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0C0E12] p-5">
      {/* Subtle warm radial glow behind card (non-neon, editorial) */}
      <div
        className="pointer-events-none absolute top-1/3 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-[110px]"
        style={{ background: "radial-gradient(circle, #E89143 0%, transparent 70%)" }}
      />

      <div className="relative w-full max-w-[400px] rounded-3xl border border-white/[0.08] bg-[#13161C]/95 p-7 shadow-2xl shadow-black/70 backdrop-blur-xl sm:p-8">
        <div className="flex flex-col items-start">
          <BrandLogo size={52} />
          <h1 className="font-serif-brand mt-5 text-[28px] font-medium leading-tight text-[#F4F1EA]">
            Awaaz Se Zaroorat
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#9B968D]">
            Turning a 10-second voice note into a trusted, shared picture of where winter-night help is needed in Indore.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <label className="block text-xs font-medium text-[#C5C0B6]">
            Your first name
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Paridhi"
              className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#5F5B53] transition focus:border-[#E89143] focus:outline-none"
            />
          </label>

          <label className="block text-xs font-medium text-[#C5C0B6]">
            Volunteer circle code
            <input
              type="text"
              required
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              className="font-mono-num mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#0C0E12] px-3.5 text-sm font-medium tracking-widest text-[#F4B678] transition focus:border-[#E89143] focus:outline-none"
            />
            <span className="mt-1.5 block text-[11px] text-[#6B675F]">
              Indore pilot code: <span className="font-mono-num text-[#9B968D]">INDORE2026</span>
            </span>
          </label>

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
            <span>{loading ? "Opening Indore map…" : "Continue to Night Map"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 flex items-start gap-2 border-t border-white/[0.07] pt-5 text-[11px] leading-relaxed text-[#847F76]">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3FB979]" />
          <span>
            No photos and no names of people sleeping outside are ever stored. Volunteer-only access.
          </span>
        </div>
      </div>
    </div>
  );
}
