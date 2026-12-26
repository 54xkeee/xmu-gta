import * as T from 'three'
import { clockTime, glow } from './engine'
import { bounds, addWalkSurface } from './site'
import type { District } from './stream'
import { buildingPads } from './xiangan'
import { baminWalls, inBaminWall } from './baminSite'

const pads=Object.fromEntries(buildingPads.map(p=>[p.id,p.height]))
function reserve(){
 const release=baminWalls.map(([l,r,a,b,h])=>bounds(l,r,a,b,h,'八闽园'))
 return ()=>release.forEach(detach=>detach())
}
export const baminDistrict:District={
 id:'xa-bamin-hill',url:'/XA_BaminHill.glb',
 bounds:[[711,872,-1013,-890],[820,1100,-937,-646],[616,865,-1204,-1045]],
 loadRadius:158,unloadRadius:205,reserve,
 canRetry:(x,z)=>!inBaminWall(x,z,.94),
 collisions(){
  const remove=reserve()
  const detach=addWalkSurface((x,z)=>{
   // Keep the deck and the collision queries in the same datum even
   // where the ground below the ramp changes LOD.
   if(x>=793&&x<=797&&z>=-976&&z<=-945)
    return T.MathUtils.lerp(pads.Engineering,pads.CompositeLab,(-z-945)/31)
   if(x>=793&&x<=807.91&&z>=-980&&z<=-976)return pads.CompositeLab
   if(x>907&&x<916&&z>=-794&&z<=-778){
    const d=Math.abs(x-911.5),u=Math.abs(z+786)
    if(d<=2.54&&u<=7.415)return pads.Lakeside+.4655
    if(u<=2.005&&d<=3.46)return pads.Lakeside+(d<=3?.31:.155)
   }
  })
  return ()=>{detach();remove()}
 }
}

// Shared geometry for the four birds, each following its own short arc.
// The update is driven by the render traversal and ceases on unload.
class Swans extends T.LOD{
 private birds:{node:T.Object3D,x:number,z:number,angle:number}[]=[]
 addBird(node:T.Object3D){
  const {x,z}=node.position
  this.birds.push({node,x,z,angle:node.rotation.y})
 }
 override update(){
  for(const [i,{node,x,z,angle}] of this.birds.entries()){
   const phase=clockTime.value*.37+i*1.7
   node.position.x=x+Math.cos(phase)*.29
   node.position.z=z+Math.sin(phase)*.23
   node.rotation.y=angle+.21*Math.sin(phase)
   node.updateMatrixWorld()
  }
 }
}

export function prepareBamin(scene:T.Group,glazing:(m:T.MeshStandardMaterial)=>void){
 const groups=new Map<T.BufferGeometry,T.Mesh[]>()
 const materials=new Set<T.Material>()
 const flock=new Swans()
 flock.name='Swan Pond'
 scene.updateMatrixWorld(true)
 for(const root of scene.children){
  const bird=root.name.startsWith('Swan')
  if(bird)flock.addBird(root)
  root.traverse(o=>{
   if(!(o instanceof T.Mesh)||Array.isArray(o.material))return
   const m=o.material as T.MeshStandardMaterial
   if(!materials.has(m)){
    if(m.name==='CampusGlass')glazing(m)
    if(m.name==='CampusLamp')glow(m,0xffd795,2.8)
    if(m.name==='Wake'){
     m.transparent=true
     m.opacity=.47
     m.depthWrite=false
    }
    materials.add(m)
   }
   if(['Wake','CampusGlass','CampusLamp'].includes(m.name))o.castShadow=false
   if(bird)return
   if(!groups.has(o.geometry))groups.set(o.geometry,[])
   groups.get(o.geometry)!.push(o)
  })
 }
 scene.add(flock)
 for(const [geometry,nodes] of groups){
  if(nodes.length<2)continue
  const base=nodes[0]
  const mesh=new T.InstancedMesh(geometry,base.material,nodes.length)
  mesh.name='Bamin_'+base.name
  mesh.castShadow=base.castShadow
  mesh.receiveShadow=base.receiveShadow
  nodes.forEach((node,i)=>{
   mesh.setMatrixAt(i,node.matrixWorld)
   node.removeFromParent()
  })
  mesh.computeBoundingSphere()
  scene.add(mesh)
 }
}
