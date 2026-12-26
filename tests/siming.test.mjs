import test from 'node:test'
import assert from 'node:assert/strict'
import {
  loadTerrain,
  origin,
  sea,
  roads,
  lakes,
  field,
  xs,
  zs,
  contains,
  clearsRoads,
  viaduct,
  walkLine,
} from '../src/scene/simingTerrain.ts'
const terrain = await loadTerrain()
const { ground, heights } = terrain

test('local gate origin, 4 m campus mesh, mountain and Haiyun extent', () => {
  assert.deepEqual(origin, [24.43978285, 118.0885496])
  assert.equal(ground(0, 0), 0)
  assert.ok(sea < 0)
  for (const axis of [xs, zs]) assert.ok(axis.every((v, i) => !i || [4, 16].includes(v - axis[i - 1])))
  assert.ok(heights.every(Number.isFinite))
  assert.ok(heights.reduce((a, b) => Math.max(a, b)) > 200)
  assert.ok(ground(758, 497) > 100)
  assert.ok(ground(-726, 1970) > sea)
  assert.ok(ground(-650, 880) < sea)
  assert.ok(ground(-545, 808) > sea)
  for (let j = 0; j < zs.length - 1; j += 17)
    for (let i = 0; i < xs.length - 1; i += 13) {
      const x = (xs[i] + xs[i + 1]) / 2,
        z = (zs[j] + zs[j + 1]) / 2
      assert.equal(ground(x, z), (heights[j * xs.length + i + 1] + heights[(j + 1) * xs.length + i]) / 2)
    }
})
test('Shangxian level pitch, curved north rim and seaward opening', () => {
  const [x, z] = field.center,
    [u, v] = field.axis
  const sample = (a, b) => ground(x + a * u + b * v, z + a * v - b * u)
  assert.ok(Math.abs(sample(0, 0) - sea - 7) < 0.01)
  for (let a = -45; a <= 45; a += 5)
    for (let b = -30; b <= 30; b += 5) assert.ok(Math.abs(sample(a, b) - sample(0, 0)) < 0.01)
  assert.ok(sample(0, 65) > sample(0, 0) + 7)
  assert.ok(sample(0, 65) > sample(0, -65) + 6)
})
test('Furong and Siyuan have distinct banks, lowered beds and a dry island', () => {
  assert.equal(lakes.length, 2)
  for (const [i, [x, z]] of [
    [-80, 515],
    [57, 1100],
  ].entries()) {
    const { level, points } = lakes[i]
    assert.ok(contains(points, x, z))
    assert.ok(ground(x, z) < level + sea - 1)
    for (const [a, b] of points) assert.ok(Math.abs(ground(a, b) - sea - level) < 1.1)
  }
  assert.ok(ground(-76, 505) > lakes[0].level + sea)
})
test('road footprint is above the sea and both basins with continuous grades', () => {
  for (const name of ['群贤路', '嘉庚路', '芙蓉路', '博学路', '凌云路', '思明南路', '大学路', '环岛南路'])
    assert.ok(
      roads.some((r) => r.name === name),
      name,
    )
  let probes = 0,
    steepest = 0
  for (const r of roads) {
    assert.ok(r.points.length >= 2)
    let last
    for (const { x, z, nx, nz } of walkLine(r.points, 1)) {
      for (const offset of [-r.width / 2, 0, r.width / 2]) {
        const u = x + nx * offset,
          v = z + nz * offset
        assert.ok(ground(u, v) > sea, r.name + ' shoreline')
        for (const l of lakes) {
          if (contains(l.points, u, v)) assert.ok(ground(u, v) > sea + l.level, r.name + ' ' + l.name)
        }
        probes++
      }
      const y = ground(x, z)
      if (last !== undefined) steepest = Math.max(steepest, Math.abs(y - last))
      last = y
    }
  }
  console.log({ probes, steepest })
  assert.ok(steepest < 0.14)
})
test('on/off ramps match the deck and Daxue Road at the exact joints', () => {
  const decks = viaduct(terrain)
  let probes = 0,
    minimum = Infinity,
    landing = Infinity
  for (const { road, width } of decks)
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1],
        b = road[i]
      for (let j = 0; j <= 20; j++) {
        const t = j / 20
        const y = a.y + t * (b.y - a.y),
          x = a.x + t * (b.x - a.x),
          z = a.z + t * (b.z - a.z)
        const k = width / 2 / Math.hypot(b.x - a.x, b.z - a.z)
        for (let side = -1; side <= 1; side += 0.25) {
          const X = x + side * k * (b.z - a.z),
            Z = z - side * k * (b.x - a.x)
          const clearance = y - ground(X, Z)
          if (i === 1 || i === road.length - 1) landing = Math.min(landing, clearance)
          else minimum = Math.min(minimum, clearance)
          probes++
        }
      }
    }
  console.log({ deckProbes: probes, minimum, landing })
  assert.ok(minimum > 0.05 && landing > -0.05)
  for (const [i, j] of [
    [2, 0],
    [3, 1],
  ]) {
    const ramp = decks[i].road
    const joint = ramp.at(i === 2 ? 0 : -1),
      end = ramp.at(i === 2 ? -1 : 0)
    assert.deepEqual(
      decks[j].road.find((p) => p.x === joint.x && p.z === joint.z),
      joint,
    )
    assert.equal(end.y, ground(end.x, end.z))
  }
})

