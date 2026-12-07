// Cloudflare Worker: nimmt Meldungen aus dem Formular entgegen und legt sie als GitHub-Issue an,
// damit Anwohnende kein GitHub-Konto brauchen. Kostenlos im Free-Plan.
// Secrets/Variablen (wrangler secret put GH_TOKEN): GH_TOKEN = Fine-grained Token, nur dieses Repo, nur "Issues: Read and write".
// Variablen: REPO ("FreeXYZ-HalfPI/preventionsrat_GISMap"), ORIGIN ("https://freexyz-halfpi.github.io")
import { DISTRICT_BOUNDARY } from "./district-boundary.mjs";

const THEMEN = ["Beleuchtung / dunkle Wege", "Müll / Verschmutzung", "Verkehr / Schulweg", "Treffpunkt / Aufenthalt / Grünfläche", "Barrierefreiheit", "Sonstiges"];
const SEIT = ["", "Seit heute", "Seit einigen Tagen", "Seit einigen Wochen", "Seit einigen Monaten", "Schon sehr lange", "Weiß ich nicht"];
const MAX_BODY_BYTES = 12 * 1024;
const clip = (v, n) => String(v ?? "").replace(/\r/g, "").trim().slice(0, n);
// Freitext darf im Issue weder Links/Bilder noch Überschriften einschleusen (die Karte liest die Felder anhand der
// „### …“-Überschriften) noch Personen per @ anpingen. Backslash-Escapes vermeiden wir, weil die Karte den Rohtext zeigt.
const safe = s => s
  .replace(/!?\[([^\]]*)\]\(([^)]*)\)/g, "$1 ($2)")      // [Text](url) -> Text (url), kein anklickbarer Verweis
  .replace(/^[ \t]*#+/gm, "")                               // keine Überschriften
  .replace(/@/g, "@\u200b");                                // keine @-Erwähnungen
const oneLine = s => safe(s.replace(/\s+/g, " ")).trim();
function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function nearRing(lon, lat, ring, maxMeters = 25) {
  const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110540;
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = (ring[j][0] - lon) * kx, ay = (ring[j][1] - lat) * ky;
    const bx = (ring[i][0] - lon) * kx, by = (ring[i][1] - lat) * ky;
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best <= maxMeters;
}
function inDistrict(lat, lon) {
  const polygons = DISTRICT_BOUNDARY.coordinates;
  return polygons.some(poly => {
    const [outer, ...holes] = poly;
    const inside = inRing(lon, lat, outer) && !holes.some(ring => inRing(lon, lat, ring));
    return inside || nearRing(lon, lat, outer);
  });
}
async function readJsonLimited(req) {
  const declared = Number(req.headers.get("Content-Length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) throw new RangeError("too large");
  if (!req.body) throw new SyntaxError("empty body");
  const reader = req.body.getReader(), chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) { await reader.cancel(); throw new RangeError("too large"); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export default {
  async fetch(req, env) {
    if (!env.REPO || !env.ORIGIN || !env.GH_TOKEN || !env.REPORT_LIMITER) return new Response("Worker is not configured", { status: 503 });
    const cors = { "Access-Control-Allow-Origin": env.ORIGIN, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" };
    const out = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json", ...extra } });
    if (req.headers.get("Origin") !== env.ORIGIN) return out({ error: "forbidden" }, 403);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return out({ error: "forbidden" }, 403);
    const ip = req.headers.get("CF-Connecting-IP");
    if (!ip) return out({ error: "unavailable" }, 503);
    try {
      const { success } = await env.REPORT_LIMITER.limit({ key: ip });
      if (!success) return out({ error: "rate limit" }, 429, { "Retry-After": "60" });
    } catch { return out({ error: "unavailable" }, 503); }
    let m; try { m = await readJsonLimited(req); } catch (e) { return out({ error: e instanceof RangeError ? "too large" : "bad json" }, e instanceof RangeError ? 413 : 400); }
    if (!m || typeof m !== "object" || Array.isArray(m)) return out({ error: "bad json" }, 400);
    if (m.website) return out({ number: 0 });                       // Honeypot: Bots füllen das Feld aus
    const lat = Number(m.lat), lon = Number(m.lon), text = safe(clip(m.beschreibung, 1500));
    if (!THEMEN.includes(m.thema) || !SEIT.includes(m.seit_wann || "") || text.length < 10 || !Number.isFinite(lat) || !Number.isFinite(lon) || !inDistrict(lat, lon)) return out({ error: "invalid" }, 422);
    const ort = oneLine(clip(m.ort, 120));
    // Gleiche Überschriften wie in .github/ISSUE_TEMPLATE/meldung.yml, damit die Karte die Meldung lesen kann
    const body = `### Thema\n\n${m.thema}\n\n### Ort\n\n${ort}\n\n### Koordinaten\n\n${lat.toFixed(5)}, ${lon.toFixed(5)}\n\n### Was ist das Problem?\n\n${text}\n\n### Seit wann gibt es das Problem?\n\n${m.seit_wann || "_No response_"}\n\n### Was schlagen Sie vor?\n\n${safe(clip(m.vorschlag, 1000)) || "_No response_"}\n\n_Eingegangen über das Formular der Karte._`;
    const r = await fetch(`https://api.github.com/repos/${env.REPO}/issues`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "praeventionsatlas-report", "Content-Type": "application/json" },
      body: JSON.stringify({ title: `[Meldung] ${ort}`, body, labels: ["meldung", "gemeldet"] }),
    });
    if (!r.ok) return out({ error: "upstream" }, 502);
    const j = await r.json();
    return out({ number: j.number, url: j.html_url });
  },
};
