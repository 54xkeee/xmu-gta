import * as T from 'three'
import { addWalkSurface } from './site'
import { buildingPads,land } from './xiangan'
import { furongBlocked,reserveFurong } from './furongSite'
import type { District } from './stream'
import plan from './furong.json'

const centre=buildingPads.find(p=>p.id==='lin')!.height
const dorms=buildingPads.find(p=>p.id==='furong-2')!.height
const stop=land.height(267.08,-363.52)
export const furongDistrict:District={
 id:'furong-center',url:'/FurongCenter.glb',
 bounds:[[104,212,-411,-350],[252,279,-378,-355],[307,390,-495,-336]],
 loadRadius:136,unloadRadius:178,reserve:reserveFurong,
 canRetry:(x,z)=>!furongBlocked(x,z,.94,0,true),
 collisions(){
  const release=reserveFurong()
  const detach=addWalkSurface((x,z)=>{
   if(x<104||x>212||z> -350||z< -410)return
   for(let i=plan.decks.length-1;i>=0;i--){
    const [l,h,a,b,y]=plan.decks[i]
    if(x>=l&&x<=h&&-z>=a&&-z<=b)return centre+y
   }
  })
  return ()=>{detach();release()}
 }
}

// Storey data are linked in Blender. Batch each repeated glTF primitive
// after applying the surveyed pad height. Keep singletons spatially culled.
export function prepareFurong(scene:T.Group){
 for(const child of scene.children){
  const prefix=child.name.split('_')[0]
  if(!['LIN','FR','BUS'].includes(prefix))throw Error('Unknown Furong group '+child.name)
  child.position.y+=prefix==='LIN'?centre:prefix==='FR'?dorms:stop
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
  batch.name='FR_Storeys_'+first.name
  batch.castShadow=first.castShadow
  batch.receiveShadow=first.receiveShadow
  pieces.forEach((part,i)=>{
   batch.setMatrixAt(i,part.matrixWorld)
   part.removeFromParent()
  })
  batch.computeBoundingSphere()
  scene.add(batch)
 }
}
