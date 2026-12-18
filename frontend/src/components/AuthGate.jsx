import React, { useState } from "react";
import { Flame, ShieldCheck, ArrowRight, Lock } from "lucide-react";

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
    <div className="flex min-h-screen items-center justify-center bg-[#0B1120] p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-[#0F172A] p-6 shadow-2xl shadow-black/60 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 shadow-lg shadow-orange-500/25">
            <Flame className="h-6 w-6 text-slate-950" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white">Awaaz Se Zaroorat</h1>
            <p className="text-xs font-medium text-amber-300">Indore Winter-Night Relief Network</p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          Turn a 10-second Hindi/Hinglish voice note into a trusted, shared map of where blankets and hot meals are
          needed tonight.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-xs font-bold text-slate-300">
            Your First Name (shown when claiming spots)
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Aarav / Paridhi"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </label>

          <label className="block text-xs font-bold text-slate-300">
            Volunteer Circle Invite Code
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                className="font-mono-num w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-3.5 text-sm font-bold tracking-wider text-amber-300 focus:border-amber-400 focus:outline-none"
              />
            </div>
            <span className="mt-1 block text-[11px] font-normal text-slate-500">
              Demo invite code: <span className="font-mono-num text-slate-300">INDORE2026</span> (backed by Amazon Cognito on AWS)
            </span>
          </label>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 disabled:opacity-50"
          >
            <span>{loading ? "Entering Night Map..." : "Enter Volunteer Map"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 text-xs text-emerald-200/90">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            <strong>Privacy Pledge:</strong> No photos and no personal names of people sleeping outside are ever
            collected or stored. Volunteer-only access.
          </span>
        </div>
      </div>
    </div>
  );
}
