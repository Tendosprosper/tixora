import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

export {
  doc, collection, onSnapshot, setDoc, updateDoc, deleteDoc, serverTimestamp, writeBatch, query, where, getDoc, getDocs
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const configured = !!firebaseConfig.apiKey && !/^PASTE/.test(firebaseConfig.apiKey) && !/^PASTE/.test(firebaseConfig.projectId);
export const app = configured ? initializeApp(firebaseConfig) : null;
// Keep a copy of the data on the device, so repeat visits show the last data straight away and update in the background.
function openDb() {
  if (!app) return null;
  // Only the admin and staff pages keep a copy on the device. The public landing page does not, so a phone that blocks local storage cannot stall it.
  // Long polling is chosen automatically when the phone or network blocks the normal connection.
  const keep = /(admin|staff)(\.html)?\/?$/.test(location.pathname);
  let slow = false; try { slow = localStorage.getItem("tx_slow") === "1"; } catch (e) {}
  // The admin can choose the slower, steadier connection from the health check when the normal one keeps stalling.
  const auto = slow ? { experimentalForceLongPolling: true } : { experimentalAutoDetectLongPolling: true };
  try { return initializeFirestore(app, keep ? { ...auto, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) } : auto); }
  catch (e) { return getFirestore(app); }
}
export const db = openDb();

export const DEFAULTS = { open: false, email: "", title: "Annual Conference", date: "", location: "", quote: "", contact: "", bg: "", design: "spot", c1: "#0E3B43", c2: "#FF7A45", staffOpen: false, supportNumber: "+256702640109", staffFee: "UGX 40,000", evId: "main", cats: [], capacity: 0, pricingNote: "" };

/* ---------- small helpers ---------- */
export const $ = (s, r) => (r || document).querySelector(s);
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, "");
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) { if (kid == null || kid === false) continue; el.append(kid.nodeType ? kid : document.createTextNode(String(kid))); }
  return el;
}
export const fmtDate = (d) => { d = new Date(d); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
export const fmtDay = (s) => { if (!s) return ""; const p = s.split("-"); const d = new Date(+p[0], +p[1] - 1, +p[2]); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }); };
export const fmtTime = (d) => { d = new Date(d); return isNaN(d) ? "" : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); };
export const initials = (n) => { const p = String(n).trim().split(/\s+/); return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };
let toastT;
export function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 4200); }

