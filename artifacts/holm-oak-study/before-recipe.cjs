var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// <stdin>
var stdin_exports = {};
__export(stdin_exports, {
  composeMediterranean: () => composeMediterranean,
  mediterraneanCommunity: () => mediterraneanCommunity,
  mediterraneanHeight: () => mediterraneanHeight,
  mediterraneanMatte: () => mediterraneanMatte,
  mediterraneanPalette: () => mediterraneanPalette,
  mediterraneanReferenceCamera: () => mediterraneanReferenceCamera,
  referenceSoilSampler: () => referenceSoilSampler
});
module.exports = __toCommonJS(stdin_exports);

// src/lib/forest/cork-oak-hero.ts
var T = __toESM(require("three"));

// src/lib/forest/random.ts
function hashSeed(value) {
  let h = 2166136261;
  for (const c of value) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function randomSource(seed) {
  let state = hashSeed(seed);
  return () => {
    state += 1831565813;
    let t = state;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// src/lib/forest/cork-oak-hero.ts
function corkOakHero(source, position) {
  const random = randomSource(source.seed + "|cork-oak-hero-v1"), segments = [], sprays = [];
  let pathId = 0;
  const tuple = (p) => p.toArray(), vec = (p) => new T.Vector3(...p);
  const path = (points, radius, endRadius, depth, parentPathId) => {
    const curve = new T.CatmullRomCurve3(points.map(vec)), id = pathId++, steps = depth < 2 ? 12 : 6;
    for (let i = 0; i < steps; i++) {
      const a = i / steps, b = (i + 1) / steps, rad = (t) => endRadius + (radius - endRadius) * Math.pow(1 - t, 1.4);
      segments.push({ a: tuple(curve.getPoint(a)), b: tuple(curve.getPoint(b)), r0: rad(a), r1: rad(b), depth, pathId: id, parentPathId, tangentA: tuple(curve.getTangent(a)), tangentB: tuple(curve.getTangent(b)), capEnd: i === steps - 1 });
    }
    return { curve, id };
  };
  const trunk = path([[0, -0.06, 0], [-0.18, 0.43, 0.06], [0.12, 1.05, -0.08], [0.02, 1.62, 0]], 0.57, 0.34, 0);
  const arms = [[[1, 1.86, 0.15], [2.55, 2.62, -0.12], [3.7, 3.65, -0.35]], [[-1.15, 2, 0.15], [-2.2, 2.8, 0.42], [-3.85, 3.42, 0.15]], [[-0.35, 2.57, -0.2], [0.56, 3.65, -0.75], [0.2, 4.67, -1.05]], [[0.35, 2.16, -1.13], [-0.85, 2.94, -2.25], [-1.25, 4.04, -3]]];
  arms.forEach((control, arm) => {
    const start = trunk.curve.getPoint(0.68 + arm * 0.085), jitter = (p) => [p[0] + (random() - 0.5) * 0.22, p[1] + (random() - 0.5) * 0.2, p[2] + (random() - 0.5) * 0.25], primary = path([tuple(start), ...control.map(jitter)], 0.3 - arm * 0.018, 0.055, 1, trunk.id);
    for (let shoot = 0; shoot < 5; shoot++) {
      const t = 0.35 + shoot * 0.145, root = primary.curve.getPoint(t), tangent = primary.curve.getTangent(t), side = new T.Vector3(-tangent.z, 0, tangent.x).normalize().multiplyScalar(shoot % 2 ? -1 : 1), reach = 1.05 + random() * 0.7, rise = 0.65 + random() * 0.7;
      const end = root.clone().addScaledVector(side, reach).addScaledVector(tangent, 0.45 + random() * 0.45).add(new T.Vector3(0, rise, 0)), bend = root.clone().lerp(end, 0.48).add(new T.Vector3((random() - 0.5) * 0.45, -0.16 + random() * 0.43, (random() - 0.5) * 0.35));
      const secondary = path([tuple(root), tuple(bend), tuple(end)], 0.08 + (1 - t) * 0.055, 0.014, 2, primary.id);
      for (let twig = 0; twig < 3; twig++) {
        const u = 0.42 + twig * 0.24, a = secondary.curve.getPoint(u), azimuth = random() * Math.PI * 2, length = 0.52 + random() * 0.55, b = a.clone().add(new T.Vector3(Math.cos(azimuth) * length, 0.32 + random() * 0.58, Math.sin(azimuth) * length)), middle = a.clone().lerp(b, 0.52).add(new T.Vector3((random() - 0.5) * 0.2, (random() - 0.5) * 0.2, (random() - 0.5) * 0.18));
        const terminal = path([tuple(a), tuple(middle), tuple(b)], 0.025, 4e-3, 3, secondary.id);
        for (let node = 0; node < 5; node++) for (let fan = 0; fan < 3; fan++) {
          const along = 0.28 + node * 0.17, anchor = terminal.curve.getPoint(along), angle = azimuth + fan * 2.399 + node * 0.8, offset = 0.1 + random() * 0.18, center = anchor.clone().add(new T.Vector3(Math.cos(angle) * offset, (random() - 0.3) * 0.18, Math.sin(angle) * offset));
          const normal = new T.Vector3(Math.cos(angle) * 0.65, 0.5 + random() * 0.6, Math.sin(angle) * 0.65).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), normal).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), random() * 6.283));
          sprays.push({ position: tuple(center), rotation: q.toArray(), size: 0.62 + random() * 0.4, tint: new T.Color("#a3aa84").lerp(new T.Color("#d9d6a3"), random() * 0.42).getStyle() });
        }
      }
    }
  });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.399;
    path([[Math.cos(a) * 0.79, -0.08, Math.sin(a) * 0.79], [Math.cos(a) * 0.4, 0.12, Math.sin(a) * 0.4], [0, 0.4, 0]], 0.11, 0.12, 1);
  }
  return { source, position, segments, sprays, height: Math.max(...segments.map((s) => s.b[1])) + 0.6 };
}

