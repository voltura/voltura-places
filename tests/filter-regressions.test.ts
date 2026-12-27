import { expect, test } from "vitest";
import { selectPlaces, categoryFilter } from "../src/client/foundation/library-selectors";
import { coordinateText, type LocalRecord, type PlaceRecord } from "../src/shared/model";

const state = { generation: 1, revision: 0, dirty: false, deleted: false };
const categories: LocalRecord[] = ["all", "other"].map((id) => ({
  ...state,
  id,
  kind: "category",
  value: { name: id === "all" ? "Cafe" : "Other", color: "blue" },
}));
const places: PlaceRecord[] = categories.map(({ id }) => ({
  ...state,
  kind: "place",
  id: "p-" + id,
  value: {
    name: "Tea",
    categoryId: id,
    latitude: 0,
    longitude: 0,
    accuracy: null,
    capturedAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    description: id === "all" ? "" : "By\nthe pond",
  },
}));
const input = {
  places,
  categories,
  visits: new Map(),
  search: "",
  filter: "all",
  visitFilter: "all",
  sort: "name",
  language: "en" as const,
  currentPosition: null,
};
test("category named all remains selectable independently of All", () => {
  expect(selectPlaces(input)).toHaveLength(2);
  expect(selectPlaces({ ...input, filter: categoryFilter("all") })).toEqual([places[0]]);
});
test("local search handles empty descriptions and line breaks", () => {
  expect(selectPlaces({ ...input, search: "Tea cafe" })).toEqual([places[0]]);
  expect(selectPlaces({ ...input, search: "by the pond" })).toEqual([places[1]]);
});
test.each([1e-8, -2.5e-7, 1e-16])("clipboard decimal %s can be pasted back", (n) => {
  expect(coordinateText(n)).not.toMatch(/e/);
  expect(Number(coordinateText(n))).toBe(n);
});
