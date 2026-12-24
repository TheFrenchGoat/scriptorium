import { test, expect } from "@playwright/test";
import { comboFrom, resetShortcuts, setShortcut, shortcutAction, shortcutFreed, shortcutKey } from "../../src/renderer/lib/shortcuts";

const press = (key: string, shiftKey = false, altKey = false) => ({ ctrlKey: true, metaKey: false, shiftKey, altKey, key, code: "Key" + key.toUpperCase() });

test("raccourcis: combinaisons d origine", () => {
  resetShortcuts();
  expect(comboFrom(press("F", true))).toBe("Ctrl+Shift+F");
  expect(shortcutAction(press("b"))).toBe("bold");
  expect(shortcutAction(press("m", true))).toBe("comment");
  expect(shortcutKey(press("s", true), null)).toBe("");
});

test("raccourcis: modification, conflit et ancienne touche liberee", () => {
  resetShortcuts();
  expect(setShortcut("bold", "Ctrl+I")?.reason).toBe("used");
  expect(setShortcut("bold", "Ctrl+C")?.reason).toBe("reserved");
  expect(setShortcut("bold", "Ctrl+G")).toBeNull();
  expect(shortcutKey(press("g"), shortcutAction(press("g")))).toBe("b");
  expect(shortcutFreed(press("b"))).toBe(true);
  resetShortcuts();
  expect(shortcutFreed(press("b"))).toBe(false);
});
