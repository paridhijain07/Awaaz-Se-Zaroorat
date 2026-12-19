import React, { useState } from "react";
import { X, Award, ShieldCheck, Users, Copy, Check, CheckCircle2, Lock, Sparkles } from "lucide-react";

export default function ImpactModal({ open, volunteer, leaderboard, onClose }) {
  const [tab, setTab] = useState("passport");
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const myProfile =
    leaderboard?.myProfile ||
    leaderboard?.volunteers?.find((v) => v.volunteerId === volunteer?.volunteerId) || {
      name: volunteer?.name || "Volunteer",
      circle: volunteer?.circle || "Independent",
      sevaScore: 0,
      reliabilityPct: 100,
      itemsDelivered: 0,
      confirmations: 0,
      verifiedReports: 0,
      servedCount: 0,
      tier: {
        id: "new",
        label: "New Volunteer",
        confirmWeight: 0.15,
        nextTierLabel: "Verified Scout",
        nextTierPoints: 50,
        progressPct: 0,
      },
      badges: [],
    };

  const circles = leaderboard?.circles || [];
  const volunteers = leaderboard?.volunteers || [];

  const handleCopySummary = async () => {
    const summary = [
      `Awaaz Se Zaroorat — Volunteer Impact Record (Indore)`,
      `Volunteer: ${myProfile.name} (${myProfile.circle})`,
      `Trust Tier: ${myProfile.tier?.label} | Seva Score: ${myProfile.sevaScore} pts | Reliability: ${myProfile.reliabilityPct}%`,
      `Verified Actions: ${myProfile.confirmations} field confirmations · ${myProfile.itemsDelivered} items delivered · ${myProfile.servedCount} spots served · ${myProfile.verifiedReports} peer-verified voice reports`,
      `Dignity Pledge: Accepted (zero photos or beneficiary PII stored)`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-[1250] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-[#13161C] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E89143]">
              Trust-Driven Recognition
            </div>
            <h2 className="font-serif-brand mt-1 text-[22px] font-medium text-[#F4F1EA]">
              Volunteer Impact & Circles
            </h2>
            <p className="mt-0.5 text-xs text-[#9B968D]">
              Points reward verified reliability — higher tiers carry stronger map trust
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

        {/* Tabs */}
        <div className="mx-5 mt-3.5 grid grid-cols-3 rounded-xl bg-[#0C0E12] p-1">
          {[
            { id: "passport", label: "My Passport" },
            { id: "circles", label: `Circles (${circles.length})` },
            { id: "volunteers", label: "Volunteers" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg py-1.5 text-xs font-medium transition ${
                tab === t.id ? "bg-[#232833] text-[#F4F1EA]" : "text-[#847F76] hover:text-[#D8D3C8]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {tab === "passport" && (
            <>
              {/* Hero Passport Card */}
              <div className="rounded-2xl border border-white/[0.09] bg-[#181C24] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E89143]/35 bg-[#E89143]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#F4B678]">
                      <Award className="h-3 w-3" /> {myProfile.tier?.label}
                    </div>
                    <h3 className="font-serif-brand mt-2 text-xl font-medium text-[#F4F1EA]">
                      {myProfile.name}
                    </h3>
                    <div className="text-xs text-[#9B968D]">{myProfile.circle} · Indore</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-num text-2xl font-bold text-[#E89143]">
                      {myProfile.sevaScore}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-[#847F76]">Seva Score</div>
                  </div>
                </div>

                {/* Progress to Next Trust Tier */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] text-[#9B968D]">
                    <span>
                      Confirmation weight:{" "}
                      <span className="font-mono-num text-[#F4F1EA]">
                        +{Math.round((myProfile.tier?.confirmWeight || 0.15) * 100)}%
                      </span>
                    </span>
                    {myProfile.tier?.nextTierLabel ? (
                      <span>
                        Next: <strong className="text-[#F4F1EA]">{myProfile.tier.nextTierLabel}</strong> (
                        {myProfile.tier.nextTierPoints} pts)
                      </span>
                    ) : (
                      <span className="text-[#3FB979]">Top Trust Tier Reached</span>
                    )}
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0C0E12]">
                    <div
                      className="h-full rounded-full bg-[#E89143] transition-all"
                      style={{ width: `${myProfile.tier?.progressPct || 0}%` }}
                    />
                  </div>
                </div>

                {/* 4 Metrics */}
                <div className="mt-4 grid grid-cols-4 divide-x divide-white/[0.07] rounded-xl border border-white/[0.06] bg-[#11141A] py-2.5 text-center">
                  <div>
                    <div className="font-mono-num text-sm font-semibold text-[#3FB979]">
                      {myProfile.reliabilityPct}%
                    </div>
                    <div className="text-[10px] text-[#847F76]">Reliability</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-sm font-semibold text-[#F4F1EA]">
                      {myProfile.confirmations}
                    </div>
                    <div className="text-[10px] text-[#847F76]">Confirms</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-sm font-semibold text-[#F4F1EA]">
                      {myProfile.itemsDelivered}
                    </div>
                    <div className="text-[10px] text-[#847F76]">Items</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-sm font-semibold text-[#F4F1EA]">
                      {myProfile.servedCount}
                    </div>
                    <div className="text-[10px] text-[#847F76]">Served</div>
                  </div>
                </div>
              </div>

              {/* Badges */}
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7D7870]">
                  Field Badges
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(myProfile.badges || []).map((b) => (
                    <div
                      key={b.id}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 ${
                        b.earned
                          ? "border-[#E89143]/30 bg-[#181C24]"
                          : "border-white/[0.06] bg-[#0F1217] opacity-60"
                      }`}
                    >
                      {b.earned ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E89143]" />
                      ) : (
                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#6B675F]" />
                      )}
                      <div>
                        <div className="text-xs font-semibold text-[#F4F1EA]">{b.label}</div>
                        <div className="mt-0.5 text-[11px] text-[#847F76]">{b.criteria}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Anti-Gaming Scoring Transparency */}
              <div className="rounded-2xl border border-white/[0.07] bg-[#0F1217] p-3.5 text-[11px] text-[#9B968D]">
                <div className="flex items-center gap-1.5 font-semibold text-[#E5E0D5]">
                  <Sparkles className="h-3.5 w-3.5 text-[#E89143]" /> How Seva Score stays honest
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-y-1 gap-x-3">
                  <span>Peer-verified report: <strong className="text-[#F4F1EA]">+10</strong></span>
                  <span>Field confirmation: <strong className="text-[#F4F1EA]">+15</strong></span>
                  <span>Partial delivery: <strong className="text-[#F4F1EA]">+25</strong></span>
                  <span>Spot marked served: <strong className="text-[#F4F1EA]">+35</strong></span>
                </div>
                <p className="mt-1.5 text-[10px] text-[#6B675F]">
                  Unconfirmed reports earn 0 pts to stop spam; expired ghost claims incur -10 pts.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#181C24] text-xs font-medium text-[#F4F1EA] transition hover:bg-[#212631]"
              >
                {copied ? <Check className="h-4 w-4 text-[#3FB979]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Impact Summary Copied (NSS / Club Log)" : "Copy Verified Winter Impact Record"}</span>
              </button>
            </>
          )}

          {tab === "circles" && (
            <div className="space-y-2.5">
              <p className="text-xs text-[#9B968D]">
                Indore volunteer circles & college teams ranked by verified winter-night impact.
              </p>
              {circles.map((c) => {
                const isMyCircle = c.circle === myProfile.circle;
                return (
                  <div
                    key={c.circle}
                    className={`rounded-2xl border p-3.5 ${
                      isMyCircle
                        ? "border-[#E89143]/45 bg-[#1A1F28]"
                        : "border-white/[0.07] bg-[#181C24]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-num flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0C0E12] text-xs font-bold text-[#E89143]">
                          #{c.rank}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#F4F1EA]">
                            {c.circle} {isMyCircle ? <span className="text-[11px] text-[#E89143]">· Yours</span> : null}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-[#847F76]">
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3 w-3" /> {c.memberCount} volunteers
                            </span>
                            <span>·</span>
                            <span>{c.avgReliabilityPct}% avg reliability</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-base font-bold text-[#F4F1EA]">{c.sevaScore}</div>
                        <div className="text-[10px] text-[#847F76]">Seva pts</div>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center gap-3 pl-10 text-[11px] text-[#9B968D]">
                      <span>{c.confirmations} confirms</span>
                      <span>·</span>
                      <span>{c.itemsDelivered} items delivered</span>
                      <span>·</span>
                      <span className="text-[#3FB979]">{c.spotsServed} served</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === "volunteers" && (
            <div className="space-y-2">
              {volunteers.map((v) => {
                const isMe = v.volunteerId === volunteer?.volunteerId;
                return (
                  <div
                    key={v.volunteerId}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 ${
                      isMe ? "border-[#E89143]/45 bg-[#1A1F28]" : "border-white/[0.06] bg-[#181C24]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-num w-6 text-xs font-semibold text-[#847F76]">
                        #{v.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#F4F1EA]">
                          {v.name} {isMe ? <span className="text-[#E89143]">(You)</span> : null}
                        </div>
                        <div className="truncate text-[11px] text-[#847F76]">
                          {v.circle} · {v.tier?.label}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-num text-xs font-bold text-[#F4F1EA]">{v.sevaScore} pts</div>
                      <div className="font-mono-num text-[10px] text-[#3FB979]">{v.reliabilityPct}% rel</div>
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center gap-1.5 pt-2 text-[11px] text-[#6B675F]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#3FB979]" />
                <span>Private emails are never shown on public standings.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
