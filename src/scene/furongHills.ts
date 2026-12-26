import sites from './furongSites.json' with { type: 'json' }
import { xs, zs, clearsRoads, type Terrain } from './simingTerrain'

import type { Object3D } from 'three'

// Ground-fit the imported wings beside the surveyed lanes. X north, Z east.
// Each row gives the new centre, terrace height, half extents and the anchor
// used in the source asset. The trail origin is at its southernmost post.
const fitted: Record<string, number[]> = {
  F1: [-236, 589, 8.79, 9, 47, -217, 589, 8.65],
  F2: [-65, 649, 10.03, 51, 9, -57, 694, 17],
  F3: [63, 625, 11.05, 9, 39, 79, 631, 15],
  F4: [-160, 795, 16.65, 39, 9, -168, 747, 16.9],
  F5: [-247, 834, 16.5, 9, 27, -227, 831, 20],
  Dining: [-165, 909, 19.12, 25, 9, -183, 890, 22.1],
  Qinye: [133, 637, 13.49, 13, 9, 118, 630, 13.86],
  SiyuanTrail: [-13, 1006, 41.41, 5, 8, 3, 994, 42.48],
}

export function fitFurong(district: Object3D) {
  for (const [name, [x, z, h, , , ox, oz, oh]] of Object.entries(fitted)) {
    const root = district.getObjectByName(name)
    if (!root) throw Error('Missing Furong wing ' + name)
    root.position.x += x - ox
    root.position.z += z - oz
    root.position.y += h - oh
  }
}

const patches = sites.wings.filter(([id]) => !fitted[id]).map(([id, x, z, h, n, r]) => [
  +x,
  +z,
  +h,
  r === 6 ? 9 : 2 * Number(n) + 1,
  r === 6 ? Number(n) * 2 + 1 : id === 'Ziqin' ? 11 : 9,
])
patches.push(...Object.values(fitted))

export function furongTreeExclusion(x: number, z: number, r: number) {
  if (x < -300 || x > 166 || z < 514 || z > 1385) return false
  if (sites.axis.some(([a, b]) => Math.hypot(x - a, z - b) < 15 + r)) return true
  return patches.some(([a, b, , u, v]) =>
    Math.abs(x - a) < u + r + 1 && Math.abs(z - b) < v + r + 1,
  )
}

// Blend each small terrace into the valley floor. Keep the actual tunnel roof
// above the road. Only lower the short open cutting at its northern end.
export function furongHills({ heights }: Terrain) {
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]
    if (x < -290 || x > 160) continue
    for (let j = 0; j < zs.length; j++) {
      const z = zs[j]
      if (z < 515 || z > 1390) continue
      const index = j * xs.length + i
      let h = heights[index]
      function patch(level: number, d: number, radius: number) {
        const weight = Math.min(1, Math.max(0, 1 - d / radius))
        h += (level - h) * weight * weight * (3 - 2 * weight)
      }
      // The closest terrace owns the vertex. Blending a second wing
      // over a finished platform can bury doors on the lower terrace.
      let distance = Infinity, target = h
      for (const [cx, cz, y, u, v] of patches) {
        const d = Math.max(Math.abs(x - cx) - u, Math.abs(z - cz) - v)
        if (d < distance) {
          distance = d
          target = y
        }
      }
      patch(target, distance - 3.72, 5)
      const north = (x + 142.8) * 0.934 - (z - 1338.86) * 0.358
      const offset = (x + 142.8) * 0.358 + (z - 1338.86) * 0.934
      if (north >= 0)
        patch(41.8 + Math.min(100, north) * 0.062, Math.max(north - 97, Math.abs(offset) - 6), 14)
      // A grid vertex influences two 4 m faces in either direction.
      // Keep the full road, including edge paint and end caps, on the
      // surveyed grade. The underground decks use independent profiles.
      if (h !== heights[index] && clearsRoads(x, z, Math.SQRT2 * 4)) heights[index] = h
    }
  }
}

// At the western mouth, Furong Road also climbs across the apron.
// Clip the terrain against the slab only within its footprint. Never
// carve the mountain where a tunnel passes below a surface road.
export const cuts = `
 if(run>=-13.94 && run<=0. && abs(across)<6.82 && h>-.01 && h<2.)discard;
 ` + sites.axis
  .slice(1)
  .map(([x, z, h], i) => {
    const [x0, z0, h0] = sites.axis[i]
    const v = (a: number, b: number) => 'vec2(' + a.toFixed(3) + ',' + b.toFixed(3) + ')'
    return `{
 vec2 d=terrainPos.xz-${v(x0, z0)};
 vec2 a=${v(x - x0, z - z0)};
 float along=dot(d,a)/dot(a,a);
 float r=clamp(along,0.,1.);
 float u=length(d-r*a);
 if(${i === 0 ? 'along>=0. && ' : i === sites.axis.length - 2 ? 'along<=1. && ' : ''}u<3.96 && terrainPos.y<mix(${h0.toFixed(3)},${h.toFixed(3)},r)+2.5+3.4*sqrt(max(0.,1.-u*u/16.)))discard;
 }`
  })
  .join('\n')
