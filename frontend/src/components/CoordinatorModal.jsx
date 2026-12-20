import React, { useState } from "react";
import {
  X,
  Shield,
  Users,
  Building2,
  ClipboardList,
  Download,
  Lock,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

function shortTime(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function CoordinatorModal({ open, onClose, onFetchOverview }) {
  const [passcode, setPasscode] = useState("indore-reset-2026");
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("audit");

  if (!open) return null;

  const loadData = async (secret) => {
    setLoading(true);
    setError("");
    try {
      const res = await onFetchOverview(secret);
      setData(res);
      setUnlocked(true);
    } catch (err) {
      setError(err.message || "Invalid Coordinator passcode.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (!data?.auditLog?.length) return;
    const header = ["Timestamp", "Event Type", "Area (Indore)", "Volunteer", "Details"];
    const rows = data.auditLog.map((row) => [
      row.at,
      row.type,
      `"${String(row.areaName || "").replace(/"/g, '""')}"`,
      `"${String(row.volunteerName || "").replace(/"/g, '""')}"`,
      `"${String(row.detail || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `awaaz-indore-night-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[1260] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="glass-panel animate-panel-enter flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E89143]">
              <Shield className="h-3 w-3" /> City Coordinator / Superadmin Portal
            </div>
            <h2 className="font-serif-brand mt-1 text-[22px] font-medium text-[#F4F1EA]">
              Indore Operations & Accountability Console
            </h2>
            <p className="mt-0.5 text-xs text-[#9B968D]">
              Full oversight of organizations, volunteers, deliveries, and claim audit logs (zero beneficiary PII)
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {unlocked && (
              <button
                type="button"
                onClick={() => loadData(passcode)}
                title="Refresh audit data"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-[#9B968D] hover:text-[#F4F1EA]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-[#9B968D] hover:text-[#F4F1EA]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!unlocked ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadData(passcode);
            }}
            className="mx-auto my-8 w-full max-w-sm space-y-4 px-5"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E89143]/35 bg-[#E89143]/12 text-[#E89143]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#F4F1EA]">Coordinator Access Required</h3>
              <p className="mt-1 text-xs text-[#9B968D]">
                Enter the city coordinator passcode to inspect live orgs, volunteer reliability, and delivery audit logs.
              </p>
            </div>
            <label className="block text-xs font-medium text-[#C5C0B6]">
              Coordinator passcode
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="font-mono-num mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#090B0F] px-3.5 text-sm text-[#F5BC82] focus:border-[#E89143] focus:outline-none"
              />
              <span className="mt-1 block text-[11px] text-[#6B675F]">
                Demo passcode: <span className="font-mono-num text-[#9B968D]">indore-reset-2026</span>
              </span>
            </label>

            {error && (
              <div className="rounded-xl border border-[#E05A47]/35 bg-[#E05A47]/10 px-3 py-2 text-xs text-[#F6B4AA]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E89143] text-sm font-semibold text-[#090B0F] hover:bg-[#F5BC82] disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
              <span>{loading ? "Verifying…" : "Open Coordinator Console"}</span>
            </button>
          </form>
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* KPI Summary Row */}
            <div className="grid grid-cols-3 gap-2 border-b border-white/[0.07] bg-[#0B0E14]/60 px-5 py-3.5 sm:grid-cols-6">
              {[
                { label: "Open Spots", val: data.kpis.openSpots, cls: "text-[#F5BC82]" },
                { label: "Claimed", val: data.kpis.claimedSpots, cls: "text-[#7AAAF8]" },
                { label: "Served", val: data.kpis.servedSpots, cls: "text-[#3FB979]" },
                { label: "Blankets", val: data.kpis.totalBlanketsDelivered, cls: "text-[#F4F1EA]" },
                { label: "Meals", val: data.kpis.totalFoodDelivered, cls: "text-[#F4F1EA]" },
                { label: "Ghost Claims", val: data.kpis.expiredGhostClaims, cls: data.kpis.expiredGhostClaims ? "text-[#E05A47]" : "text-[#3FB979]" },
              ].map((k) => (
                <div key={k.label} className="rounded-xl border border-white/[0.06] bg-[#131720] px-2.5 py-2 text-center">
                  <div className={`font-mono-num text-base font-bold ${k.cls}`}>{k.val}</div>
                  <div className="text-[10px] text-[#847F76]">{k.label}</div>
                </div>
              ))}
            </div>

            {/* Tabs + CSV Export */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-5 py-2.5">
              <div className="flex rounded-xl bg-[#090B0F] p-1">
                {[
                  { id: "audit", label: `Audit Log (${data.auditLog.length})`, icon: ClipboardList },
                  { id: "orgs", label: `Orgs (${data.kpis.totalCircles})`, icon: Building2 },
                  { id: "volunteers", label: `Volunteers (${data.kpis.totalVolunteers})`, icon: Users },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        tab === t.id ? "bg-[#212632] text-[#F4F1EA]" : "text-[#847F76] hover:text-[#D8D3C8]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#161A23] px-3 text-xs font-medium text-[#F4F1EA] hover:border-[#E89143]/50"
              >
                <Download className="h-3.5 w-3.5 text-[#E89143]" /> Export CSV
              </button>
            </div>

            {/* Scrollable Tab Content */}
            <div className="flex-1 overflow-y-auto px-5 py-3.5">
              {tab === "audit" && (
                <div className="space-y-1.5">
                  {data.auditLog.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#141821] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`font-mono-num rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              ev.type === "DELIVERY" || ev.type === "SERVED"
                                ? "bg-[#3FB979]/15 text-[#5CD493]"
                                : ev.type === "CLAIM_EXPIRED"
                                ? "bg-[#E05A47]/15 text-[#F6B4AA]"
                                : ev.type === "CLAIM_ACTIVE"
                                ? "bg-[#4D8DF6]/15 text-[#84B3FA]"
                                : "bg-white/[0.07] text-[#F5BC82]"
                            }`}
                          >
                            {ev.type}
                          </span>
                          <span className="font-semibold text-[#F4F1EA]">{ev.areaName}</span>
                          <span className="text-[#847F76]">by {ev.volunteerName}</span>
                        </div>
                        <div className="mt-1 text-[11px] text-[#9B968D]">{ev.detail}</div>
                      </div>
                      <span className="font-mono-num shrink-0 text-[10px] text-[#6B675F]">{shortTime(ev.at)}</span>
                    </div>
                  ))}
                </div>
              )}

              {tab === "orgs" && (
                <div className="space-y-2">
                  {data.circles.map((c) => (
                    <div
                      key={c.circle}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#141821] p-3.5 text-xs"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#F4F1EA]">{c.circle}</div>
                        <div className="mt-0.5 text-[11px] text-[#847F76]">
                          {c.memberCount} volunteers · {c.confirmations} confirms · {c.itemsDelivered} items ·{" "}
                          {c.spotsServed} served
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono-num text-sm font-bold text-[#F5BC82]">{c.sevaScore} pts</div>
                        <div className="font-mono-num text-[10px] text-[#3FB979]">{c.avgReliabilityPct}% avg rel</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === "volunteers" && (
                <div className="space-y-1.5">
                  {data.volunteers.map((v) => (
                    <div
                      key={v.volunteerId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#141821] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#F4F1EA]">{v.name}</span>
                          <span className="rounded bg-[#E89143]/12 px-1.5 py-0.5 text-[10px] text-[#F5BC82]">
                            {v.tier?.label}
                          </span>
                          {v.pledgeAcceptedAt ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#3FB979]" title="Dignity Pledge Accepted" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 text-[#E89143]" />
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#847F76]">
                          {v.circle} · Zone: {v.zone} · {v.confirmations} confirms · {v.itemsDelivered} items ·{" "}
                          {v.servedCount} served
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num font-bold text-[#F4F1EA]">{v.sevaScore} pts</div>
                        <div className="font-mono-num text-[10px] text-[#3FB979]">{v.reliabilityPct}% rel</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
