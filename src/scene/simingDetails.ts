import { furongTreeExclusion } from './furongHills'
import {coreObstacle} from './simingCoreSite'
import {coastObstacle,coastTreeClear} from './simingCoastSite'
import { haiyunTreeExclusion } from './haiyunSite'
import * as T from 'three'
import {
  roads,
  field,
  lakes,
  sea,
  walkLine,
  contains,
  clearsRoads,
  viaduct,
  type Terrain,
} from './simingTerrain'

// Batch by material. The ground and the deck are separate layers, even where
// an elevated carriageway runs directly above a street.
export function details(scene: T.Scene, terrain: Terrain) {
  const { ground } = terrain
  const matrix = new T.Object3D()
  const bridge: T.Matrix4[] = [],
    posts: T.Matrix4[] = [],
    lamps: T.Matrix4[] = [],
    paint: T.Matrix4[] = []
  const canopy: T.Matrix4[] = [],
    timber: T.Matrix4[] = [],
    crowns: T.Color[] = []
  const bulb = new T.MeshBasicMaterial({ color: 0xffe7b4 })
  function place(
    a: T.Matrix4[],
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    pitch = 0,
  ) {
    matrix.position.set(x, y, z)
    matrix.rotation.set(pitch, yaw, 0, 'YXZ')
    matrix.scale.set(w, h, d)
    matrix.updateMatrix()
    a.push(matrix.matrix.clone())
  }
  const blocked = new Set<number>()
  const verges = new Set<number>()
  const cell = (x: number, z: number) => Math.floor(x / 6) * 10000 + Math.floor(z / 6)
  function reserve(x: number, z: number) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) blocked.add(cell(x + 6 * a, z + 6 * b))
  }
  const lanes = viaduct(terrain).map(({ road, width }) => {
    // The outside corner lies halfWidth * tan(turn / 2) beyond the
    // centreline joint. Its sign selects the rail to extend.
    const corners = road.map((p, i) => {
      const a = road[i - 1],
        b = road[i + 1]
      if (!a || !b) return 0
      const u = p.x - a.x,
        v = p.z - a.z,
        r = b.x - p.x,
        s = b.z - p.z
      const divisor = Math.hypot(u, v) * Math.hypot(r, s) + u * r + v * s
      return divisor > 1e-8 ? ((width / 2) * (u * s - v * r)) / divisor : 0
    })
    const spans = road.slice(1).map((b, i) => {
      const a = road[i],
        length = Math.hypot(b.x - a.x, b.z - a.z)
      const start = Math.max(0.6, Math.abs(corners[i]) + 0.04)
      const end = Math.max(0.6, Math.abs(corners[i + 1]) + 0.04)
      return { road, a, b, width, length, start, end, u: (b.x - a.x) / length, v: (b.z - a.z) / length }
    })
    return { road, width, corners, spans }
  })
  // A 5 m span plus deck width, end padding and half a rail fits within
  // 16 m of its start. Index once so each fixture only visits local spans.
  const buckets = new Map<number, (typeof lanes)[number]['spans']>()
  const bucket = (x: number, z: number) => Math.floor(x / 16) * 10000 + Math.floor(z / 16)
  for (const span of lanes.flatMap((lane) => lane.spans)) {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const key = bucket(span.a.x + 16 * i, span.a.z + 16 * j)
        if (!buckets.has(key)) buckets.set(key, [])
        buckets.get(key)!.push(span)
      }
  }
  // Project a post or pier onto every other deck. A plan view alone would
  // reject the underpass, while a ground-road check misses the lower ramp.
  function clear(
    x: number,
    z: number,
    bottom: number,
    top: number,
    radius: number,
    own?: (typeof lanes)[number]['road'],
  ) {
    for (const { road, a, b, width, length, start, end, u, v } of buckets.get(bucket(x, z)) ?? []) {
      if (road === own || bottom > Math.max(a.y, b.y) + 0.1 || top < Math.min(a.y, b.y) - 1.5) continue
      const dx = x - a.x,
        dz = z - a.z
      const along = dx * u + dz * v
      if (along < -start - 0.15 - radius || along > length + end + 0.15 + radius) continue
      if (Math.abs(dx * v - dz * u) < width / 2 + radius) return false
    }
    return true
  }
  for (const { road, width, corners, spans } of lanes) {
    let next = 16
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1],
        b = road[i]
      const dx = b.x - a.x,
        dz = b.z - a.z,
        dy = b.y - a.y,
        len = Math.hypot(dx, dz)
      const yaw = Math.atan2(dx, dz),
        pitch = -Math.atan2(dy, len)
      const x = (a.x + b.x) / 2,
        z = (a.z + b.z) / 2,
        y = (a.y + b.y) / 2
      const span = Math.hypot(len, dy)
      const { start, end } = spans[i - 1]
      const shift = (end - start) / (2 * len)
      place(
        bridge,
        x + shift * dx,
        y - 0.68 + shift * dy,
        z + shift * dz,
        width,
        1.36,
        span * (1 + (start + end) / len),
        yaw,
        pitch,
      )
      place(paint, x, y + 0.025, z, 0.22, 0.05, span, yaw, pitch)
      for (const side of [-1, 1]) {
        const k = (side * (width - 0.28)) / 2 / len
        const X = x + k * dz,
          Z = z - k * dx
        // Cut each rail at the edges of adjoining spans, including the
        // extended ends of the deck boxes and the inside of tight bends.
        const from = -span / 2 - (Math.max(0.325, side * corners[i - 1] + 0.04) * span) / len
        const to = span / 2 + (Math.max(0.325, side * corners[i] + 0.04) * span) / len
        let runs = [[from, to]]
        for (const other of buckets.get(bucket(X, Z)) ?? []) {
          if (!runs.length) break
          if (other.a === a || Math.abs(y - other.a.y) > 2) continue
          const rx = X - other.a.x,
            rz = Z - other.a.z
          const { u, v, length } = other
          let lo = from,
            hi = to
          function clip(offset: number, slope: number, min: number, max: number) {
            if (Math.abs(slope) < 1e-9) return offset >= min && offset <= max
            const start = (min - offset) / slope,
              end = (max - offset) / slope
            lo = Math.max(lo, Math.min(start, end))
            hi = Math.min(hi, Math.max(start, end))
            return lo < hi
          }
          const edge = other.width / 2 - 0.19
          if (!clip(rx * u + rz * v, (dx * u + dz * v) / span, -other.start, length + other.end)) continue
          if (!clip(rx * v - rz * u, (dx * v - dz * u) / span, -edge, edge)) continue
          runs = runs
            .flatMap(([start, end]) => [
              [start, Math.min(lo, end)],
              [Math.max(start, hi), end],
            ])
            .filter(([start, end]) => end - start > 0.02)
        }
        for (const [start, end] of runs) {
          const t = (start + end) / (2 * span)
          place(bridge, X + t * dx, y + 0.38 + t * dy, Z + t * dz, 0.29, 0.76, end - start, yaw, pitch)
        }
      }
      if (next < len) {
        const t = next / len,
          X = a.x + t * dx,
          Z = a.z + t * dz,
          Y = a.y + t * dy
        const bottom = ground(X, Z) - 1
        // Enclose the rotated pier footprint (2.1 x 1.65) in a 1.34 m disc.
        if (Y - bottom > 2 && !coastObstacle(X, Z, 2.8) && clearsRoads(X, Z, 1.4) && clear(X, Z, bottom, Y - 1, 1.4, road))
          place(bridge, X, (bottom + Y) / 2 - 0.5, Z, 2.1, Y - bottom - 1, 1.65, yaw)
        const px = X + (width * 0.48 * dz) / len,
          pz = Z - (width * 0.48 * dx) / len
        if (clear(px, pz, Y, Y + 6.04, 0.47, road)) {
          place(posts, px, Y + 2.93, pz, 0.15, 5.86, 0.15)
          place(lamps, px, Y + 5.9, pz, 0.66, 0.28, 0.66)
        }
        next += 32
      }
      next -= len
      for (let s = 0; s < len; s += 4) reserve(a.x + (dx * s) / len, a.z + (dz * s) / len)
    }
  }
  for (const { points, width } of roads) {
    for (const { x, z, nx, nz } of walkLine(points, 4)) {
      reserve(x, z)
      // The 6 m exclusion cells around the centre line can miss the edge
      // of an arterial. Flag the cells around both verges for exact checks.
      if (width > 10) {
        for (const d of [-width / 2, width / 2])
          for (let i = -1; i <= 1; i++)
            for (let j = -1; j <= 1; j++) verges.add(cell(x + d * nx + 6 * i, z + d * nz + 6 * j))
      }
    }
    for (const { x, z, nx, nz } of walkLine(points, 38)) {
      const X = x + nx * (width / 2 + 0.65),
        Z = z + nz * (width / 2 + 0.65),
        Y = ground(X, Z)
      if (coreObstacle(X, Z, 1) || coastObstacle(X, Z, 1) || !clearsRoads(X, Z, 0.35) || !clear(X, Z, Y - 0.1, Y + 4.9, 0.44)) continue
      place(posts, X, Y + 2.3, Z, 0.14, 4.8, 0.14)
      place(lamps, X, Y + 4.76, Z, 0.62, 0.28, 0.62)
    }
  }
  // Small canopy clusters suggest the tree cover in the DEM. Exclude water,
  // traffic lanes and the Shangxian track. No downloaded vegetation assets.
  let seed = 18121
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 22500; i++) {
    let x = rand() * 2790 - 1050,
      z = rand() * 3260 - 620
    let y = ground(x, z)
    const h = y - sea
    if (h < 4 || blocked.has(cell(x, z)) || Math.hypot(x - field.center[0], z - field.center[1]) < 107)
      continue
    if (lakes.some((l) => Math.abs(y - sea - l.level) < 4 && contains(l.points, x, z))) continue
    const patch = Math.sin(x * 0.046 + 0.2 * Math.cos(z * 0.075)) + Math.cos(z * 0.041 - x * 0.018)
    if (rand() > (h > 38 ? 0.66 : 0.15) + patch * 0.15) continue
    const r = 2.7 + rand() * 3.8,
      height = 3.7 + r * 0.42
    // Preserve the random sequence and move only trunks touching the road.
    if (verges.has(cell(x, z)) && !clearsRoads(x, z, 0.35)) {
      for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
        if (!clearsRoads(x + dx, z + dz, 1.85) || ground(x + dx, z + dz) < sea + 4) continue
        x += dx
        z += dz
        y = ground(x, z)
        break
      }
    }
    if (furongTreeExclusion(x, z, r) || coreObstacle(x, z, r) || !coastTreeClear(x, z, r) || haiyunTreeExclusion(x, z, r)) {
      // Keep later tree locations stable. Skip the same five style draws.
      for (let j = 0; j < 5; j++) rand()
      continue
    }
    place(timber, x, y + height * 0.4, z, 0.55, height * 1.25, 0.55)
    place(canopy, x, y + height, z, r, r * (0.57 + rand() * 0.55), r * 0.91, rand() * Math.PI)
    crowns.push(new T.Color().setHSL(0.22 + 0.105 * rand(), 0.27 + rand() * 0.19, 0.075 + rand() * 0.11))
  }
  function batch(data: T.Matrix4[], material: T.Material, geometry: T.BufferGeometry = new T.BoxGeometry()) {
    const mesh = new T.InstancedMesh(geometry, material, data.length)
    data.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.castShadow = mesh.receiveShadow = material !== bulb
    scene.add(mesh)
    return mesh
  }
  batch(bridge, new T.MeshLambertMaterial({ color: 0xb4b0a3 }))
  batch(paint, new T.MeshLambertMaterial({ color: 0xffebbb }))
  batch(posts, new T.MeshLambertMaterial({ color: 0x3a494a }))
  batch(lamps, bulb)
  batch(timber, new T.MeshLambertMaterial({ color: 0x65553d }), new T.CylinderGeometry(0.43, 0.57, 1, 5))
  const trees = batch(canopy, new T.MeshLambertMaterial(), new T.IcosahedronGeometry(1, 0))
  crowns.forEach((colour, i) => trees.setColorAt(i, colour))
  return bulb
}
