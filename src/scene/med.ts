import * as T from 'three'
import {addWalkSurface} from './site'
import {buildingPads,roadGrade} from './xiangan'
import {zone,intersects,medBlocked,reserveMed} from './medSite'
import type {District} from './stream'
import plan from './med.json'

const pads=new Map(buildingPads.map(p=>[p.id,p.height]))
pads.set('SW',roadGrade(-585,-1329))
const decks=plan.steps.map(v=>{
 const q=zone(v)
 q.h+=pads.get(q.id)!
 return q
})
export const medDistrict:District={
 id:'xa-med-bio',url:'/XA_MedBio.glb',
 bounds:[[-224,34,-1370,-1110],[-455,-130,-1545,-1427],
  [-408,-267,-1348,-1183],[-592,-460,-1510,-1303]],
 loadRadius:123,unloadRadius:167,reserve:reserveMed,
 canRetry:(x,z)=>!medBlocked(x,z,.94,0,true),
 collisions(){
  const release=reserveMed()
  const detach=addWalkSurface((x,z)=>{
   if(x>35||x< -570||z> -1100||z< -1546)return
   let top:number|undefined
   for(const q of decks)if(intersects(q,x,z,0))top=Math.max(top??-Infinity,q.h)
   return top
  })
  return ()=>{release();detach()}
 }
}

export function prepareMed(scene:T.Group){
 for(const child of scene.children){
  const id=child.name.split('_')[0]
  const h=pads.get(id)
  if(h===undefined)throw Error('Unexpected medical building '+child.name)
  child.position.y+=h
 }
 scene.updateMatrixWorld(true)
 const batches=new Map<T.BufferGeometry,Map<T.Material,T.Mesh[]>>()
 scene.traverse(node=>{
  if(!(node instanceof T.Mesh)||Array.isArray(node.material))return
  let group=batches.get(node.geometry)
  if(!group)batches.set(node.geometry,group=new Map())
  let parts=group.get(node.material)
  if(!parts)group.set(node.material,parts=[])
  parts.push(node)
 })
 for(const group of batches.values())for(const pieces of group.values()){
  if(pieces.length<2)continue
  const first=pieces[0]
  const batch=new T.InstancedMesh(first.geometry,first.material,pieces.length)
  batch.name='Med_Bays_'+first.name
  batch.castShadow=first.castShadow
  batch.receiveShadow=first.receiveShadow
  pieces.forEach((part,i)=>{
   batch.setMatrixAt(i,part.matrixWorld)
   part.removeFromParent()
  })
  batch.computeBoundingSphere()
  scene.add(batch)
 }
 // A multi-material bay arrives as a wrapper with one primitive per
 // material. All its children were moved into instanced draws above.
 for(const node of [...scene.children]){
  if(node.name.includes('_Bay')&&!(node instanceof T.Mesh)&&!node.children.length)
   node.removeFromParent()
 }
}
