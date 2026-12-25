import { expect, test } from "@playwright/test";
import { normalizeScreenplayExportDocument } from "../../src/shared/screenplay-export";

test("export scenario: la page de bible reste marquee apres verification", () => {
  const doc = normalizeScreenplayExportDocument({
    scenes: [{ number: 1, heading: "BIBLE", elements: [{ type: "action", text: "Jeanne" }], appendix: "first" }]
  });
  expect(doc.scenes[0]?.appendix).toBe("first");
});
