/**
 * Renders a studio-grade dark-obsidian & diya-gold Volunteer Winter Relief Impact Card
 * directly to a crisp 1200x675 PNG using HTML5 Canvas (zero external dependencies).
 */

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function downloadImpactCardPng(profile) {
  const W = 1200;
  const H = 675;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0C0F16");
  bg.addColorStop(1, "#090B0F");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Warm atmospheric diya glow
  const glow = ctx.createRadialGradient(980, 120, 10, 980, 120, 420);
  glow.addColorStop(0, "rgba(232, 145, 67, 0.24)");
  glow.addColorStop(1, "rgba(232, 145, 67, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Outer card frame
  roundRect(ctx, 36, 36, W - 72, H - 72, 28);
  ctx.fillStyle = "rgba(19, 22, 30, 0.92)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(244, 182, 120, 0.26)";
  ctx.stroke();

  // Top brand emblem (minimal diya pin)
  roundRect(ctx, 76, 76, 52, 52, 14);
  ctx.fillStyle = "#171B24";
  ctx.fill();
  ctx.strokeStyle = "rgba(244, 182, 120, 0.4)";
  ctx.stroke();

  ctx.fillStyle = "#E89143";
  ctx.beginPath();
  ctx.arc(102, 100, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0C0E12";
  ctx.fillRect(97, 97, 2.5, 6);
  ctx.fillRect(101, 93, 2.5, 12);
  ctx.fillRect(105, 97, 2.5, 6);

  // Brand title
  ctx.fillStyle = "#E89143";
  ctx.font = "600 13px Inter, system-ui, sans-serif";
  ctx.fillText("INDORE WINTER RELIEF NETWORK · VERIFIED IMPACT RECORD", 146, 96);

  ctx.fillStyle = "#F4F1EA";
  ctx.font = "600 24px Georgia, serif";
  ctx.fillText("Awaaz Se Zaroorat", 146, 124);

  // Trust Tier pill (top-right)
  const tierText = String(profile.tier?.label || "New Volunteer").toUpperCase();
  ctx.font = "700 14px Inter, system-ui, sans-serif";
  const tierW = Math.max(170, ctx.measureText(tierText).width + 44);
  roundRect(ctx, W - 76 - tierW, 82, tierW, 40, 20);
  ctx.fillStyle = "rgba(232, 145, 67, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "rgba(232, 145, 67, 0.55)";
  ctx.stroke();
  ctx.fillStyle = "#F5BC82";
  ctx.textAlign = "center";
  ctx.fillText(tierText, W - 76 - tierW / 2, 107);
  ctx.textAlign = "left";

  // Volunteer name & circle
  ctx.fillStyle = "#F4F1EA";
  ctx.font = "600 46px Georgia, serif";
  ctx.fillText(profile.name || "Indore Volunteer", 76, 224);

  ctx.fillStyle = "#9B968D";
  ctx.font = "500 20px Inter, system-ui, sans-serif";
  ctx.fillText(`${profile.circle || "Independent"}  ·  Indore Winter 2026`, 76, 260);

  // Divider
  ctx.strokeStyle = "rgba(244, 241, 234, 0.09)";
  ctx.beginPath();
  ctx.moveTo(76, 294);
  ctx.lineTo(W - 76, 294);
  ctx.stroke();

  // 4 Metric Boxes
  const metrics = [
    { label: "SEVA SCORE", value: `${profile.sevaScore ?? 0} pts`, color: "#F5BC82" },
    { label: "RELIABILITY", value: `${profile.reliabilityPct ?? 100}%`, color: "#5CD493" },
    { label: "ITEMS DELIVERED", value: `${profile.itemsDelivered ?? 0}`, color: "#F4F1EA" },
    { label: "PEER CONFIRMS", value: `${profile.confirmations ?? 0}`, color: "#F4F1EA" },
  ];

  const boxW = 242;
  const gap = 26;
  metrics.forEach((m, i) => {
    const bx = 76 + i * (boxW + gap);
    const by = 324;
    roundRect(ctx, bx, by, boxW, 118, 18);
    ctx.fillStyle = "#141821";
    ctx.fill();
    ctx.strokeStyle = "rgba(244, 241, 234, 0.08)";
    ctx.stroke();

    ctx.fillStyle = "#847F76";
    ctx.font = "600 12px Inter, system-ui, sans-serif";
    ctx.fillText(m.label, bx + 22, by + 36);

    ctx.fillStyle = m.color;
    ctx.font = "700 36px monospace";
    ctx.fillText(m.value, bx + 22, by + 88);
  });

  // Earned Badges row
  const earnedBadges = (profile.badges || []).filter((b) => b.earned);
  ctx.fillStyle = "#847F76";
  ctx.font = "600 12px Inter, system-ui, sans-serif";
  ctx.fillText(`EARNED FIELD BADGES (${earnedBadges.length}/${(profile.badges || []).length})`, 76, 488);

  let pillX = 76;
  const pillY = 506;
  earnedBadges.slice(0, 5).forEach((b) => {
    ctx.font = "600 14px Inter, system-ui, sans-serif";
    const pw = ctx.measureText(b.label).width + 34;
    if (pillX + pw > W - 76) return;
    roundRect(ctx, pillX, pillY, pw, 36, 18);
    ctx.fillStyle = "rgba(232, 145, 67, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(232, 145, 67, 0.45)";
    ctx.stroke();
    ctx.fillStyle = "#F5BC82";
    ctx.fillText(`★ ${b.label}`, pillX + 14, pillY + 23);
    pillX += pw + 12;
  });

  // Footer
  ctx.fillStyle = "#6B675F";
  ctx.font = "500 13px Inter, system-ui, sans-serif";
  const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  ctx.fillText(
    `Dignity Pledge Verified · Zero photos or beneficiary names stored · Issued ${dateStr}`,
    76,
    H - 64
  );

  // Trigger download
  const safeName = String(profile.name || "volunteer")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const link = document.createElement("a");
  link.download = `awaaz-se-zaroorat-impact-${safeName || "card"}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
