import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Moon, Sun, Tag, Home } from "lucide-react";
import { INDORE_SHELTERS } from "../data/indoreShelters.js";

const INDORE_CENTER = [22.7196, 75.8577];

function formatRange(pin) {
  if (pin.countMin == null && pin.countMax == null) return "Some people";
  if (pin.countMin === pin.countMax) return `${pin.countMin} people`;
  return `${pin.countMin}–${pin.countMax} people`;
}

function shortAreaTag(pin) {
  const shortName = (pin.areaName || "Spot").split(" ").slice(0, 2).join(" ");
  if (pin.effectiveStatus === "claimed") return `${shortName} · ${pin.claimMinutesLeft || ""}m`;
  if (pin.effectiveStatus === "partial") return `${shortName} · ½ Helped`;
  if (pin.effectiveStatus === "served") return `${shortName} · Served`;
  if (pin.isFaded) return `${shortName} · Stale`;
  if (pin.groups?.includes("children")) return `${shortName} · Kids`;
  if (pin.needs?.includes("medical")) return `${shortName} · Medical`;
  return `${shortName} · ${pin.countMin ?? "?"}–${pin.countMax ?? "?"}`;
}

function buildPinIcon(pin, isSelected, routeOrder, showLabels) {
  const status = pin.effectiveStatus;
  let fill = "#F59E0B";
  let ring = "rgba(245, 158, 11, 0.35)";
  let badge = "";
  let pulse = false;
  const opacity = pin.isFaded ? 0.48 : 1;

  if (status === "served") {
    fill = "#22C55E";
    ring = "rgba(34, 197, 94, 0.35)";
    badge = "✓";
  } else if (status === "claimed") {
    fill = "#3B82F6";
    ring = "rgba(59, 130, 246, 0.4)";
    badge = pin.claimMinutesLeft ? `${pin.claimMinutesLeft}m` : "ON";
  } else if (status === "partial") {
    fill = "#14B8A6";
    ring = "rgba(245, 158, 11, 0.65)";
    badge = "½";
  } else if (pin.isFaded) {
    fill = "#94A3B8";
    ring = "rgba(148, 163, 184, 0.25)";
    badge = "?";
  } else if (pin.urgency === "high") {
    fill = "#F97316";
    ring = "rgba(239, 68, 68, 0.52)";
    pulse = true;
  }

  const label = routeOrder ? String(routeOrder) : badge || (pin.countMax ? String(pin.countMax) : "•");
  const size = isSelected || routeOrder ? 38 : 32;
  const borderColor = routeOrder ? "#FDE047" : isSelected ? "#FFFFFF" : status === "partial" ? "#F59E0B" : "#0B1120";
  const borderWidth = routeOrder || isSelected ? 3 : 2.5;
  const showTag = showLabels && (routeOrder || isSelected || pin.urgency === "high" || status === "partial" || status === "claimed");

  const html = `
    <div style="position:relative;display:flex;flex-direction:column;align-items:center;opacity:${opacity};">
      <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
        ${
          pulse && !routeOrder
            ? `<span class="pin-pulse-ring" style="position:absolute;inset:-5px;border-radius:9999px;background:${ring};"></span>`
            : ""
        }
        <div style="
          position:relative;
          width:${size}px;
          height:${size}px;
          border-radius:9999px;
          background:${routeOrder ? "#F59E0B" : fill};
          border:${borderWidth}px solid ${borderColor};
          box-shadow:0 6px 18px rgba(0,0,0,0.6);
          display:flex;
          align-items:center;
          justify-content:center;
          color:#0B1120;
          font-weight:800;
          font-size:${label.length > 2 ? "10px" : "12px"};
          font-family:'JetBrains Mono',monospace;
        ">${label}</div>
      </div>
      ${
        showTag
          ? `<div style="
              margin-top:4px;
              white-space:nowrap;
              background:rgba(11,17,32,0.92);
              border:1px solid ${routeOrder ? "rgba(251,191,36,0.75)" : isSelected ? "rgba(255,255,255,0.65)" : "rgba(148,163,184,0.3)"};
              color:#f8fafc;
              font-size:10px;
              font-weight:700;
              padding:2px 7px;
              border-radius:9999px;
              box-shadow:0 4px 12px rgba(0,0,0,0.55);
              pointer-events:none;
            ">${shortAreaTag(pin)}</div>`
          : ""
      }
    </div>
  `;

  return L.divIcon({
    className: "awaaz-custom-pin",
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function buildDropPinIcon() {
  return L.divIcon({
    className: "awaaz-drop-pin",
    html: `
      <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
        <span class="pin-pulse-ring" style="position:absolute;inset:-6px;border-radius:9999px;background:rgba(251,191,36,0.45);"></span>
        <div style="width:20px;height:20px;border-radius:9999px;background:#FBBF24;border:3px solid #FFF;box-shadow:0 0 20px rgba(251,191,36,0.8);"></div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

