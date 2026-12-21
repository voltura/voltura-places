import { starters, type Entity, type LocalRecord } from "../../shared/model";
import { canonicalGeometry, type RoutePoint } from "../../shared/routes";
import { visitEntity } from "../../shared/visits";
import type { Workspace } from "./library-types";

// Illustrative examples. The coordinates and pictures are not travel guidance.
// Keep the data in memory. This module never opens an account or a local store.
const urls = {
  lunch: new URL("../examples/lunch.jpg", import.meta.url).href,
  lookout: new URL("../examples/lookout.jpg", import.meta.url).href,
  chanterelles: new URL("../examples/chanterelles.jpg", import.meta.url).href,
  trailhead: new URL("../examples/trailhead.jpg", import.meta.url).href,
  lake: new URL("../examples/lake.jpg", import.meta.url).href,
  cafe: new URL("../examples/cafe.jpg", import.meta.url).href,
  trail: new URL("../examples/trail.jpg", import.meta.url).href,
  jetty: new URL("../examples/jetty.jpg", import.meta.url).href,
};
// Hand-authored illustration around the lake. No recorded GPS or directions.
const trail = [
  [59.290195, 18.1598],
  [59.29026, 18.159456],
  [59.290326, 18.158984],
  [59.290458, 18.158469],
  [59.290545, 18.157954],
  [59.29048, 18.15731],
  [59.290501, 18.156409],
  [59.290523, 18.155723],
  [59.290545, 18.154821],
  [59.290699, 18.154135],
  [59.29083, 18.15392],
  [59.291049, 18.154092],
  [59.291225, 18.154392],
  [59.291422, 18.154564],
  [59.291575, 18.154864],
  [59.291816, 18.155251],
  [59.291882, 18.15568],
  [59.291948, 18.156323],
  [59.292079, 18.156838],
  [59.292233, 18.157225],
  [59.292518, 18.157268],
  [59.292825, 18.157439],
  [59.293109, 18.157911],
  [59.293219, 18.158383],
  [59.293394, 18.158555],
  [59.293679, 18.158641],
  [59.294117, 18.158598],
  [59.29438, 18.158383],
  [59.294665, 18.158469],
  [59.294884, 18.158813],
  [59.294972, 18.159156],
  [59.294928, 18.1598],
  [59.294994, 18.160787],
  [59.294994, 18.161602],
  [59.295147, 18.162417],
  [59.295388, 18.162761],
  [59.295673, 18.163233],
  [59.29552, 18.16349],
  [59.295542, 18.163791],
  [59.295914, 18.163919],
  [59.296002, 18.164434],
  [59.296177, 18.165035],
  [59.296418, 18.165507],
  [59.296396, 18.16628],
  [59.296177, 18.167009],
  [59.296024, 18.167524],
  [59.295805, 18.168168],
  [59.295586, 18.168254],
  [59.295213, 18.168168],
  [59.294884, 18.168254],
  [59.2946, 18.168383],
  [59.2946, 18.168855],
  [59.294643, 18.169541],
  [59.294512, 18.170013],
  [59.294249, 18.170099],
  [59.293898, 18.169971],
  [59.293635, 18.170228],
  [59.293394, 18.170614],
  [59.293109, 18.170915],
  [59.292803, 18.17143],
  [59.292408, 18.172116],
  [59.292014, 18.172803],
  [59.291619, 18.173275],
  [59.29129, 18.173232],
  [59.291006, 18.173361],
  [59.290786, 18.17306],
  [59.290436, 18.173232],
  [59.28991, 18.17379],
  [59.289822, 18.174176],
  [59.289734, 18.17452],
  [59.289362, 18.174648],
  [59.289055, 18.175035],
  [59.288836, 18.175764],
  [59.288748, 18.176365],
  [59.288814, 18.177137],
  [59.288551, 18.178082],
  [59.288397, 18.178682],
  [59.288463, 18.17924],
  [59.288354, 18.180099],
  [59.288069, 18.180571],
  [59.287762, 18.181],
  [59.287367, 18.181472],
  [59.286929, 18.182116],
  [59.286622, 18.182287],
  [59.286337, 18.182716],
  [59.286118, 18.182287],
  [59.286162, 18.181944],
  [59.28614, 18.181171],
  [59.286206, 18.180442],
  [59.286249, 18.17997],
  [59.286118, 18.179455],
  [59.285899, 18.179197],
  [59.285789, 18.178811],
  [59.285921, 18.178167],
  [59.286118, 18.177309],
  [59.286337, 18.176236],
  [59.286534, 18.175077],
  [59.28671, 18.173876],
  [59.286951, 18.172503],
  [59.287214, 18.171258],
  [59.287433, 18.170271],
  [59.287586, 18.169498],
  [59.287718, 18.168769],
  [59.288244, 18.168383],
  [59.288419, 18.167825],
  [59.288529, 18.167095],
  [59.288639, 18.166366],
  [59.288682, 18.165636],
  [59.288814, 18.164563],
  [59.288836, 18.163877],
  [59.28877, 18.162932],
  [59.288902, 18.161945],
  [59.288945, 18.161302],
  [59.28923, 18.160744],
  [59.289537, 18.160357],
  [59.289756, 18.160186],
  [59.289888, 18.1598],
  [59.290195, 18.1598],
];