// <stdin>
var T7 = __toESM(require("three"));

// src/lib/forest/wave2-temperate-concept.ts
var T6 = __toESM(require("three"));

// src/lib/forest/wave2-shared.ts
var T5 = __toESM(require("three"));

// src/lib/forest/library.ts
var THREE3 = __toESM(require("three"));

// src/lib/studio/groups.ts
var import_three5 = require("three");

// src/lib/forest/painterly.ts
var import_three = require("three");

// src/lib/studio/hierarchy.ts
var import_three2 = require("three");

// src/lib/studio/growth-profile.ts
var import_three3 = require("three");

// src/lib/studio/species-v1.ts
var import_three4 = require("three");
var batchSpecies = {
  "avicennia": { branching: { leaders: 3, forkHeight: 0.17, leaderSpread: 2.4, secondaryStart: 0.18, crownLean: 0.22 }, name: "Grey mangrove", scientificName: "Avicennia marina", height: 8, radius: 5.2, trunk: 0.32, base: 0.12, branches: 8, form: "emergent", bark: "#959581", conifer: false, leafShape: "small-oval", roots: { "kind": "pencil", "count": 18, "reach": 3.6, "height": 0.6 }, emergent: { leaderTop: 0.63, rise: 0.14, secondaryRise: 0.2, forks: 3, clusterSize: 1.1, trunkTaper: 0.63, limb: 0.4, buttressCount: 0, buttressHeight: 1, buttressReach: 0, architecture: { radiusProfile: [0.9, 1, 0.4], initiationBias: 1.15, dominance: 0.33, curvature: 0.24, apicalBias: 0.3, fanAngle: 1.1, occupancy: 0.94, leafInterval: [0.15, 0.98] } } },
  "red-mangrove": { hierarchy: { persistence: 0.55, phototropism: 0.07, gravitropism: 0.06, curvature: 0.12, tertiaryFrequency: 0.4 }, branching: { leaders: 2, forkHeight: 0.18, leaderSpread: 1.5, secondaryStart: 0.2 }, name: "Red mangrove", scientificName: "Rhizophora mangle", height: 11, radius: 5.8, trunk: 0.46, base: 0.15, branches: 8, form: "emergent", bark: "#776e5a", conifer: false, leafShape: "leathery", roots: { "kind": "prop", "count": 10, "reach": 4, "height": 3.8, structuralCount: 6 }, emergent: { leaderTop: 0.7, rise: 0.09, secondaryRise: 0.12, forks: 3, clusterSize: 1.55, trunkTaper: 0.63, limb: 0.4, buttressCount: 0, buttressHeight: 1, buttressReach: 0, architecture: { radiusProfile: [0.9, 1, 0.4], initiationBias: 1.15, dominance: 0.24, curvature: 0.26, apicalBias: 0.3, fanAngle: 1.1, occupancy: 0.94, leafInterval: [0.15, 0.98] } } },
  "stilt-mangrove": { hierarchy: { persistence: 0.65, phototropism: 0.16, gravitropism: 0.03, curvature: 0.07, tertiaryFrequency: 0.28 }, branching: { leaders: 1, forkHeight: 0, leaderSpread: 0.35, secondaryStart: 0.18 }, name: "Stilt-root mangrove", scientificName: "Rhizophora stylosa", height: 15, radius: 4.6, trunk: 0.4, base: 0.54, branches: 9, form: "emergent", bark: "#817b68", conifer: false, leafShape: "leathery", roots: { "kind": "prop", "count": 12, "reach": 2.3, "height": 4.4, structuralCount: 5 }, emergent: { leaderTop: 0.91, rise: 0.45, secondaryRise: 0.42, forks: 3, clusterSize: 1.35, trunkTaper: 0.63, limb: 0.4, buttressCount: 0, buttressHeight: 1, buttressReach: 0, architecture: { radiusProfile: [0.52, 1, 0.22], initiationBias: 0.88, dominance: 0.2, curvature: 0.18, apicalBias: 0.18, fanAngle: 1.1, occupancy: 0.94, leafInterval: [0.4, 0.98] } } },
  "cacao": { hierarchy: { persistence: 0.38, phototropism: 0.05, gravitropism: 0.12, curvature: 0.1, tertiaryFrequency: 0.4, jorquetteHeight: 0.36 }, branching: { leaders: 1, forkHeight: 0, leaderSpread: 0.25, secondaryStart: 0.14, levels: [0.29, 0.32, 0.35, 0.38, 0.41], pods: 5 }, name: "Cacao", scientificName: "Theobroma cacao", height: 7, radius: 3.6, trunk: 0.24, base: 0.12, branches: 5, form: "emergent", bark: "#82745e", conifer: false, leafShape: "large-entire", emergent: { leaderTop: 0.54, rise: 0.34, secondaryRise: 0.32, forks: 3, clusterSize: 1.2, trunkTaper: 0.63, limb: 0.4, buttressCount: 0, buttressHeight: 1, buttressReach: 0, architecture: { radiusProfile: [1, 1.12, 0.75], initiationBias: 1.15, dominance: 0.2, curvature: 0.2, apicalBias: 0.18, fanAngle: 1.1, occupancy: 0.94, leafInterval: [0.3, 0.98] } } },
  "rubber": { hierarchy: { persistence: 0.45, phototropism: 0.07, gravitropism: 0.025, curvature: 0.12, tertiaryFrequency: 0.45 }, branching: { leaders: 3, forkHeight: 0.38, leaderSpread: 2.8, secondaryStart: 0.16 }, name: "Rubber tree", scientificName: "Hevea brasiliensis", height: 23, radius: 5.9, trunk: 0.5, base: 0.34, branches: 8, form: "emergent", bark: "#92917e", conifer: false, leafShape: "trifoliate", emergent: { leaderTop: 0.82, rise: 0.26, secondaryRise: 0.3, forks: 3, clusterSize: 2.15, trunkTaper: 0.63, limb: 0.4, buttressCount: 0, buttressHeight: 1, buttressReach: 0, architecture: { radiusProfile: [0.76, 1.08, 0.73], initiationBias: 1.15, dominance: 0.2, curvature: 0.2, apicalBias: 0.16, fanAngle: 1.1, occupancy: 0.94, leafInterval: [0.15, 0.98] } } },
  cecropia: { name: "Cecropia", scientificName: "Cecropia peltata", height: 14, radius: 4, trunk: 0.2, base: 0.62, branches: 8, form: "palmate", bark: "#9b9d84", conifer: false },
  pandanus: { name: "Screw pine", scientificName: "Pandanus tectorius", height: 5.5, radius: 2.5, trunk: 0.29, base: 0.3, branches: 4, form: "rosette", bark: "#918473", conifer: false },
  acai: { name: "Forest acai palm", scientificName: "Euterpe precatoria", height: 24, radius: 4.2, trunk: 0.15, base: 0.93, branches: 0, form: "palm", bark: "#949582", conifer: false },
  mahogany: { name: "Bigleaf mahogany", scientificName: "Swietenia macrophylla", height: 31, radius: 9.5, trunk: 0.83, base: 0.42, branches: 9, form: "emergent", bark: "#806753", conifer: false, emergent: { leaderTop: 0.92, rise: 0.18, secondaryRise: 0.26, forks: 4, clusterSize: 2.35, trunkTaper: 0.6, limb: 0.38, buttressCount: 4, buttressHeight: 2.2, buttressReach: 1.15, architecture: { radiusProfile: [0.85, 1.08, 0.58], initiationBias: 1.05, dominance: 0.23, curvature: 0.15, apicalBias: 0.18, fanAngle: 1.1, occupancy: 0.95, leafInterval: [0.12, 0.97] } } },
  "dipterocarp-alatus": { name: "Dipterocarpus alatus", scientificName: "Dipterocarpus alatus", height: 42, radius: 9.5, trunk: 1.02, base: 0.62, branches: 8, form: "emergent", bark: "#8b7c65", conifer: false, emergent: { leaderTop: 0.95, rise: 0.5, secondaryRise: 0.5, forks: 4, clusterSize: 2.1, trunkTaper: 0.55, limb: 0.33, buttressCount: 4, buttressHeight: 3.2, buttressReach: 1.55, architecture: { radiusProfile: [0.85, 0.98, 0.62], initiationBias: 1.25, dominance: 0.07, curvature: 0.12, apicalBias: 0.18, fanAngle: 1.2, occupancy: 0.94, leafInterval: [0.15, 0.98] } } },
  "dipterocarp-grandiflorus": { name: "Dipterocarpus grandiflorus", scientificName: "Dipterocarpus grandiflorus", height: 38, radius: 11, trunk: 1.1, base: 0.53, branches: 9, form: "emergent", bark: "#776c5b", conifer: false, emergent: { leaderTop: 0.9, rise: 0.3, secondaryRise: 0.28, forks: 4, clusterSize: 2.5, trunkTaper: 0.57, limb: 0.44, buttressCount: 5, buttressHeight: 4.2, buttressReach: 2.8, architecture: { radiusProfile: [1.06, 0.95, 0.26], initiationBias: 1.35, dominance: 0.36, curvature: 0.19, apicalBias: 0.22, fanAngle: 1.25, occupancy: 0.85, leafInterval: [0.14, 0.97] } } },
  kapok: { name: "Kapok", scientificName: "Ceiba pentandra", height: 45, radius: 14, trunk: 1.85, base: 0.64, branches: 7, form: "emergent", bark: "#7c8069", conifer: false, emergent: { leaderTop: 0.88, rise: 0.17, secondaryRise: 0.08, forks: 4, clusterSize: 3, trunkTaper: 0.48, limb: 0.5, buttressCount: 5, buttressHeight: 7, buttressReach: 5, architecture: { radiusProfile: [1.12, 0.98, 0.18], initiationBias: 1.8, dominance: 0.52, curvature: 0.29, apicalBias: 0.08, fanAngle: 1.12, occupancy: 0.77, leafInterval: [0.28, 0.98] } } },
  ponderosa: { name: "Ponderosa pine", scientificName: "Pinus ponderosa", height: 23, radius: 4.5, trunk: 0.54, base: 0.55, branches: 8, form: "pine", bark: "#b17c49", conifer: true },
  cedar: { name: "Western red cedar", scientificName: "Thuja plicata", height: 22, radius: 4, trunk: 0.6, base: 0.15, branches: 24, form: "cedar", bark: "#86604d", conifer: true },
  "silver-birch": { name: "Silver birch", scientificName: "Betula pendula", height: 17, radius: 3.5, trunk: 0.25, base: 0.26, branches: 13, form: "silver-birch", bark: "#dedfd6", conifer: false },
  ash: { name: "European ash", scientificName: "Fraxinus excelsior", height: 18, radius: 5, trunk: 0.5, base: 0.25, branches: 8, form: "ash", bark: "#817c70", conifer: false },
  birch: { name: "Paper birch", scientificName: "Betula papyrifera", height: 15, radius: 3.3, trunk: 0.21, base: 0.3, branches: 5, form: "birch", bark: "#e1dace", conifer: false },
  maple: { name: "Bigleaf maple", scientificName: "Acer macrophyllum", height: 15, radius: 5, trunk: 0.64, base: 0.27, branches: 8, form: "maple", bark: "#7c7767", conifer: false },
  aspen: { name: "Quaking aspen", scientificName: "Populus tremuloides", height: 17, radius: 2.7, trunk: 0.29, base: 0.36, branches: 10, form: "aspen", bark: "#bdc9b6", conifer: false },
  willow: { name: "Weeping willow", scientificName: "Salix babylonica", height: 12, radius: 5, trunk: 0.64, base: 0.28, branches: 7, form: "willow", bark: "#82745e", conifer: false }
};

