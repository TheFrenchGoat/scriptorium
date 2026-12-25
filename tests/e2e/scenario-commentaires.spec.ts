import { expect, test } from "@playwright/test";
import { sanitizeProjectData } from "../../src/shared/sanitize";

test("scenario: un commentaire de scene est conserve a la relecture", () => {
  const data = sanitizeProjectData({
    projectType: "screenplay",
    chapters: {},
    world: {},
    screenplay: { scenes: [{ id: "s1", workingTitle: "", elements: [] }] },
    chapterComments: { s1: [{ id: "cabc1234", text: "A revoir", excerpt: "une porte", created: 1 }] }
  });
  expect(data.chapterComments?.["s1"]?.[0]?.excerpt).toBe("une porte");
});
