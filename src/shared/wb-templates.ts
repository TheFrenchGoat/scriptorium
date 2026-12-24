// Modeles d interieurs tout prets. Les mesures sont en metres, puis adaptees a la carte.
import type { WbWall } from "./wb-draw";
import type { WbFloor, WbFloorKind, WbPiece, WbPieceKind } from "./wb-interior";

type Room = [WbFloorKind, number, number, number, number];
// Meuble, x, y, taille, quarts de tour.
type Item = [WbPieceKind, number, number, number, number];
export interface WbTemplate { id: string; name: [string, string]; w: number; h: number; rooms: Room[]; items: Item[] }

const door = (x: number, y: number, r: number): Item => ["door", x, y, 1.1, r];
const win = (x: number, y: number, r: number): Item => ["window", x, y, 1.2, r];
const desk = (x: number, y: number): Item[] => [["computer", x, y, 1.3, 0], ["chair", x, y + 0.8, 0.7, 2]];
const seats = (x: number, y: number): Item[] => [["table", x, y, 1.1, 0], ["chair", x - 0.8, y, 0.7, 3], ["chair", x + 0.8, y, 0.7, 1]];
const pupil = (x: number, y: number): Item[] => [["table", x, y, 1.2, 0], ["chair", x, y + 0.65, 0.65, 2]];

