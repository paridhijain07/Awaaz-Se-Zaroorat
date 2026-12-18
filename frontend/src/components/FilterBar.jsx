import React from "react";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "high_priority", label: "Urgent" },
  { id: "open", label: "Open" },
  { id: "partial", label: "Partial" },
  { id: "claimed", label: "Claimed" },
  { id: "served", label: "Served" },
];

export default function FilterBar({ activeFilter, onSelect, counts, sidebarOpen }) {
  return (
    <div
      className={`pointer-events-none absolute top-3 right-3 z-[900] flex items-center justify-between gap-2 transition-all ${
        sidebarOpen ? "left-3 lg:left-[366px]" : "left-3"
      }`}
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-white/[0.09] bg-[#13161C]/90 p-1 shadow-xl shadow-black/50 backdrop-blur-xl">
        {FILTERS.map((f) => {
          const isActive = activeFilter === f.id;
          const count = counts[f.id] ?? 0;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onSelect(f.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                isActive
                  ? "bg-[#F4F1EA] text-[#0C0E12] shadow-sm"
                  : "text-[#9B968D] hover:bg-white/[0.05] hover:text-[#F4F1EA]"
              }`}
            >
              <span>{f.label}</span>
              <span
                className={`font-mono-num text-[10px] ${
                  isActive ? "text-[#0C0E12]/70" : "text-[#6B675F]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