// src/lib/studio/conifer-foliage.ts
var import_three6 = require("three");

// src/lib/studio/geometry.ts
var import_three7 = require("three");
var leafGrid = Array.from({ length: 9 }, (_, i) => ({ u: i % 3 / 2, t: Math.floor(i / 3) / 2 }));
var bladeGrid = Array.from({ length: 21 }, (_, i) => ({ u: i % 3 / 2, t: Math.floor(i / 3) / 6 }));

// src/lib/studio/renderer.ts
var THREE2 = __toESM(require("three"));
var import_OrbitControls = require("three/addons/controls/OrbitControls.js");

// src/lib/forest/paint-assets.ts
var THREE = __toESM(require("three"));

// src/lib/forest/library.ts
var designs = /* @__PURE__ */ new Set(["oak", "douglas-v1", ...Object.keys(batchSpecies)]);

// src/lib/forest/wave1-meadow-detail.ts
var T2 = __toESM(require("three"));

// src/lib/forest/savanna-recipe.ts
var T3 = __toESM(require("three"));

// src/lib/forest/canopy.ts
var import_three8 = require("three");

// src/lib/forest/wave1-impostors.ts
var T4 = __toESM(require("three"));

// src/lib/forest/wave2-temperate-concept.ts
function temperateArchitecture(source, height, radius, occurrence, worldSeed) {
  const name = source.species.scientificName ?? "", birch = /Betula/i.test(name), beech = /Fagus|Carpinus/i.test(name), r = randomSource(source.seed + "|woodland-architecture-v1|" + occurrence), segments = [], fronds = [], groups = [];
  const bark = birch ? "#b9bbae" : beech ? "#777a69" : "#75654e", trunk = birch ? 0.3 : beech ? 0.46 : 0.62, lean = (occurrence < 2 ? 1.8 : 0.35) + (r() - 0.5) * 0.6, leanAngle = r() * Math.PI * 2;
  const leader = (t) => new T6.Vector3(Math.cos(leanAngle) * lean * t * t, height * t, Math.sin(leanAngle) * lean * t * t), tuple = (v) => v.toArray();
  function path(points, r0, r1, depth) {
    const c = new T6.CatmullRomCurve3(points), pathId = segments.length;
    for (let j = 0; j < 6; j++) {
      const u = j / 6, v = (j + 1) / 6;
      segments.push({ a: tuple(c.getPoint(u)), b: tuple(c.getPoint(v)), r0: r0 + (r1 - r0) * u, r1: r0 + (r1 - r0) * v, depth, color: bark, pathId, tangentA: tuple(c.getTangent(u)), tangentB: tuple(c.getTangent(v)), capEnd: j === 5 });
    }
    return c;
  }
  path([leader(0), leader(0.35), leader(0.7), leader(1)], trunk, 0.035, 0);
  const leaves = (curve, size, id) => {
    for (let n = 0; n < 72; n++) r();
    const leafRand = randomSource(source.seed + "|woodland-leaves-v2|" + occurrence + "|" + id);
    const center = curve.getPoint(0.72);
    groups.push({ id, anchor: tuple(curve.getPoint(0.25)), center: tuple(center), radii: [size * 1.3, size * 0.7, size * 1.3], branchIndex: segments.length - 4, axis: tuple(curve.getTangent(0.6)) });
    for (let j = 0; j < 6; j++) {
      const t = 0.18 + j * 0.15, anchor = curve.getPoint(t), tangent = curve.getTangent(t), side = new T6.Vector3(-tangent.z, 0.1, tangent.x).normalize();
      const fans = birch ? 5 : 3;
      for (let cross = 0; cross < fans; cross++) {
        const lane = cross - (fans - 1) / 2, a = lane * 0.65, axis = tangent.clone().multiplyScalar(0.3).addScaledVector(side, a).add(new T6.Vector3(0, 0.4 + (leafRand() - 0.5) * 0.3, 0)).normalize(), q = new T6.Quaternion().setFromUnitVectors(new T6.Vector3(0, 1, 0), axis), pos = anchor.clone().addScaledVector(side, lane * size * 0.34), scale = size * (0.74 + leafRand() * 0.23), h = pos.y / height;
        q.multiply(new T6.Quaternion().setFromEuler(new T6.Euler(Math.sin(j * 2.4 + cross) * 0.32, Math.sin(j * 1.7 + cross * 2.4) * 0.85, Math.cos(j + cross * 2.1) * 0.35)));
        const radial = Math.hypot(pos.x, pos.z) / Math.max(0.1, radius), occlusion = T6.MathUtils.clamp((1 - radial) * 0.82 + (1 - h) * 0.26, 0.06, 0.82);
        fronds.push({ position: tuple(pos), rotation: q.toArray(), width: scale * 1.5, length: scale * 1.6, curve: 0.2, droop: 0, tile: 0, color: new T6.Color("#52783b").lerp(new T6.Color("#b7be67"), Math.max(0, h - 0.45) * 0.7 + leafRand() * 0.16).getStyle(), normal: [axis.x * 0.4, 0.82, axis.z * 0.4], interior: occlusion, groupId: id, essential: j === 4 && cross === Math.floor(fans / 2) });
      }
    }
  };
  const primaryCount = birch ? 13 : 11;
  for (let k = 0; k < primaryCount; k++) {
    const f = k / (primaryCount - 1), angle = k * 2.399 + r() * 0.35, start = leader(0.19 + f * 0.64), reach = radius * (0.95 - 0.4 * f) * (birch ? 0.9 : 1), rise = height * (beech ? 0.25 : 0.18) * (1 - f * 0.38), dir = new T6.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const end = start.clone().addScaledVector(dir, reach).add(new T6.Vector3(0, rise, 0)), bend = start.clone().lerp(end, 0.5).add(new T6.Vector3(0, -0.25, 0)), primary = path([start, bend, end], trunk * (birch ? 0.4 : 0.56) * (1 - f * 0.55), 0.025, 1);
    for (let s = 0; s < 5; s++) {
      const u = 0.34 + s * 0.15, origin = primary.getPoint(u), branchDir = angle + (s % 2 ? 1 : -1) * (0.65 + r() * 0.35), length = radius * (0.32 + r() * 0.18) * (1 - f * 0.4), tip = origin.clone().add(new T6.Vector3(Math.cos(branchDir) * length, length * (birch ? -0.12 : beech ? 0.7 : 0.35), Math.sin(branchDir) * length)), mid = origin.clone().lerp(tip, 0.5).add(new T6.Vector3(0, length * 0.2, 0));
      leaves(path([origin, mid, tip], trunk * 0.14 * (1 - f * 0.5), 8e-3, 2), (birch ? 1.12 : 1.58) * (1 - f * 0.18), groups.length);
    }
  }
  for (let k = 0; k < 4; k++) {
    const a = k * 2.399, start = leader(0.79 + k * 0.035), end = start.clone().add(new T6.Vector3(Math.cos(a) * radius * 0.32, height * 0.1, Math.sin(a) * radius * 0.32));
    leaves(path([start, start.clone().lerp(end, 0.5), end], trunk * 0.09, 6e-3, 2), birch ? 0.67 : 1, groups.length);
  }
  const max = new T6.Vector3(-Infinity, -Infinity, -Infinity), min = new T6.Vector3(Infinity, 0, Infinity);
  for (const s of segments) for (const p of [s.a, s.b]) {
    max.max(new T6.Vector3(...p));
    min.min(new T6.Vector3(...p));
  }
  const model = { kind: "painterly", seed: source.seed, presetId: birch ? "silver-birch" : "oak", segments, foliage: [], parameters: { height, crownRadius: radius, crownBase: 0.3, trunkRadius: trunk, taper: 0.94, recursion: 3, whorls: primaryCount, spread: 1, droop: birch ? 0.4 : 0.1 }, dimensions: { height: max.y + 1, crownWidth: max.x - min.x + 2, crownDepth: max.z - min.z + 2 }, appearanceSeed: source.appearanceSeed ?? worldSeed, art: { stylization: 0.7, foliageDensity: 0.8, asymmetry: 0.6 }, palette: { name: "woodland reference state", shadow: "#254334", body: "#678144", light: "#c3ce78", bark } };
  return { kind: "broadleaf", model, segments, groups, fronds, scale: 1, offset: [0, 0, 0], lod: { groupStride: 2, essentialSprays: 1 } };
}