const dsg = (v, d) => (DESIGNS.some((q) => q.id === v) ? v : d);
const hx = (v, d) => (/^#[0-9a-fA-F]{6}$/.test(String(v || "")) ? String(v) : d);
export function cleanSettings(d) {
  d = d || {};
  return {
    open: d.open === true, title: String(d.title || DEFAULTS.title), date: String(d.date || ""), location: String(d.location || ""),
    quote: String(d.quote || ""), contact: String(d.contact || ""), email: String(d.email || "").trim().slice(0, 60), bg: String(d.bg || ""), design: dsg(d.design, DEFAULTS.design), c1: hx(d.c1, DEFAULTS.c1), c2: hx(d.c2, DEFAULTS.c2),
    staffOpen: d.staffOpen === true, supportNumber: String(d.supportNumber || DEFAULTS.supportNumber), staffFee: String(d.staffFee || DEFAULTS.staffFee),
    evId: String(d.evId || "main"), cats: Array.isArray(d.cats) ? d.cats.map((c) => String(c).trim().slice(0, 20)).filter(Boolean).slice(0, 8) : [], capacity: Math.max(0, Math.floor(Number(d.capacity) || 0)), pricingNote: String(d.pricingNote || "").slice(0, 120)
  };
}

/* ---------- personal numbers ---------- */
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I, O, 0, 1
export function newCode() {
  for (;;) {
    const a = new Uint32Array(5); crypto.getRandomValues(a);
    const c = Array.from(a, (n) => ALPHA[n % ALPHA.length]).join("");
    if (/[A-Z]/.test(c) && /[0-9]/.test(c)) return c;
  }
}
/* ---------- per-staff profile ---------- */
const str = (v, n) => String(v == null ? "" : v).slice(0, n || 200);
export function cleanProfile(d) {
  d = d || {};
  const num = (v) => { v = Number(v); return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0; };
  return { email: str(d.email, 120), active: d.active !== false, name: str(d.name, 60), phone: str(d.phone, 24), title: str(d.title, 80), date: str(d.date, 10), location: str(d.location, 120), quote: str(d.quote, 200), max: num(d.max), made: num(d.made), supportNumber: str(d.supportNumber, 24), fee: str(d.fee, 30),
    until: str(d.until, 10), design: dsg(d.design, ""), c1: hx(d.c1, ""), c2: hx(d.c2, ""), seen: str(d.seen, 30), bg: String(d.bg || "").slice(0, 400000), cbg: String(d.cbg || "").length <= 400000 ? String(d.cbg || "") : "", lay: str(d.lay, 1500), seeAll: d.seeAll === true, untilMs: d.untilTs && d.untilTs.toDate ? d.untilTs.toDate().getTime() : 0 };
}
/** true when the admin switch is on and the access-until date has not passed */
export const isOn = (p) => !!p && p.active && !(p.untilMs && Date.now() >= p.untilMs);
export const expired = (p) => !!p && p.active && !!p.untilMs && Date.now() >= p.untilMs;
export const effCfg = (cfg, p) => p ? { ...cfg, title: p.title || cfg.title, date: p.date || cfg.date, location: p.location || cfg.location, quote: p.quote || cfg.quote, contact: p.phone || cfg.contact, bg: p.bg || cfg.bg, design: p.design || cfg.design, c1: p.c1 || cfg.c1, c2: p.c2 || cfg.c2, cbg: p.cbg || cfg.cbg || "", lay: p.lay || cfg.lay || "" } : cfg;
export const supportFor = (cfg, p) => ({ number: (p && p.supportNumber) || cfg.supportNumber, fee: (p && p.fee) || cfg.staffFee });

export const plain = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

/* ---------- ticket image ---------- */
const W = 1600, H = 720, STUB = 440;
/** Changes with every release. The admin Health check compares it with the file on the server to spot a stale cached copy. */
export const BUILD = "2026-12-27-a";
/** The contact email is a setting (settings/event.email) that the admin types in once. It is printed small at the bottom of every ticket. */
const BASE = new URL(".", import.meta.url).href;
/** The Tixora logo is stored inside this file, so it shows even if the brand folder is missing. */
export const TIXORA_MARK = "data:image/png;base64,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";
export const TENDO_SVG = (c) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -8 120 214" fill="' + c + '"><path d="M60 21C57 10 33 15 35 7 37 1 52 0 78 -1" fill="none" stroke="' + c + '" stroke-width="4.5" stroke-linecap="round"/><path d="M8 64C20 33 42 22 60 22s40 11 52 42c-9-9-17-9-26-1-8-8-18-8-26 0-8-8-18-8-26 0-9-8-17-8-26 1z"/><rect x="54" y="62" width="12" height="26" rx="1.5"/><path d="M24 96h72v8H37v6h44v8H37v6h59v8H24z"/><path d="M24 134h13v32H24zM83 134h13v32H83zM24 134h14l58 32H82z"/><path fill-rule="evenodd" d="M24 172h15c9 0 15 7 15 16s-6 16-15 16H24zM36 181v14h3c3 0 5-3 5-7s-2-7-5-7z"/><path fill-rule="evenodd" d="M79 172a16 16 0 1 0 .01 0zM79 181a7 7 0 1 1-.01 0z"/></svg>';
const imgCache = {};
const brandImg = (key, src) => imgCache[key] || (imgCache[key] = new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
const tixoraImg = () => brandImg("tixora", TIXORA_MARK);
const tendoImg = (c) => brandImg("tendo" + c, "data:image/svg+xml;charset=utf-8," + encodeURIComponent(TENDO_SVG(c)));
function seedRng(str) { let s = 2166136261; for (let i = 0; i < str.length; i++) s = Math.imul(s ^ str.charCodeAt(i), 16777619); return () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function ticketPath(x) { const r = 40, n = 26, sx = W - STUB; x.beginPath(); x.moveTo(r, 0); x.lineTo(sx - n, 0); x.arc(sx, 0, n, Math.PI, 0, true); x.lineTo(W - r, 0); x.arcTo(W, 0, W, r, r); x.lineTo(W, H - r); x.arcTo(W, H, W - r, H, r); x.lineTo(sx + n, H); x.arc(sx, H, n, 0, Math.PI, true); x.lineTo(r, H); x.arcTo(0, H, 0, H - r, r); x.lineTo(0, r); x.arcTo(0, 0, r, 0, r); x.closePath(); }
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
function fit(x, text, weight, fam, start, min, maxW) { let s = start; do { x.font = weight + " " + s + "px " + fam; if (x.measureText(text).width <= maxW) break; s -= 2; } while (s > min); return s; }
function wrap(x, text, maxW, maxLines) {
  const words = String(text).split(/\s+/); let lines = [], cur = "";
  words.forEach((w) => { const test = cur ? cur + " " + w : w; if (x.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; });
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines = lines.slice(0, maxLines); let l = lines[maxLines - 1]; while (l.length > 1 && x.measureText(l + "…").width > maxW) l = l.slice(0, -1); lines[maxLines - 1] = l + "…"; }
  return lines;
}
const spaced = (x, px) => { try { x.letterSpacing = px + "px"; } catch (e) {} };
async function ensureFonts() { try { await Promise.all([document.fonts.load('800 60px "Bricolage Grotesque"'), document.fonts.load('700 30px "Bricolage Grotesque"'), document.fonts.load('500 26px "DM Sans"'), document.fonts.load('700 22px "DM Sans"')]); } catch (e) {} }
/* ---------- ticket designs ---------- */
export const DESIGNS = [
  { id: "spot", name: "Spotlight", group: "Events" },
  { id: "classic", name: "Classic", group: "Events" },
  { id: "banner", name: "Banner", group: "Events" },
  { id: "paper", name: "Paper", group: "Events" },
  { id: "bold", name: "Bold", group: "Events" },
  { id: "neon", name: "Neon night", group: "Parties" },
  { id: "glass", name: "Photo party", group: "Parties" },
  { id: "confetti", name: "Confetti", group: "Parties" },
  { id: "disco", name: "Disco ball", group: "Parties" },
  { id: "polaroid", name: "Polaroid", group: "Parties" },
  { id: "festival", name: "Festival", group: "Events", suggest: ["#14110F", "#E8D8B8"] },
  { id: "sport", name: "Sport", group: "Events", suggest: ["#C8102E", "#FFFFFF"] },
  { id: "custom", name: "Custom (Canva)", group: "Your own" }
];
const HEX = /^#[0-9a-fA-F]{6}$/;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgba = (hex, a) => "rgba(" + rgb(hex).join(",") + "," + a + ")";
const mix = (hex, to, k) => { const a = rgb(hex), b = rgb(to); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const lum = (hex) => { const c = rgb(hex); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; };
const inkOn = (hex) => (lum(hex) > 0.6 ? "#10161A" : "#FFFFFF");
const rrect = (x, rx, ry, rw, rh, r) => { x.beginPath(); if (x.roundRect) x.roundRect(rx, ry, rw, rh, r); else x.rect(rx, ry, rw, rh); };
function cover(x, img, rx, ry, rw, rh) {
  const s = Math.max(rw / img.width, rh / img.height), w = img.width * s, hh = img.height * s;
  x.save(); x.beginPath(); x.rect(rx, ry, rw, rh); x.clip(); x.drawImage(img, rx + (rw - w) / 2, ry + (rh - hh) / 2, w, hh); x.restore();
}
/** The picture, or a generated pattern in the ticket's colours when there is no picture. */
function art(x, E, rx, ry, rw, rh) {
  if (E.img) { cover(x, E.img, rx, ry, rw, rh); return; }
  const rnd = seedRng(E.t.code), c1 = E.c1, c2 = E.c2;
  x.save(); x.beginPath(); x.rect(rx, ry, rw, rh); x.clip();
  const g = x.createLinearGradient(rx, ry, rx + rw, ry + rh); g.addColorStop(0, mix(c1, "#000000", .4)); g.addColorStop(.55, c1); g.addColorStop(1, mix(c1, c2, .3)); x.fillStyle = g; x.fillRect(rx, ry, rw, rh);
  const ox = rx + rw * (.55 + rnd() * .35), oy = ry - 60 - rnd() * 60, n = 22 + Math.floor(rnd() * 10), a0 = rnd() * Math.PI;
  for (let i = 0; i < n; i++) { const a = a0 + i * (Math.PI * 2 / n), b = a + (Math.PI * 2 / n) / 2; x.beginPath(); x.moveTo(ox, oy); x.lineTo(ox + Math.cos(a) * 2400, oy + Math.sin(a) * 2400); x.lineTo(ox + Math.cos(b) * 2400, oy + Math.sin(b) * 2400); x.closePath(); x.fillStyle = "rgba(255,255,255," + (.025 + rnd() * .05) + ")"; x.fill(); }
  const gl = x.createRadialGradient(ox, oy + 120, 10, ox, oy + 120, 720); gl.addColorStop(0, rgba(c2, .45)); gl.addColorStop(1, rgba(c2, 0)); x.fillStyle = gl; x.fillRect(rx, ry, rw, rh);
  for (let k = 0; k < 40; k++) { const cx = rx + rnd() * rw, cy = ry + rnd() * rh, r = 10 + rnd() * 70, col = [c2, "#FFFFFF", mix(c2, "#FFFFFF", .4)][Math.floor(rnd() * 3)], al = .05 + rnd() * .15;
    const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, rgba(col, al)); rg.addColorStop(1, rgba(col, 0)); x.fillStyle = rg; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
  x.restore();
}
const plate = (x, E, px, py, w, hh) => { x.fillStyle = "#FFFFFF"; rrect(x, px - 7, py - 7, w + 14, hh + 14, 14); x.fill(); if (E.mark) x.drawImage(E.mark, px, py, w, hh); };
function brand(x, E, px, py, ink) { plate(x, E, px, py, 72, 48); x.textAlign = "left"; x.fillStyle = ink; x.font = "800 32px " + E.D; spaced(x, 2); x.fillText("TIXORA", px + 98, py + 36); spaced(x, 0); }
/** 0 = regular, 1 = VIP, 2 = VVIP */
export const vipLevel = (cat) => { const t = String(cat || "").toUpperCase().replace(/[^A-Z]/g, ""); return t === "VVIP" ? 2 : t === "VIP" ? 1 : 0; };
/** Small bold tag for lists and the gate screen. */
export function catTag(cat, big) { return h("b", { class: "vtag v" + vipLevel(cat) + (big ? " big" : ""), text: String(cat) }); }
function vipSize(x, E, size) { x.save(); x.font = "800 " + size + "px " + E.D; spaced(x, size * .08); const w = x.measureText(vipLevel(E.t.cat) === 2 ? "VVIP" : "VIP").width + size * 1.15 + (vipLevel(E.t.cat) === 2 ? size * 1.5 : 0); x.restore(); return w; }
/** Bold gold VIP or dark and gold VVIP badge. cy is the vertical middle. Draws nothing for a regular guest. */
function vipPill(x, E, px, cy, size, align) {
  const lv = vipLevel(E.t.cat); if (!lv) return 0;
  const pw = vipSize(x, E, size), ph = size * 1.5, left = align === "c" ? px - pw / 2 : align === "r" ? px - pw : px, top = cy - ph / 2, txt = lv === 2 ? "VVIP" : "VIP";
  x.save(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = size * .3; x.shadowOffsetY = size * .08;
  if (lv === 1) { const g = x.createLinearGradient(left, top, left, top + ph); g.addColorStop(0, "#FFE28A"); g.addColorStop(1, "#F0A800"); x.fillStyle = g; rrect(x, left, top, pw, ph, ph / 2); x.fill(); }
  else { x.fillStyle = "#14110F"; rrect(x, left, top, pw, ph, ph / 2); x.fill(); }
  x.shadowColor = "transparent"; x.shadowBlur = 0; x.shadowOffsetY = 0;
  if (lv === 2) { const g = x.createLinearGradient(left, top, left, top + ph); g.addColorStop(0, "#FFE28A"); g.addColorStop(1, "#F0A800"); x.strokeStyle = g; x.lineWidth = Math.max(3, size * .09); rrect(x, left + 1.5, top + 1.5, pw - 3, ph - 3, ph / 2); x.stroke(); }
  x.textAlign = "center"; x.textBaseline = "alphabetic"; x.font = "800 " + size + "px " + E.D; spaced(x, size * .08);
  const tx = left + pw / 2 + size * .04;
  if (lv === 2) { x.fillStyle = "#FFD76A"; x.fillText(txt, tx, cy + size * .36); sparkle(x, left + size * .72, cy, size * .3, "#FFD76A"); sparkle(x, left + pw - size * .72, cy, size * .3, "#FFD76A"); }
  else { x.fillStyle = "#1B1405"; x.fillText(txt, tx, cy + size * .36); }
  x.restore(); return pw;
}
function holder(x, E, L, y, maxW, labelCol, nameCol, nameMax, plate) {
  const lv = vipLevel(E.t.cat), other = E.t.cat && !lv ? "  ·  " + String(E.t.cat).toUpperCase() : "";
  x.textAlign = "left"; x.fillStyle = labelCol; x.font = "700 20px " + E.B; spaced(x, 5); x.fillText("ISSUED TO" + other, L, y); spaced(x, 0);
  const probe = fit(x, E.t.name, 700, E.D, nameMax || 64, 32, maxW), ps = Math.max(26, Math.round(probe * .5)), pillW = lv ? vipSize(x, E, ps) + 24 : 0;
  const ns = fit(x, E.t.name, 700, E.D, nameMax || 64, 32, maxW - pillW); x.font = "700 " + ns + "px " + E.D; const nw = x.measureText(E.t.name).width;
  if (plate) { x.save(); x.fillStyle = plate; const top = y + 4, bot = y + ns + 28, sk = 18, rx = L + nw + pillW + 30; x.beginPath(); x.moveTo(L - 24 + sk, top); x.lineTo(rx + sk, top); x.lineTo(rx, bot); x.lineTo(L - 24, bot); x.closePath(); x.fill(); x.restore(); }
  x.fillStyle = nameCol; x.font = "700 " + ns + "px " + E.D; x.fillText(E.t.name, L, y + ns + 10);
  if (lv) vipPill(x, E, L + nw + 24, y + ns + 10 - ns * .35, ps, "l");
  return y + ns + 10;
}
function facts(x, E, L, y0, w, labelCol, valCol, two) {
  const cols = []; if (E.cfg.contact) cols.push(["HOST NUMBER", E.cfg.contact]); if (E.cfg.date) cols.push(["EVENT DATE", fmtDay(E.cfg.date)]); cols.push(["DATE ISSUED", fmtDate(E.issued)]);
  const per = two ? 2 : cols.length, cw = w / per; x.textAlign = "left";
  const vs = Math.min(...cols.map((c) => fit(x, c[1], 600, E.B, two ? 27 : 30, 18, cw - 26)));
  cols.forEach((c, i) => { const cx = L + (i % per) * cw, y = y0 + Math.floor(i / per) * 84; x.fillStyle = labelCol; x.font = "700 18px " + E.B; spaced(x, 4); x.fillText(c[0], cx, y); spaced(x, 0);
    x.fillStyle = valCol; x.font = "600 " + vs + "px " + E.B; x.fillText(wrap(x, c[1], cw - 26, 1)[0], cx, y + 40); });
}
function foot(x, E, L, y, ink, tendo, maxX) {
  x.textAlign = "left"; if (tendo) x.drawImage(tendo, L, y - 33, 19, 34);
  const tx = L + (tendo ? 30 : 0), txt = "Powered by Tendo's Tech  ·  © " + E.year + " Tendoprosper Tech" + (E.cfg.email ? "  ·  " + E.cfg.email : ""), fs = fit(x, txt, 500, E.B, 18, 11, (maxX || E.sx - 44) - tx);
  x.fillStyle = ink; x.globalAlpha = .78; x.font = "500 " + fs + "px " + E.B; x.fillText(txt, tx, y - 6); x.globalAlpha = 1;
}
function stub(x, E, bg, ink, boxStroke) {
  const { H, sx, STUB } = E, mx = sx + STUB / 2;
  x.fillStyle = bg; x.fillRect(sx, 0, STUB, H);
  x.save(); x.strokeStyle = rgba(boxStroke, .4); x.lineWidth = 3; x.setLineDash([12, 12]); x.beginPath(); x.moveTo(sx, 34); x.lineTo(sx, H - 34); x.stroke(); x.restore();
  x.textAlign = "center"; x.fillStyle = ink; x.globalAlpha = .75; x.font = "700 20px " + E.B; spaced(x, 5); x.fillText("PERSONAL CODE", mx, 150); spaced(x, 0); x.globalAlpha = 1;
  x.fillStyle = "#FFFFFF"; x.strokeStyle = boxStroke; x.lineWidth = 6; rrect(x, mx - 175, 190, 350, 230, 26); x.fill(); x.stroke();
  x.fillStyle = lum(boxStroke) > .72 ? "#10161A" : mix(boxStroke, "#000000", .25); spaced(x, 8); const cs = fit(x, E.t.code, 800, E.M, 128, 60, 300); x.font = "800 " + cs + "px " + E.M; x.fillText(E.t.code, mx + 4, 190 + 115 + cs * .33); spaced(x, 0);
  vipPill(x, E, mx, 500, 54, "c");
  plate(x, E, mx - 36, H - 132, 72, 48); x.fillStyle = ink; x.font = "800 22px " + E.D; spaced(x, 3); x.fillText("TIXORA", mx, H - 40); spaced(x, 0); x.textAlign = "left";
}
const DRAW = {
  /* photo with a colour wash, a side strip and a title band, like a club flyer */
  spot(x, E) {
    const { H, sx, L, c1, c2, D, B } = E, maxW = sx - L - 70;
    art(x, E, 0, 0, sx, H);
    const g = x.createLinearGradient(0, 0, sx, 0); g.addColorStop(0, rgba(c1, .95)); g.addColorStop(.6, rgba(c1, .62)); g.addColorStop(1, rgba(c1, .3)); x.fillStyle = g; x.fillRect(0, 0, sx, H);
    const sh = x.createLinearGradient(0, H - 260, 0, H); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.5)"); x.fillStyle = sh; x.fillRect(0, H - 260, sx, 260);
    x.fillStyle = c2; x.fillRect(0, 0, 70, H);
    x.save(); x.translate(46, H / 2); x.rotate(-Math.PI / 2); x.textAlign = "center"; x.fillStyle = inkOn(c2); x.font = "700 22px " + B; spaced(x, 8); x.fillText("ADMIT ONE   ·   EVENT TICKET", 0, 0); spaced(x, 0); x.restore();
    brand(x, E, L + 10, 46, "#FFFFFF");
    holder(x, E, L + 10, 176, maxW - 10, rgba("#FFFFFF", .8), "#FFFFFF", 62);
    x.fillStyle = c2; x.fillRect(70, 296, sx - 70, 124); x.fillStyle = mix(c2, "#000000", .35); x.fillRect(70, 420, sx - 70, 8);
    x.textAlign = "left"; x.fillStyle = inkOn(c2); const ts = fit(x, E.cfg.title || "Event", 800, D, 74, 36, maxW - 10); x.font = "800 " + ts + "px " + D; x.fillText(wrap(x, E.cfg.title || "Event", maxW - 10, 1)[0], L + 10, 296 + 62 + ts * .34);
    facts(x, E, L + 10, 494, maxW - 10, rgba("#FFFFFF", .72), "#FFFFFF");
    foot(x, E, L + 10, H - 36, "#FFFFFF", E.tw);
    stub(x, E, mix(c1, "#FFFFFF", .93), c1, c1);
  },
  /* dark photo or pattern, large title on top */
  classic(x, E) {
    const { H, sx, L, c1, c2, D, B } = E, maxW = sx - L - 70;
    art(x, E, 0, 0, sx, H);
    const g = x.createLinearGradient(0, 0, sx, 0); g.addColorStop(0, rgba(mix(c1, "#000000", .55), .9)); g.addColorStop(1, rgba(mix(c1, "#000000", .35), .55)); x.fillStyle = g; x.fillRect(0, 0, sx, H);
    brand(x, E, L, 46, "#FFFFFF");
    const pill = "ADMIT ONE"; x.font = "700 22px " + B; spaced(x, 4); const pw = x.measureText(pill).width + 44;
    x.fillStyle = c2; rrect(x, sx - 70 - pw, 52, pw, 48, 24); x.fill(); x.fillStyle = inkOn(c2); x.textAlign = "left"; x.fillText(pill, sx - 70 - pw + 24, 84); spaced(x, 0);
    x.fillStyle = "#FFFFFF"; const ts = fit(x, E.cfg.title || "Event", 800, D, 82, 46, maxW); x.font = "800 " + ts + "px " + D;
    const tl = wrap(x, E.cfg.title || "Event", maxW, 2); tl.forEach((l, i) => x.fillText(l, L, 196 + i * (ts + 8)));
    holder(x, E, L, 196 + (tl.length - 1) * (ts + 8) + 66, maxW, c2, "#FFFFFF", 60);
    facts(x, E, L, H - 150, maxW, c2, "#FFFFFF");
    foot(x, E, L, H - 36, "#FFFFFF", E.tw);
    stub(x, E, mix(c1, "#FFFFFF", .93), c1, c1);
  },
  /* picture on top, solid colour panel below */
  banner(x, E) {
    const { H, sx, L, c1, c2, D, B } = E, maxW = sx - L - 70, split = 318;
    art(x, E, 0, 0, sx, split + 10);
    const g = x.createLinearGradient(0, 0, 0, split); g.addColorStop(0, "rgba(0,0,0,.18)"); g.addColorStop(.45, "rgba(0,0,0,.1)"); g.addColorStop(1, rgba(mix(c1, "#000000", .35), .92)); x.fillStyle = g; x.fillRect(0, 0, sx, split + 10);
    x.fillStyle = c1; x.fillRect(0, split, sx, H - split); x.fillStyle = c2; x.fillRect(0, split - 8, sx, 14);
    brand(x, E, L, 40, "#FFFFFF");
    const pill = "ADMIT ONE"; x.font = "700 22px " + B; spaced(x, 4); const pw = x.measureText(pill).width + 44;
    x.fillStyle = c2; rrect(x, sx - 70 - pw, 46, pw, 48, 24); x.fill(); x.fillStyle = inkOn(c2); x.textAlign = "left"; x.fillText(pill, sx - 70 - pw + 24, 78); spaced(x, 0);
    x.fillStyle = "#FFFFFF"; const ts = fit(x, E.cfg.title || "Event", 800, D, 84, 44, maxW); x.font = "800 " + ts + "px " + D; x.fillText(wrap(x, E.cfg.title || "Event", maxW, 1)[0], L, split - 40);
    const inkc = inkOn(c1); holder(x, E, L, split + 62, maxW, c2, inkc, 58);
    facts(x, E, L, split + 218, maxW, c2, inkc);
    foot(x, E, L, H - 36, inkc, inkc === "#FFFFFF" ? E.tw : E.td);
    stub(x, E, mix(c1, "#FFFFFF", .93), c1, c1);
  },
  /* light paper ticket with the picture in a frame */
  paper(x, E) {
    const { H, sx, L, c1, c2, D, B } = E, pw = 340, px = sx - pw - 60, maxW = px - L - 50;
    x.fillStyle = mix(c1, "#FFFFFF", .95); x.fillRect(0, 0, sx, H);
    x.save(); x.fillStyle = c2; x.beginPath(); x.moveTo(0, 0); x.lineTo(210, 0); x.lineTo(0, 210); x.closePath(); x.fill(); x.fillStyle = c1; x.beginPath(); x.moveTo(0, 0); x.lineTo(120, 0); x.lineTo(0, 120); x.closePath(); x.fill(); x.restore();
    x.save(); rrect(x, px, 64, pw, H - 128, 30); x.clip(); art(x, E, px, 64, pw, H - 128); x.restore();
    x.strokeStyle = c2; x.lineWidth = 8; rrect(x, px, 64, pw, H - 128, 30); x.stroke();
    brand(x, E, L + 90, 40, c1);
    x.fillStyle = c1; const ts = fit(x, E.cfg.title || "Event", 800, D, 70, 36, maxW); x.font = "800 " + ts + "px " + D; x.textAlign = "left";
    const tl = wrap(x, E.cfg.title || "Event", maxW, 2); tl.forEach((l, i) => x.fillText(l, L + 10, 188 + i * (ts + 6)));
    const hy = 188 + (tl.length - 1) * (ts + 6) + 66; const ink = "#10161A";
    holder(x, E, L + 10, hy, maxW, mix(c2, "#000000", .15), ink, 54);
    facts(x, E, L + 10, H - 232, maxW, mix(c2, "#000000", .15), ink, true);
    foot(x, E, L + 10, H - 36, ink, E.td);
    stub(x, E, mix(c1, "#FFFFFF", .88), c1, c1);
  },
  /* solid colour, big round photo */
  bold(x, E) {
    const { H, sx, L, c1, c2, D } = E, cr = 190, cx = sx - cr - 70, cy = 316, maxW = cx - cr - L - 50;
    const g = x.createLinearGradient(0, 0, sx, H); g.addColorStop(0, c1); g.addColorStop(1, mix(c1, "#000000", .35)); x.fillStyle = g; x.fillRect(0, 0, sx, H);
    x.fillStyle = rgba(c2, .16); x.beginPath(); x.arc(cx, cy, cr + 46, 0, Math.PI * 2); x.fill();
    x.save(); x.beginPath(); x.arc(cx, cy, cr, 0, Math.PI * 2); x.clip(); art(x, E, cx - cr, cy - cr, cr * 2, cr * 2); x.restore();
    x.strokeStyle = c2; x.lineWidth = 14; x.beginPath(); x.arc(cx, cy, cr, 0, Math.PI * 2); x.stroke();
    brand(x, E, L, 46, "#FFFFFF");
    x.fillStyle = "#FFFFFF"; x.textAlign = "left"; const ts = fit(x, E.cfg.title || "Event", 800, D, 78, 40, maxW); x.font = "800 " + ts + "px " + D;
    const tl = wrap(x, E.cfg.title || "Event", maxW, 3); tl.forEach((l, i) => x.fillText(l, L, 178 + i * (ts + 6)));
    holder(x, E, L, 178 + (tl.length - 1) * (ts + 6) + 60, maxW, c2, "#FFFFFF", 54);
    facts(x, E, L, H - 232, maxW + 40, c2, "#FFFFFF", true);
    foot(x, E, L, H - 36, "#FFFFFF", E.tw);
    stub(x, E, c2, inkOn(c2), c1);
  }
};
function stubGlass(x, E, tint, ink, stroke) {
  const { H, sx, STUB } = E, mx = sx + STUB / 2;
  x.fillStyle = tint; x.fillRect(sx, 0, STUB, H);
  x.save(); x.strokeStyle = rgba(stroke, .6); x.lineWidth = 3; x.setLineDash([12, 12]); x.beginPath(); x.moveTo(sx, 34); x.lineTo(sx, H - 34); x.stroke(); x.restore();
  x.textAlign = "center"; x.fillStyle = ink; x.globalAlpha = .8; x.font = "700 20px " + E.B; spaced(x, 5); x.fillText("PERSONAL CODE", mx, 150); spaced(x, 0); x.globalAlpha = 1;
  x.save(); x.fillStyle = "rgba(0,0,0,.4)"; x.strokeStyle = stroke; x.lineWidth = 6; x.shadowColor = stroke; x.shadowBlur = 20; rrect(x, mx - 175, 190, 350, 230, 26); x.fill(); x.stroke(); x.restore();
  x.save(); x.fillStyle = "#FFFFFF"; x.shadowColor = stroke; x.shadowBlur = 16; spaced(x, 8); const cs = fit(x, E.t.code, 800, E.M, 128, 60, 300); x.font = "800 " + cs + "px " + E.M; x.fillText(E.t.code, mx + 4, 190 + 115 + cs * .33); spaced(x, 0); x.restore();
  vipPill(x, E, mx, 500, 54, "c");
  plate(x, E, mx - 36, H - 132, 72, 48); x.fillStyle = ink; x.font = "800 22px " + E.D; spaced(x, 3); x.fillText("TIXORA", mx, H - 40); spaced(x, 0); x.textAlign = "left";
}
function pill(x, E, rightX, py, fill) {
  const txt = "ADMIT ONE"; x.font = "700 22px " + E.B; spaced(x, 4); const pw = x.measureText(txt).width + 44;
  x.fillStyle = fill; rrect(x, rightX - pw, py, pw, 48, 24); x.fill(); x.fillStyle = inkOn(fill); x.textAlign = "left"; x.fillText(txt, rightX - pw + 24, py + 32); spaced(x, 0);
}
function sparkle(x, cx, cy, r, col) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .22 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
Object.assign(DRAW, {
  /* the picture fills the whole ticket, with glowing neon type */
  neon(x, E) {
    const { W, H, sx, L, c1, c2, D } = E, maxW = sx - L - 70;
    art(x, E, 0, 0, W, H);
    x.fillStyle = rgba(mix(c1, "#000000", .75), E.img ? .6 : .3); x.fillRect(0, 0, W, H);
    const v = x.createLinearGradient(0, 0, 0, H); v.addColorStop(0, "rgba(0,0,0,.5)"); v.addColorStop(.45, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.65)"); x.fillStyle = v; x.fillRect(0, 0, W, H);
    brand(x, E, L, 50, "#FFFFFF");
    x.textAlign = "left"; x.fillStyle = "#FFFFFF"; const ts = fit(x, E.cfg.title || "Party", 800, D, 86, 44, maxW); x.font = "800 " + ts + "px " + D;
    const tl = wrap(x, E.cfg.title || "Party", maxW, 2);
    tl.forEach((l, i) => { const yy = 212 + i * (ts + 8); x.save(); x.shadowColor = c2; x.shadowBlur = 32; x.fillText(l, L, yy); x.fillText(l, L, yy); x.restore(); });
    holder(x, E, L, 212 + (tl.length - 1) * (ts + 8) + 62, maxW, c2, "#FFFFFF", 56);
    facts(x, E, L, H - 150, maxW, c2, "#FFFFFF");
    foot(x, E, L, H - 40, "#FFFFFF", E.tw);
    x.save(); x.strokeStyle = c2; x.lineWidth = 5; x.shadowColor = c2; x.shadowBlur = 18; rrect(x, 22, 22, sx - 44, H - 44, 28); x.stroke(); x.restore();
    stubGlass(x, E, "rgba(0,0,0,.6)", "#FFFFFF", c2);
  },
  /* full photo with a light panel for the details */
  glass(x, E) {
    const { H, sx, L, c1, c2, D } = E, maxW = sx - L - 70, top = H - 334;
    art(x, E, 0, 0, sx, H);
    const v = x.createLinearGradient(0, 0, 0, 300); v.addColorStop(0, "rgba(0,0,0,.6)"); v.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = v; x.fillRect(0, 0, sx, 300);
    brand(x, E, L, 46, "#FFFFFF"); pill(x, E, sx - 60, 52, c2);
    x.textAlign = "left"; x.fillStyle = "#FFFFFF"; const ts = fit(x, E.cfg.title || "Party", 800, D, 86, 44, maxW); x.font = "800 " + ts + "px " + D;
    const tl = wrap(x, E.cfg.title || "Party", maxW, 2);
    tl.forEach((l, i) => { x.save(); x.shadowColor = "rgba(0,0,0,.65)"; x.shadowBlur = 16; x.fillText(l, L, 200 + i * (ts + 8)); x.restore(); });
    x.save(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = 24; x.fillStyle = "rgba(255,255,255,.93)"; rrect(x, 40, top, sx - 80, 300, 30); x.fill(); x.restore();
    x.fillStyle = c2; rrect(x, 40, top, 14, 300, 7); x.fill();
    holder(x, E, L + 6, top + 60, maxW - 6, mix(c2, "#000000", .2), "#10161A", 52);
    facts(x, E, L + 6, top + 180, maxW - 6, mix(c2, "#000000", .2), "#10161A");
    foot(x, E, L + 6, H - 62, "#10161A", E.td);
    stub(x, E, c1, inkOn(c1), c2);
  },
  /* light and bright, confetti and a round picture */
  confetti(x, E) {
    const { H, sx, L, c1, c2, D } = E, cr = 168, cx = sx - cr - 78, cy = 330, textR = cx - cr - 30, maxW = textR - L;
    x.fillStyle = mix(c2, "#FFFFFF", .9); x.fillRect(0, 0, sx, H);
    const rnd = seedRng(E.t.code + "c"), pal = [c1, c2, mix(c1, c2, .5), mix(c2, "#FFFFFF", .35), mix(c1, "#FFFFFF", .4)];
    for (let i = 0; i < 110; i++) {
      const px = i < 24 ? rnd() * 22 : textR + 10 + rnd() * (sx - textR - 10), py = rnd() * H, sz = 10 + rnd() * 20, ang = rnd() * Math.PI * 2, kind = Math.floor(rnd() * 3), col = pal[Math.floor(rnd() * pal.length)];
      if (Math.hypot(px - cx, py - cy) < cr + 34) continue;
      x.save(); x.translate(px, py); x.rotate(ang); x.fillStyle = col; x.globalAlpha = .9;
      if (kind === 0) x.fillRect(-sz / 2, -sz / 4, sz, sz / 2); else if (kind === 1) { x.beginPath(); x.arc(0, 0, sz / 3, 0, Math.PI * 2); x.fill(); } else { x.beginPath(); x.moveTo(0, -sz / 2); x.lineTo(sz / 2, sz / 2); x.lineTo(-sz / 2, sz / 2); x.closePath(); x.fill(); }
      x.restore();
    }
    x.fillStyle = c2; x.beginPath(); x.arc(cx, cy, cr + 26, 0, Math.PI * 2); x.fill();
    x.fillStyle = c1; x.beginPath(); x.arc(cx, cy, cr + 8, 0, Math.PI * 2); x.fill();
    x.save(); x.beginPath(); x.arc(cx, cy, cr, 0, Math.PI * 2); x.clip(); art(x, E, cx - cr, cy - cr, cr * 2, cr * 2); x.restore();
    brand(x, E, L, 40, c1);
    x.textAlign = "left"; x.fillStyle = c1; const ts = fit(x, E.cfg.title || "Party", 800, D, 78, 40, maxW); x.font = "800 " + ts + "px " + D;
    const tl = wrap(x, E.cfg.title || "Party", maxW, 3); tl.forEach((l, i) => { x.fillStyle = c2; x.fillText(l, L + 4, 182 + i * (ts + 6) + 4); x.fillStyle = c1; x.fillText(l, L, 182 + i * (ts + 6)); });
    holder(x, E, L, 182 + (tl.length - 1) * (ts + 6) + 58, maxW, mix(c2, "#000000", .2), "#10161A", 50);
    facts(x, E, L, H - 232, maxW + 20, mix(c2, "#000000", .2), "#10161A", true);
    foot(x, E, L, H - 36, "#10161A", E.td);
    stub(x, E, c1, inkOn(c1), c2);
  },
  /* dark room, light beams and a mirror ball holding the picture */
  disco(x, E) {
    const { H, sx, L, c1, c2, D } = E, br = 185, bx = sx - br - 86, by = 338, maxW = bx - br - L - 36;
    x.fillStyle = mix(c1, "#000000", .78); x.fillRect(0, 0, sx, H);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (.32 + i * .045) + (i % 2) * .02, w = .05; x.fillStyle = rgba(i % 2 ? c2 : "#FFFFFF", .1); x.beginPath(); x.moveTo(bx, -10); x.lineTo(bx + Math.cos(a - w) * 1400, Math.sin(a - w) * 1400); x.lineTo(bx + Math.cos(a + w) * 1400, Math.sin(a + w) * 1400); x.closePath(); x.fill(); }
    for (let i = 0; i < 9; i++) { const a = Math.PI * (.68 - i * .045), w = .05; x.fillStyle = rgba(i % 2 ? "#FFFFFF" : c2, .08); x.beginPath(); x.moveTo(bx, -10); x.lineTo(bx + Math.cos(a - w) * 1400, Math.sin(a - w) * 1400); x.lineTo(bx + Math.cos(a + w) * 1400, Math.sin(a + w) * 1400); x.closePath(); x.fill(); }
    const rnd = seedRng(E.t.code + "d"); for (let i = 0; i < 26; i++) { const px = rnd() * sx, py = rnd() * H; if (px > L - 10 && px < bx - br - 20 && py > 130 && py < H - 110) continue; if (Math.hypot(px - bx, py - by) < br + 20) continue; sparkle(x, px, py, 5 + rnd() * 9, rgba(rnd() > .5 ? c2 : "#FFFFFF", .7)); }
    x.strokeStyle = "rgba(255,255,255,.5)"; x.lineWidth = 4; x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx, by - br); x.stroke();
    x.save(); x.beginPath(); x.arc(bx, by, br, 0, Math.PI * 2); x.clip(); art(x, E, bx - br, by - br, br * 2, br * 2);
    x.strokeStyle = "rgba(0,0,0,.42)"; x.lineWidth = 3; for (let i = -5; i <= 5; i++) { x.beginPath(); x.moveTo(bx - br, by + i * 36); x.lineTo(bx + br, by + i * 36); x.stroke(); x.beginPath(); x.ellipse(bx, by, Math.abs(i) * 34 + 2, br, 0, 0, Math.PI * 2); x.stroke(); }
    const hl = x.createRadialGradient(bx - br * .4, by - br * .45, 4, bx - br * .4, by - br * .45, br * 1.1); hl.addColorStop(0, "rgba(255,255,255,.65)"); hl.addColorStop(.35, "rgba(255,255,255,.1)"); hl.addColorStop(1, "rgba(0,0,0,.45)"); x.fillStyle = hl; x.fillRect(bx - br, by - br, br * 2, br * 2); x.restore();
    brand(x, E, L, 46, "#FFFFFF");
    x.textAlign = "left"; x.fillStyle = "#FFFFFF"; const ts = fit(x, E.cfg.title || "Party", 800, D, 80, 40, maxW); x.font = "800 " + ts + "px " + D;
    const tl = wrap(x, E.cfg.title || "Party", maxW, 3); tl.forEach((l, i) => { x.save(); x.shadowColor = c2; x.shadowBlur = 24; x.fillText(l, L, 188 + i * (ts + 6)); x.restore(); });
    holder(x, E, L, 188 + (tl.length - 1) * (ts + 6) + 60, maxW, c2, "#FFFFFF", 52);
    facts(x, E, L, H - 232, maxW + 20, c2, "#FFFFFF", true);
    foot(x, E, L, H - 36, "#FFFFFF", E.tw);
    stubGlass(x, E, "rgba(0,0,0,.5)", "#FFFFFF", c2);
  },
  /* striped wall with a taped, tilted photo */
  polaroid(x, E) {
    const { H, sx, L, c1, c2, D } = E, px = sx - 250, py = 350, maxW = px - 190 - L;
    x.fillStyle = c1; x.fillRect(0, 0, sx, H);
    x.save(); x.beginPath(); x.rect(0, 0, sx, H); x.clip(); x.rotate(-.35); x.fillStyle = rgba(c2, .16); for (let i = -6; i < 30; i++) x.fillRect(i * 150, -400, 70, 2400); x.restore();
    brand(x, E, L, 44, "#FFFFFF"); pill(x, E, px - 150, 52, c2);
    x.textAlign = "left"; x.fillStyle = "#FFFFFF"; const ts = fit(x, E.cfg.title || "Party", 800, D, 80, 40, maxW); x.font = "800 " + ts + "px " + D;
    const tl = wrap(x, E.cfg.title || "Party", maxW, 3); tl.forEach((l, i) => x.fillText(l, L, 196 + i * (ts + 6)));
    holder(x, E, L, 196 + (tl.length - 1) * (ts + 6) + 60, maxW, c2, "#FFFFFF", 52);
    facts(x, E, L, H - 232, maxW + 20, c2, "#FFFFFF", true);
    foot(x, E, L, H - 36, "#FFFFFF", E.tw);
    x.save(); x.translate(px, py); x.rotate(.1); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 30; x.shadowOffsetY = 12; x.fillStyle = "#FFFFFF"; x.fillRect(-170, -250, 340, 440); x.shadowColor = "transparent"; x.shadowBlur = 0; x.shadowOffsetY = 0;
    x.save(); x.beginPath(); x.rect(-148, -228, 296, 296); x.clip(); art(x, E, -148, -228, 296, 296); x.restore();
    x.fillStyle = c1; x.font = "800 30px " + D; x.textAlign = "center"; x.fillText(E.cfg.date ? fmtDay(E.cfg.date) : "Party time", 0, 128); x.fillStyle = c2; x.fillRect(-60, 146, 120, 8);
    x.fillStyle = rgba(c2, .85); x.save(); x.rotate(-.12); x.fillRect(-60, -270, 120, 44); x.restore(); x.restore();
    stub(x, E, mix(c1, "#FFFFFF", .93), c1, c1);
  }
});

const archPath = (x, ax, ay, aw, ah) => { x.beginPath(); x.moveTo(ax, ay + ah); x.lineTo(ax, ay + aw / 2); x.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0); x.lineTo(ax + aw, ay + ah); x.closePath(); };
Object.assign(DRAW, {
  /* black and beige festival poster: arched photo, big capital title, stars */
  festival(x, E) {
    const { H, sx, L, c1, c2, D, B } = E, aw = 330, ax = sx - aw - 70, ay = 64, ah = H - 128, maxW = ax - L - 104;
    x.fillStyle = c1; x.fillRect(0, 0, sx, H);
    const vg = x.createRadialGradient(ax + aw / 2, H * .35, 60, ax + aw / 2, H * .35, 780); vg.addColorStop(0, rgba(mix(c1, c2, .22), 1)); vg.addColorStop(1, rgba(c1, 0)); x.fillStyle = vg; x.fillRect(0, 0, sx, H);
    for (let i = 3; i >= 1; i--) { archPath(x, ax - i * 24, ay - i * 24, aw + i * 48, ah + i * 24); x.strokeStyle = rgba(c2, .55 - i * .12); x.lineWidth = 3; x.stroke(); }
    x.save(); archPath(x, ax, ay, aw, ah); x.clip(); art(x, E, ax, ay, aw, ah); x.restore();
    archPath(x, ax, ay, aw, ah); x.strokeStyle = c2; x.lineWidth = 10; x.stroke();
    brand(x, E, L, 46, c2);
    for (let i = 0; i < 3; i++) sparkle(x, L + 12 + i * 38, 142, 12, c2);
    x.textAlign = "left"; x.fillStyle = c2; const T = String(E.cfg.title || "Festival").toUpperCase(), ts = fit(x, T, 800, D, 80, 38, maxW); x.font = "800 " + ts + "px " + D;
    const tl = wrap(x, T, maxW, 3); tl.forEach((l, i) => x.fillText(l, L, 214 + i * (ts + 4)));
    const hy = holder(x, E, L, 214 + (tl.length - 1) * (ts + 4) + 54, maxW, c2, "#FFFFFF", 54);
    x.fillStyle = rgba(c2, .85); x.fillRect(L, hy + 34, 90, 5); x.font = "700 20px " + B; spaced(x, 8); x.fillText("ADMIT ONE  ·  LIVE MUSIC", L + 112, hy + 44); spaced(x, 0);
    facts(x, E, L, H - 232, maxW, c2, "#FFFFFF", true);
    foot(x, E, L, H - 36, c2, E.tw);
    stub(x, E, c2, inkOn(c2), c1);
  },
  /* red sport poster: speed stripes, slanted photo, italic capitals */
  sport(x, E) {
    const { H, sx, L, c1, c2, D, B } = E, slant = 150, px = sx - 330, maxTop = px - slant * .55 - 30 - L, maxLow = px - slant - 30 - L;
    x.fillStyle = c1; x.fillRect(0, 0, sx, H);
    const sg = x.createLinearGradient(0, 0, sx, H); sg.addColorStop(0, "rgba(0,0,0,0)"); sg.addColorStop(1, "rgba(0,0,0,.38)"); x.fillStyle = sg; x.fillRect(0, 0, sx, H);
    for (let i = 0; i < 9; i++) { const o = i * 130 - 100, hi = i % 3 === 0; x.fillStyle = hi ? rgba(c2, .1) : "rgba(0,0,0,.13)"; x.beginPath(); x.moveTo(o, 0); x.lineTo(o + 58, 0); x.lineTo(o + 58 - slant, H); x.lineTo(o - slant, H); x.closePath(); x.fill(); }
    x.save(); x.beginPath(); x.moveTo(px, 0); x.lineTo(sx, 0); x.lineTo(sx, H); x.lineTo(px - slant, H); x.closePath(); x.clip(); art(x, E, px - slant, 0, sx - px + slant, H); x.fillStyle = rgba(c1, .22); x.fillRect(px - slant, 0, sx - px + slant, H); x.restore();
    x.strokeStyle = c2; x.lineWidth = 16; x.beginPath(); x.moveTo(px, -4); x.lineTo(px - slant, H + 4); x.stroke();
    x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 6; x.beginPath(); x.moveTo(px - 28, -4); x.lineTo(px - 28 - slant, H + 4); x.stroke();
    brand(x, E, L, 46, "#FFFFFF"); pill(x, E, L + Math.min(maxTop, 520), 52, c2);
    const T = String(E.cfg.title || "Event").toUpperCase(); x.textAlign = "left"; x.fillStyle = "#FFFFFF"; const ts = fit(x, T, 800, D, 84, 38, maxTop - 24); x.font = "800 " + ts + "px " + D;
    const tl = wrap(x, T, maxTop - 24, 2); tl.forEach((l, i) => { const yy = 204 + i * (ts + 6); x.save(); x.transform(1, 0, -.2, 1, .2 * yy, 0); x.fillText(l, L, yy); x.restore(); });
    const ty = 204 + (tl.length - 1) * (ts + 6); x.fillStyle = c2; x.beginPath(); x.moveTo(L + 20, ty + 24); x.lineTo(L + 200, ty + 24); x.lineTo(L + 190, ty + 36); x.lineTo(L + 10, ty + 36); x.closePath(); x.fill();
    holder(x, E, L, ty + 84, maxTop - 10, rgba("#FFFFFF", .85), c1, 56, "#FFFFFF");
    facts(x, E, L, H - 232, maxLow, rgba("#FFFFFF", .78), "#FFFFFF", true);
    foot(x, E, L, H - 36, "#FFFFFF", E.tw, px - slant - 14);
    stub(x, E, mix(c1, "#FFFFFF", .93), c1, c1);
  },
  /* the admin uploads one picture for the whole ticket (for example from Canva) and places the text on it */
  custom(x, E) {
    const { W, H, sx } = E, lay = parseLayout(E.cfg.lay), ink = lay.ink, sample = !!E.t.sample;
    if (E.img) cover(x, E.img, 0, 0, W, H);
    else {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, mix(E.c1, "#000000", .4)); g.addColorStop(1, mix(E.c1, E.c2, .45)); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.save(); x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 4; x.setLineDash([16, 14]); rrect(x, 10, 10, W - 20, H - 20, 28); x.stroke(); x.restore();
      x.fillStyle = "rgba(255,255,255,.75)"; x.font = "600 26px " + E.B; x.textAlign = "center"; x.fillText("Your ticket picture goes here", sx / 2, 84); x.textAlign = "left";
    }
    const val = { title: E.cfg.title || (sample ? "Event title" : ""), name: E.t.name, code: E.t.code, date: E.cfg.date ? fmtDay(E.cfg.date) : (sample ? "Event date" : ""), host: E.cfg.contact || (sample ? "Host number" : ""), issued: fmtDate(E.issued), mail: E.cfg.email || (sample ? "your@email.com" : "") };
    ITEM_KEYS.forEach((k) => {
      const it = lay.items[k]; if (!it.on) return; const pxx = it.x / 100 * W, pyy = it.y / 100 * H;
      if (k === "vip") { vipPill(x, E, pxx, pyy, it.s, it.a); return; }
      const txt = String(val[k] || ""); if (!txt) return;
      const fam = k === "code" ? E.M : (k === "title" || k === "name") ? E.D : E.B, wt = k === "code" || k === "title" ? 800 : k === "name" ? 700 : k === "mail" ? 500 : 600;
      const room = it.a === "c" ? 2 * Math.min(pxx, W - pxx) - 24 : it.a === "r" ? pxx - 24 : (pxx < sx ? sx - pxx - 24 : W - pxx - 24), mw = Math.max(80, room);
      x.save(); x.textAlign = it.a === "c" ? "center" : it.a === "r" ? "right" : "left"; x.fillStyle = ink; if (k === "mail") x.globalAlpha = .9;
      if (lay.sh) { x.shadowColor = lum(ink) > .5 ? "rgba(0,0,0,.55)" : "rgba(255,255,255,.6)"; x.shadowBlur = Math.max(4, it.s * .12); }
      if (k === "code") spaced(x, it.s * .09);
      const fs = fit(x, txt, wt, fam, it.s, Math.max(10, it.s * .45), mw); x.font = wt + " " + fs + "px " + fam; x.fillText(txt, pxx, pyy, mw); x.restore();
    });
  }
});
const okColor = (v, d) => (HEX.test(String(v || "")) ? String(v) : d);
const _ic = new Map();
async function picture(src) {
  if (!src) return null; if (_ic.has(src)) return _ic.get(src);
  let i = null; try { i = await loadImg(src); } catch (e) { i = null; }
  if (_ic.size >= 4) _ic.delete(_ic.keys().next().value); _ic.set(src, i); return i;
}
/** t = {name, code, issuedAt (Date|string)}, cfg = settings plus design, c1, c2. scale below 1 makes a small preview. */
export async function renderTicket(t, cfg, scale) {
  scale = scale || 1; await ensureFonts();
  const c = document.createElement("canvas"); c.width = Math.round(W * scale); c.height = Math.round(H * scale); const x = c.getContext("2d"); x.scale(scale, scale);
  const c1 = okColor(cfg.c1, DEFAULTS.c1), c2 = okColor(cfg.c2, DEFAULTS.c2), design = DRAW[cfg.design] ? cfg.design : DEFAULTS.design;
  const [mark, tw, td] = await Promise.all([tixoraImg(), tendoImg("#ffffff"), tendoImg("#10161A")]);
  const img = await picture(design === "custom" ? cfg.cbg : cfg.bg);
  const issued = new Date(t.issuedAt);
  const E = { t, cfg, img, mark, tw, td, c1, c2, W, H, STUB, sx: W - STUB, L: 76, issued, year: (isNaN(issued) ? new Date() : issued).getFullYear(),
    D: '"Bricolage Grotesque","Trebuchet MS",sans-serif', B: '"DM Sans",system-ui,sans-serif', M: "ui-monospace,Menlo,Consolas,monospace" };
  x.save(); ticketPath(x); x.clip(); x.textBaseline = "alphabetic"; x.textAlign = "left"; DRAW[design](x, E); x.restore();
  return c;
}
/* ---------- design picker (admin) ---------- */
const SAMPLE = { name: "Amina Namukasa", code: "K7M2Q", issuedAt: new Date(), sample: true };
/** Draws a row of small ticket previews, one per design, plus two colour pickers. st = {design, c1, c2} is changed in place. */
export function designPicker(host, st, opts) {
  opts = opts || {}; host.replaceChildren();
  const thumbs = {}, btns = {}; let timer = 0, seq = 0;
  const grid = h("div", { class: "dgrid", role: "radiogroup", "aria-label": "Ticket design" });
  const mark = () => { DESIGNS.forEach((d) => btns[d.id].setAttribute("aria-checked", String(st.design === d.id))); sug.hidden = !suggestFor(); };
  const suggestFor = () => { const d = DESIGNS.find((q) => q.id === st.design); return d && d.suggest && (st.c1 !== d.suggest[0] || st.c2 !== d.suggest[1]) ? d.suggest : null; };
  let lastGroup = "";
  const sug = h("button", { type: "button", class: "btn small", hidden: true, text: "Use this design's suggested colours", onclick: () => { const q = suggestFor(); if (!q) return; st.c1 = q[0]; st.c2 = q[1]; a.i.value = st.c1; b.i.value = st.c2; mark(); paint(); opts.onChange && opts.onChange(); } });
  DESIGNS.forEach((d) => {
    if (d.group !== lastGroup) { lastGroup = d.group; grid.append(h("div", { class: "dgroup", text: d.group })); }
    const cv = h("canvas", { class: "dthumb", width: 352, height: 158, "aria-hidden": "true" }); thumbs[d.id] = cv;
    btns[d.id] = h("button", { type: "button", class: "dopt", role: "radio", "aria-checked": "false", "aria-label": d.name + " design", onclick: () => { st.design = d.id; mark(); opts.onChange && opts.onChange(); } }, cv, h("span", { text: d.name }));
    grid.append(btns[d.id]);
  });
  const col = (key, label) => { const i = h("input", { type: "color", id: "dz" + key + Math.random().toString(36).slice(2, 6), value: st[key], "aria-label": label });
    i.addEventListener("input", () => { st[key] = i.value; mark(); paint(); opts.onChange && opts.onChange(); }); return { i, w: h("label", { class: "dcol" }, i, h("span", { text: label })) }; };
  const a = col("c1", "Main colour"), b = col("c2", "Accent colour");
  const reset = h("button", { type: "button", class: "btn small", text: "Reset colours", onclick: () => { st.c1 = DEFAULTS.c1; st.c2 = DEFAULTS.c2; a.i.value = st.c1; b.i.value = st.c2; mark(); paint(); opts.onChange && opts.onChange(); } });
  host.append(grid, h("div", { class: "dcols" }, a.w, b.w, reset, sug)); mark();
  async function run() { const my = ++seq; const base = { ...(opts.cfg ? opts.cfg() : {}), c1: st.c1, c2: st.c2 };
    for (const d of DESIGNS) { let c; try { c = await renderTicket({ ...SAMPLE, issuedAt: new Date() }, { ...base, design: d.id }, .22); } catch (e) { return; } if (my !== seq) return; const cx = thumbs[d.id].getContext("2d"); cx.clearRect(0, 0, 352, 158); cx.drawImage(c, 0, 0); } }
  function paint() { clearTimeout(timer); timer = setTimeout(run, 120); }
  paint();
  return { refresh: paint };
}
const safeName = (s) => s.replace(/[^\p{L}\p{N} ._-]/gu, "").trim().replace(/\s+/g, "-").slice(0, 40) || "ticket";
export function downloadTicket(canvas, t) {
  canvas.toBlob((b) => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "Ticket-" + safeName(t.name) + "-" + t.code + ".png";
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }, "image/png");
}

