import * as T from 'three'
import {clone as cloneSkinned} from 'three/examples/jsm/utils/SkeletonUtils.js'
import {cam,loader} from './engine'

export type Role='volunteer'|'student'|'guard'|'staff'
const roles:Record<Role,string[]>={
 volunteer:['WelcomeA','WelcomeB'], student:['CampusA','CampusB'], guard:['Watch'], staff:['Reception']
}
const TAU=Math.PI*2
const {sin,cos,sqrt,min,max}=Math
const clamp=(x:number,a=0,b=1)=>min(b,max(a,x))
const mix=(x:number,y:number,k:number)=>x+(y-x)*k
function ease(v:number){const t=clamp(v);return t*t*(3-2*t)}
const hash=(i:number)=>((Math.sin(i*112.207+31.953)*37651.627)%1+1)%1
const palette=(from:number,to:number)=>{
 const a=new T.Color(from),b=new T.Color(to)
 return b.setRGB(b.r/a.r,b.g/a.g,b.b/a.b)
}
const materials=new Map<string,T.MeshStandardMaterial>()

// Finish UV.x is a wardrobe slot. UV.y carries the perceptual roughness authored in Blender.
// Keeping a single skinned material per actor avoids independent draw calls for each accessory.
function wardrobe(tag:string,variation:number){
 const key=tag+(variation%12)
 const found=materials.get(key)
 if(found)return found
 const tint=new Array(8).fill(0).map(()=>new T.Color(1,1,1))
 const shade=(variation%7-3)*.028
 tint[1].setRGB(1+shade,1+1.3*shade,1+1.41*shade)
 tint[2].setScalar(.84+(variation%4)*.24)
 if(tag.startsWith('Campus')){
  const f=tag==='CampusA'
  tint[3]=palette(f?0xe4dbc8:0x364f59,(f?
   [0xe4dbc8,0x9fb6b3,0xbd907e,0xd2cddc,0xcabe91,0xbfc3c8]:
   [0x364f59,0x743638,0x4a556a,0x364635,0x683c2b,0x2c3036])[variation%6])
  tint[4]=palette(f?0x465564:0xa49676,(f?
   [0x465564,0x393b40,0x697888,0x273341]:
   [0xa49676,0x555b58,0x404552,0x78735d])[variation%4])
  tint[5]=palette(f?0x856749:0x263643,[0x574638,0x303646,0x4f5e50,0x662f26][variation%4])
 }else if(tag==='Spinner'){
  tint[7]=palette(0x305370,[0x305370,0x9a573e,0xbcb6a5,0x446e68,0x43424d,0xbb935d][variation%6])
 }
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.75})
 m.name=key
 m.onBeforeCompile=shader=>{
  shader.uniforms.castTint={value:tint}
  shader.vertexShader='uniform vec3 castTint[8];\nvarying vec4 vCast;\n'+
   shader.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    vColor.rgb *= castTint[clamp(int(uv.x*16.0+0.5),0,7)];
    vCast = vec4(position,1.-uv.y);
   `)
  shader.fragmentShader='varying vec4 vCast;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(vCast.w,.24,.94);
   // Object-space fabric flecks remain attached to the skinned surface in motion.
   vec2 q=vec2(vCast.x+vCast.z*.61,vCast.y)*267.;
   float weave=sin(q.x)*sin(q.y*.83)*.086+sin(q.x*.33+q.y*.43)*.025;
   diffuseColor.rgb*=1.+weave*smoothstep(.58,.79,vCast.w)*(1.-smoothstep(.7,4.,length(fwidth(q))));
  `)
 }
 m.customProgramCacheKey=()=> 'EastGateCast1'
 materials.set(key,m)
 return m
}

let troupe:T.Group
let ready:Promise<void>|undefined
export async function loadCast(){
 if(!ready)ready=loader.loadAsync('/Cast.glb').then(({scene})=>{
  for(const name of [...Object.values(roles).flat().map(tag=>tag+'_Rig'),'SpinnerBody','SpinnerHandle'])
   if(!scene.getObjectByName(name))throw new Error('Cast.glb missing '+name)
  troupe=scene
 }).catch(error=>{ready=undefined;throw error})
 return ready
}
function template(name:string){
 const source=troupe?.getObjectByName(name)
 if(!source)throw new Error('Call await loadCast() before casting '+name)
 return source
}