// <stdin>
var mediterraneanReferenceCamera = { position: [0, 1.7, 16], target: [0, -6.225925925926, -44] };
var mediterraneanPalette = { ground: ["#5b653f", "#888d4b", "#aaa350"], soil: "#ae7849", air: "#9baeb9", sun: "#ffe0af", foliage: ["#344533", "#747d3e", "#b8ba67"], texture: "/assets/alpine-meadow/meadow-ground-v1.png" };
function mediterraneanHeight(seed, x, z) {
  const phase = hashSeed(seed + "|garrigue-landform") / 4294967296 * 6.283;
  const h = (a, b) => {
    const d = Math.max(0, 16 - b), fall = -10.5 * (1 - Math.exp(-d / 48));
    const shoulders = 3.9 * (1 - Math.exp(-Math.pow(a / 18, 2))) * Math.exp(-d / 420);
    const right = 2 * Math.exp(-Math.pow((a - 10) / 12, 2) - Math.pow((b + 5) / 26, 2));
    const middle = 5.5 * Math.exp(-Math.pow((a + 55) / 50, 2) - Math.pow((b + 100) / 70, 2)) + 7 * Math.exp(-Math.pow((a - 110) / 95, 2) - Math.pow((b + 205) / 95, 2));
    const rolls = 0.44 * Math.sin(a * 0.12 + phase) * Math.cos(b * 0.085) + 0.22 * Math.sin(b * 0.21 + a * 0.17 + phase);
    return fall + shoulders + right + middle + rolls;
  };
  return h(x, z) - h(0, 16);
}
function mediterraneanCommunity(seed, x, z) {
  const p = hashSeed(seed + "|garrigue-communities") / 4294967296 * 6.283;
  return T7.MathUtils.clamp(0.5 + 0.25 * Math.sin(x * 0.12 + Math.sin(z * 0.065 + p) * 2) + 0.18 * Math.sin(z * 0.17 + x * 0.055 + p), 0, 1);
}
function referenceSoilSampler(seed, mask) {
  const camera = new T7.PerspectiveCamera(47, 16 / 9, 0.2, 2500);
  camera.position.fromArray(mediterraneanReferenceCamera.position);
  camera.lookAt(...mediterraneanReferenceCamera.target);
  camera.updateMatrixWorld();
  const point = new T7.Vector3();
  return (x, z) => {
    point.set(x, mediterraneanHeight(seed, x, z), z).project(camera);
    const u = (point.x + 1) * 0.5, v = (1 - point.y) * 0.5;
    if (point.z >= -1 && point.z <= 1 && u >= 0 && u <= 1 && v >= 0 && v <= 1) {
      const px = u * (mask.width - 1), py = v * (mask.height - 1), ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy, at = (a, b) => mask.pixels[Math.min(mask.height - 1, b) * mask.width + Math.min(mask.width - 1, a)] / 255;
      return (at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) + (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy;
    }
    return 0;
  };
}
function shapeOak(source, height, radius, index, seed) {
  const study = temperateArchitecture(source, height, radius, index, seed), hero = index === 0;
  const transform = (p) => [p[0] + (hero ? 3.8 : 0.35) * Math.pow(Math.max(0, p[1] / height), 1.15), p[1], p[2]];
  const tangent = (v, y) => {
    const t = new T7.Vector3(...v ?? [0, 1, 0]);
    t.x += (hero ? 3.8 : 0.35) * 1.15 * Math.pow(Math.max(0, y / height), 0.15) / height * t.y;
    return t.normalize().toArray();
  };
  const segments = study.segments.map((s) => ({ ...s, a: transform(s.a), b: transform(s.b), r0: s.r0 * (hero ? 1.5 : 1), r1: s.r1 * (hero ? 1.5 : 1), color: "#614c35", tangentA: tangent(s.tangentA, s.a[1]), tangentB: tangent(s.tangentB, s.b[1]) }));
  const fronds = study.fronds.filter((f, i) => hero || index < 4 || i % 3 === 0).map((f) => ({ ...f, position: transform(f.position), width: f.width * 0.48, length: f.length * 0.48 }));
  const groups = study.groups.map((g) => ({ ...g, center: transform(g.center), anchor: transform(g.anchor) }));
  const model = { ...study.model, segments, dimensions: { height: height + 1, crownWidth: radius * 2 + (hero ? 5 : 1), crownDepth: radius * 2 + 2 }, palette: { name: "Mediterranean candidate oak", shadow: "#344533", body: "#747d3e", light: "#b8ba67", bark: "#614c35" } };
  return { ...study, segments, fronds, groups, model };
}
function composeMediterranean(r) {
  const source = r.trees.filter((t) => t.species.scientificName === "Quercus ilex"), rng = randomSource(r.seed + "|mediterranean-occurrences"), trees = [];
  const roles = [[-6.4, 7, 10.4, 4.2], [14, -9, 7.9, 3.8], [-14, -35, 4.8, 3.4], [19, -55, 5.1, 3.8], [-38, -95, 4.7, 3.4], [44, -125, 5.3, 4], [-70, -165, 5.4, 3.9], [93, -235, 6, 4.4], [10, -115, 3.7, 2.7], [-102, -275, 6, 4.2], [135, -340, 7, 4.6]];
  for (let i = 0; i < roles.length && source.length; i++) {
    const t = source[i % source.length], [a, b, h, w] = roles[i], x = a + (rng() - 0.5) * (i < 2 ? 0.5 : 5), z = b + (rng() - 0.5) * (i < 2 ? 0.6 : 8), studio = shapeOak(t, h * (0.94 + rng() * 0.12), w * (0.94 + rng() * 0.12), i, r.seed);
    trees.push({ ...t, id: t.id + "-mediterranean-presentation-" + i, index: i, position: [x, mediterraneanHeight(r.seed, x, z), z], rotation: i === 0 ? 0 : rng() * 6.283, studio, model: studio.model, species: { ...t.species, visual: { ...t.species.visual, fallback: true, reason: "Regional Quercus ilex candidate; shared oak branch/spray approximation, not a measured species reconstruction or point occurrence." } } });
  }
  const cork = r.trees.find((t) => t.species.scientificName === "Quercus suber");
  const corkHero = cork && trees[0] ? corkOakHero(cork, trees[0].position) : void 0;
  return { ...r, trees: corkHero ? trees.slice(1) : trees, corkHero, purpose: "visual_laboratory", distribution: "Reference-role composition with deterministic variations using existing candidate oak individuals; no measured tree positions or abundance.", limitations: [...r.limitations, "Garrigue terrain, oak size and unnamed shrub communities are synthetic. Concept-matching layout is not a geographic reconstruction."] };
}
var mediterraneanMatte = { schemaVersion: 1, id: "herault-garrigue-v1", asset: "/assets/mediterranean/herault-garrigue-distance-v1.webp", conditioning: { location: { lat: 43.72, lon: 3.58 }, ecoregionId: 799, biomeId: 12, topography: { source: "Regional limestone-garrigue context (BRGM); no DEM available", measured: false, landform: "Low rolling limestone uplands; no high mountains, coastline or landmarks" }, landCover: ["evergreen oak scrub", "olive/silver low shrubs", "pale limestone exposures"], seed: "29", season: "reference leaf-on", timeOfDay: "warm upper-left low sun", weather: "clear", viewAzimuth: 0, horizonFraction: 0.24 }, layers: [{ position: [0, -5, -650], size: [1600, 500], yaw: 0, opacity: 1 }], supportedView: { anchor: [0, 1.7, 16], maxHorizontalDisplacement: 100, maxElevation: 22, halfAngleDegrees: 55 }, provenance: { method: "Offline generated RGBA plate, not runtime generation or geospatial imagery", source: "imagegen generated_images/01a205da-da33-7d33-9ee8-3170650dd5eb", limitations: ["Exact regional ridges not verified; synthetic illustration conditioned on broad regional geology", "Single light/weather state; asset must be replaced for incompatible lighting", "Finite encounter cone; inspection hides the matte", "Generator seed reproducibility not asserted; asset identity and presentation seed are frozen"] } };
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  composeMediterranean,
  mediterraneanCommunity,
  mediterraneanHeight,
  mediterraneanMatte,
  mediterraneanPalette,
  mediterraneanReferenceCamera,
  referenceSoilSampler
});