/* ---------- exports and sharing ---------- */
export const csvCell = (v) => { v = String(v == null ? "" : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
export function downloadText(filename, text, type) {
  const b = new Blob([type === "text/csv" ? "\ufeff" + text : text], { type: (type || "text/plain") + ";charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
/** Turns a typed phone number into digits for wa.me. A leading 0 is read as Uganda (+256). */
export function waDigits(n) { let d = String(n || "").replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); else if (d.startsWith("0")) d = "256" + d.slice(1); return d; }
export const money = (n) => "UGX " + (Math.round(Number(n) || 0)).toLocaleString("en-US");
export function waShareUrl(t, cfg, phone) {
  const lines = ["Hello " + t.name + ", your ticket for " + (cfg.title || "the event") + " is ready.", "Your personal number: " + t.code];
  if (cfg.date) lines.push("Date: " + fmtDay(cfg.date)); if (cfg.location) lines.push("Location: " + cfg.location);
  lines.push("Show this number at the gate.");
  return "https://wa.me/" + (phone ? waDigits(phone) : "") + "?text=" + encodeURIComponent(lines.join("\n"));
}
export const PAGE = 100;

/* ---------- install as an app ---------- */
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
let deferred = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; });
/** Shows a slim "Install this app" bar under the header. Hidden once installed or dismissed. */
export function setupInstall() {
  let gone = false; try { gone = localStorage.getItem("tt.install") === "no"; } catch (e) {}
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (gone || standalone) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), top = document.querySelector(".top"); if (!top) return;
  const bar = h("div", { class: "notice warm", style: "display:flex;gap:10px;align-items:center;flex-wrap:wrap" });
  const txt = h("span", { style: "flex:1 1 180px", text: "Install this as an app on your phone or computer." });
  const go = h("button", { class: "btn small primary", type: "button", text: "Install", onclick: async () => {
    if (deferred) { deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; bar.remove(); return; }
    txt.textContent = ios ? "On iPhone: tap the Share button in Safari, then Add to Home Screen." : "Open the browser menu (three dots), then choose Install app or Add to Home screen.";
    go.hidden = true; } });
  const x = h("button", { class: "btn small", type: "button", text: "Not now", "aria-label": "Hide install message", onclick: () => { try { localStorage.setItem("tt.install", "no"); } catch (e) {} bar.remove(); } });
  bar.append(txt, go, x); top.after(bar);
  addEventListener("appinstalled", () => bar.remove());
}
/** Opens the phone's share sheet with the ticket as an image file (pick WhatsApp there). Returns true if it was shared or the person closed the sheet. */
export async function shareTicketImage(canvas, t, cfg) {
  try {
    const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
    const file = new File([blob], "Ticket-" + safeName(t.name) + "-" + t.code + ".png", { type: "image/png" });
    const data = { files: [file], title: "Ticket for " + t.name, text: "Hello " + t.name + ", here is your ticket for " + (cfg.title || "the event") + ". Your personal number is " + t.code + "." };
    if (!navigator.canShare || !navigator.canShare(data)) return false;
    await navigator.share(data); return true;
  } catch (e) { return !!(e && e.name === "AbortError"); }
}
/** Reads an image file and returns a JPEG data URL under `limit` characters, or throws. */
export function readImage(file, cw, limit, ratio) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = () => rej(new Error("read"));
    fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error("read")); im.onload = () => {
      for (const k of [1, .8, .64]) {
        const w = Math.round(cw * k), ch = Math.round(w * (ratio || .75)), cv = document.createElement("canvas"); cv.width = w; cv.height = ch;
        const sc = Math.max(w / im.width, ch / im.height); cv.getContext("2d").drawImage(im, (w - im.width * sc) / 2, (ch - im.height * sc) / 2, im.width * sc, im.height * sc);
        for (const q of [.82, .68, .54, .42, .32]) { const out = cv.toDataURL("image/jpeg", q); if (out.length < limit) { res(out); return; } }
      }
      rej(new Error("big")); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}