/** The rail is fully extended at 0, fully recessed at 1. Grip follows every position. */
export function bag(index=0){
 const root=new T.Group(),grip=new T.Object3D()
 const body=template('SpinnerBody').clone() as T.Mesh
 const handle=template('SpinnerHandle').clone() as T.Mesh
 const home=handle.position.y
 root.name='Spinner '+index
 for(const mesh of [body,handle]){
  mesh.castShadow=mesh.receiveShadow=true
  mesh.material=wardrobe('Spinner',Math.abs(index|0))
 }
 grip.name='RailGrip'
 root.add(body,handle,grip)
 function retract(amount=1){
  const d=.298*clamp(amount)
  handle.position.y=home-d
  grip.position.set(0,.956-d,.093)
 }
 retract(0)
 return {root,grip,retract}
}

const V=T.Vector3,Q=T.Quaternion
const euler=new T.Euler()
function rotation(out:T.Quaternion,x:number,y:number,z:number){
 return out.setFromEuler(euler.set(x,y,z,'YXZ'))
}
function local(out:T.Quaternion,parent:T.Quaternion,world:T.Quaternion){
 return out.copy(parent).invert().multiply(world)
}
type Joint=T.Bone
/** Analytic two-link IK in rig space. The outward pole resolves knees and elbows. */
function chain(a:Joint,b:Joint,c:Joint){
 const aim=new V(),pole=new V(),first=new V(),second=new V()
 const upper=b.position.clone().normalize(),lower=c.position.clone().normalize()
 const l1=b.position.length(),l2=c.position.length()
 const top=new Q(),bottom=new Q()
 function solve(parent:T.Quaternion,from:T.Vector3,to:T.Vector3,end:T.Quaternion,px:number,py:number,pz:number){
  aim.subVectors(to,from)
  const d=clamp(aim.length(),Math.abs(l1-l2)+.001,l1+l2-.0002)
  aim.normalize()
  pole.set(px,py,pz)
  pole.addScaledVector(aim,-pole.dot(aim)).normalize()
  const along=(d*d+l1*l1-l2*l2)/(2*d)
  first.copy(aim).multiplyScalar(along).addScaledVector(pole,sqrt(max(0,l1*l1-along*along)))
  second.copy(aim).multiplyScalar(d).sub(first)
  top.setFromUnitVectors(upper,first.normalize())
  bottom.setFromUnitVectors(lower,second.normalize())
  local(a.quaternion,parent,top)
  local(b.quaternion,top,bottom)
  local(c.quaternion,bottom,end)
 }
 return solve
}
function sideRig(b:Record<string,Joint>,s:number){
 const k=s===1?'L':'R'
 const thigh=b['Thigh'+k],shin=b['Shin'+k],foot=b['Foot'+k]
 const arm=b['Arm'+k],fore=b['Fore'+k],hand=b['Hand'+k]
 return {
  s,thigh,arm,hand,curl:b['Curl'+k],fold:b['Fold'+k],thumb:b['Thumb'+k],
  ankle:new V(),footRotation:new Q(),hip:new V(),shoulder:new V(),wrist:new V(),handRotation:new Q(),
  leg:chain(thigh,shin,foot),reach:chain(arm,fore,hand)
 }
}