test('the whole merge area is flush, including the edges of each slip road', () => {
  const lanes = viaduct(terrain)
  for (const [ramp, main] of [
    [2, 0],
    [3, 1],
  ]) {
    const { road, width } = lanes[ramp]
    const { road: highway, width: throughWidth } = lanes[main]
    let overlaps = 0,
      worst = 0,
      underpass = Infinity
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1],
        b = road[i]
      const length = Math.hypot(b.x - a.x, b.z - a.z)
      for (let j = 1; j < highway.length; j++) {
        const c = highway[j - 1],
          d = highway[j]
        if (Math.hypot(c.x - a.x, c.z - a.z) > length + 15) continue
        const span = Math.hypot(d.x - c.x, d.z - c.z)
        const u = (d.x - c.x) / span,
          v = (d.z - c.z) / span
        for (let k = -0.6; k <= length + 0.6; k += 0.1) {
          for (const offset of [-width / 2, 0, width / 2]) {
            const x = a.x + ((b.x - a.x) * k + (b.z - a.z) * offset) / length - c.x
            const z = a.z + ((b.z - a.z) * k - (b.x - a.x) * offset) / length - c.z
            const along = u * x + v * z
            if (along < -0.6 || along > span + 0.6 || Math.abs(v * x - u * z) > throughWidth / 2) continue
            const gap = c.y + ((d.y - c.y) * along) / span - (a.y + ((b.y - a.y) * k) / length)
            if (ramp === 3 && c.z + z > 700) {
              underpass = Math.min(underpass, gap - 1.36)
              continue
            }
            worst = Math.max(worst, Math.abs(gap))
            overlaps++
          }
        }
      }
    }
    console.log({ ramp, overlaps, worst, underpass: ramp === 3 ? underpass : null })
    if (ramp === 3) assert.ok(Number.isFinite(underpass) && underpass > 4.5)
    assert.ok(overlaps > 100 && worst < 0.001)
  }
})

async function renderedScene() {
  const { createServer } = await import('vite')
  const { Scene } = await import('three')
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, watch: null, hmr: false },
    optimizeDeps: { noDiscovery: true },
  })
  const scene = new Scene()
  try {
    const { details } = await server.ssrLoadModule('/src/scene/simingDetails.ts')
    scene.userData.updateCrowns = details(scene, terrain).updateCrowns
  } finally {
    await server.close()
  }
  return scene
}

test('rendered trunks clear the entire ground road network, including wide verges', async () => {
  const scene = await renderedScene()
  const { Matrix4 } = await import('three')
  const m = new Matrix4()
  const trunks = scene.children.find((mesh) => mesh.geometry.type === 'CylinderGeometry')
  assert.ok(trunks.count > 8500)
  const radius = trunks.geometry.parameters.radiusBottom
  let closest = Infinity
  for (let i = 0; i < trunks.count; i++) {
    trunks.getMatrixAt(i, m)
    const [x, , z] = m.elements.slice(12, 15)
    const footprint = radius * Math.max(m.elements[0], m.elements[10])
    const margin = 0.35
    assert.ok(clearsRoads(x, z, Math.max(footprint, margin)), `Trunk at ${x}, ${z}`)
    closest = Math.min(closest, Math.hypot(x + 654.489, z - 1217.875))
  }
  console.log({ trunks: trunks.count, moved: closest })
})

