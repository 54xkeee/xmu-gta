import * as T from "three";
import {world,V,texture} from "./engine";
const cube = new T.BoxGeometry(),
  round = new T.CylinderGeometry(1, 1, 1, 12),
  orb = new T.SphereGeometry(1, 10, 7),
  plane = new T.PlaneGeometry();
const materials = new Map<any, T.Material>();
export function mat(color: any): T.Material {
  if (color.isMaterial) return color;
  if (!materials.has(color))
    materials.set(color, new T.MeshStandardMaterial({ color }));
  return materials.get(color)!;
}
const batches = new Map<
  string,
  { geo: T.BufferGeometry; m: T.Material; mats: T.Matrix4[] }
>();
export function make(
  g: T.Object3D,
  geo: T.BufferGeometry,
  color: any,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1,
  d = 1,
) {
  const o = new T.Mesh(geo, mat(color));
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return o;
}
export const box = (
  g: T.Object3D,
  c: any,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => make(g, cube, c, x, y, z, w, h, d);
export const ball = (
  g: T.Object3D,
  c: any,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => make(g, orb, c, x, y, z, w, h, d);
export function rod(
  g: T.Object3D,
  c: any,
  r: number,
  a: number[],
  b: number[],
) {
  const v = new V(...a),
    u = new V(...b).sub(v);
  v.addScaledVector(u, 0.5);
  let o = make(g, round, c, v.x, v.y, v.z, r, u.length(), r);
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), u.normalize());
  return o;
}
export function bake(group: T.Group, target: T.Object3D = world) {
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    let key =
      o.geometry.uuid +
      o.material.uuid +
      Math.floor(o.matrixWorld.elements[14] / 60);
    if (!batches.has(key))
      batches.set(key, { geo: o.geometry, m: o.material, mats: [] });
    batches.get(key)!.mats.push(o.matrixWorld.clone());
  });
  for (const { geo, m, mats } of batches.values()) {
    const inst = new T.InstancedMesh(geo, m, mats.length);
    mats.forEach((a, i) => inst.setMatrixAt(i, a));
    inst.receiveShadow = inst.castShadow = true;
    target.add(inst);
  }
  batches.clear();
}
export function label(
  g: T.Object3D,
  s: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg = "",
  color = "#fff",
  angle = 0,
) {
  let t = texture(1024, 192, (c) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, 1024, 192);
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.font = "bold 146px STKaiti,Kaiti SC,serif";
    c.shadowColor = "#261709";
    c.shadowBlur = 6;
    c.shadowOffsetY = 5;
    c.fillText(s, 512, 102, 990);
  });
  const o = make(
    g,
    plane,
    new T.MeshStandardMaterial({ map: t, alphaTest: 0.35, side: T.DoubleSide }),
    x,
    y,
    z,
    w,
    h,
  );
  o.rotation.y = angle;
  return o;
}