export async function exampleLibrary(sv: boolean) {
  const water = sv ? "Vid vattnet" : "By the water";
  const weekend = sv ? "Helgturer" : "Weekends";
  const samples = [
    [
      "lake",
      "Källtorpssjön",
      "Källtorpssjön",
      "Swim from the rocks",
      "Bad från klipporna",
      "outdoors",
      59.292649,
      18.167782,
      "visited",
      [water, weekend],
    ],
    [
      "trail",
      "Forest loop",
      "Skogsslingan",
      "Start by the pines",
      "Start vid tallarna",
      "route",
      0,
      0,
      "visited",
      [weekend],
    ],
    [
      "cafe",
      "Garden café",
      "Trädgårdskaféet",
      "Fresh cinnamon buns",
      "Nybakta bullar",
      "food",
      59.3075,
      18.1555,
      "want",
      [weekend],
    ],
    [
      "jetty",
      "The old jetty",
      "Gamla bryggan",
      "Picnic at sunset",
      "Picknick i kvällssol",
      "outdoors",
      59.2772,
      18.1367,
      "want",
      [water],
    ],
    [
      "trailhead",
      "Trail parking",
      "Parkering vid leden",
      "Near the entrance",
      "Nära entrén",
      "parking",
      59.2909,
      18.15,
      "none",
      [],
    ],
    [
      "chanterelles",
      "Chanterelle clearing",
      "Kantarellgläntan",
      "Under the old pines",
      "Under tallarna",
      "mushrooms",
      59.2967,
      18.1905,
      "visited",
      [],
    ],
    [
      "lookout",
      "Rocky lookout",
      "Utsiktsklippan",
      "Great view across the lake",
      "Fin utsikt över sjön",
      "outdoors",
      59.3019,
      18.1231,
      "none",
      [weekend],
    ],
    [
      "lunch",
      "Lunch stop",
      "Lunchställe",
      "Outdoor tables by the water",
      "Utebord vid vattnet",
      "food",
      59.2813,
      18.1938,
      "none",
      [water],
    ],
  ] as const;

  const records: LocalRecord[] = [];
  const images = new Map<string, string>();

  function include(entity: Entity) {
    records.push({ ...entity, generation: 0, dirty: false, deleted: false, revision: 0 });
  }

  for (const starter of starters) {
    include(starter);
  }
  const duration = 57 * 60000;
  const routeTime = Date.UTC(2026, 7, 21, 9);
  const points = trail.map(([lat, lon], i): RoutePoint => [
    lat,
    lon,
    routeTime + Math.round((duration * i) / (trail.length - 1)),
    7,
  ]);
  const route = await canonicalGeometry({ version: 1, segments: [points] });
  for (const [
    index,
    [image, enName, svName, enNote, svNote, categoryId, latitude, longitude, status, collections],
  ] of samples.entries()) {
    const id = crypto.randomUUID();
    const timestamp = Date.UTC(2026, 7, 23 - index * 2, 9);
    const capturedAt = new Date(timestamp).toISOString();
    const base = {
      name: sv ? svName : enName,
      description: sv ? svNote : enNote,
      categoryId,
      capturedAt,
      updatedAt: capturedAt,
      latitude,
      longitude,
      accuracy: 7,
      photoId: id,
    };
    images.set(id, urls[image]);
    if (categoryId === "route") {
      const value = {
        ...base,
        ...route.summary,
        geometryId: route.id,
        duration,
        startedAt: capturedAt,
        stoppedAt: new Date(timestamp + duration).toISOString(),
      };
      include({ id, kind: "route", value });
    } else {
      include({ id, kind: "place", value: base });
    }
    include(await visitEntity("guest", id, status, [...collections]));
  }
  const workspace: Workspace = { key: "guest", records, reconciled: true };
  const coords = {
    latitude: 59.296396,
    longitude: 18.165464,
    accuracy: 7,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
    toJSON() {
      return { ...this };
    },
  };
  const position: GeolocationPosition = {
    coords,
    timestamp: routeTime,
    toJSON() {
      return { coords, timestamp: routeTime };
    },
  };

  return { workspace, images, geometry: { [route.id]: route.geometry }, position };
}

export type Examples = Awaited<ReturnType<typeof exampleLibrary>>;
