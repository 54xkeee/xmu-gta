import * as T from 'three'
import {addWalkSurface} from './site'
import {buildingPads} from './xiangan'
import {zone,intersects,northCoreBlocked,reserveNorthCore} from './northCoreSite'
import type {District} from './stream'
import plan from './northCore.json'

const pads=new Map(buildingPads.map(p=>[p.id,p.height]))
const decks=plan.steps.map(v=>{
 const q=zone(v)
 q.h+=pads.get(q.id)!
 return q
})
export const northCoreDistrict:District={
 id:'xa-north-core',url:'/XA_NorthCore.glb',
 bounds:[...buildingPads.filter(p=>['AQ','SWIM','AIR','CAN','EXP','LA1','LA2','CLUB'].includes(p.id))
  .map(({bounds:[l,r,a,b]}):[number,number,number,number]=>[l,r,a,b])],
 loadRadius:123,unloadRadius:167,reserve:reserveNorthCore,
 canRetry:(x,z)=>!northCoreBlocked(x,z,.94,0,true),
 collisions(){
  const release=reserveNorthCore()
  const detach=addWalkSurface((x,z)=>{
   if(x>490||x< -98||z> -746||z< -1272)return
   let top:number|undefined
   for(const q of decks)if(intersects(q,x,z,0))top=Math.max(top??-Infinity,q.h)
   return top
  })
  return ()=>{release();detach()}
 }
}

export function prepareNorthCore(scene:T.Group){
 for(const child of scene.children){
  const id=child.name.split('_')[0]
  const h=pads.get(id)
  if(h===undefined)throw Error('Unexpected north campus building '+child.name)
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
  batch.name='North_Floors_'+first.name
  batch.castShadow=first.castShadow
  batch.receiveShadow=first.receiveShadow
  pieces.forEach((part,i)=>{
   batch.setMatrixAt(i,part.matrixWorld)
   part.removeFromParent()
  })
  batch.computeBoundingSphere()
  scene.add(batch)
 }
 // Multi-material storeys are exported as wrapper nodes. Once all
 // primitives are instanced, omit the empty wrappers from scene traversal.
 for(const node of [...scene.children]){
  if(node.name.includes('_Floor')&&!(node instanceof T.Mesh)&&!node.children.length)
   node.removeFromParent()
 }
}
