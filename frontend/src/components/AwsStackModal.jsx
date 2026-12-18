import React from "react";
import { X, Cloud, ShieldCheck, Cpu, Database, Mic, Lock, Globe } from "lucide-react";

const STACK_NODES = [
  {
    icon: Globe,
    service: "AWS Amplify",
    role: "HTTPS mobile-first React + Leaflet web app (enables mobile mic capture)",
  },
  {
    icon: Mic,
    service: "Amazon S3 (Presigned PUT)",
    role: "Audio-only direct uploads (.webm / WhatsApp .ogg) with 24-hour auto-delete lifecycle",
  },
  {
    icon: Cloud,
    service: "Amazon Transcribe + EventBridge",
    role: "Async Hindi + Indian English (hi-IN / en-IN) speech-to-text pipeline",
  },
  {
    icon: Cpu,
    service: "Amazon Bedrock (Converse API)",
    role: "Context-aware extraction with 300m nearby pins -> new_pin / confirm / partial / empty",
  },
  {
    icon: Database,
    service: "AWS Lambda + API Gateway + DynamoDB",
    role: "Serverless REST API, read-time confidence decay, auto-expiring claims, route planner",
  },
  {
    icon: Lock,
    service: "Amazon Cognito + Fog of Warmth",
    role: "Volunteer-only access; exact landmarks unlock only on Claim; zero photos or names",
  },
];

export default function AwsStackModal({ open, mode, pinCount, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1250] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-[#13161C] shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div>
            <div className="font-mono-num text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E89143]">
              Runtime: {String(mode || "local").toUpperCase()} · {pinCount} Active Pins
            </div>
            <h2 className="font-serif-brand mt-1 text-[22px] font-medium text-[#F4F1EA]">
              AWS Serverless Architecture
            </h2>
            <p className="mt-0.5 text-xs text-[#9B968D]">Winter Hacks 2026 · WeMakeDevs × AWS Builder Center</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-[#9B968D] hover:text-[#F4F1EA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto px-5 py-4">
          {STACK_NODES.map((node) => {
            const Icon = node.icon;
            return (
              <div
                key={node.service}
                className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-[#181C24] p-3"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-[#E89143]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#F4F1EA]">{node.service}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-[#9B968D]">{node.role}</div>
                </div>
              </div>
            );
          })}

          <div className="flex items-start gap-2 pt-2 text-[11px] text-[#847F76]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3FB979]" />
            <span>
              Photo uploads blocked at UI and S3 presign level; audio auto-deletes after 24h; Bedrock strips PII.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
