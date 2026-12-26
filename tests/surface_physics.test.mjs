import test from 'node:test'
import assert from 'node:assert/strict'
import {
  axleOffsets,
  onSlabs,
  slabPitch,
  slabRipple,
  registerSpeedBump,
  bumpHeight,
  wheel,
} from '../src/scene/surface_physics.ts'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`)
test('6 courses per granite tile, moving wheels only', () => {
  near(6 * slabPitch, 3.58)
  near(slabRipple(1, -18, 5), slabRipple(1, -18 + slabPitch, 5))
  for (const [x, z, v] of [
    [0, -10, 0],
    [0, -1, 5],
    [0, -361, 5],
    [6, -5, 5],
  ])
    near(slabRipple(x, z, v), 0)
  assert.ok(Math.abs(slabRipple(0, -18, 6)) > Math.abs(slabRipple(0, -18, 1)))
})
test('circular profile is bounded, rotation and disposal are local', () => {
  assert.throws(() => registerSpeedBump({ x: 0, z: 1, heading: 0, width: NaN }))
  const a = registerSpeedBump({ x: 0, z: -27.5, heading: 0, width: 11 })
  const b = registerSpeedBump({ x: 3, z: -32, heading: Math.PI / 2, width: 5 })
  near(bumpHeight(0, -27.5), 0.055)
  near(bumpHeight(5.51, -27.5), 0)
  near(bumpHeight(0, -27.7), 0)
  near(bumpHeight(0, -27.6), bumpHeight(0, -27.4))
  near(bumpHeight(3, -30), 0.055)
  near(bumpHeight(3.21, -32), 0)
  a()
  a()
  near(bumpHeight(0, -27.5), 0)
  near(bumpHeight(3, -30), 0.055)
  b()
  near(bumpHeight(3, -30), 0)
})
test('both directions, two speeds, crest crossed between frames, no teleport hit', () => {
  const clear = registerSpeedBump({ x: 0, z: -62.5, heading: 0, width: 11 })
  function cross(v) {
    const sample = wheel()
    const pos = (i) => sample(0, -62.5 + i * v * 0.05, v, 0.05)
    near(pos(-0.5).hit, 0)
    const { hit } = pos(0.5)
    near(pos(1.5).hit, 0)
    near(sample(0, -10, v, 0.05).hit, 0)
    return hit
  }
  assert.ok(cross(7.6) > cross(1))
  near(cross(-6), cross(6))
  const sample = wheel()
  sample(0, -11 * slabPitch + 0.01, 3, 1 / 60)
  assert.ok(sample(0, -11 * slabPitch - 0.01, 3, 1 / 60).seam > 0)
  clear()
})

async function loadKit() {
  const { readFile } = await import('node:fs/promises')
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
  const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js')
  const bytes = await readFile(new URL('../public/XmuKit.glb', import.meta.url))
  return new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
}

test('kit recovery is local and disposal rolls back even a partial load', async (t) => {
  const { createServer } = await import('vite')
  // Load the real district, collision grid and tyre registry without a browser.
  const vite = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: 'headless-kit',
      load(id) {
        if (id.endsWith('/src/scene/engine.ts')) return `
          import { Scene, MathUtils } from 'three'
          export const { clamp, lerp } = MathUtils, ramp = t => clamp(t, 0, 1)
          export const world = new Scene(), loader = {}, normalSurfaces = {}
          export const prepare = o => o, sheet = () => null
        `
      },
    }],
  })
  t.after(() => vite.close())
  const { loader, world } = await vite.ssrLoadModule('/src/scene/engine.ts')
  loader.loadAsync = loadKit
  const { jingxianKit, scatterKit } = await vite.ssrLoadModule('/src/scene/kit.ts')
  const { obstacle, walls, level } = await vite.ssrLoadModule('/src/scene/site.ts')
  const road = await vite.ssrLoadModule('/src/scene/surface_physics.ts')
  const { receiveLampLight, streetUsers } = await vite.ssrLoadModule('/src/scene/jingxianLights.ts')
  const tree = { name: 'Kit_TreePit', x: 18, z: -69 }
  const other = await scatterKit([tree], level)
  assert.equal(streetUsers.value, 0)
  const street = await jingxianKit()
  assert.equal(streetUsers.value, 1)
  const { Matrix4, MeshStandardMaterial, Vector3, ShaderLib } = await import('three')
  const shader = { ...ShaderLib.standard, uniforms: {} }
  const night = { value: 0 }
  receiveLampLight(new MeshStandardMaterial(), night).onBeforeCompile(shader)
  assert.equal(shader.uniforms.lampNight, night)
  assert.equal(shader.uniforms.streetUsers, streetUsers)
  assert.match(shader.fragmentShader, /lampNight > 0.0 && streetUsers > 0.0/)
  const spots = shader.uniforms.lampHeads.value
  const glass = street.root.children.find((mesh) => mesh.material.name === 'SpotGlass')
  assert.ok(glass)
  assert.equal(glass.count, 4)
  assert.equal(spots.length, glass.count)
  // Compare the actual packed, transformed lamp centres to the shader inputs.
  glass.geometry.computeBoundingBox()
  for (let i = 0; i < glass.count; i++) {
    const transform = new Matrix4()
    glass.getMatrixAt(i, transform)
    const point = glass.geometry.boundingBox.getCenter(new Vector3()).applyMatrix4(transform)
    assert.ok(Math.hypot(point.x - spots[i].x, point.z - spots[i].y) < 0.001)
  }
  assert.equal(street.root.parent, world)
  assert.ok(street.root.children.length > 0)
  assert.ok(obstacle(-12.75, -25, 0.43).startsWith('Kit_Jingxian_'))
  assert.equal(obstacle(-12.75, -25, 0.43, 0, 'restore'), '')
  near(road.bumpHeight(0, -27.5), 0.055)
  let disposed = 0
  for (const batch of street.root.children) batch.addEventListener('dispose', () => disposed++)
  street.dispose()
  street.dispose()
  assert.equal(streetUsers.value, 0)
  assert.equal(disposed, street.root.children.length)
  assert.equal(obstacle(-12.75, -25, 0.43), '')
  assert.equal(obstacle(tree.x, tree.z, 0.43, 0, 'restore'), tree.name)
  near(road.bumpHeight(0, -27.5), 0)
  other.dispose()
  await assert.rejects(scatterKit([
    tree, { name: 'Kit_SpeedBump', x: 0, z: 0 }, { name: 'missing', x: 0, z: 0 },
  ], level), /Invalid kit placement: missing/)
  assert.equal(world.children.length, 0)
  assert.equal(walls.length, 0)
  near(road.bumpHeight(0, 0), 0)
})

test('all 13 packed masters are grounded, bump matches the tyre curve including anchor rows', async (t) => {
  const { Box3, Raycaster, Vector3 } = await import('three')
  const { scene } = await loadKit()
  scene.updateMatrixWorld(true)
  assert.equal(scene.children.length, 13)
  for (const root of scene.children) {
    assert.equal(root.position.length(), 0)
    assert.ok(Math.abs(new Box3().setFromObject(root, true).min.y) < 0.00015, root.name)
  }
  const bump = scene.getObjectByName('Kit_SpeedBump')
  t.after(registerSpeedBump({ x: 0, z: 0, width: 1, heading: 0 }))
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (const x of [-0.409, -0.36, -0.16, 0.16, 0.36, 0.409]) {
    for (let i = -199; i <= 199; i++) {
      const z = i * 0.001
      ray.ray.origin.set(x, 1, z)
      const [hit] = ray.intersectObject(bump, true)
      assert.ok(
        hit && Math.abs(hit.point.y - bumpHeight(x, z)) < (Math.abs(x) > 0.4 ? 0.001 : 0.00008),
        x + ',' + z,
      )
    }
  }
})

test('rolling tyres clear the entire arch, including pitched approaches', (t) => {
  t.after(registerSpeedBump({ x: 0, z: 0, heading: 0, width: 1 }))
  for (const [r, hub, base] of [[0.338, 0.338, 0.55], [0.335, 0.34, 1.39]]) {
    const sample = wheel(r)
    for (let i = -300; i <= 300; i++) {
      const z = i / 1000
      const height = q => bumpHeight(0, z + q - base, r)
      const { front, rear, drop } = axleOffsets(base, hub, height)
      const lift = sample(0, z + front - base, 0, 1 / 60).lift
      const sin = (lift - height(rear)) / (2 * base)
      const cos = Math.sqrt(1 - sin * sin)
      assert.ok(Math.abs(front - (base * cos - hub * sin)) < 0.00001)
      near(lift, height(front))
      assert.ok(Math.abs(drop - hub * (1 - cos)) < 0.00001)
      for (let j = -200; j <= 200; j += 2) {
        const dz = j / 1000 - (z + front - base)
        const dy = r + lift - bumpHeight(0, j / 1000)
        assert.ok(dz * dz + dy * dy >= r * r - 1e-10)
      }
    }
  }
})

test('an exact crest arrival triggers once from either side', (t) => {
  t.after(registerSpeedBump({ x: 0, z: 0, heading: 0, width: 1 }))
  for (const dir of [-1, 1]) {
    const sample = wheel()
    sample(0, dir * 0.02, 2, 1/60)
    assert.ok(sample(0, 0, 2, 1/60).hit > 0)
    near(sample(0, -dir * 0.02, 2, 1/60).hit, 0)
  }
})

test('a rotated module joint has no gap or duplicate impact in either direction', (t) => {
  const x = 123.45, z = -62.5
  for (const heading of [Math.PI / 4, 0.48, -1.17]) {
    const c = Math.cos(heading), s = Math.sin(heading)
    const clear = [-0.5, 0.5].map(d =>
      registerSpeedBump({ x: x + d * c, z: z + d * s, heading, width: 1 }))
    t.after(() => clear.forEach(unregister => unregister()))
    near(bumpHeight(x, z), 0.055)
    for (const dir of [-1, 1]) {
      const sample = wheel()
      const yaw = heading + (dir < 0 ? Math.PI : 0)
      const at = d => sample(x + d * s * dir, z - d * c * dir, 2, 1 / 60, yaw)
      near(bumpHeight(x, z, 0.338, yaw), 0.055)
      near(at(-0.01).hit, 0)
      assert.ok(at(0).hit > 0)
      near(at(0.01).hit, 0)
      const outside = 1.000001 * dir
      near(bumpHeight(x + outside * c, z + outside * s, 0.338, yaw), 0)
    }
    clear[0]()
    near(bumpHeight(x, z), 0.055)
    clear[1]()
    near(bumpHeight(x, z), 0)
  }
})

test('the granite widens with the actual road and continues across side junctions', () => {
  // Left turn at -81 m. The last half-metre segment before it flares out.
  const street = {
    roadEdge: (s, z) => (s < 0 && z === -77 ? 7.18 : 6.18),
    junction: (s, z) => s < 0 ? Math.abs(z + 81) - 3.7 : 1,
    sidewalk: 13.8,
  }
  assert.equal(onSlabs(-8, -81, street), true)
  assert.equal(onSlabs(8, -81, street), false)
  assert.equal(onSlabs(-6, -81, street), false) // gutter
  assert.equal(onSlabs(-13.81, -81, street), false)
  assert.equal(onSlabs(-6.1, -76.75, street), true)
  assert.equal(onSlabs(-6.4, -76.75, street), false)
  const sample = wheel(0.338, street)
  const seam = -136 * slabPitch
  assert.notEqual(sample(-8, seam + 0.01, 3, 1 / 60).lift, 0)
  assert.ok(sample(-8, seam - 0.01, 3, 1 / 60).seam > 0)
})

test('a sideways bike clears a finite end cap without hovering next to the arch', (t) => {
  t.after(registerSpeedBump({ x: 0, z: -27.5, heading: 0, width: 12 }))
  const heading = Math.PI / 2, r = 0.338
  const sample = wheel(r)
  near(sample(0, -27.3, 0, 1 / 60, heading).lift, 0)
  // The hub is beyond the cap but the trailing tread still rides on top of it.
  near(bumpHeight(6.03, -27.5, r, heading), 0.055 + Math.sqrt(r * r - 0.03 ** 2) - r)
  const height = q => bumpHeight(5.46 + q, -27.5, r, heading)
  const { front } = axleOffsets(0.55, r, height)
  assert.ok(sample(5.46 + front, -27.5, 0, 1 / 60, heading).lift > 0.054)
})

test('oblique wheel contact agrees with an independent sweep of the tyre section', (t) => {
  const heading = 0.48, c = Math.cos(heading), s = Math.sin(heading), r = 0.338
  t.after(registerSpeedBump({ x: 0, z: 0, width: 1, heading }))
  for (const turn of [-1.1, -0.4, 0, 0.6, 1.45, Math.PI / 2, 2.8]) {
    for (const across of [-0.58, -0.47, 0, 0.47, 0.58]) {
      for (const along of [-0.24, -0.14, 0, 0.18, 0.27]) {
        const x = across * c - along * s, z = across * s + along * c
        const yaw = heading + turn
        let expected = 0
        for (let i = -4000; i <= 4000; i++) {
          const q = r * i / 4000
          const road = bumpHeight(x + q * Math.sin(yaw), z - q * Math.cos(yaw))
          expected = Math.max(expected, road + Math.sqrt(r * r - q * q) - r)
        }
        const actual = bumpHeight(x, z, r, yaw)
        assert.ok(Math.abs(actual - expected) < 0.0001, JSON.stringify({ turn, across, along, actual, expected }))
      }
    }
  }
})
