import {Color, Euler, Quaternion, Vector3} from 'three';
import {defaultArt} from '../forest/painterly';
import {randomSource} from '../forest/random';
import type {Point, Segment} from '../forest/tree';
import type {StudioSettings, StudioStudy} from './groups';
import {HierarchyBuilder, type HierarchyPath} from './hierarchy';

export const guanacasteId = 'guanacaste-v1';
export const guanacasteHabits = {
  open: {height: 18, radius: 14.5, clearStem: .20},
  woodland: {height: 24, radius: 10.8, clearStem: .43},
};

export function guanacasteStudy(q: StudioSettings): StudioStudy {
  const habit = guanacasteHabits[q.growthHabitat ?? 'open'];
  const shape = randomSource(q.structure + '|guanacaste-wood-1');
  const sprays = randomSource(q.structure + '|guanacaste-crown-1');
  const pigment = randomSource(q.appearance + '|guanacaste-pigment-1');
  const height = habit.height * (.96 + shape() * .08);
  const radius = habit.radius * (q.lateralReach ?? 1) * (.95 + shape() * .1);
  const forkHeight = height * (q.clearStem ?? habit.clearStem);
  const segments: Segment[] = [];
  const builder = new HierarchyBuilder(segments, {
    persistence: .58, curvature: .08, phototropism: .02, gravitropism: .02,
    tertiaryFrequency: 1, tipRatio: .18, attachmentRatio: .85,
  });
  const groups: StudioStudy['groups'] = [], fronds: StudioStudy['fronds'] = [];
  const lean = new Vector3(shape() - .5, forkHeight, shape() - .5);
  const trunk = builder.add([new Vector3(), lean.clone().multiplyScalar(.48), lean], .90, 0, .20);
  for (const segment of segments) {
    segment.r0 *= 1 + .42 * Math.exp(-segment.a[1] * 1.6);
    segment.r1 *= 1 + .42 * Math.exp(-segment.b[1] * 1.6);
  }
  function limb(parent: HierarchyPath, u: number, tip: Vector3, thickness: number) {
    const start = builder.sample(parent, u).point;
    const delta = tip.clone().sub(start);
    const elbow = start.clone().lerp(tip, .58);
    const bend = (shape() - .5) * .59;
    elbow.x += delta.z * bend;
    elbow.z -= delta.x * bend;
    elbow.y += delta.length() * (shape() * .16 - .06);
    return builder.add([start, elbow, tip], thickness, parent.depth + 1, .86, {path: parent, u});
  }
  function foliage(twig: HierarchyPath, u: number, scale: number) {
    const {point, tangent} = builder.sample(twig, u);
    const groupId = groups.length, anchor = point.toArray() as Point;
    groups.push({id: groupId, branchId: twig.id, parentBranchId: twig.parentId,
      branchIndex: twig.first + Math.min(twig.steps - 1, Math.floor(twig.curve.getUtoTmapping(u, 0) * twig.steps)),
      anchor, center: anchor, axis: tangent.toArray() as Point, radii: [scale, scale * .45, scale]});
    const azimuth = Math.atan2(tangent.x, tangent.z);
    for (let i = 0; i < 5; i++) {
      const angle = azimuth + i * 2.4 + sprays() * .4;
      const reach = scale * Math.sqrt(i / 5) * .84;
      const offset = new Vector3(Math.sin(angle) * reach, scale * (.36 - .10 * i + sprays() * .12), Math.cos(angle) * reach);
      const position = point.clone().add(offset);
      const rotation = new Quaternion().setFromEuler(new Euler(-1.2 + sprays() * .85, angle, (sprays() - .5) * .6, 'YXZ'));
      const normal = offset.clone().multiplyScalar(.7).add(new Vector3(point.x / radius, .65, point.z / radius)).normalize();
      const tint = new Color('#65764d').lerp(new Color('#a1a26a'), pigment());
      fronds.push({groupId, position: position.toArray() as Point, rotation: rotation.toArray(),
        normal: normal.toArray() as Point, tile: i % 2, width: scale * (1.18 + sprays() * .28),
        length: scale * (1.28 + sprays() * .32), curve: .14, droop: 0, interior: .72 + .2 * normal.y,
        color: '#' + tint.getHexString(), essential: i === 0});
    }
  }
  // Child ends occupy a domed volume. Inner rising forks and long lateral forks
  // start on the same scaffold, leaving a readable, irregular space below it.
  const phase = shape() * Math.PI * 2;
  const count = 6 + Math.floor(shape() * 2);
  const envelope = (r: number) => forkHeight + (height - forkHeight) * (1 - .46 * r * r);
  for (let i = 0; i < count; i++) {
    const az = phase + i * 2.4 + (shape() - .5) * .38;
    const end = (a: number, r: number, y: number) => new Vector3(radius * r * Math.sin(a), y, radius * r * Math.cos(a));
    const reach = .46 + shape() * .19;
    const primary = limb(trunk, .62 + .375 * i / (count - 1),
      end(az, reach, forkHeight + (height - forkHeight) * (.24 + shape() * .15)), .65 - .034 * i);
    for (let j = 0; j < 4; j++) {
      const a = az + (j - 1.5) * .38 + (shape() - .5) * .31;
      const r = j === 0 ? .16 + shape() * .17 : .46 + j * .11 + shape() * .13;
      // An outer fork can descend into lateral light. Carry its terminal
      // foliage down with it, instead of forcing every twig back to the roof.
      const outerWeight = j / 3;
      const lowerTier = height * outerWeight * (.025 + .17 * (.5 + .5 * Math.sin(az + phase * .3)) + shape() * .055);
      const y = envelope(r) - lowerTier - 2.3 + (shape() - .5) * 1.7;
      const secondary = limb(primary, .30 + .19 * j, end(a, r, y), .34 - .033 * j);
      for (let k = 0; k < 4; k++) {
        const spread = a + (k - 1.4) * .22 + (shape() - .5) * .24;
        const rr = Math.max(.06, r + (shape() - .27) * .31);
        const twig = limb(secondary, .46 + k * .16,
          end(spread, rr, envelope(rr) - lowerTier + (shape() - .5) * 2.9 + (k - 1.5) * .45), .095);
        const clump = (1.48 + sprays() * .62) * (q.size ?? 1);
        for (const u of [.40, .73, .98]) foliage(twig, u, clump);
      }
    }
  }
  const wood = q.mode === 'trees' ? segments : [];
  let visible = fronds, visibleGroups = groups;
  if (q.mode !== 'trees') {
    visibleGroups = [groups[0]];
    visible = fronds.filter(f => f.groupId === 0).slice(0, q.mode === 'leaf' ? 1 : 7);
  }
  const bounds = (axis: number) => {
    const values = fronds.map(f => f.position[axis]);
    return Math.max(...values) - Math.min(...values) + 2;
  };
  return {kind: 'broadleaf', model: {kind: 'painterly', seed: q.structure, appearanceSeed: q.appearance, art: {...defaultArt}, presetId: guanacasteId, segments: wood, foliage: [],
    palette: {name: 'Guanacaste woodland', bark: '#817969', body: '#66784e', shadow: '#384c40', light: '#acaf74'},
    parameters: {taper: .20, recursion: 3, whorls: 0, droop: 0, spread: radius, height, crownRadius: radius, crownBase: forkHeight / height, trunkRadius: trunk.radius},
    dimensions: {height: Math.max(...fronds.map(f => f.position[1])) + 1, crownWidth: bounds(0), crownDepth: bounds(2)}},
    segments: wood, groups: visibleGroups, fronds: visible, scale: 1, offset: [0, 0, 0]};
}