/** Returns an unmounted +Z-facing rig, origin at ground level. Speed is in metres per second. */
export function human(index:number,role:Role='student'){
 const id=Math.abs(index|0),choices=roles[role],tag=choices[id%choices.length]
 const variation=Math.floor(id/choices.length)%12
 const root=new T.Group(),rig=cloneSkinned(template(tag+'_Rig')),b:Record<string,Joint>={}
 root.name=tag+' '+index
 const seed=hash(id+tag.charCodeAt(1)),offset=TAU*seed
 const female=tag==='Reception'||tag==='WelcomeA'||tag==='CampusA'
 const scale=(female?.948:1.016)+.043*(hash(id+47)-.5)
 const waist=scale*(1+.095*(hash(id+9)-.5))
 rig.scale.set(waist,scale,scale)
 root.add(rig)
 const wardrobeMaterial=wardrobe(tag,variation)
 const lod:T.SkinnedMesh[]=[]
 rig.traverse(o=>{
  if(o instanceof T.Bone)b[o.name.slice(tag.length+1)]=o
  if(o instanceof T.SkinnedMesh){
   o.material=wardrobeMaterial
   o.castShadow=o.receiveShadow=true
   o.boundingSphere=new T.Sphere(new V(0,.91,0),1.28)
   lod[o.name.endsWith('_Near')?0:o.name.endsWith('_Middle')?1:2]=o
  }
 })
 const sides=[sideRig(b,1),sideRig(b,-1)]
 const grip=new T.Object3D()
 grip.name='PalmGrip'
 grip.position.set(-.032,female?-.089:-.095,.002)
 sides[0].hand.add(grip)
 const pelvis=b.Pelvis,chest=b.Chest,head=b.Head
 const chestBasis=new Q(),chestPivot=new V(),headBasis=new Q(),lifted=new Q()
 const pullingQ=new Q().setFromAxisAngle(new V(1,0,0),.74).multiply(new Q().setFromAxisAngle(new V(0,1,0),Math.PI/2))
 const upright=new Q().setFromAxisAngle(new V(0,1,0),Math.PI/2).multiply(new Q().setFromAxisAngle(new V(0,0,1),Math.PI))
 const blinkHome=b.Lids.position.clone()
 const scratch=new V(),target=new V()
 let step=seed,previous=Number.NaN,didWave=0,didPull=0,level=-1
 // Match cycle() in people.ts in bike-local metres. Sharing its pitch in
 // game.ts means neither pedal nor grip depends on the slope of the road.
 function pedal(crank:number){
  pelvis.position.set(0,1.079/scale,-.18/scale)
  pelvis.quaternion.identity()
  rotation(chest.quaternion,.53,0,0)
  chestPivot.copy(chest.position).add(pelvis.position)
  rotation(head.quaternion,-.49,0,0)
  for(const side of sides){
   const {s,hip,ankle,footRotation,thigh,arm,shoulder,wrist,handRotation}=side
   hip.copy(thigh.position).add(pelvis.position)
   // Place the sole over the pedal top, 8 cm ahead of the ankle.
   ankle.set(s*.167/waist,(.34+s*.16*cos(crank)+.0175)/scale+.089,(s*.16*sin(crank)-.08)/scale)
   side.leg(pelvis.quaternion,hip,ankle,footRotation.identity(),s*.12,0,1)
   shoulder.copy(arm.position).applyQuaternion(chest.quaternion).add(chestPivot)
   rotation(handRotation,-.68,s*Math.PI/2,0)
   wrist.set(s*.26/waist,1.09/scale,.28/scale)
   scratch.copy(grip.position)
   scratch.x*=s
   wrist.sub(scratch.applyQuaternion(handRotation))
   side.reach(chest.quaternion,shoulder,wrist,handRotation,s*.64,-.14,-1)
   side.curl.rotation.z=-s*1.07
   side.fold.rotation.z=-s*1.05
   side.thumb.rotation.y=s*.445
  }
 }
 function pose(t:number,speed:number,wave:boolean,pulling:boolean,crank?:number){
  const first=!Number.isFinite(previous)||t<previous||t-previous>.45
  const dt=first?0:t-previous
  previous=t
  const distance=cam.position.distanceToSquared(root.getWorldPosition(scratch))
  const next=distance<42?0:distance<289?1:2
  if(next!==level){
   lod.forEach((mesh,i)=>{mesh.visible=i===next;mesh.castShadow=next<2||distance<900})
   level=next
  }
  if(crank!==undefined){
   previous=Number.NaN
   b.Lids.position.copy(blinkHome)
   pedal(crank)
   return
  }
  const v=clamp(Math.abs(speed)/scale,0,2.65)
  const travel=ease(v/.76)
  const hz=.72+.207*v
  step=((first?seed+t*hz:step+dt*hz*ease(v/.23))%1+1)%1
  didWave=mix(didWave,Number(wave),first?1:1-Math.exp(-7.2*dt))
  didPull=mix(didPull,Number(pulling),first?1:1-Math.exp(-10*dt))
  const greet=ease(didWave),pull=ease(didPull)
  const a=step*TAU,cycle=cos(a)*travel,sway=sin(a)*travel
  const slow=t*1.48+offset,idle=(1-travel)*sin(t*.86+offset)
  const inhale=sin(t*2.21+offset)
  pelvis.position.set(.023*sway+.015*idle,.929-.008*travel-.018*travel*cos(2*a)+.0017*inhale,0)
  rotation(pelvis.quaternion,.003,-cycle*.091,.019*sway+.018*idle)
  const support=.554
  const span=min(.647,v*support/hz)
  // Resolve both foot contacts before solving the pelvis. Limiting hip height avoids
  // skating at heel-strike without shortening either femur or shin.
  for(const side of sides){
   const {s,hip,ankle,footRotation,thigh}=side
   const p=(step+(s<0?.5:0))%1
   const q=clamp((p-support)/(1-support))
   const z=p<=support?span*(.5-p/support):
    span*(ease(q)-.5-(1-support)/support*q*(1-q)*(1-2*q))
   const pitch=travel*(p<=support?-.153*(1-ease(p/.124))+.30*ease((p-.4)/.154):
    .30-.453*q+.22*sin(TAU*q))
   const y=.089*cos(pitch)+(pitch>=0?.193:-.071)*sin(pitch)+(.081+.017*v)*sin(Math.PI*q)*travel
   hip.copy(thigh.position).applyQuaternion(pelvis.quaternion)
   ankle.set(thigh.position.x+s*(.016*(1-travel)-.022*travel)+.007*sway,y,z+.018*idle*s)
   rotation(footRotation,pitch,s*.087,-s*.02*sin(Math.PI*q))
   const x=ankle.x-hip.x-pelvis.position.x
   pelvis.position.y=min(pelvis.position.y,ankle.y+sqrt(max(.1,.8408**2-x*x-(ankle.z-hip.z)**2))-hip.y)
  }
  rotation(chestBasis,.005+.032*travel+.006*inhale,.109*cycle+.03*sin(slow)-.067*pull,-.021*sway-.02*idle+.015*greet)
  chestPivot.copy(chest.position).applyQuaternion(pelvis.quaternion).add(pelvis.position)
  local(chest.quaternion,pelvis.quaternion,chestBasis)
  rotation(headBasis,.026+.017*sin(slow*1.7)+.016*cos(a*2)*travel+.029*greet*sin(t*5),(.145*sin(slow*.54)+.058*cos(slow*1.38))*(1-.9*greet)+.045*cycle,.022*idle-.052*greet)
  local(head.quaternion,chestBasis,headBasis)
  const blink=clamp(1-Math.abs((t+seed*4.2)%(3.47+seed*1.6)-.12)/.103)
  b.Lids.position.copy(blinkHome).addScaledVector(scratch.set(0,-.0112,.0017),ease(blink))
  if(b.Tail)b.Tail.rotation.set(.054*inhale+.133*travel*sin(2*a-.4),.082*cycle,.054*sin(slow*.8)+.12*sway)
  for(const side of sides){
   const {s,hip,ankle,footRotation,leg,arm,shoulder,wrist,handRotation,reach}=side
   hip.add(pelvis.position)
   leg(pelvis.quaternion,hip,ankle,footRotation,s*.077,0,1)
   shoulder.copy(arm.position).applyQuaternion(chestBasis).add(chestPivot)
   const swing=-s*cycle,dx=.078+.004*inhale+.022*travel,dz=.043+.228*swing+.016*sin(slow)
   const length=.531-.019*max(0,swing)
   wrist.set(s*dx,-sqrt(max(.025,length*length-dx*dx-dz*dz)),dz).add(shoulder)
   rotation(handRotation,-.096-.38*swing,s*.145,-s*.075)
   const up=s<0?greet:0,hold=s>0?pull:0
   if(up>0){
    const rock=.35*sin(t*8.45+offset)
    wrist.lerp(target.set(-.431+.077*sin(t*8+offset),1.472+.021*cos(2*t*8+offset),.158),up)
    lifted.setFromAxisAngle(scratch.set(0,0,1),rock).multiply(upright)
    handRotation.slerp(lifted,up)
   }
   if(hold>0){
    target.set(.414/waist,.917/scale,-.227/scale)
    target.sub(scratch.copy(grip.position).applyQuaternion(pullingQ))
    wrist.lerp(target,hold)
    handRotation.slerp(pullingQ,hold)
   }
   reach(chestBasis,shoulder,wrist,handRotation,s*(.24+up*.82),-.14-up*.72,-1+up*.58)
   side.curl.rotation.z=-s*(.096-.412*up+.975*hold)
   side.fold.rotation.z=-s*(.067-.229*up+.984*hold)
   side.thumb.rotation.y=s*(.061+.384*hold-.21*up)
  }
 }
 pose(0,0,false,false)
 previous=Number.NaN
 return {root,grip,pose}
}
