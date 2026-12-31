// Une carte faite avec la 1.11 ressort identique de la relecture : rien de perdu, rien d ajoute.
import { expect, test } from "@playwright/test";
import { cleanWbDrawings } from "../../src/shared/wb-draw";
import { cleanWbMapScales } from "../../src/shared/wb-travel";

// Listes de la 1.11, recopiees : elles ne doivent jamais suivre celles du code.
const TERRAINS = ["sea", "grass", "forest", "sand", "snow", "road", "river", "rail"];
const STAMPS = ["mountain", "tree", "house", "castle", "bridge", "tower", "ruins", "boat", "village", "building", "school", "hospital", "station", "factory", "airport", "planet", "ringed", "moon", "sun", "asteroids", "orbital", "dome", "spire", "spaceport", "ship"];
const FLOORS = ["wood", "stone", "tile", "rug", "metal"];
const FURNITURE = ["door", "bed", "table", "chair", "chest", "stairs", "window", "fireplace", "wardrobe", "bookshelf", "barrel", "bathtub", "sofa", "kitchen", "computer", "tv", "shower", "toilet", "console", "pilot", "cryo"];

test("compatibilite: une carte complete de la 1.11 reste identique", () => {
  const p = [0.1, 0.1, 0.5, 0.1, 0.5, 0.5];
  const drawing = {
    strokes: TERRAINS.map((t) => ({ t, w: 0.05, p })),
    stamps: STAMPS.map((k, n) => ({ k, x: 0.5, y: 0.5, w: 0.05, ...(n % 4 ? { r: n % 4 } : {}) })),
    walls: [{ x1: 0.1, y1: 0.1, x2: 0.5, y2: 0.1, w: 0.008 }],
    texts: [{ x: 0.5, y: 0.5, w: 0.034, s: "Royaume" }],
    lands: [{ p }],
    zones: [{ p, c: 3, n: "Nord" }, { p, c: 0 }],
    noSea: true,
    decor: { title: false, compass: { x: 0.9, y: 0.9 } },
    floors: FLOORS.map((k) => ({ k, x: 0.1, y: 0.1, w: 0.2, h: 0.2 })),
    items: FURNITURE.map((k, n) => ({ k, x: 0.5, y: 0.5, w: 0.07, r: n % 4 }))
  };
  const all = { main: drawing, old: { ...drawing, style: "parchment" }, sky: { ...drawing, style: "space" }, bare: { strokes: [], stamps: [], style: "parchment" } };
  expect(cleanWbDrawings(all, ["old", "sky", "bare"])).toEqual(all);
  const scales = { main: { km: 800, ratio: 1.6 } };
  expect(cleanWbMapScales(scales)).toEqual(scales);
});
