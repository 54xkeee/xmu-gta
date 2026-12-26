import { length, vx, vz, deck, pass, point, locate } from '../../src/scene/furongRoute.ts'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
const data = await readFile('public/sm/FurongTunnel.glb')
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const { scene } = await gltf.parseAsync(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
  '',
)
scene.updateMatrixWorld(true)
const rings = scene.children.filter((n) => n.name.startsWith('Bore_'))
assert.equal(rings.length, 64)
let samples = 0,
  maxError = 0
const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 1.15)
for (let i = 0; i < 64; i++) {
  for (let j = 0; j < 8; j++) {
    const t = ((i + (j + 0.5) / 8) * length) / 64
    for (const u of [-3.23, -0.76, 0, 0.76, 3.23]) {
      const { x, y, z } = point(t, u)
      assert(Math.abs(locate(x, z).t - t) < 1e-6)
      assert(Math.abs(locate(x, z).lateral - u) < 1e-6)
      ray.ray.origin.set(x, y + 1, z)
      const p = ray.intersectObjects(rings, true)
      assert(p.length, 'gap at ' + t)
      const error = Math.abs(p[0].point.y - y)
      assert(error < 0.006, 'floor error ' + error)
      maxError = Math.max(error, maxError)
      samples++
    }
  }
}
for (let t = -9; t < length + 9; t += 0.1) {
  assert(pass(t, 0))
  assert(pass(t, 0.71, 0.19))
  assert(pass(t, -0.71, 0.19))
  assert(!pass(t, 3.89))
}
assert(!pass(-2.2, 1) && !pass(length + 2.2, -1))
assert(Math.abs(deck(length) - 19.739) < 1e-6)
assert(Math.abs(vx ** 2 + vz ** 2 - 1) < 1e-8)
console.log({ length, maxError, samples })

// Check the second, curved bore independently. Its portals are on a different
// road above the main tunnel. The chainages must never share heights.
const { axis, wings } = JSON.parse(await readFile('src/scene/furongSites.json', 'utf8'))
for (const [id] of wings) assert(scene.getObjectByName(id), id)
assert(scene.getObjectByName('SiyuanTrail'))
const road = scene.getObjectByName('LingyunTunnel')
assert(road)
road.traverse((o) => {
  if (o.isMesh) o.material.side = 2
})
let distance = 0,
  maximum = 0
for (let j = 1; j < axis.length; j++) {
  const [a, b, c] = axis[j - 1],
    [x, z, y] = axis[j]
  const run = Math.hypot(x - a, z - b)
  distance += run
  assert(Math.abs(y - c) / run < 0.065)
  for (let k = 0; k < 16; k++) {
    const r = (k + 0.5) / 16
    const h = c + (y - c) * r
    ray.ray.origin.set(a + (x - a) * r, h + 1, b + (z - b) * r)
    const hit = ray.intersectObject(road, true)[0]
    assert(hit)
    maximum = Math.max(maximum, Math.abs(h - hit.point.y))
  }
}
assert(maximum < 0.08, 'curved deck ' + maximum)
console.log({ distance, maximum })
import { createServer } from 'vite'
import { Box3 } from 'three'
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
try {
  const load = (name) => server.ssrLoadModule('/src/scene/' + name + '.ts')
  const { loadTerrain, roads, walkLine, clearsRoads } = await load('simingTerrain')
  const { furongHills, fitFurong } = await load('furongHills')
  const terrain = await loadTerrain()
  const routes = roads.flatMap((r) =>
    [...walkLine(r.points, 0.5)].map(({ x, z }) => [x, z, terrain.ground(x, z)]),
  )
  furongHills(terrain)
  fitFurong(scene)
  scene.updateMatrixWorld(true)
  for (const [x, z, y] of routes) assert.equal(terrain.ground(x, z), y, 'road at ' + x + ',' + z)
  let count = 0
  for (const o of scene.children) {
    if (/Bore|Waves|Portal|Tunnel/.test(o.name)) continue
    const { min, max } = new Box3().setFromObject(o, true)
    for (let x = min.x + 1; x < max.x - 1; x += 0.5)
      for (let z = min.z + 1; z < max.z - 1; z += 0.5) {
        assert(clearsRoads(x, z, 0.4), 'lane under ' + o.name)
        const y = terrain.ground(x, z)
        assert(y >= min.y - 0.01 && y < max.y - 0.1, 'buried or floating ' + o.name)
        count++
      }
  }
  assert(count > 1000)
  console.log({ roadPoints: routes.length, footprintPoints: count })
} finally {
  await server.close()
}
