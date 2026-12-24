import { test, expect } from "@playwright/test";
import { cleanWbDrawings } from "../../src/shared/wb-draw";
import { WB_TEMPLATES, buildWbTemplate } from "../../src/shared/wb-templates";

test("carte : les modeles restent entiers apres enregistrement", () => {
  expect(WB_TEMPLATES.length).toBeGreaterThanOrEqual(10);
  for (const ratio of [0.7, 1.6, 2.5]) {
    for (const model of WB_TEMPLATES) {
      const built = buildWbTemplate(model.id, ratio);
      expect(built).not.toBeNull();
      if (!built) continue;
      const saved = cleanWbDrawings({ main: { strokes: [], stamps: [], ...built } }, [])?.["main"];
      expect(saved?.floors).toEqual(built.floors);
      expect(saved?.walls).toEqual(built.walls);
      expect(saved?.items).toEqual(built.items);
    }
  }
});
