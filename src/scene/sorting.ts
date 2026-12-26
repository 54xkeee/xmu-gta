import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { loader, world } from './engine'
import { level, bounds } from './site'

// Two gaps between existing seats and tree pits. The fronts face the carriageway
// across the kerb strip (+X north in game coordinates).
export const stations = [-38.5, -56.8]
export const north = -12.86
export function stationMatrix(z: number) {
  const a = level(north, z + 0.905),
    b = level(north, z - 0.905)
  const tilt = Math.atan2(b - a, 1.81)
  return new T.Matrix4()
    .makeRotationY(Math.PI / 2)
    .multiply(new T.Matrix4().makeRotationZ(tilt))
    .setPosition(north, (a + b) * 0.5, z)
}

// All pictograms are geometry. Store their enamel colours per vertex so that
// material slots do not multiply the draw count at every station.
function bake(node: T.Object3D) {
  const parts: T.BufferGeometry[] = []
  node.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    // Packed GLBs use normalised signed integers. Expand before applying the
    // node's translation and scale or values outside [-1,1] wrap on write.
    for (const attr of ['position', 'normal']) {
      const source = g.attributes[attr]
      if (!source || source.array instanceof Float32Array) continue
      const expanded = new T.BufferAttribute(new Float32Array(source.count * 3), 3)
      for (let i = 0; i < source.count; i++)
        expanded.setXYZ(i, source.getX(i), source.getY(i), source.getZ(i))
      g.setAttribute(attr, expanded)
    }
    g.applyMatrix4(o.matrixWorld)
    for (const key of Object.keys(g.attributes))
      if (key !== 'normal' && key !== 'position') g.deleteAttribute(key)
    const data = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < data.length; i += 3) o.material.color.toArray(data, i)
    g.setAttribute('color', new T.BufferAttribute(data, 3))
    parts.push(g)
  })
  const result = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  if (!result?.attributes.position) throw Error('Invalid sorting station')
  return result
}
export async function installSorting() {
  const { scene } = await loader.loadAsync('/PropsSorting.glb')
  scene.updateMatrixWorld(true)
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.56 })
  const meshes = ['PropsSorting', 'SortingFar'].map((key) => {
    const root = scene.getObjectByName(key)
    if (!root) throw Error('Missing ' + key)
    const obj = new T.InstancedMesh(bake(root), material, stations.length)
    obj.name = key
    obj.castShadow = obj.receiveShadow = true
    obj.frustumCulled = false
    obj.count = 0
    return obj
  })
  scene.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose()
      o.material.dispose()
    }
  })
  const poses = stations.map(stationMatrix)
  const remove = stations.map((z) =>
    bounds(north - 0.39, north + 0.39, z - 1.13, z + 1.13, 1.34, 'Kit_Jingxian_Sorting', {
      recoverOnLoad: true,
    }),
  )
  world.add(...meshes)
  const state = stations.map(() => -1)
  return {
    meshes,
    update(x: number, z: number) {
      const next = stations.map((a, i) => {
        const distance = Math.hypot(x - north, z - a)
        if (distance > (state[i] < 0 ? 94 : 102)) return -1
        return distance < (state[i] === 0 ? 24 : 20) ? 0 : 1
      })
      if (next.every((v, i) => v === state[i])) return
      for (const mesh of meshes) mesh.count = 0
      next.forEach((lod, i) => {
        state[i] = lod
        if (lod < 0) return
        const mesh = meshes[lod]
        mesh.setMatrixAt(mesh.count++, poses[i])
      })
      for (const mesh of meshes) {
        mesh.visible = mesh.count > 0
        mesh.instanceMatrix.needsUpdate = true
      }
    },
    dispose() {
      for (const release of remove) release()
      for (const m of meshes) {
        m.removeFromParent()
        m.geometry.dispose()
        m.dispose()
      }
      material.dispose()
    },
  }
}