export const WB_TEMPLATES: WbTemplate[] = [
  { id: "flat", name: ["Appartement", "Flat"], w: 10, h: 8,
    rooms: [["wood", 0, 0, 6, 5], ["tile", 6, 0, 4, 3], ["tile", 6, 3, 4, 2], ["wood", 0, 5, 5, 3], ["tile", 5, 5, 5, 3]],
    items: [["sofa", 2.2, 0.8, 2.2, 0], ["table", 2.2, 2.2, 1.2, 0], ["tv", 2.2, 4.4, 1.6, 2], ["bookshelf", 5.6, 2.8, 1.4, 1], ["kitchen", 8, 0.45, 2.6, 0], ...seats(8, 2),
      ["toilet", 6.6, 3.6, 0.8, 0], ["shower", 8, 3.7, 1.1, 0], ["bathtub", 9.4, 4, 1.3, 0], ["bed", 1.2, 6.6, 2, 0], ["wardrobe", 3.8, 5.4, 1.5, 0], ["chest", 9.3, 7.4, 0.9, 0],
      door(3.5, 5, 0), door(6, 1.8, 1), door(6, 4, 3), door(5, 6.5, 3), door(7.5, 8, 2), win(3.8, 0, 0), win(9.2, 0, 0), win(0, 2.5, 1), win(0, 6.5, 1)] },
  { id: "house", name: ["Maison", "House"], w: 14, h: 10,
    rooms: [["wood", 0, 0, 7, 6], ["tile", 7, 0, 4, 4], ["tile", 11, 0, 3, 2], ["tile", 11, 2, 3, 4], ["stone", 7, 4, 4, 6], ["wood", 0, 6, 7, 4], ["wood", 11, 6, 3, 4]],
    items: [["fireplace", 0.4, 2.5, 1.6, 3], ["sofa", 2.6, 2.5, 2.4, 3], ["tv", 6.6, 2.5, 1.6, 1], ...seats(3.5, 4.8), ["kitchen", 9, 0.45, 2.8, 0], ...seats(9, 2.4),
      ["toilet", 12.5, 0.6, 0.8, 0], ["bathtub", 13.2, 3, 1.5, 0], ["shower", 13.2, 5.2, 1.2, 0], ["stairs", 10.2, 6.5, 1.6, 0],
      ["bed", 1.3, 8.6, 2.2, 0], ["wardrobe", 5.8, 6.5, 1.8, 0], ["computer", 5.8, 9.3, 1.4, 2], ["bed", 13, 8.8, 1.7, 0], ["chest", 11.7, 9.3, 0.9, 0],
      door(9, 10, 2), door(7, 5, 1), door(9, 4, 0), door(11, 1, 3), door(11, 5, 3), door(7, 8, 1), door(11, 8, 3), win(3.5, 0, 0), win(9, 0, 0), win(0, 8, 1), win(14, 8, 1), win(3.5, 10, 0)] },
  { id: "office", name: ["Bureau", "Office"], w: 14, h: 9,
    rooms: [["wood", 0, 0, 9, 9], ["tile", 9, 0, 5, 5], ["wood", 9, 5, 5, 4]],
    items: [...desk(1.5, 1.5), ...desk(4, 1.5), ...desk(6.5, 1.5), ...desk(1.5, 4.5), ...desk(4, 4.5), ...desk(6.5, 4.5), ["wardrobe", 0.9, 8.5, 1.6, 0],
      ["table", 11.5, 2.5, 3, 0], ["chair", 10.8, 1.2, 0.7, 0], ["chair", 12.2, 1.2, 0.7, 0], ["chair", 10.8, 3.8, 0.7, 2], ["chair", 12.2, 3.8, 0.7, 2], ["tv", 13.6, 2.5, 1.6, 1],
      ...desk(11.5, 6.6), ["bookshelf", 13.6, 7.5, 1.6, 1], door(4.5, 9, 2), door(9, 3, 3), door(9, 7, 3), win(2.5, 0, 0), win(6.5, 0, 0), win(11.5, 0, 0), win(0, 3, 1)] },
  { id: "class", name: ["Salle de classe", "Classroom"], w: 10, h: 9,
    rooms: [["tile", 0, 0, 10, 9]],
    items: [["computer", 5, 1.2, 1.8, 2], ["chair", 5, 0.4, 0.7, 0], ...pupil(2, 3.2), ...pupil(5, 3.2), ...pupil(8, 3.2), ...pupil(2, 5.2), ...pupil(5, 5.2), ...pupil(8, 5.2), ...pupil(2, 7.2), ...pupil(5, 7.2), ...pupil(8, 7.2),
      ["wardrobe", 8.8, 0.5, 1.6, 0], door(10, 1.5, 1), win(0, 2, 1), win(0, 4.5, 1), win(0, 7, 1)] },
  { id: "cafe", name: ["Caf\u00e9", "Caf\u00e9"], w: 12, h: 8,
    rooms: [["wood", 0, 0, 9, 8], ["tile", 9, 0, 3, 5], ["tile", 9, 5, 3, 3]],
    items: [["table", 7.4, 1.6, 2.6, 1], ["chair", 6.4, 1, 0.7, 3], ["chair", 6.4, 2.2, 0.7, 3], ...seats(2, 1.5), ...seats(2, 3.8), ...seats(2, 6.1), ...seats(5, 3.8), ...seats(5, 6.1),
      ["kitchen", 10.5, 0.45, 2.6, 0], ["barrel", 11.4, 4.4, 1, 0], ["toilet", 11.3, 5.7, 0.8, 0], door(5, 8, 2), door(9, 3.5, 1), door(9, 6.5, 1), win(2, 8, 0), win(7.5, 8, 0), win(0, 2.5, 1), win(0, 5, 1)] },
  { id: "hospital", name: ["Chambre d\u2019h\u00f4pital", "Hospital room"], w: 8, h: 6,
    rooms: [["tile", 0, 0, 6, 6], ["tile", 6, 0, 2, 3]],
    items: [["bed", 1.2, 1.3, 2, 0], ["bed", 4.2, 1.3, 2, 0], ["computer", 2.7, 0.5, 0.9, 0], ["chair", 2.6, 2.6, 0.7, 2], ["tv", 3, 5.6, 1.4, 2], ["wardrobe", 0.4, 4.5, 1.4, 3],
      ["toilet", 7.4, 0.6, 0.8, 0], ["shower", 7.3, 2.2, 1.2, 0], door(6, 1.8, 3), door(5, 6, 2), win(0, 2.5, 1)] },
  { id: "police", name: ["Commissariat", "Police station"], w: 14, h: 10,
    rooms: [["wood", 0, 0, 8, 6], ["tile", 0, 6, 8, 4], ["stone", 8, 0, 3, 4], ["stone", 8, 4, 3, 2], ["stone", 11, 0, 3, 3], ["stone", 11, 3, 3, 3], ["wood", 8, 6, 6, 4]],
    items: [...desk(1.6, 1.5), ...desk(4, 1.5), ...desk(6.4, 1.5), ...desk(1.6, 4), ...desk(4, 4), ["wardrobe", 6.8, 5.5, 1.6, 0],
      ["table", 4, 7.6, 2.4, 0], ["computer", 4, 7.3, 1, 0], ["chair", 1, 9.3, 0.7, 2], ["chair", 1.8, 9.3, 0.7, 2], ["chair", 2.6, 9.3, 0.7, 2],
      ["table", 9.5, 2, 1.4, 0], ["chair", 9.5, 1.2, 0.7, 0], ["chair", 9.5, 2.8, 0.7, 2], ["bed", 13.3, 1.1, 1.5, 0], ["toilet", 11.6, 0.6, 0.7, 0], ["bed", 13.3, 4.1, 1.5, 0], ["toilet", 11.6, 3.6, 0.7, 0],
      ...desk(11, 7.6), ["bookshelf", 13.6, 8.5, 1.6, 1], door(4, 10, 2), door(4, 6, 0), door(8, 5, 1), door(9.5, 4, 0), door(11, 2.2, 3), door(11, 5.2, 3), door(8, 8, 3), win(2.5, 0, 0), win(6, 0, 0), win(14, 8, 1)] },
  { id: "tavern", name: ["Taverne", "Tavern"], w: 12, h: 9,
    rooms: [["wood", 0, 0, 8, 9], ["stone", 8, 0, 4, 4], ["wood", 8, 4, 4, 5]],
    items: [["fireplace", 2.5, 0.35, 1.8, 0], ["table", 6.4, 2, 2.6, 1], ...seats(2, 2.6), ...seats(2, 4.8), ...seats(2, 7), ...seats(5, 4.8), ...seats(5, 7),
      ["barrel", 8.7, 0.7, 1, 0], ["barrel", 9.7, 0.7, 1, 0], ["barrel", 10.7, 0.7, 1, 0], ["table", 10, 2.6, 1.6, 0], ["stairs", 11.2, 5.4, 1.5, 0], ["bed", 9, 7.7, 1.7, 0], ["chest", 11.2, 8.3, 1, 0],
      door(4, 9, 2), door(8, 2.8, 1), door(8, 6, 3), win(1.5, 9, 0), win(6.5, 9, 0), win(0, 3.5, 1), win(0, 6, 1)] },
  { id: "castle", name: ["Ch\u00e2teau", "Castle"], w: 18, h: 13,
    rooms: [["stone", 0, 0, 5, 5], ["rug", 5, 0, 8, 7], ["wood", 13, 0, 5, 5], ["stone", 0, 5, 5, 8], ["stone", 5, 7, 8, 6], ["wood", 13, 5, 5, 8]],
    items: [["fireplace", 9, 0.35, 2.2, 0], ["chair", 9, 1.5, 1.2, 0], ["table", 9, 4, 4.5, 1], ["chair", 7.4, 2.8, 0.8, 3], ["chair", 7.4, 4, 0.8, 3], ["chair", 7.4, 5.2, 0.8, 3], ["chair", 10.6, 2.8, 0.8, 1], ["chair", 10.6, 4, 0.8, 1], ["chair", 10.6, 5.2, 0.8, 1],
      ["fireplace", 0.35, 2, 1.8, 3], ["table", 2.8, 2.5, 2, 0], ["barrel", 0.8, 4.3, 1, 0], ["barrel", 1.9, 4.3, 1, 0], ["bed", 15.5, 1.6, 2.8, 0], ["chest", 17.2, 4.2, 1.2, 0], ["wardrobe", 13.5, 2.5, 1.8, 3],
      ["chest", 0.8, 12.2, 1.2, 0], ["chest", 2.2, 12.2, 1.2, 0], ["wardrobe", 0.4, 8, 2, 3], ["bookshelf", 17.6, 7, 2, 1], ["bookshelf", 17.6, 9.5, 2, 1], ["table", 15, 9, 1.8, 0], ["chair", 15, 10, 0.8, 2], ["stairs", 6, 11.8, 1.8, 0], ["stairs", 12, 11.8, 1.8, 0],
      door(9, 13, 2), door(9, 7, 2), door(5, 3, 3), door(13, 3, 1), door(2.5, 5, 0), door(5, 10, 3), door(13, 10, 1), win(2.5, 0, 0), win(6.5, 0, 0), win(11.5, 0, 0), win(15.5, 0, 0)] },
  { id: "dungeon", name: ["Donjon", "Dungeon"], w: 14, h: 11,
    rooms: [["stone", 0, 0, 3, 3], ["stone", 3, 0, 3, 3], ["stone", 6, 0, 3, 3], ["stone", 0, 3, 9, 2], ["stone", 9, 0, 5, 5], ["stone", 0, 5, 6, 6], ["stone", 6, 5, 8, 6]],
    items: [["bed", 0.8, 1.1, 1.4, 0], ["bed", 3.8, 1.1, 1.4, 0], ["bed", 6.8, 1.1, 1.4, 0], ["table", 11.5, 2, 1.8, 0], ["chair", 11.5, 1, 0.8, 0], ["barrel", 13.3, 0.7, 1, 0], ["fireplace", 13.65, 3, 1.6, 1],
      ["chest", 1, 10, 1.3, 0], ["chest", 2.6, 10, 1.3, 0], ["chest", 4.2, 10, 1.3, 0], ["barrel", 0.8, 6, 1, 0], ["stairs", 13, 9.5, 1.8, 0], ["table", 9, 8, 2.2, 0],
      door(1.5, 3, 0), door(4.5, 3, 0), door(7.5, 3, 0), door(9, 4, 1), door(3, 5, 0), door(7.5, 5, 0), door(6, 8, 3)] },
  { id: "spaceship", name: ["Vaisseau spatial", "Spaceship"], w: 8, h: 15,
    rooms: [["metal", 2, 0, 4, 3], ["metal", 0, 3, 8, 4], ["metal", 0, 7, 3, 5], ["metal", 3, 7, 2, 5], ["metal", 5, 7, 3, 5], ["metal", 1, 12, 6, 3]],
    items: [["console", 4, 0.6, 2.4, 0], ["pilot", 3, 1.8, 0.9, 0], ["pilot", 5, 1.8, 0.9, 0], ["table", 2, 5, 1.8, 0], ["chair", 0.8, 5, 0.7, 3], ["chair", 3.2, 5, 0.7, 1], ["kitchen", 6.5, 3.5, 2.4, 0], ["sofa", 6.5, 6.3, 2, 2],
      ["bed", 0.8, 8.2, 1.7, 0], ["bed", 0.8, 10.6, 1.7, 0], ["wardrobe", 2.3, 11.5, 1, 0], ["cryo", 5.9, 8.2, 1.6, 0], ["cryo", 7.1, 8.2, 1.6, 0], ["cryo", 5.9, 10.8, 1.6, 0], ["cryo", 7.1, 10.8, 1.6, 0],
      ["console", 4, 14.4, 2, 2], ["barrel", 1.7, 12.8, 1, 0], ["barrel", 6.3, 12.8, 1, 0], door(4, 3, 0), door(4, 7, 0), door(3, 9.5, 1), door(5, 9.5, 1), door(4, 12, 0), win(4, 0, 0)] },
  { id: "lab", name: ["Laboratoire", "Laboratory"], w: 12, h: 8,
    rooms: [["tile", 0, 0, 8, 8], ["metal", 8, 0, 4, 4], ["tile", 8, 4, 4, 4]],
    items: [["table", 2.5, 2, 2.4, 0], ["computer", 2.5, 1.2, 1, 0], ["chair", 2.5, 3, 0.7, 2], ["table", 5.5, 2, 2.4, 0], ["chair", 5.5, 3, 0.7, 2], ["table", 2.5, 5.5, 2.4, 0], ["computer", 5.5, 5.5, 1.3, 0], ["chair", 5.5, 6.3, 0.7, 2], ["wardrobe", 0.4, 6.5, 1.4, 3],
      ["console", 10, 0.6, 2, 0], ["cryo", 9, 2.5, 1.4, 0], ["cryo", 11, 2.5, 1.4, 0], ["shower", 11.3, 4.8, 1.1, 0], ["wardrobe", 11.2, 7.5, 1.4, 0], ["bookshelf", 9.5, 7.7, 1.4, 2], door(4, 8, 2), door(8, 2, 3), door(8, 6, 3), win(2, 0, 0), win(6, 0, 0)] }
];

