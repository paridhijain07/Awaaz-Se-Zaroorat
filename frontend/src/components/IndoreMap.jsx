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
  if (pin.effectiveStatus === "partial") return `${shortName} · ½`;
  if (pin.effectiveStatus === "served") return `${shortName} · Served`;
  if (pin.isFaded) return `${shortName} · Stale`;
  if (pin.groups?.includes("children")) return `${shortName} · Kids`;
  if (pin.needs?.includes("medical")) return `${shortName} · Medical`;
  return `${shortName}`;
}

function buildPinIcon(pin, isSelected, routeOrder, showLabels) {
  const status = pin.effectiveStatus;
  let fill = "#E89143";
  let ring = "rgba(232, 145, 67, 0.35)";
  let badge = "";
  let pulse = false;
  const opacity = pin.isFaded ? 0.45 : 1;

  if (status === "served") {
    fill = "#3FB979";
    badge = "✓";
  } else if (status === "claimed") {
    fill = "#4D8DF6";
    badge = pin.claimMinutesLeft ? `${pin.claimMinutesLeft}m` : "ON";
  } else if (status === "partial") {
    fill = "#36A89E";
    badge = "½";
  } else if (pin.isFaded) {
    fill = "#7D7870";
    badge = "?";
  } else if (pin.urgency === "high") {
    fill = "#E05A47";
    ring = "rgba(224, 90, 71, 0.48)";
    pulse = true;
  }

  const label = routeOrder ? String(routeOrder) : badge || (pin.countMax ? String(pin.countMax) : "•");
  const size = isSelected || routeOrder ? 34 : 28;
  const borderColor = routeOrder ? "#F4F1EA" : isSelected ? "#F4F1EA" : "#0C0E12";
  const borderWidth = routeOrder || isSelected ? 2.5 : 2;
  const showTag =
    showLabels && (routeOrder || isSelected || pin.urgency === "high" || status === "partial" || status === "claimed");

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
          background:${routeOrder ? "#E89143" : fill};
          border:${borderWidth}px solid ${borderColor};
          box-shadow:0 4px 14px rgba(0,0,0,0.65);
          display:flex;
          align-items:center;
          justify-content:center;
          color:#0C0E12;
          font-weight:700;
          font-size:${label.length > 2 ? "9.5px" : "11px"};
          font-family:'JetBrains Mono',monospace;
        ">${label}</div>
      </div>
      ${
        showTag
          ? `<div style="
              margin-top:4px;
              white-space:nowrap;
              background:rgba(15,18,23,0.92);
              border:1px solid ${routeOrder || isSelected ? "rgba(244,241,234,0.45)" : "rgba(244,241,234,0.12)"};
              color:#F4F1EA;
              font-size:10px;
              font-weight:500;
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
      <div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
        <span class="pin-pulse-ring" style="position:absolute;inset:-6px;border-radius:9999px;background:rgba(232,145,67,0.45);"></span>
        <div style="width:18px;height:18px;border-radius:9999px;background:#E89143;border:3px solid #F4F1EA;box-shadow:0 0 18px rgba(232,145,67,0.75);"></div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function buildStartIcon() {
  return L.divIcon({
    className: "awaaz-start-pin",
    html: `
      <div style="width:26px;height:26px;border-radius:9999px;background:#F4F1EA;border:2.5px solid #0C0E12;box-shadow:0 4px 14px rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;color:#0C0E12;font-weight:800;font-size:10px;">
        GO
      </div>
    `,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

function buildShelterIcon() {
  return L.divIcon({
    className: "awaaz-shelter-pin",
    html: `
      <div style="
        width:24px;height:24px;border-radius:8px;
        background:#1F2330;
        border:1.5px solid #9D86F7;
        box-shadow:0 4px 12px rgba(0,0,0,0.6);
        display:flex;align-items:center;justify-content:center;
        color:#C4B5FD;font-size:12px;font-weight:700;
      ">⌂</div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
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
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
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

  useEffect(() => {
    const container = tileLayerRef.current?.getContainer?.();
    if (!container) return;
    if (darkMap) container.classList.add("osm-dark-tiles");
    else container.classList.remove("osm-dark-tiles");
  }, [darkMap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusRequest) return;
    map.flyTo([focusRequest.lat, focusRequest.lng], Math.max(map.getZoom(), 14), { duration: 0.7 });
  }, [focusRequest]);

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

  useEffect(() => {
    const layer = sheltersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showShelters) return;

    for (const sh of INDORE_SHELTERS) {
      L.marker([sh.lat, sh.lng], { icon: buildShelterIcon(), zIndexOffset: 50 })
        .bindTooltip(
          `<div style="font-weight:600;color:#D4C7FD;">${sh.name}</div>
           <div style="color:#C5C0B6;font-size:11px;">${sh.type} · ~${sh.capacity} beds</div>
           <div style="color:#847F76;font-size:10px;">Helpline: ${sh.helpline}</div>`,
          { direction: "top", offset: [0, -14], className: "dark-pin-tooltip" }
        )
        .addTo(layer);
    }
  }, [showShelters]);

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

      if ((pin.effectiveStatus === "open" || pin.effectiveStatus === "partial") && !pin.isFaded) {
        const isHigh = pin.urgency === "high" || pin.groups?.includes("children") || pin.needs?.includes("medical");
        const baseRadius = isUnclaimedProtected ? 290 : 170 + (pin.countMax || 3) * 28;
        const radius = coldWaveActive ? baseRadius * 1.18 : baseRadius;
        L.circle([pin.lat, pin.lng], {
          radius,
          color: pin.effectiveStatus === "partial" ? "#36A89E" : isHigh ? "#E05A47" : "#E89143",
          weight: isUnclaimedProtected ? 1.2 : 0.8,
          dashArray: isUnclaimedProtected ? "5 6" : undefined,
          opacity: isHigh ? 0.35 : 0.2,
          fillColor: pin.effectiveStatus === "partial" ? "#36A89E" : isHigh ? "#E05A47" : "#E89143",
          fillOpacity: coldWaveActive ? 0.16 : isHigh ? 0.1 : 0.06,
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
        `<div style="font-weight:600;margin-bottom:2px;">${pin.areaName}</div>
         <div style="color:#C5C0B6;font-size:11px;">${formatRange(pin)} · ${needsStr || "relief needed"}</div>
         <div style="color:#847F76;font-size:10px;margin-top:2px;">Confidence ${confPct}%${
           isUnclaimedProtected ? " · Area blurred until claimed" : ""
         }</div>`,
        { direction: "top", offset: [0, -14], className: "dark-pin-tooltip" }
      );

      marker.on("click", () => onSelectPin(pin));
      marker.addTo(markersLayer);
    }
  }, [pins, selectedPinId, runPlan, onSelectPin, showLabels, coldWaveActive, privacyShield]);

  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (runPlan?.routeCoords?.length >= 2) {
      L.polyline(runPlan.routeCoords, { color: "#E89143", weight: 7, opacity: 0.2 }).addTo(layer);

      const line = L.polyline(runPlan.routeCoords, {
        color: "#F4B678",
        weight: 3,
        opacity: 0.95,
        dashArray: "7 7",
      }).addTo(layer);

      L.marker(runPlan.routeCoords[0], { icon: buildStartIcon(), zIndexOffset: 900 })
        .bindTooltip("Starting Location", { direction: "top", className: "dark-pin-tooltip" })
        .addTo(layer);

      map.fitBounds(line.getBounds(), { padding: [90, 90], maxZoom: 14 });
    }
  }, [runPlan]);

  return (
    <div className="absolute inset-0 h-full w-full">
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Quiet Map Controls */}
      <div className="absolute right-3 bottom-24 z-[850] flex flex-col overflow-hidden rounded-xl border border-white/[0.1] bg-[#13161C]/92 shadow-xl shadow-black/50 backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setShowShelters((v) => !v)}
          title="Toggle Indore Rain Basera night shelters"
          className={`inline-flex h-9 items-center gap-1.5 border-b border-white/[0.07] px-3 text-[11px] font-medium transition ${
            showShelters ? "text-[#D4C7FD]" : "text-[#847F76] hover:text-[#F4F1EA]"
          }`}
        >
          <Home className="h-3.5 w-3.5" />
          <span>Shelters</span>
        </button>

        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          title="Toggle area labels"
          className={`inline-flex h-9 items-center gap-1.5 border-b border-white/[0.07] px-3 text-[11px] font-medium transition ${
            showLabels ? "text-[#F4F1EA]" : "text-[#847F76] hover:text-[#F4F1EA]"
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
          <span>Labels</span>
        </button>

        <button
          type="button"
          onClick={() => setDarkMap((v) => !v)}
          title={darkMap ? "Switch to Daylight Map" : "Switch to Night Map"}
          className="inline-flex h-9 items-center gap-1.5 px-3 text-[11px] font-medium text-[#C5C0B6] transition hover:text-[#F4F1EA]"
        >
          {darkMap ? <Sun className="h-3.5 w-3.5 text-[#E89143]" /> : <Moon className="h-3.5 w-3.5" />}
          <span>{darkMap ? "Daylight" : "Night"}</span>
        </button>
      </div>

      {/* Minimal Legend */}
      <div
        className={`pointer-events-none absolute bottom-5 z-[800] hidden items-center gap-3.5 rounded-full border border-white/[0.08] bg-[#13161C]/88 px-4 py-2 text-[11px] text-[#9B968D] shadow-lg backdrop-blur-xl transition-all xl:flex ${
          sidebarOpen ? "left-[366px]" : "left-3"
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#E05A47]" /> Urgent
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#36A89E]" /> Partial
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#4D8DF6]" /> Claimed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#3FB979]" /> Served
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-[#9D86F7]" /> Shelter
        </span>
      </div>
    </div>
  );
}
