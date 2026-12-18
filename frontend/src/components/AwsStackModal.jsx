import React from "react";
import { X, Cloud, ShieldCheck, Cpu, Database, Mic, Lock, Globe } from "lucide-react";

const STACK_NODES = [
  {
    icon: Globe,
    service: "AWS Amplify",
    role: "HTTPS mobile-first React + Leaflet web app (enables mobile mic capture)",
    color: "text-amber-400 bg-amber-500/15 border-amber-500/30",
  },
  {
    icon: Mic,
    service: "Amazon S3 (Presigned PUT)",
    role: "Direct audio-only uploads (.webm / WhatsApp .ogg) with 24-hour auto-delete lifecycle",
    color: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30",
  },
  {
    icon: Cloud,
    service: "Amazon Transcribe + EventBridge",
    role: "Async multi-language Hindi + Indian English (hi-IN / en-IN) transcription pipeline",
    color: "text-sky-400 bg-sky-500/15 border-sky-500/30",
  },
  {
    icon: Cpu,
    service: "Amazon Bedrock (Converse API)",
    role: "Context-aware extraction using 300 m nearby pins -> new_pin / confirm / partial / empty + Night Brief",
    color: "text-violet-400 bg-violet-500/15 border-violet-500/30",
  },
  {
    icon: Database,
    service: "AWS Lambda + API Gateway + DynamoDB",
    role: "Serverless REST API, read-time confidence decay, auto-expiring claims, My Trunk Tonight planner",
    color: "text-orange-400 bg-orange-500/15 border-orange-500/30",
  },
  {
    icon: Lock,
    service: "Amazon Cognito + Fog-of-Warmth Privacy",
    role: "Volunteer-only access; exact landmarks unlock only after claiming a spot; zero photos or names",
    color: "text-rose-400 bg-rose-500/15 border-rose-500/30",
  },
];

export default function AwsStackModal({ open, mode, pinCount, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1250] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-sky-500/40 bg-[#0F172A] shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
              <Cloud className="h-3 w-3" /> Runtime: {String(mode || "local").toUpperCase()} · {pinCount} Active Indore Pins
            </div>
            <h2 className="mt-1.5 text-lg font-extrabold text-white">AWS Serverless Architecture & Privacy</h2>
            <p className="text-xs text-slate-400">Built for Winter Hacks 2026 (WeMakeDevs × AWS Builder Center)</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
          {STACK_NODES.map((node) => {
            const Icon = node.icon;
            return (
              <div
                key={node.service}
                className="flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-3"
              >
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${node.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-white">{node.service}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{node.role}</div>
                </div>
              </div>
            );
          })}

          <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong>Zero-PII Guarantee:</strong> Photo uploads are blocked at both UI & S3 presign level; audio clips
              auto-expire after 24h; Bedrock strips any phone numbers or personal names.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
