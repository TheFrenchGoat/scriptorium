import { expect, test } from "@playwright/test";
import { sanitizeProjectData } from "../../src/shared/sanitize";
import { ProjectHistory } from "../../src/renderer/lib/project-history";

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

test("scenario: la suppression d'un commentaire de scene s'annule et se retablit", () => {
  const comment = { id: "cabc1234", text: "A revoir", excerpt: "une porte", created: 1 };
  const data: { chapterComments?: Record<string, (typeof comment)[]> } = {};
  const history = new ProjectHistory();
  history.record({ kind: "comment-delete", chapter: "s1", comment, index: 0, before: "", after: "", sceneData: () => data });
  const target = { chapters: null, scenes: null };
  expect(history.undo(target).status).toBe("ok");
  expect(data.chapterComments?.["s1"]?.length).toBe(1);
  expect(history.redo(target).status).toBe("ok");
  expect(data.chapterComments).toBeUndefined();
});
