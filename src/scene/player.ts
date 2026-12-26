/// <reference types="vite/client" />
import * as T from 'three'
import {loader} from './engine'
import {human,loadCast} from './cast'

type Player = {
 root:T.Group
 grip?:T.Object3D
 pose:(t:number,dt:number,speed:number,wave:boolean,pulling:boolean,crank?:number)=>void
}

export async function loadPlayer():Promise<Player>{
 // The public cast also supplies the suitcase, even with a developer's custom rig.
 await loadCast()
 if(import.meta.env.DEV){
  const url=import.meta.env.VITE_LOCAL_AVATAR
  if(url&&/^\/(?:local\/)?[\w.-]+\.glb$/i.test(url)){
   try{return await localPlayer(url)}
   catch{console.warn('本地角色加载失败或骨架不兼容，使用校园新生。')}
  }
 }
 const student=human(1,'student')
 return {
  root:student.root,grip:student.grip,
  pose(t,_,speed,wave,pulling,crank){student.pose(t,speed,wave,pulling,crank)}
 }
}

// Compatibility adapter for the original clip-based developer rig. Keep all its
// clip and joint assumptions out of the procedural public character.
async function localPlayer(url:string):Promise<Player>{
 const {scene,animations}=await loader.loadAsync(url)
 const root=new T.Group(),mixer=new T.AnimationMixer(scene)
 const clips=Object.fromEntries(animations.map(a=>[a.name,mixer.clipAction(a)]))
 const feet=['Joint_51','Joint_57'].map(n=>scene.getObjectByName(n)!)
 const arms=['Joint_36','Joint_44'].map(n=>scene.getObjectByName(n)!)
 const bounds=new T.Box3().setFromObject(scene,true)
 const ratio=1.78/bounds.getSize(new T.Vector3()).y
 if(!clips.Idle||!clips.Walk||![...feet,...arms].every(Boolean)||!Number.isFinite(ratio))
  throw Error('Incompatible avatar')
 root.add(scene)
 scene.traverse(o=>{o.castShadow=true})
 scene.scale.multiplyScalar(ratio)
 const ground=-bounds.min.y*ratio
 let motion=clips.Idle.play()
 return {root,pose(_,dt,speed,_wave,pulling,crank){
  const ride=crank!==undefined
  root.position.y=ride?.57:0
  root.rotation.x=ride?.17:0
  scene.position.y=ground
  const active=!ride&&speed>.08?clips.Walk:clips.Idle
  if(motion!==active){
   motion.fadeOut(.19)
   motion=active.reset().fadeIn(.19).play()
  }
  mixer.update(dt*(speed>3&&!ride?1.63:1))
  if(ride){
   for(let i=0;i<2;i++){
    const side=i*2-1
    feet[i].position.set(.235*side,(.34+side*.16*Math.cos(crank)-.57)/ratio,(side*.16*Math.sin(crank)+.11)/ratio)
    arms[i].position.set(side*.53,.15,.32)
    arms[i].rotation.x=-1
   }
  }else if(pulling){
   arms[1].position.set(.84,.33,-.04)
   arms[1].rotation.x=.47
  }
 }}
}