/* ---------- Custom design: the admin places the text on one uploaded picture ---------- */
const ITEM_KEYS = ["title", "name", "code", "date", "host", "issued", "vip", "mail"];
export const ITEM_LABELS = { title: "Event title", name: "Guest name", code: "Personal code", date: "Event date", host: "Host number", issued: "Date issued", vip: "VIP tag", mail: "Email line" };
export function defaultLayout() {
  const cx = Math.round((W - STUB / 2) / W * 1000) / 10;
  return { ink: "#FFFFFF", sh: 1, items: {
    title: { on: 1, x: 5, y: 24, s: 72, a: "l" }, name: { on: 1, x: 5, y: 50, s: 58, a: "l" },
    host: { on: 1, x: 5, y: 72, s: 30, a: "l" }, date: { on: 1, x: 27, y: 72, s: 30, a: "l" }, issued: { on: 1, x: 49, y: 72, s: 30, a: "l" },
    code: { on: 1, x: cx, y: 54, s: 96, a: "c" }, vip: { on: 1, x: 5, y: 87, s: 40, a: "l" }, mail: { on: 1, x: 5, y: 95, s: 18, a: "l" } } };
}
/** Accepts a JSON string or an object and always returns a complete, clamped layout. */
export function parseLayout(v) {
  let o = null; try { o = typeof v === "string" ? (v ? JSON.parse(v) : null) : v; } catch (e) { o = null; }
  const d = defaultLayout(); if (!o || typeof o !== "object") return d;
  const num = (n, lo, hi, f) => { n = Number(n); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n * 10) / 10)) : f; };
  const out = { ink: okColor(o.ink, d.ink), sh: o.sh === 0 || o.sh === false ? 0 : 1, items: {} };
  ITEM_KEYS.forEach((k) => { const q = (o.items && o.items[k]) || {}, f = d.items[k];
    out.items[k] = { on: q.on === 0 || q.on === false ? 0 : q.on === undefined ? f.on : 1, x: num(q.x, 0, 100, f.x), y: num(q.y, 0, 100, f.y), s: num(q.s, 10, 200, f.s), a: q.a === "l" || q.a === "c" || q.a === "r" ? q.a : f.a }; });
  return out;
}
let uidN = 0; const uid = (p) => p + (++uidN);
/** Editor for the Custom design. st = {cbg, lay}, changed in place. Pick an item, then tap or drag on the preview to place it. */
export function layoutEditor(host, st, opts) {
  opts = opts || {}; host.replaceChildren(); st.lay = parseLayout(st.lay); st.cbg = st.cbg || "";
  let sel = "name", seq = 0, down = false, raf = 0;
  const prev = h("canvas", { class: "lprev", width: 800, height: 360, "aria-label": "Ticket preview. Tap or drag to move the selected item.", style: "touch-action:none" });
  const chips = h("div", { class: "seg", role: "radiogroup", "aria-label": "Item to place" }), cb = {};
  ITEM_KEYS.forEach((k) => { cb[k] = h("button", { type: "button", class: "segb", role: "radio", "aria-checked": "false", text: ITEM_LABELS[k], onclick: () => { sel = k; sync(); draw(); } }); chips.append(cb[k]); });
  const idOn = uid("lon"), idSz = uid("lsz"), idInk = uid("lik"), idSh = uid("lsh"), idF = uid("lfl");
  const on = h("input", { type: "checkbox", id: idOn, style: "width:22px;height:22px" }), sz = h("input", { type: "range", id: idSz, min: 10, max: 200, step: 1 }), szv = h("b", { class: "hint" });
  const al = {}; const aBox = h("div", { class: "seg", role: "radiogroup", "aria-label": "Text alignment" });
  [["l", "Left"], ["c", "Centre"], ["r", "Right"]].forEach(([v, t]) => { al[v] = h("button", { type: "button", class: "segb", role: "radio", "aria-checked": "false", text: t, onclick: () => { st.lay.items[sel].a = v; sync(); change(); } }); aBox.append(al[v]); });
  const ink = h("input", { type: "color", id: idInk, value: st.lay.ink, "aria-label": "Text colour" }), sh = h("input", { type: "checkbox", id: idSh, style: "width:22px;height:22px" });
  const file = h("input", { type: "file", id: idF, accept: "image/jpeg,image/png,image/webp" }), note = h("div", { class: "hint", role: "status" });
  const clear = h("button", { type: "button", class: "btn small danger", text: "Remove picture", hidden: true, onclick: () => { st.cbg = ""; file.value = ""; sync(); change(); } });
  const reset = h("button", { type: "button", class: "btn small", text: "Reset positions", onclick: () => { const c = st.lay.ink, s2 = st.lay.sh; st.lay = defaultLayout(); st.lay.ink = c; st.lay.sh = s2; sync(); change(); } });
  host.append(
    h("div", { class: "field" }, h("label", { for: idF, text: "Ticket picture (the whole ticket)" }), file, clear, note,
      h("span", { class: "hint", text: "Export your Canva design as PNG or JPG. Best shape is wide, 20 by 9 (for example 1600 by 720 px). Leave empty spaces where the name, code and dates should go." })),
    h("div", { class: "field" }, h("label", { text: "1. Choose an item   2. Tap or drag on the ticket to place it" }), chips, prev,
      h("span", { class: "hint", text: "The orange dot is where the text starts (its middle for Centre, its end for Right). The sample shows a VIP tag. Real tickets show it only for VIP and VVIP guests." })),
    h("div", { class: "field" }, h("label", { style: "display:flex;gap:10px;align-items:center" }, on, " Show this item"),
      h("label", { for: idSz, text: "Size" }), h("div", { style: "display:flex;gap:10px;align-items:center" }, sz, szv), aBox),
    h("div", { class: "dcols" }, h("label", { class: "dcol", for: idInk }, ink, h("span", { text: "Text colour" })), h("label", { class: "dcol", for: idSh }, sh, h("span", { text: "Soft shadow behind text" })), reset));
  function sync() {
    ITEM_KEYS.forEach((k) => cb[k].setAttribute("aria-checked", String(k === sel)));
    const it = st.lay.items[sel]; on.checked = !!it.on; sz.value = it.s; szv.textContent = Math.round(it.s) + " px"; ["l", "c", "r"].forEach((v) => al[v].setAttribute("aria-checked", String(it.a === v)));
    ink.value = st.lay.ink; sh.checked = !!st.lay.sh; clear.hidden = !st.cbg;
  }
  async function draw() {
    const my = ++seq, cfg = { ...(opts.cfg ? opts.cfg() : {}), design: "custom", cbg: st.cbg, lay: JSON.stringify(st.lay) }; let c;
    try { c = await renderTicket({ name: "Tendo Job Prosper", code: "K7M2Q", cat: "VIP", issuedAt: new Date(), sample: true }, cfg, .5); } catch (e) { return; }
    if (my !== seq) return; const g = prev.getContext("2d"); g.clearRect(0, 0, 800, 360); g.drawImage(c, 0, 0, 800, 360);
    const it = st.lay.items[sel], mx = it.x / 100 * 800, my2 = it.y / 100 * 360; g.save(); g.lineWidth = 3; g.strokeStyle = "#FFFFFF"; g.fillStyle = "#FF7A45";
    g.beginPath(); g.arc(mx, my2, 9, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
  }
  const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  const change = () => { draw(); opts.onChange && opts.onChange(); };
  const at = (e) => { const r = prev.getBoundingClientRect(), it = st.lay.items[sel]; it.x = Math.round(Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)) * 10) / 10; it.y = Math.round(Math.min(100, Math.max(0, (e.clientY - r.top) / r.height * 100)) * 10) / 10; later(); };
  prev.addEventListener("pointerdown", (e) => { down = true; try { prev.setPointerCapture(e.pointerId); } catch (x) {} at(e); });
  prev.addEventListener("pointermove", (e) => { if (down) at(e); });
  const up = () => { if (down) { down = false; opts.onChange && opts.onChange(); } }; prev.addEventListener("pointerup", up); prev.addEventListener("pointercancel", up);
  on.addEventListener("change", () => { st.lay.items[sel].on = on.checked ? 1 : 0; change(); });
  sz.addEventListener("input", () => { st.lay.items[sel].s = Number(sz.value); szv.textContent = Math.round(Number(sz.value)) + " px"; later(); });
  sz.addEventListener("change", () => opts.onChange && opts.onChange());
  ink.addEventListener("input", () => { st.lay.ink = ink.value; later(); }); ink.addEventListener("change", () => opts.onChange && opts.onChange());
  sh.addEventListener("change", () => { st.lay.sh = sh.checked ? 1 : 0; change(); });
  file.addEventListener("change", async () => {
    const f = file.files && file.files[0]; if (!f) return; note.textContent = "Reading the picture...";
    try { st.cbg = await readImage(f, 1600, 360000, 720 / 1600); note.textContent = "Picture added. It was shrunk to keep the site fast."; }
    catch (e) { note.textContent = e && e.message === "big" ? "That picture is too detailed. Export a smaller or simpler one, for example JPG." : "That file could not be read. Use a JPG, PNG or WebP picture."; }
    sync(); change();
  });
  sync(); draw();
  return { refresh: draw };
}

