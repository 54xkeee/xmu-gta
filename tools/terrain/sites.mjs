// Sample the same heights that the game uses. Write the measurements to
// stdout for the art generator. Never read a network source at runtime.
import { readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { tunnelProfile } from './tunnel.mjs'
const groups = JSON.parse(await readFile(new URL('sites.json', import.meta.url), 'utf8'))
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: 'survey',
      load(id) {
        if (id.endsWith('/src/scene/engine.ts'))
          return `
      import {MathUtils} from 'three'
      export const {clamp,lerp}=MathUtils,ramp=x=>clamp(x,0,1)`
      },
    },
  ],
})
const round = (n) => Math.round(n * 1000) / 1000
function measure(feature, ground) {
  const { points, shape } = feature
  const count = points.length
  const path = shape === 'polygon' ? [...points, points[0]] : points
  const edge = []
  let length = 0
  function sample(x, z) {
    const h = ground(x, z)
    if (!Number.isFinite(h)) throw Error(feature.osm + ' invalid height')
    edge.push([round(x), round(z), round(h)])
  }
  sample(...points[0])
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [u, v] = path[i]
    const dist = Math.hypot(x - u, z - v)
    const n = Math.ceil(dist / 2)
    length += dist
    for (let j = 1; j <= n; j++) sample(x + ((u - x) * j) / n, z + ((v - z) * j) / n)
  }
  const ys = edge.map((p) => p[2])
  const low = Math.min(...ys),
    high = Math.max(...ys)
  const result = { ...feature, length: round(length), low, high, spread: round(high - low), edge }
  if (feature.osm === 'way/151338217') result.bore = tunnelProfile(points, ground)
  if (shape === 'polygon') {
    assert(count >= 3)
    // Bounding-box centre is for placement only, never assume it is inside a concave building.
    const axes = [0, 1].map((i) => points.map((p) => p[i]))
    result.bounds = axes.flatMap((a) => [Math.min(...a), Math.max(...a)])
  }
  return result
}
try {
  const load = (name) => server.ssrLoadModule('/src/scene/' + name + '.ts')
  const { level } = await load('site')
  const { loadTerrain } = await load('simingTerrain')
  const { malaysiaLand } = await load('malaysiaTerrain')
  const ground = { xiangan: level, siming: (await loadTerrain()).ground, malaysia: malaysiaLand.height }
  const out = {}
  const id = process.argv[2]
  if (id && !Object.hasOwn(groups, id)) throw Error('Unknown issue ' + id)
  for (const [key, { campus, features }] of Object.entries(groups)) {
    if (!id || key === id) out[key] = { campus, features: features.map((f) => measure(f, ground[campus])) }
  }
  console.log(JSON.stringify(out))
} finally {
  await server.close()
}
