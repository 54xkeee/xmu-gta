import * as T from 'three'
import { loader, prepare, normalSurfaces, sheet, world } from './engine'
import { lampPosts, streetUsers } from './jingxianLights'
import { elevation } from './terrain'
import { bounds, level } from './site'
import { moduleWidth, registerSpeedBump } from './surface_physics'

type Placement = { name: string; x: number; z: number; heading?: number }
export const jingxianKitPrefix = 'Kit_Jingxian_'
Object.assign(normalSurfaces, {
  KitBark: ['bark', 1, 1, 0.6],
  KitPalm: ['palm', 1, 1, 0.6],
  KitPaving: ['setts', 4.94, 3.58, 0.52],
})

// Base half-extents, then obstacle height. Overhanging shades do not block feet.
const solids: Record<string, [number, number, number]> = {
  Kit_Bench_Stone: [0.98, 0.36, 0.938],
  Kit_TreePit: [0.75, 0.75, 0.126],
  Kit_Lamp_Single: [0.205, 0.205, 6.733],
  Kit_Lamp_Dual: [0.205, 0.205, 6.733],
  Kit_Lamp_Lawn: [0.131, 0.131, 0.84],
  Kit_Bollard_Stone: [0.233, 0.233, 0.554],
  Kit_Shrub: [0.54, 0.54, 0.817],
}

// Each call owns the GLB resources. Only the engine texture cache outlives a district.
export async function scatterKit(
  items: Placement[],
  ground = elevation,
  recovery?: { recoverOnLoad: true; tagPrefix: string },
) {
  const { scene } = await loader.loadAsync('/XmuKit.glb')
  const root = new T.Group()
  root.name = 'XmuKit'
  const clean: (() => void)[] = []
  const meshes = new Set<T.BufferGeometry>(),
    materials = new Set<T.MeshStandardMaterial>()
  const batches = new Map<T.Mesh, T.Matrix4[]>()
  const dispose = () => {
    root.removeFromParent()
    while (clean.length) clean.pop()!()
    meshes.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    meshes.clear()
    materials.clear()
  }
  try {
    scene.updateMatrixWorld(true)
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        meshes.add(o.geometry)
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m)
      }
    })
    for (const m of materials)
      if (m.name.startsWith('kit-')) {
        m.map = sheet(m.name, 1, 1, true, false)
        m.alphaTest = 0.34
        m.side = T.DoubleSide
        m.transparent = false
      }
    prepare(scene)
    for (const { name, x, z, heading = 0 } of items) {
      const model = scene.children.find((o) => o.name === name)
      const y = ground(x, z)
      if (!model || ![x, y, z, heading].every(Number.isFinite))
        throw Error('Invalid kit placement: ' + name)
      const matrix = new T.Matrix4().makeRotationY(-heading).setPosition(x, y, z)
      const c = Math.cos(heading),
        s = Math.sin(heading)
      if (name === 'Kit_SpeedBump') {
        // Follow the crown across each module, including at the centre seam.
        const dx = (c * moduleWidth) / 2,
          dz = (s * moduleWidth) / 2
        const a = ground(x - dx, z - dz),
          b = ground(x + dx, z + dz)
        if (!Number.isFinite(a + b)) throw Error('Invalid road grade')
        matrix.elements[1] = (b - a) / moduleWidth
        matrix.elements[13] = (a + b) / 2
        clean.push(registerSpeedBump({ x, z, heading, width: moduleWidth }))
      } else if (name !== 'Kit_RoadSlab') {
        const [r, d, height] = solids[name] ?? [0.33, 0.33, 4]
        const w = Math.abs(c) * r + Math.abs(s) * d,
          h = Math.abs(s) * r + Math.abs(c) * d
        const tag = recovery ? name.replace(/^Kit_/, recovery.tagPrefix) : name
        clean.push(bounds(x - w, x + w, z - h, z + h, height, tag, recovery))
      }
      model.traverse((o) => {
        if (!(o instanceof T.Mesh)) return
        let list = batches.get(o)
        if (!list) batches.set(o, (list = []))
        list.push(new T.Matrix4().multiplyMatrices(matrix, o.matrixWorld))
      })
    }
    for (const [source, transforms] of batches) {
      const mesh = new T.InstancedMesh(source.geometry, source.material, transforms.length)
      mesh.name = source.name
      transforms.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.castShadow = mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      root.add(mesh)
      clean.push(() => mesh.dispose())
    }
    world.add(root)
    return { root, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}

export async function jingxianKit() {
  const items: Placement[] = []
  for (const z of [-27.5, -62.5])
    for (let i = -6; i < 6; i++)
      items.push({ name: 'Kit_SpeedBump', x: (i + 0.5) * moduleWidth, z })
  // Keep the tactile strip, registration desk, bike and crossings free.
  for (const [i, z] of [-25, -35, -44, -61, -68].entries()) {
    items.push(
      { name: 'Kit_TreePit', x: -12.75, z },
      {
        name: ['Kit_Tree_Palm', 'Kit_Tree_Delonix_Bloom', 'Kit_Tree_Camphor', 'Kit_Tree_Delonix'][
          i % 4
        ],
        x: -12.75,
        z,
      },
    )
  }
  for (const post of lampPosts) {
    items.push(
      post,
      { name: 'Kit_Bench_Stone', x: -12.93, z: post.z, heading: -Math.PI / 2 },
    )
  }
  const district = await scatterKit(items, level, { recoverOnLoad: true, tagPrefix: jingxianKitPrefix })
  streetUsers.value++
  const detached = () => {
    district.root.removeEventListener('removed', detached)
    streetUsers.value--
  }
  district.root.addEventListener('removed', detached)
  return district
}
