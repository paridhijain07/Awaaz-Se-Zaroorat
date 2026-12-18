import React from "react";

const FILTERS = [
  { id: "all", label: "All Active" },
  { id: "high_priority", label: "High Priority" },
  { id: "open", label: "Open" },
  { id: "partial", label: "Partial Help" },
  { id: "claimed", label: "Claimed" },
  { id: "served", label: "Served" },
];

export default function FilterBar({ activeFilter, onSelect, counts, sidebarOpen }) {
  return (
    <div
      className={`pointer-events-none absolute top-3 right-3 z-[900] flex items-center justify-between gap-2 transition-all ${
        sidebarOpen ? "left-3 lg:left-[370px]" : "left-3"
      }`}
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-700/70 bg-[#0F172A]/90 p-1.5 shadow-xl shadow-black/40 backdrop-blur-md">
        {FILTERS.map((f) => {
          const isActive = activeFilter === f.id;
          const count = counts[f.id] ?? 0;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onSelect(f.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "text-slate-300 hover:bg-slate-800/90 hover:text-white"
              }`}
            >
              <span>{f.label}</span>
              <span
                className={`font-mono-num rounded-md px-1.5 py-0.2 text-[10px] ${
                  isActive ? "bg-slate-950/20 text-slate-950" : "bg-slate-800 text-slate-400"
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
