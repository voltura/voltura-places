import { routeDistance, type RouteGeometry, type RoutePoint } from "../../shared/routes";

type Position = { latitude: number; longitude: number; accuracy: number };
type Vector = readonly [number, number, number];

function unit(latitude: number, longitude: number): Vector {
  const lat = (latitude * Math.PI) / 180;
  const lon = (longitude * Math.PI) / 180;

  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

function dot(a: Vector, b: Vector) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Vector, b: Vector): Vector {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function arc(from: RoutePoint, to: RoutePoint, start: number) {
  const a = unit(from[0], from[1]);
  const b = unit(to[0], to[1]);
  const perpendicular = cross(a, b);
  const length = Math.hypot(...perpendicular);
  const normal: Vector =
    length < 1e-12
      ? [0, 0, 0]
      : [perpendicular[0] / length, perpendicular[1] / length, perpendicular[2] / length];

  return {
    a,
    b,
    normal,
    tangent: cross(normal, a),
    angle: Math.atan2(length, dot(a, b)),
    start,
    distance: routeDistance(from, to),
    degenerate: length < 1e-12,
  };
}

// Precompute the recorded arcs once. Gaps contribute neither distance nor a
// candidate leg. A single fix beyond a gap has no line to project onto.
export function indexPath(geometry: RouteGeometry) {
  const legs: (ReturnType<typeof arc> & { segment: number })[] = [];
  let total = 0;
  for (const [index, segment] of geometry.segments.entries()) {
    for (let i = 1; i < segment.length; i++) {
      const leg = arc(segment[i - 1], segment[i], total);
      if (!leg.distance) {
        continue;
      }
      legs.push({ ...leg, segment: index });
      total += leg.distance;
    }
  }

  return { legs, total };
}

function project(leg: ReturnType<typeof arc>, fix: Vector) {
  const x = dot(fix, leg.a);
  const theta = Math.atan2(dot(fix, leg.tangent), x);
  if (!leg.degenerate && theta > 0 && theta < leg.angle) {
    return {
      along: leg.start + leg.distance * (theta / leg.angle),
      offset: Math.asin(Math.min(1, Math.abs(dot(fix, leg.normal)))) * 6371008.8,
    };
  }
  // Prefer an endpoint on a zero-length or antipodal leg. Taking the nearer
  // endpoint also works across the date line and on the far side of the globe.
  const end = dot(fix, leg.b) > x;
  const point = end ? leg.b : leg.a;

  return {
    along: leg.start + (end ? leg.distance : 0),
    offset: Math.atan2(Math.hypot(...cross(point, fix)), dot(point, fix)) * 6371008.8,
  };
}

// This is an estimate on the saved line, not distance travelled. At a
// switchback or crossing, suppress a misleading choice between distant legs.
export function pathProgress(path: ReturnType<typeof indexPath>, position: Position) {
  if (!path.legs.length || path.total < 1) {
    return null;
  }
  const fix = unit(position.latitude, position.longitude);
  const candidates = path.legs.map((leg) => project(leg, fix));
  const nearest = candidates.reduce((a, b) => (a.offset <= b.offset ? a : b));
  const uncertainty = Math.max(5, position.accuracy);
  const { along, offset } = nearest;
  // Compare separate local minima, not every nearby vertex on a densely
  // sampled straight line. Wider uncertainty can add plausible matches, but
  // must never turn two competing matches into a confident estimate.
  const ambiguous = candidates.some((other, i) => {
    if (
      other.offset > offset + uncertainty ||
      Math.abs(other.along - along) <= Math.min(30, path.total * 0.35)
    ) {
      return false;
    }
    const leg = path.legs[i];
    // An adjacent leg can suppress a projection at the shared vertex. It
    // cannot suppress an interior match, or the far end of a hairpin turn.
    const nearerAtStart =
      other.along <= leg.start + 1e-5 &&
      path.legs[i - 1]?.segment === leg.segment &&
      candidates[i - 1].offset < other.offset;
    const nearerAtEnd =
      other.along >= leg.start + leg.distance - 1e-5 &&
      path.legs[i + 1]?.segment === leg.segment &&
      candidates[i + 1].offset < other.offset;

    return !nearerAtStart && !nearerAtEnd;
  });
  const status =
    uncertainty > 50 || uncertainty * 2 >= path.total
      ? "poor"
      : offset > Math.max(30, uncertainty * 2)
        ? "away"
        : ambiguous
          ? "crossing"
          : "near";
  const remaining = Math.max(0, path.total - along);

  return { status, along, remaining, offset, total: path.total };
}