/* ---------- welcome animation ---------- */
/** First word of the best available name, with a capital letter. */
export function niceName(...c) {
  for (const v of c) { const t = String(v || "").trim(); if (!t) continue; const w = t.includes("@") ? t.split("@")[0].replace(/[._\d-]+/g, " ").trim().split(" ")[0] : t.slice(0, 24); if (w) return w.charAt(0).toUpperCase() + w.slice(1); }
  return "friend";
}
const WCSS = `.txw{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;color:#fff;background:radial-gradient(circle at 50% 36%,#17606c 0%,#0A2A30 72%);opacity:0;animation:txw-in .35s ease forwards;cursor:pointer;overflow:hidden}
.txw.out{animation:txw-out .45s ease forwards}
.txw-logo{position:relative;width:150px;height:150px;display:grid;place-items:center}
.txw-logo img{width:108px;height:auto;border-radius:22px;animation:txw-pop .85s cubic-bezier(.2,1.4,.3,1) .15s both}
.txw-ring{position:absolute;inset:6px;border-radius:50%;border:3px solid #FF7A45;opacity:0;animation:txw-ring 1.5s ease-out .3s 2}
.txw-s{position:absolute;left:50%;top:50%;width:12px;height:12px;margin:-6px;background:#FFC857;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);opacity:0;animation:txw-burst 1.4s ease-out var(--t) both}
.txw-k{font:700 .85rem/1 system-ui,sans-serif;letter-spacing:.34em;text-transform:uppercase;color:#FF9B73;opacity:0;animation:txw-up .6s ease .6s both}
.txw-n{font:800 clamp(2rem,9vw,3.5rem)/1.1 "Bricolage Grotesque",system-ui,sans-serif;display:flex;flex-wrap:wrap;justify-content:center;max-width:100%}
.txw-l{display:inline-block;opacity:0;transform:translateY(26px) rotate(4deg);animation:txw-letter .55s cubic-bezier(.2,1.2,.3,1) calc(.8s + var(--i) * 55ms) both}
.txw-sub{opacity:0;color:#C9DEE0;font:500 1.05rem/1.4 system-ui,sans-serif;animation:txw-up .6s ease 1.5s both}
.txw-skip{margin-top:10px;opacity:0;font:600 .85rem system-ui,sans-serif;color:#9FC0C4;animation:txw-up .5s ease 2s both}
@keyframes txw-in{to{opacity:1}}@keyframes txw-out{from{opacity:1}to{opacity:0;visibility:hidden}}
@keyframes txw-pop{0%{transform:scale(.2) rotate(-18deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes txw-ring{0%{transform:scale(.7);opacity:.9}100%{transform:scale(1.9);opacity:0}}
@keyframes txw-burst{0%{opacity:0;transform:rotate(var(--a)) translateX(10px) scale(.3)}25%{opacity:1}100%{opacity:0;transform:rotate(var(--a)) translateX(var(--d)) scale(1.1)}}
@keyframes txw-up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes txw-letter{to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.txw *,.txw{animation-duration:.01s!important;animation-delay:0s!important}}`;
/**
 * Full-screen greeting. o = {name, back, key}. Shows once per browser session for each key.
 * Tap, press Escape or wait and it closes by itself.
 */