test('rendered rails, piers, posts and lamps clear elevated lanes and ground roads', async () => {
  const scene = await renderedScene()
  const { Matrix4, Vector3, Box3 } = await import('three')
  const { OBB } = await import('three/examples/jsm/math/OBB.js')
  assert.equal(clearsRoads(-139.648, 274.416, 0.35), false)
  assert.equal(clearsRoads(-473.441, 752.995, 1.4), false)
  // Check accepted placements independently, using tangent and normal distances.
  function distanceToRoad(x, z, { width, points }) {
    let gap = Infinity
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i]
      const length = Math.hypot(c - a, d - b)
      const along = ((x - a) * (c - a) + (z - b) * (d - b)) / length
      const across = ((x - a) * (d - b) - (z - b) * (c - a)) / length
      const distance = Math.hypot(across, Math.max(-along, along - length, 0))
      gap = Math.min(gap, distance - width / 2)
    }
    return gap
  }
  function verify(x, z, radius) {
    for (const road of roads) assert.ok(distanceToRoad(x, z, road) >= radius)
  }
  // Read the matrices used by the renderer, independently of its placement rules.
  const profiles = viaduct(terrain)
  const lanes = [],
    slabs = [],
    fixtures = []
  let rails = 0,
    piers = 0,
    lights = 0,
    streetLights = 0
  const matrix = new Matrix4()
  const unit = new Box3(new Vector3(-0.5, -0.5, -0.5), new Vector3(0.5, 0.5, 0.5))
  for (const mesh of scene.children) {
    if (mesh.geometry.type !== 'BoxGeometry') continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const box = new OBB().fromBox3(unit).applyMatrix4(matrix)
      const { x, z } = box.center
      const width = Math.round(box.halfSize.x * 2000)
      if (profiles.some((p) => width === Math.round(p.width * 1000))) {
        // Test 4.5 m of headroom along the deck normal, including both
        // ends. Allow 0.5 m on each side for the railing and its posts.
        slabs.push(box.clone())
        box.halfSize.x -= 0.5
        box.center.add(new Vector3(0, box.halfSize.y + 2.3, 0).applyMatrix3(box.rotation))
        box.halfSize.y = 2.25
        lanes.push(box)
      } else if (width === 2100) {
        piers++
        verify(x, z, 1.4)
        fixtures.push({ kind: 'pier', box })
      } else if (width === 140 || width === 150) {
        lights++
        if (box.halfSize.y < 2.5) {
          streetLights++
          verify(x, z, 0.35)
        }
        fixtures.push({ kind: 'post', box })
      } else if (width === 290) {
        rails++
        fixtures.push({ kind: 'rail', box })
      } else if (width === 620 || width === 660) fixtures.push({ kind: 'lamp', box })
      else assert.equal(width, 220, 'Only road paint is exempt')
    }
  }
  function intersects(box, targets) {
    return targets.some(
      (lane) =>
        Math.abs(box.center.x - lane.center.x) < 12 &&
        Math.abs(box.center.z - lane.center.z) < 12 &&
        box.intersectsOBB(lane),
    )
  }
  const hits = fixtures.filter(
    ({ box, kind }) => intersects(box, lanes) || (kind === 'lamp' && intersects(box, slabs)),
  )
  console.log({ lanes: lanes.length, rails, piers, lights, streetLights, hits: hits.length })
  assert.equal(
    lanes.length,
    profiles.reduce((sum, p) => sum + p.road.length - 1, 0),
  )
  assert.equal(fixtures.filter(({ kind }) => kind === 'lamp').length, lights)
  assert.ok(rails > 2400 && piers > 170 && lights > 640 && streetLights > 450)
  assert.deepEqual(
    hits.map(({ kind, box }) => [kind, box.center.x, box.center.z]),
    [],
  )
  // Sample the underside of the actual pitched slabs, not just the
  // centreline. Include the rounded road ends and both shoulders.
  for (const [name, cx, cz] of [
    ['博学路', -468, 878],
    ['大学路', -465, 718],
  ]) {
    const streets = roads.filter((r) => r.name === name)
    let count = 0,
      gap = Infinity
    const point = new Vector3()
    for (const slab of slabs) {
      if (Math.hypot(slab.center.x - cx, slab.center.z - cz) > 28) continue
      const { x, y, z } = slab.halfSize
      const nx = Math.ceil(20 * x),
        nz = Math.ceil(20 * z)
      for (let i = 0; i <= nx; i++) {
        for (let j = 0; j <= nz; j++) {
          point
            .set(x * ((2 * i) / nx - 1), -y, z * ((2 * j) / nz - 1))
            .applyMatrix3(slab.rotation)
            .add(slab.center)
          if (!streets.some((road) => distanceToRoad(point.x, point.z, road) <= 0)) continue
          gap = Math.min(gap, point.y - ground(point.x, point.z))
          count++
        }
      }
    }
    console.log({ crossing: name, count, gap })
    assert.ok(count > 1000 && gap > 4.5, name + ' clearance')
  }
  // Probe the actual outer corners of the three sharpest bends. A cross
  // section normal to either straight span misses the triangular opening.
  const bends = [
    [1, 418.3, -977.2, 418.59, -981.435],
    [0, -600.1, 607.8, -603.885, 609.745],
    [1, -585.4, 595.6, -589.09, 597.72],
  ]
  const gaps = []
  for (const [id, x, z, ex, ez] of bends) {
    const { road, width } = profiles[id]
    const i = road.findIndex((p) => p.x === x && p.z === z)
    const y = road[i].y
    const corner = new Vector3(ex, y - 0.2, ez)
    const inward = new Vector3(x - ex, 0, z - ez).normalize()
    const nearby = slabs.filter((s) => s.center.distanceTo(corner) < 12)
    let gap = 0
    while (gap < 2000 && !nearby.some((s) => s.containsPoint(corner))) {
      gap++
      corner.addScaledVector(inward, 0.001)
    }
    const guardrails = fixtures.filter(
      ({ kind, box }) => kind === 'rail' && box.center.distanceTo(corner) < 10,
    )
    let missed = 0
    for (const q of [road[i - 1], road[i + 1]]) {
      const arm = new Vector3(q.x - x, 0, q.z - z).normalize()
      const normal = Math.abs(arm.x * inward.z - arm.z * inward.x)
      const tip = new Vector3(x, y + 0.38, z).addScaledVector(inward, -(width / 2 - 0.14) / normal)
      for (let cm = 0; cm <= 125; cm++) {
        const sample = tip.clone().addScaledVector(arm, cm / 100)
        if (!guardrails.some(({ box }) => box.containsPoint(sample))) missed++
      }
    }
    gaps.push([gap, missed])
  }
  console.log({ gaps })
  assert.deepEqual(
    gaps,
    bends.map(() => [0, 0]),
  )
})

