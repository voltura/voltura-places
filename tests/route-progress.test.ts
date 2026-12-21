import { it, expect } from "vitest";
import { indexPath, pathProgress } from "../src/client/foundation/route-progress";
import type { RoutePoint } from "../src/shared/routes";

const point = (lat: number, lon: number): RoutePoint => [lat, lon, 1, 3];

const path = (...segments: RoutePoint[][]) => indexPath({ version: 1, segments });

const fix = (latitude: number, longitude: number, accuracy = 4) => ({
  latitude,
  longitude,
  accuracy,
});

it("projects between GPS fixes and clamps at the ends", () => {
  const trail = path([point(0, 0), point(0, 0.01)]);
  const middle = pathProgress(trail, fix(0.0001, 0.005))!;
  expect(middle.status).toBe("near");
  expect(middle.along).toBeCloseTo(556, 0);
  expect(middle.remaining).toBeCloseTo(middle.along);
  expect(middle.offset).toBeCloseTo(11.12, 1);
  expect(pathProgress(trail, fix(0, -0.01))?.along).toBe(0);
  expect(pathProgress(trail, fix(0, 0.0101))?.remaining).toBe(0);
});
it("never fills a paused segment or infers progress from a solitary point", () => {
  const trail = path([point(0, 0), point(0, 0.001)], [point(0, 0.01), point(0, 0.011)]);
  expect(trail.total).toBeCloseTo(222.39, 1);
  expect(pathProgress(trail, fix(0, 0.005))?.status).toBe("away");
  expect(pathProgress(path([point(0, 0)]), fix(0, 0))).toBe(null);
  expect(pathProgress(path([point(0, 0), point(0, 0)]), fix(0, 0))).toBe(null);
});
it("flags a crossing, a return along the same trail and a weak fix", () => {
  const loop = path([
    point(-0.01, -0.01),
    point(0.01, 0.01),
    point(-0.01, 0.01),
    point(0.01, -0.01),
  ]);
  expect(pathProgress(loop, fix(0, 0))?.status).toBe("crossing");
  const retraced = path([point(0, 0), point(0.02, 0), point(0, 0)]);
  expect(pathProgress(retraced, fix(0.005, 0))?.status).toBe("crossing");
  expect(pathProgress(retraced, fix(0.005, 0, 90))?.status).toBe("poor");
});
it("uses the short spherical arc across the date line", () => {
  const trail = path([point(0, 179.99), point(0, -179.99)]);
  const middle = pathProgress(trail, fix(0, 180))!;
  expect(middle.along).toBeCloseTo(1111.95, 1);
  expect(middle.offset).toBeCloseTo(0);
  expect(pathProgress(trail, fix(0, 0))?.status).toBe("away");
});
it("keeps the estimate finite at poles and only uses endpoints for antipodes", () => {
  const pole = pathProgress(path([point(89, 0), point(89, 180)]), fix(90, 14))!;
  expect(pole.offset).toBeCloseTo(0);
  expect(pole.along).toBeCloseTo(pole.remaining);
  expect(pathProgress(path([point(0, 0), point(0, 180)]), fix(0, 90))?.status).toBe("away");
});

it("ignores an isolated post-gap fix beside the user", () => {
  const trail = path([point(0.01, 0), point(0.02, 0)], [point(0, 0)]);
  const result = pathProgress(trail, fix(0, 0))!;
  expect(result.status).toBe("away");
  expect(result.offset).toBeGreaterThan(1100);
  expect(result.remaining).toBeGreaterThan(1100);
});
it("does not become more confident when accuracy declines on a short return walk", () => {
  const trail = path([point(0, 0), point(0, 0.0005), point(0, 0)]);
  for (const accuracy of [5, 20, 40]) {
    expect(pathProgress(trail, fix(0, 0, accuracy))?.status).toBe("crossing");
  }
  const straight = path(Array.from({ length: 101 }, (_, i) => point(0, i * 0.00001)));
  expect(pathProgress(straight, fix(0, 0.00049, 40))?.status).toBe("near");
});

it("suppresses jitter between the two nearby ends of a sparse hairpin", () => {
  const trail = path([point(0, 0), point(0, 0.0005), point(0.00002, 0)]);
  for (const lat of [0.000009, 0.000011]) {
    expect(pathProgress(trail, fix(lat, 0, 5))?.status).toBe("crossing");
  }
  const straight = path([point(0, 0), point(0, 0.001), point(0, 0.002)]);
  expect(pathProgress(straight, fix(0, 0.00068, 40))?.status).toBe("near");
});
