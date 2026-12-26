import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import { createServer } from 'vite'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const server = await createServer({
  configFile: false,
  envDir: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: 'furong-push',
      load(id) {
        if (id.endsWith('/src/scene/engine.ts'))
          return `import {PerspectiveCamera} from 'three';export const cam=new PerspectiveCamera(),loader={}`
      },
    },
  ],
})
try {
  const load = (name) => server.ssrLoadModule('/src/scene/' + name + '.ts')
  const engine = await load('engine')
  engine.loader.loadAsync = async (url) => {
    const b = await readFile('public' + url)
    return loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')
  }
  const { loadPlayer } = await load('player')
  const { cycle, loadTransport } = await load('transport')
  const { point, vx, vz, length } = await load('furongRoute')
  const student = await loadPlayer()
  await loadTransport()
  const bike = cycle(),
    grip = new Vector3(),
    left = student.root.getObjectByName('PalmGrip'),
    right = student.root.getObjectByName('CampusB_HandR')
  const palm = () =>
    student.root.worldToLocal(right.localToWorld(left.position.clone().setX(-left.position.x)))
  let max = 0,
    fail = 0
  for (const sign of [1, -1])
    for (let i = 0; i < 360; i++) {
      const t = length / 2 + (i * sign * 1.6) / 60
      const { x, y, z } = point(t),
        p = point(t, -0.71 * sign),
        a = Math.atan2(vx * sign, vz * sign)
      student.root.position.set(x, y + 0.026, z)
      student.root.rotation.y = a
      bike.g.position.set(p.x, p.y + 0.023, p.z)
      bike.g.rotation.y = a
      bike.update({
        brake: false,
        distance: (i * 1.6) / 60,
        steer: 0,
        crank: 0,
        night: true,
        signal: 0,
        mounted: true,
      })
      student.root.worldToLocal(bike.grips[1].getWorldPosition(grip))
      student.pose(i / 60, 1 / 60, i < 120 ? 0 : 1.6, false, true, undefined, grip)
      const err = grip.distanceTo(palm())
      if (err > 0.001) fail++
      max = Math.max(max, err)
    }
  assert.equal(fail, 0)
  console.log({ grip, max, fail })
} finally {
  await server.close()
}