const round = (value: number): number => Math.round(value * 10000) / 10000;

// Centre le modele sur la carte (ratio = largeur / hauteur) en gardant ses proportions.
export function buildWbTemplate(id: string, ratio: number): { floors: WbFloor[]; walls: WbWall[]; items: WbPiece[] } | null {
  const model = WB_TEMPLATES.find((entry) => entry.id === id);
  if (!model || !(ratio > 0)) return null;
  const scale = Math.min(0.88 / model.w, 0.88 / (model.h * ratio));
  const px = (x: number): number => round((1 - model.w * scale) / 2 + x * scale);
  const py = (y: number): number => round((1 - model.h * scale * ratio) / 2 + y * scale * ratio);
  const floors = model.rooms.map(([k, x, y, w, h]) => ({ k, x: px(x), y: py(y), w: round(w * scale), h: round(h * scale * ratio) }));
  const walls = new Map<string, WbWall>();
  for (const [, x, y, w, h] of model.rooms) {
    for (const [ax, ay, bx, by] of [[x, y, x + w, y], [x + w, y, x + w, y + h], [x, y + h, x + w, y + h], [x, y, x, y + h]] as const) {
      walls.set([ax, ay, bx, by].join(","), { x1: px(ax), y1: py(ay), x2: px(bx), y2: py(by), w: round(Math.min(0.008, scale * 0.16)) });
    }
  }
  const items = model.items.map(([k, x, y, size, r]) => ({ k, x: px(x), y: py(y), w: round(size * scale), r }));
  return { floors, walls: Array.from(walls.values()), items };
}
