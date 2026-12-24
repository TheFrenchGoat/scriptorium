import { test, expect } from "@playwright/test";
import { WB_TRANSPORTS, cleanWbMapScales, wbDistanceKm, wbFormatTime, wbParseKm, wbPlacesDistance } from "../../src/shared/wb-travel";

test("carte : echelle, distances en largeur et en hauteur", () => {
  const scale = { km: 100, ratio: 2 };
  expect(wbDistanceKm([{ x: 0, y: 0 }, { x: 1, y: 0 }], scale)).toBeCloseTo(100);
  expect(wbDistanceKm([{ x: 0, y: 0 }, { x: 0, y: 1 }], scale)).toBeCloseTo(50);
  const pins = { a: { x: 0, y: 0 }, b: { x: 0.5, y: 0 } };
  expect(wbPlacesDistance(["a", "b"], [{ pins }, { pins, scale }])).toBeCloseTo(50);
  expect(wbPlacesDistance(["a", "c"], [{ pins, scale }])).toBeNull();
});

test("carte : durees de trajet", () => {
  const [foot, , car] = WB_TRANSPORTS;
  expect(wbFormatTime(10, foot, "fr")).toBe("2 h");
  expect(wbFormatTime(90, foot, "fr")).toBe("3 jours");
  expect(wbFormatTime(40, car, "fr")).toBe("30 min");
});

test("carte : saisie et nettoyage de l echelle", () => {
  expect(wbParseKm("1 200")).toBe(1200);
  expect(wbParseKm("12,5")).toBe(12.5);
  expect(wbParseKm("-3")).toBeNull();
  expect(wbParseKm("abc")).toBeNull();
  expect(cleanWbMapScales({ main: { km: 800, ratio: 1.6 }, x: { km: -1 } })).toEqual({ main: { km: 800, ratio: 1.6 } });
  expect(cleanWbMapScales({})).toBeUndefined();
});
