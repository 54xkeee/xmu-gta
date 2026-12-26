import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createServer } from 'vite'

const sites = JSON.parse(execFileSync(process.execPath, ['tools/terrain/sites.mjs'], { maxBuffer: 2 ** 21 }))
const seen = new Set()
let samples = 0
for (const [issue, pack] of Object.entries(sites)) {
  assert.equal(pack.campus, issue < 20 ? 'xiangan' : issue < 24 ? 'siming' : 'malaysia')
  assert.ok(pack.features.length)
  for (const f of pack.features) {
    assert(!seen.has(f.osm), 'Duplicate feature: ' + f.osm)
    seen.add(f.osm)
    samples += f.edge.length
    for (let k = 1; k < f.edge.length; k++) {
      const [x, z, y] = f.edge[k],
        [u, v] = f.edge[k - 1]
      assert.ok(Math.hypot(x - u, z - v) <= 2.002 && Number.isFinite(y))
    }
    if (f.shape === 'polygon') assert.deepEqual(f.edge[0], f.edge.at(-1))
  }
}
assert.equal(Object.keys(sites).length, 14)
const find = (id, key) => sites[id].features.find((f) => key === f.osm || key === f.name)
assert.equal(find(7, 'way/947167731').floors, 5)
assert.equal(find(8, 'way/935741263').floors, 9)
assert.ok(find(14, 'way/1525016333').length > 20)
assert.ok(find(15, '天文台').high > find(8, '南门').high)
assert.ok(find(16, '爱秋体育馆').spread > 1)
assert.ok(find(17, '新工科大楼').floors === 10)
assert.equal(find(18, '芙蓉4').floors, 6)
assert.ok(Math.abs(find(20, '群贤校门').low) < 0.2)
assert.ok(find(21, '建南大礼堂').low > find(21, '上弦场').high)
const tunnel = find(22, 'way/151338217')
assert.ok(tunnel.length > 1000 && tunnel.length < 1010)
assert.ok(tunnel.edge[0][1] < tunnel.edge.at(-1)[1])
const { sections, cuts, slope } = tunnel.bore
assert(Math.abs(slope) < 0.01)
assert.equal(cuts.length, 2)
assert.equal(cuts[0][0], 0)
assert.equal(cuts[1][1], tunnel.bore.length)
assert(Math.abs(sections[0].floor - tunnel.edge[0][2]) < 0.001)
assert(Math.abs(sections.at(-1).floor - tunnel.edge.at(-1)[2]) < 0.001)
for (let i = 1; i < sections.length; i++) {
  const a = sections[i - 1],
    b = sections[i]
  assert(Math.abs((b.floor - a.floor) / (b.t - a.t) - slope) < 1e-9)
}
console.log({ cuts, slope })
assert.ok(find(23, '厦大海韵实验楼').bounds[2] > tunnel.edge[0][1])
for (const f of [...sites[24].features, ...sites[25].features, ...sites[26].features]) {
  if (f.shape === 'polygon' && f.name !== 'Musical Island') assert.equal(f.spread, 0, f.name)
}
assert.equal(find(24, 'A3').floors, 9)
assert.equal(find(26, 'Canteen D6').floors, 3)
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { malaysia, malaysiaLand: land } = await server.ssrLoadModule('/src/scene/malaysiaTerrain.ts')
  assert.equal(land.height(0, 0), 0)
  assert.equal(land.blocked(0, 0, 0.4), '')
  assert.equal(land.blocked(350, 90, 0.4), '中心湖')
  const water = land.waters[0]
  assert(land.height(350, 90) < water.level)
  for (const [x, z] of water.points) assert(land.height(x, z) > water.level)
  let grade = 0
  for (const r of malaysia.roads) {
    for (let i = 1; i < r.points.length; i++) {
      const [x, z] = r.points[i - 1],
        [u, v] = r.points[i]
      const d = Math.hypot(x - u, z - v)
      const n = Math.ceil(d * 4)
      let prev = land.height(x, z)
      for (let j = 1; j <= n; j++) {
        const h = land.height(x + ((u - x) * j) / n, z + ((v - z) * j) / n)
        grade = Math.max(grade, (Math.abs(h - prev) * n) / d)
        prev = h
      }
    }
  }
  console.log({ features: seen.size, samples, grade })
  assert(grade < 0.07)
} finally {
  await server.close()
}
