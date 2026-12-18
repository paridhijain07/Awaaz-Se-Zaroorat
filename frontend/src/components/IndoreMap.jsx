import React, { useEffect, useRef } from "react";
import L from "leaflet";

const INDORE_CENTER = [22.7196, 75.8577];

function formatRange(pin) {
  if (pin.countMin == null && pin.countMax == null) return "Some people";
  if (pin.countMin === pin.countMax) return `${pin.countMin} people`;
  return `${pin.countMin}–${pin.countMax} people`;
}

function buildPinIcon(pin, isSelected, routeOrder) {
  const status = pin.effectiveStatus;
  let fill = "#F59E0B";
  let ring = "rgba(245, 158, 11, 0.35)";
  let badge = "";
  let pulse = false;
  let opacity = pin.isFaded ? 0.42 : 1;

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
    ring = "rgba(239, 68, 68, 0.5)";
    pulse = true;
  }

  const label = routeOrder ? String(routeOrder) : badge || (pin.countMax ? String(pin.countMax) : "•");
  const size = isSelected || routeOrder ? 38 : 32;
  const borderColor = routeOrder ? "#FDE047" : isSelected ? "#FFFFFF" : status === "partial" ? "#F59E0B" : "#0B1120";
  const borderWidth = routeOrder || isSelected ? 3 : 2.5;

  const html = `
    <div style="position:relative;width:${size}px;height:${size}px;opacity:${opacity};display:flex;align-items:center;justify-content:center;">
      ${
        pulse && !routeOrder
          ? `<span class="pin-pulse-ring" style="position:absolute;inset:-4px;border-radius:9999px;background:${ring};"></span>`
          : ""
      }
      <div style="
        position:relative;
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${routeOrder ? "#F59E0B" : fill};
        border:${borderWidth}px solid ${borderColor};
        box-shadow:0 6px 18px rgba(0,0,0,0.55);
        display:flex;
        align-items:center;
        justify-content:center;
        color:${routeOrder ? "#0B1120" : "#0B1120"};
        font-weight:800;
        font-size:${label.length > 2 ? "10px" : "12px"};
        font-family:'JetBrains Mono',monospace;
      ">${label}</div>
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

export default function IndoreMap({
  pins,
  selectedPinId,
  onSelectPin,
  pickLocationMode,
  draftLocation,
  onPickLocation,
  runPlan,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const routeLayerRef = useRef(null);
  const dropMarkerRef = useRef(null);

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

    const primaryTiles = L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; CARTO',
      subdomains: "abcd",
      maxZoom: 19,
    });

    let switchedToOsm = false;
    primaryTiles.on("tileerror", () => {
      if (switchedToOsm) return;
      switchedToOsm = true;
      map.removeLayer(primaryTiles);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
        className: "osm-dark-tiles",
      }).addTo(map);
    });

    primaryTiles.addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeTimer = setTimeout(() => map.invalidateSize(), 150);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    return () => {
      clearTimeout(resizeTimer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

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

  // Render all pins
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const routeOrderByPinId = new Map((runPlan?.stops || []).map((s) => [s.pinId, s.order]));

    for (const pin of pins) {
      if (pin.effectiveStatus === "cleared") continue;
      const routeOrder = routeOrderByPinId.get(pin.pinId) || null;
      const marker = L.marker([pin.lat, pin.lng], {
        icon: buildPinIcon(pin, pin.pinId === selectedPinId, routeOrder),
        zIndexOffset: routeOrder ? 800 : pin.pinId === selectedPinId ? 700 : pin.urgency === "high" ? 300 : 100,
      });

      const needsStr = (pin.needs || []).join(", ");
      const confPct = Math.round((pin.confidence || 0.4) * 100);
      marker.bindTooltip(
        `<div style="font-weight:700;margin-bottom:2px;">${pin.areaName}</div>
         <div style="color:#cbd5e1;font-size:11px;">${formatRange(pin)} · ${needsStr || "relief needed"}</div>
         <div style="color:#94a3b8;font-size:10px;margin-top:2px;">Confidence ${confPct}% · ${
           pin.effectiveStatus === "claimed"
             ? `Claimed (${pin.claimMinutesLeft}m left)`
             : pin.effectiveStatus.toUpperCase()
         }</div>`,
        { direction: "top", offset: [0, -16], className: "dark-pin-tooltip" }
      );

      marker.on("click", () => onSelectPin(pin));
      marker.addTo(layer);
    }
  }, [pins, selectedPinId, runPlan, onSelectPin]);

  // Render "My Trunk Tonight" route polyline
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (runPlan?.routeCoords?.length >= 2) {
      // Soft glow underlay
      L.polyline(runPlan.routeCoords, {
        color: "#F59E0B",
        weight: 8,
        opacity: 0.25,
      }).addTo(layer);

      // Dashed active route line
      const line = L.polyline(runPlan.routeCoords, {
        color: "#FBBF24",
        weight: 3.5,
        opacity: 0.95,
        dashArray: "8 8",
      }).addTo(layer);

      L.marker(runPlan.routeCoords[0], { icon: buildStartIcon(), zIndexOffset: 900 })
        .bindTooltip("Your Starting Location", { direction: "top", className: "dark-pin-tooltip" })
        .addTo(layer);

      map.fitBounds(line.getBounds(), { padding: [70, 70], maxZoom: 14 });
    }
  }, [runPlan]);

  return (
    <div className="absolute inset-0 h-full w-full">
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Map Legend Pill */}
      <div className="pointer-events-none absolute bottom-20 left-3 z-[800] hidden flex-col gap-1.5 rounded-2xl border border-slate-800/90 bg-[#0F172A]/88 px-3 py-2.5 text-[11px] text-slate-300 shadow-lg backdrop-blur-md sm:flex">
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
      </div>
    </div>
  );
}