function buildStartIcon() {
  return L.divIcon({
    className: "awaaz-start-pin",
    html: `
      <div style="width:28px;height:28px;border-radius:9999px;background:#38BDF8;border:3px solid #0B1120;box-shadow:0 0 16px rgba(56,189,248,0.8);display:flex;align-items:center;justify-content:center;color:#0B1120;font-weight:900;font-size:11px;">
        GO
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function buildShelterIcon() {
  return L.divIcon({
    className: "awaaz-shelter-pin",
    html: `
      <div style="
        width:28px;height:28px;border-radius:10px;
        background:linear-gradient(135deg,#8B5CF6,#6366F1);
        border:2px solid #0B1120;
        box-shadow:0 6px 14px rgba(139,92,246,0.5);
        display:flex;align-items:center;justify-content:center;
        color:#FFF;font-size:13px;font-weight:900;
      ">⌂</div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export default function IndoreMap({
  pins,
  selectedPinId,
  focusRequest,
  onSelectPin,
  pickLocationMode,
  draftLocation,
  onPickLocation,
  runPlan,
  sidebarOpen,
  coldWaveActive,
  privacyShield,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const halosLayerRef = useRef(null);
  const sheltersLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const routeLayerRef = useRef(null);
  const dropMarkerRef = useRef(null);
  const [darkMap, setDarkMap] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showShelters, setShowShelters] = useState(true);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: INDORE_CENTER,
      zoom: 13,
      zoomControl: false,
      minZoom: 11,
      maxZoom: 18,
    });

    tileLayerRef.current = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      className: "osm-dark-tiles",
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    halosLayerRef.current = L.layerGroup().addTo(map);
    sheltersLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeTimer = setTimeout(() => map.invalidateSize(), 150);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    return () => {
      clearTimeout(resizeTimer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Toggle dark night-mode vs daylight OSM tiles
  useEffect(() => {
    const container = tileLayerRef.current?.getContainer?.();
    if (!container) return;
    if (darkMap) container.classList.add("osm-dark-tiles");
    else container.classList.remove("osm-dark-tiles");
  }, [darkMap]);

  // Smooth fly-to when a pin is selected from the sidebar
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusRequest) return;
    map.flyTo([focusRequest.lat, focusRequest.lng], Math.max(map.getZoom(), 14), {
      duration: 0.7,
    });
  }, [focusRequest]);

  // Handle tap-to-drop pin location clicks
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e) => {
      if (pickLocationMode && onPickLocation) {
        onPickLocation({ lat: Number(e.latlng.lat.toFixed(5)), lng: Number(e.latlng.lng.toFixed(5)) });
      }
    };

    map.on("click", handleClick);
    containerRef.current.style.cursor = pickLocationMode ? "crosshair" : "";

    return () => {
      map.off("click", handleClick);
      if (containerRef.current) containerRef.current.style.cursor = "";
    };
  }, [pickLocationMode, onPickLocation]);

  // Render draft location pin when picking spot
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (dropMarkerRef.current) {
      map.removeLayer(dropMarkerRef.current);
      dropMarkerRef.current = null;
    }

    if (draftLocation && pickLocationMode) {
      dropMarkerRef.current = L.marker([draftLocation.lat, draftLocation.lng], {
        icon: buildDropPinIcon(),
        zIndexOffset: 1000,
      }).addTo(map);
    }
  }, [draftLocation, pickLocationMode]);

  // Render Indore Rain Basera (Municipal Night Shelters) overlay
  useEffect(() => {
    const layer = sheltersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showShelters) return;

    for (const sh of INDORE_SHELTERS) {
      L.marker([sh.lat, sh.lng], { icon: buildShelterIcon(), zIndexOffset: 50 })
        .bindTooltip(
          `<div style="font-weight:800;color:#C4B5FD;">${sh.name}</div>
           <div style="color:#cbd5e1;font-size:11px;">${sh.type} · ~${sh.capacity} beds</div>
           <div style="color:#94a3b8;font-size:10px;">Helpline: ${sh.helpline}</div>`,
          { direction: "top", offset: [0, -14], className: "dark-pin-tooltip" }
        )
        .addTo(layer);
    }
  }, [showShelters]);

  // Render urgency heat halos + markers
  useEffect(() => {
    const markersLayer = markersLayerRef.current;
    const halosLayer = halosLayerRef.current;
    if (!markersLayer || !halosLayer) return;

    markersLayer.clearLayers();
    halosLayer.clearLayers();

    const routeOrderByPinId = new Map((runPlan?.stops || []).map((s) => [s.pinId, s.order]));

    for (const pin of pins) {
      if (pin.effectiveStatus === "cleared") continue;

      const isUnclaimedProtected =
        privacyShield && (pin.effectiveStatus === "open" || pin.effectiveStatus === "partial");

      // Translucent urgency / Fog-of-Warmth 300m privacy zone halo
      if ((pin.effectiveStatus === "open" || pin.effectiveStatus === "partial") && !pin.isFaded) {
        const isHigh = pin.urgency === "high" || pin.groups?.includes("children") || pin.needs?.includes("medical");
        const baseRadius = isUnclaimedProtected ? 300 : 180 + (pin.countMax || 3) * 32;
        const radius = coldWaveActive ? baseRadius * 1.2 : baseRadius;
        L.circle([pin.lat, pin.lng], {
          radius,
          color: pin.effectiveStatus === "partial" ? "#14B8A6" : isHigh ? "#F97316" : "#F59E0B",
          weight: isUnclaimedProtected ? 1.5 : 1,
          dashArray: isUnclaimedProtected ? "6 6" : undefined,
          opacity: isHigh ? 0.42 : 0.25,
          fillColor: pin.effectiveStatus === "partial" ? "#14B8A6" : isHigh ? "#EF4444" : "#F59E0B",
          fillOpacity: coldWaveActive ? 0.2 : isHigh ? 0.14 : 0.08,
          interactive: false,
        }).addTo(halosLayer);
      }

      const routeOrder = routeOrderByPinId.get(pin.pinId) || null;
      const marker = L.marker([pin.lat, pin.lng], {
        icon: buildPinIcon(pin, pin.pinId === selectedPinId, routeOrder, showLabels),
        zIndexOffset: routeOrder ? 800 : pin.pinId === selectedPinId ? 700 : pin.urgency === "high" ? 300 : 100,
      });

      const needsStr = (pin.needs || []).join(", ");
      const confPct = Math.round((pin.confidence || 0.4) * 100);
      marker.bindTooltip(
        `<div style="font-weight:700;margin-bottom:2px;">${isUnclaimedProtected ? "🔒 " : ""}${pin.areaName}</div>
         <div style="color:#cbd5e1;font-size:11px;">${formatRange(pin)} · ${needsStr || "relief needed"}</div>
         <div style="color:#94a3b8;font-size:10px;margin-top:2px;">Priority ${pin.priorityScore}/100 · Confidence ${confPct}%${
           isUnclaimedProtected ? " · Area-level until claimed" : ""
         }</div>`,
        { direction: "top", offset: [0, -16], className: "dark-pin-tooltip" }
      );

      marker.on("click", () => onSelectPin(pin));
      marker.addTo(markersLayer);
    }
  }, [pins, selectedPinId, runPlan, onSelectPin, showLabels, coldWaveActive, privacyShield]);

  // Render "My Trunk Tonight" route polyline
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (runPlan?.routeCoords?.length >= 2) {
      L.polyline(runPlan.routeCoords, {
        color: "#F59E0B",
        weight: 8,
        opacity: 0.25,
      }).addTo(layer);

      const line = L.polyline(runPlan.routeCoords, {
        color: "#FBBF24",
        weight: 3.5,
        opacity: 0.95,
        dashArray: "8 8",
      }).addTo(layer);

      L.marker(runPlan.routeCoords[0], { icon: buildStartIcon(), zIndexOffset: 900 })
        .bindTooltip("Your Starting Location", { direction: "top", className: "dark-pin-tooltip" })
        .addTo(layer);

      map.fitBounds(line.getBounds(), { padding: [90, 90], maxZoom: 14 });
    }
  }, [runPlan]);

  return (
    <div className="absolute inset-0 h-full w-full">
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Map Style, Shelters & Labels Toggles */}
      <div className="absolute right-3 bottom-24 z-[850] flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={() => setShowShelters((v) => !v)}
          title="Toggle Indore Rain Basera (Municipal Night Shelters)"
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold shadow-lg backdrop-blur-md transition ${
            showShelters
              ? "border-violet-400/60 bg-[#0F172A]/92 text-violet-300"
              : "border-slate-700/80 bg-[#0F172A]/92 text-slate-400 hover:text-white"
          }`}
        >
          <Home className="h-3.5 w-3.5" />
          <span>Rain Basera</span>
        </button>

        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          title="Toggle Area Labels"
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold shadow-lg backdrop-blur-md transition ${
            showLabels
              ? "border-amber-400/50 bg-[#0F172A]/92 text-amber-300"
              : "border-slate-700/80 bg-[#0F172A]/92 text-slate-400 hover:text-white"
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
          <span>Labels</span>
        </button>

        <button
          type="button"
          onClick={() => setDarkMap((v) => !v)}
          title={darkMap ? "Switch to Daylight Map" : "Switch to Night Map"}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0F172A]/92 px-3 text-xs font-bold text-slate-200 shadow-lg backdrop-blur-md transition hover:border-amber-400/50 hover:text-amber-300"
        >
          {darkMap ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-sky-400" />}
          <span>{darkMap ? "Light Map" : "Night Map"}</span>
        </button>
      </div>

      {/* Map Legend Pill (auto-shifts when sidebar is open) */}
      <div
        className={`pointer-events-none absolute bottom-6 z-[800] hidden flex-col gap-1.5 rounded-2xl border border-slate-800/90 bg-[#0F172A]/88 px-3 py-2.5 text-[11px] text-slate-300 shadow-lg backdrop-blur-md transition-all xl:flex ${
          sidebarOpen ? "left-[370px]" : "left-3"
        }`}
      >
        <div className="font-bold uppercase tracking-wider text-[10px] text-slate-400">Pin Status</div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-rose-500/40" /> High Urgency Tonight
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-teal-400 ring-2 ring-amber-400" /> Partially Helped
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Claimed (Auto-Expires)
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Served Tonight
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-400 opacity-50" /> Faded / Unconfirmed
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded bg-violet-500" /> IMC Rain Basera Shelter
        </div>
      </div>
    </div>
  );
}
