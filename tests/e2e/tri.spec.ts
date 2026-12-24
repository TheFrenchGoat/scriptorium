import { expect, test } from "@playwright/test";
import { countNovelWords, sortProjectNames } from "../../src/renderer/lib/project-sort";

const names = ["Zoe", "Projet 10", "Projet 2"];

test("tri des projets : nom, ouverture et mots", () => {
  const words = (name: string): number => (name === "Projet 2" ? 50 : name === "Zoe" ? 10 : 30);
  expect(sortProjectNames(names, "default", {}, words)).toEqual(names);
  expect(sortProjectNames(names, "name", {}, words)).toEqual(["Projet 2", "Projet 10", "Zoe"]);
  expect(sortProjectNames(names, "opened", { "Projet 2": 5, "Projet 10": 9 }, words)).toEqual(["Projet 10", "Projet 2", "Zoe"]);
  expect(sortProjectNames(names, "words", {}, words)).toEqual(["Projet 2", "Projet 10", "Zoe"]);
});

test("tri des projets : les balises ne comptent pas comme des mots", () => {
  expect(countNovelWords({ a: "<p>Un deux&nbsp;trois</p>", b: "<p></p>" })).toBe(3);
});
