import { createServer } from 'vite'
import * as T from 'three'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import assert from 'node:assert/strict'
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: 'sorting',
      load(id) {
        if (id.endsWith('/src/scene/engine.ts'))
          return `
   import {MathUtils,Scene} from 'three'
   export const {clamp,lerp}=MathUtils,ramp=x=>clamp(x,0,1)
   export const world=new Scene(),loader={}
  `
      },
    },
  ],
})
try {
  const load = (k) => server.ssrLoadModule('/src/scene/' + k + '.ts')
  const { loader, world } = await load('engine')
  const { obstacle, level, walls } = await load('site')
  const { installSorting, stations, north, stationMatrix } = await load('sorting')
  const data = await readFile('public/PropsSorting.glb')
  const parser = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.loadAsync = () =>
    parser.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  const initial = walls.length
  let maxError = 0,
    samples = 0
  for (let round = 0; round < 2; round++) {
    const {
      meshes: [near, far],
      update,
      dispose,
    } = await installSorting()
    const triangles = [near, far].map((m) => m.geometry.attributes.position.count / 3)
    assert(triangles[1] < triangles[0] * 0.25)
    update(north, -39)
    assert.equal(near.count, 2)
    for (const z of stations) {
      assert(obstacle(north, z, 0.43).includes('Sorting'))
      assert(!obstacle(-10.6, z, 0.43))
      assert(!obstacle(-9.35, z, 0.39))
      for (const nearby of [-25, -30, -35, -42, -44, -53, -59, -61, -66, -68])
        assert(Math.abs(z - nearby) > 2.14, 'furniture conflict')
      const placement = stationMatrix(z)
      for (const u of [-0.905, 0, 0.905])
        for (const side of [-0.18, 0.18]) {
          const pos = new T.Vector3(u, 0, side).applyMatrix4(placement)
          const yy = level(pos.x, pos.z)
          maxError = Math.max(maxError, Math.abs(pos.y - yy))
          const bottom = near.geometry.attributes.position
          let contact = Infinity
          for (let i = 0; i < bottom.count; i++) {
            const p = new T.Vector3().fromBufferAttribute(bottom, i)
            if (Math.hypot(p.x - u, p.z - side) < 0.052)
              contact = Math.min(contact, p.applyMatrix4(placement).y)
          }
          assert(Math.abs(contact - yy) < 0.002, 'foot ' + contact + ' / ' + yy)
          samples++
        }
    }
    update(north, -80)
    assert.equal(far.count, 1)
    assert.equal(near.count, 1)
    update(north, -83)
    assert.equal(far.count, 2)
    update(110, 100)
    assert.equal(near.count + far.count, 0)
    dispose()
    assert.equal(walls.length, initial)
    assert.equal(world.children.length, 0)
    console.log({ round, triangles, maxError, samples })
  }
} finally {
  await server.close()
}