test('crown LOD keeps each planting, hue and shadow exactly once as the camera moves', async () => {
  const { Vector3 } = await import('three')
  const scene = await renderedScene()
  const { updateCrowns } = scene.userData
  const near = scene.getObjectByName('Siming_Crowns_Near')
  const far = scene.getObjectByName('Siming_Crowns_Far')
  const count = far.count
  function placements() {
    const result = new Map()
    for (const mesh of [near, far]) {
      assert.ok(mesh.castShadow && mesh.receiveShadow)
      for (let i = 0; i < mesh.count; i++) {
        const transform = mesh.instanceMatrix.array.subarray(i * 16, i * 16 + 16)
        result.set(transform.join(), mesh.instanceColor.array.subarray(i * 3, i * 3 + 3).join())
      }
    }
    assert.equal(near.count + far.count, count)
    assert.equal(result.size, count)
    return result
  }
  const original = placements()
  assert.equal(near.visible, false)
  let extraTriangles = 0
  for (const eye of [
    [-108, 105, 1197], [-178, 108, 841], [-195, 76, 400], [-1130, 430, 920],
  ]) {
    const camera = new Vector3(...eye)
    assert.equal(updateCrowns(camera), true)
    assert.deepEqual(placements(), original)
    const version = near.instanceMatrix.version
    assert.equal(updateCrowns(camera), false)
    assert.equal(near.instanceMatrix.version, version)
    if (eye[1] === 430) {
      assert.equal(near.visible, false)
      assert.equal(near.count, 0)
    } else {
      assert.ok(near.visible && near.count > 0 && near.count < 512)
      for (const mesh of [near, far]) {
        for (let i = 0; i < mesh.count; i++) {
          const centre = new Vector3().fromArray(mesh.instanceMatrix.array, i * 16 + 12)
          assert.ok(mesh === near ? centre.distanceTo(camera) <= 245 : centre.distanceTo(camera) >= 215)
          if (mesh === near) assert.ok(mesh.boundingSphere.containsPoint(centre))
        }
      }
      const extra = (near.geometry.attributes.position.count - far.geometry.attributes.position.count) / 3
      extraTriangles = Math.max(extraTriangles, near.count * extra)
    }
    console.log({ eye, near: near.count, far: far.count })
  }
  assert.ok(extraTriangles > 0 && extraTriangles < 100000)
  console.log({ extraTriangles })
})