export function welcome(o) {
  try { const k = "tx_w_" + (o.key || o.name); if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch (e) {}
  if (!document.getElementById("txw-css")) { const st = document.createElement("style"); st.id = "txw-css"; st.textContent = WCSS; document.head.append(st); }
  const reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches), name = String(o.name || "friend");
  const sparks = []; for (let i = 0; i < 18; i++) sparks.push(h("i", { class: "txw-s", style: "--a:" + Math.round(i * 20 + (i % 2) * 7) + "deg;--d:" + (84 + (i % 3) * 26) + "px;--t:" + (380 + i * 28) + "ms" }));
  const ov = h("div", { class: "txw", role: "status", "aria-live": "polite", tabindex: "-1" },
    h("div", { class: "txw-logo" }, h("span", { class: "txw-ring" }), ...sparks, h("img", { src: TIXORA_MARK, alt: "" })),
    h("div", { class: "txw-k", text: o.back ? "Welcome back" : "Welcome" }),
    h("div", { class: "txw-n", "aria-label": name }, ...[...name].map((c, i) => h("span", { class: "txw-l", "aria-hidden": "true", style: "--i:" + i, text: c === " " ? "\u00A0" : c }))),
    h("div", { class: "txw-sub", text: o.admin ? "Tixora is ready for you." : o.back ? "Good to see you again." : "Your Tixora account is ready." }),
    h("div", { class: "txw-skip", text: "Tap anywhere to continue" }));
  let gone = false; const close = () => { if (gone) return; gone = true; document.removeEventListener("keydown", esc); ov.classList.add("out"); setTimeout(() => ov.remove(), 500); };
  const esc = (e) => { if (e.key === "Escape" || e.key === "Enter") close(); };
  ov.addEventListener("click", close); document.addEventListener("keydown", esc); document.body.append(ov);
  setTimeout(close, reduce ? 1600 : Math.min(5600, 3300 + name.length * 55));
}

export const LOGO_SVG = '<img class="logo" src="' + TIXORA_MARK + '" alt="Tixora" width="60" height="40">';
export function setupNotice() {
  return "This site is not connected to its database yet. Open firebase-config.js and paste your Firebase settings (README, step 3).";
}
