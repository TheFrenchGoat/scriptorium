// Echelle des cartes et temps de trajet (1.9). Aucune dependance.

export interface WbMapScale {
  // Largeur reelle de la carte, en kilometres.
  km: number;
  // Largeur divisee par hauteur de l image.
  ratio: number;
  // Vitesses choisies par l auteur, en km/h.
  speeds?: Record<string, number>;
}

export interface WbTransport {
  id: string;
  fr: string;
  en: string;
  speed: number;
  hoursPerDay: number;
}

export const WB_TRANSPORTS: readonly WbTransport[] = [
  { id: "foot", fr: "\u00c0 pied", en: "On foot", speed: 5, hoursPerDay: 6 },
  { id: "horse", fr: "\u00c0 cheval", en: "On horseback", speed: 8, hoursPerDay: 7 },
  { id: "car", fr: "En voiture", en: "By car", speed: 80, hoursPerDay: 8 },
  { id: "cart", fr: "En charrette", en: "By cart", speed: 4, hoursPerDay: 7 },
  { id: "train", fr: "En train", en: "By train", speed: 120, hoursPerDay: 12 },
  { id: "boat", fr: "En bateau", en: "By boat", speed: 8, hoursPerDay: 24 },
  { id: "plane", fr: "En avion", en: "By plane", speed: 800, hoursPerDay: 24 },
  { id: "ship", fr: "En vaisseau spatial", en: "By spaceship", speed: 100000, hoursPerDay: 24 }
];

export function wbTransportsOf(scale: WbMapScale | undefined): readonly WbTransport[] {
  const speeds = scale?.speeds;
  return speeds ? WB_TRANSPORTS.map((transport) => ({ ...transport, speed: speeds[transport.id] ?? transport.speed })) : WB_TRANSPORTS;
}

function cleanSpeeds(value: unknown): Record<string, number> | undefined {
  if (!value || typeof value !== "object") return undefined;
  const result: Record<string, number> = {};
  for (const { id } of WB_TRANSPORTS) {
    const speed = (value as Record<string, unknown>)[id];
    if (typeof speed === "number" && Number.isFinite(speed) && speed > 0 && speed <= 1e9) result[id] = speed;
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

export function cleanWbMapScales(value: unknown): Record<string, WbMapScale> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const result: Record<string, WbMapScale> = {};
  for (const [id, raw] of Object.entries(value as Record<string, unknown>).slice(0, 40)) {
    if (id === "__proto__" || id.length > 64 || !raw || typeof raw !== "object") continue;
    const { km, ratio } = raw as { km?: unknown; ratio?: unknown };
    if (typeof km !== "number" || !Number.isFinite(km) || km <= 0 || km > 1e9) continue;
    const safe = typeof ratio === "number" && Number.isFinite(ratio) && ratio > 0 ? ratio : 1.5;
    const speeds = cleanSpeeds((raw as { speeds?: unknown }).speeds);
    result[id] = { km, ratio: safe, ...(speeds ? { speeds } : {}) };
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

// Saisie libre : "800", "1 200", "12,5". Sinon null.
export function wbParseKm(text: string): number | null {
  const plain = text.replace(/\s/g, "").replace(",", ".").replace(/km$/i, "");
  if (!/^\d+(\.\d+)?$/.test(plain)) return null;
  const km = Number(plain);
  return km > 0 && km <= 1e9 ? km : null;
}

// Distance en ligne droite le long des points (positions de 0 a 1).
export function wbDistanceKm(points: readonly { x: number; y: number }[], scale: WbMapScale): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const dx = (points[i].x - points[i - 1].x) * scale.km;
    const dy = ((points[i].y - points[i - 1].y) * scale.km) / scale.ratio;
    total += Math.hypot(dx, dy);
  }
  return total;
}

// Premiere carte avec une echelle ou tous les lieux sont places.
export function wbPlacesDistance(
  places: readonly string[],
  maps: readonly { pins?: Record<string, { x: number; y: number }>; scale?: WbMapScale }[]
): number | null {
  if (places.length < 2) return null;
  for (const map of maps) {
    const pins = map.pins;
    if (!map.scale || !pins || !places.every((id) => Boolean(pins[id]))) continue;
    return wbDistanceKm(places.map((id) => pins[id]), map.scale);
  }
  return null;
}

function decimal(value: number, lang: string): string {
  const text = String(value);
  return lang === "en" ? text : text.replace(".", ",");
}

export function wbFormatKm(km: number, lang: string): string {
  return decimal(km < 10 ? Math.round(km * 10) / 10 : Math.round(km), lang) + " km";
}

export function wbFormatTime(km: number, transport: WbTransport, lang: string): string {
  const hours = km / transport.speed;
  if (hours <= transport.hoursPerDay) {
    const minutes = Math.max(1, Math.round(hours * 60));
    if (minutes < 60) return String(minutes) + " min";
    const rest = minutes % 60;
    return String(Math.floor(minutes / 60)) + " h" + (rest ? " " + String(rest).padStart(2, "0") : "");
  }
  const days = Math.round((hours / transport.hoursPerDay) * 2) / 2;
  return decimal(days, lang) + (lang === "en" ? (days > 1 ? " days" : " day") : (days >= 2 ? " jours" : " jour"));
}
