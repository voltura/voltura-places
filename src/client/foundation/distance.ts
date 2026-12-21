export type DistanceUnits = "metric" | "imperial";
type Coordinates = { latitude: number; longitude: number };

export function distanceMetres(a: Coordinates, b: Coordinates) {
  const radians = Math.PI / 180;
  const longitudeDelta = b.longitude - a.longitude;
  if (a.latitude === b.latitude && (longitudeDelta % 360 === 0 || Math.abs(a.latitude) === 90)) {
    return 0;
  }
  const h =
    Math.sin(((b.latitude - a.latitude) * radians) / 2) ** 2 +
    Math.cos(a.latitude * radians) *
      Math.cos(b.latitude * radians) *
      Math.sin(((b.longitude - a.longitude) * radians) / 2) ** 2;

  return 6371000 * 2 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}

export const formatAccuracy = (metres: number, units: DistanceUnits) => {
  const value = units === "imperial" ? metres / 0.3048 : metres;
  // Compare the radius in metres to preserve exact feet without rounding
  // a genuinely larger radius down.
  const nearest = Math.round(value);
  const rounded =
    units === "imperial" ? nearest + Number(metres > nearest * 0.3048) : Math.ceil(value);

  return `±${rounded} ${units === "imperial" ? "ft" : "m"}`;
};

export function formatDistance(metres: number, units: DistanceUnits, language: string) {
  const imperial = units === "imperial";
  const scale = imperial ? 1609.344 : 1000;
  if (metres < (imperial ? scale / 10 : scale)) {
    return Math.round(metres / (imperial ? 0.3048 : 1)) + (imperial ? " ft" : " m");
  }

  return (
    (metres / scale).toLocaleString(language, { maximumFractionDigits: 1 }) +
    (imperial ? " mi" : " km")
  );
}

// Initial great-circle bearing, clockwise from geographical north.
export function bearing(a: Coordinates, b: Coordinates) {
  const rad = Math.PI / 180;
  const delta = (b.longitude - a.longitude) * rad;
  const lat = a.latitude * rad;
  const to = b.latitude * rad;

  return (
    (Math.atan2(
      Math.sin(delta) * Math.cos(to),
      Math.cos(lat) * Math.sin(to) - Math.sin(lat) * Math.cos(to) * Math.cos(delta),
    ) /
      rad +
      360) %
    360
  );
}
