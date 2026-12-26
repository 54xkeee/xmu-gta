import * as T from 'three'
import {addWalkSurface} from './site'
import {buildingPads} from './xiangan'
import {oriented,within,oceanBlocked,reserveOcean,showOceanRails} from './oceanSite'
import type {District} from './stream'
import plan from './ocean.json'

const pads=buildingPads.filter(p=>['NCD','XP','JQ','ZLQ'].includes(p.id))
const decks=plan.decks.map(v=>{
 const q=oriented(v)
 const pad=pads.find(({bounds:[l,r,a,b]})=>q.x>=l&&q.x<=r&&-q.y>=a&&-q.y<=b)
 if(!pad)throw Error('Ocean entrance outside its pad at '+q.x+','+q.y)
 q.h+=pad.height
 return q
})
export const oceanDistrict:District={
 id:'xa-ocean-eco',url:'/XA_OceanEco.glb',
 bounds:[...pads.map(({bounds:[l,r,a,b]}):[number,number,number,number]=>[l,r,a,b]),
  [-358,-162,-522,-487]],
 loadRadius:134,unloadRadius:174,reserve:reserveOcean,
 canRetry:(x,z)=>!oceanBlocked(x,z,.94,0,true),
 collisions(){
  const release=reserveOcean(),restore=showOceanRails()
  const detach=addWalkSurface((x,z)=>{
   if(x> -134||x< -353||z> -110||z< -432)return
   for(let i=decks.length-1;i>=0;i--)if(within(decks[i],x,z,0))return decks[i].h
  })
  return ()=>{detach();restore();release()}
 }
}

// The two stone bridges and promenade already contain absolute elevations.
// Each of the four faculties instead sits on its own level terrace.
export function prepareOcean(scene:T.Group){
 for(const child of scene.children){
  const prefix=child.name.split('_')[0]
  if(prefix==='DY')continue
  const pad=pads.find(p=>p.id===prefix)
  if(!pad)throw Error('Unknown faculty wing '+child.name)
  child.position.y+=pad.height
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
  batch.name='Ocean_Storeys_'+first.name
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
