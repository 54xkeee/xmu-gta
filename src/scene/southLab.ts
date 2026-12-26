import * as T from 'three'
import {texture,glow} from './engine'
import {addWalkSurface,bounds,obstacle} from './site'
import type {District,Footprint} from './stream'
import plan from './southLab.json'

const walls:[...Footprint,number][]=[]
const steps:{x:number,w:number,side:number,h:number}[]=[]
const [gate,west]=plan.gate
for(const wing of plan.wings){
 const [id,...values]=wing
 const [l,r,a,b,n,side]=values as number[]
 walls.push([l-.51,r+.51,-b-.37,-a+.37,23])
 if(!side)continue
 const x=side>0?r:l,w=(a+b)/2
 steps.push({x,w,side,h:id==='TK3'?plan.grade.TK3:plan.grade.Labs})
 for(const s of [-1,1]){
  const c=x+side*1.36,q=-w+s*3.06
  walls.push([c-1.44,c+1.44,q-.22,q+.22,1.46])
 }
 if(id==='TK3')continue
 const size=(b-a)/n
 for(let i=1;i<n-1;i++)if(Math.abs(i-Math.floor(n/2))>1){
  const u=x+side*2.22,z=-a-(i+.5)*size
  walls.push([u-.64,u+.64,z-size*.47,z+size*.47,.67])
 }
}
// Vehicle inspection occupies the centre. Leave the two outer cycle bypasses open.
walls.push([gate-2.85,gate+2.85,-west-1.12,-west+1.12,3.2])
for(const s of [-1,1]){
 const x=gate-s*2.15,z=-west+s*2.72
 walls.push([x-.083,x+.083,z-1.68,z+1.68,1.11])
 walls.push([gate-.39,gate+.39,-west+s*9.2-2.04,-west+s*9.2+2.04,2.12])
 for(const t of [-1,1]){
  const u=gate+t*4.5,v=-west+s*5.55
  walls.push([u-.11,u+.11,v-.11,v+.11,.89])
 }
}
plan.avenue.forEach(([x,w,,dx,dz],i)=>{
 walls.push([x-.2,x+.2,-w-.2,-w+.2,6])
 if(i%4<2){
  const u=x+dz*2,v=-w-dx*2
  walls.push([u-.17,u+.17,v-.17,v+.17,6.5])
 }
})
for(const [x,w,angle] of plan.stops){
 const s=Math.sin(angle),c=Math.cos(angle)
 for(let i=-7;i<=7;i++){
  const u=x-.63*c-i*.53*s,v=-w+.63*s-i*.53*c
  walls.push([u-.27,u+.27,v-.31,v+.31,2.86])
  if(Math.abs(i)>=3){
   const a=u+.46*c,b=v-.46*s
   walls.push([a-.27,a+.27,b-.31,b+.31,.57])
  }
 }
}

function inWall(x:number,z:number,r:number){
 return walls.some(([l,h,a,b])=>{
  const dx=Math.max(l-x,0,x-h),dz=Math.max(a-z,0,z-b)
  return dx*dx+dz*dz<r*r
 })
}

function reserve(){
 const remove=walls.map(([l,r,a,b,h])=>bounds(l,r,a,b,h,'南一门片区',{recoverOnLoad:true}))
 return ()=>remove.forEach(fn=>fn())
}

function surface(x:number,z:number){
 for(const step of steps){
  const d=(x-step.x)*step.side
  if(d>=0&&d<=2.7&&Math.abs(z+step.w)<=2.85)
   return step.h+.14*(d>2.3?1:d>1.9?2:3)
 }
 const offset=Math.max(Math.abs(x-gate)-2.54,0)
 if(offset*offset+(z+west)**2<=1.24**2)return plan.grade.Gate+.16
 for(const [i,[u,w,angle]] of plan.stops.entries()){
  if(Math.abs(x-u)>4||Math.abs(z+w)>5)continue
  const s=Math.sin(angle),c=Math.cos(angle)
  if(Math.abs((x-u)*s+(z+w)*c)<=4.1&&Math.abs((x-u)*c-(z+w)*s)<=1.18)
   return plan.grade.Stop[i]+.087
 }
}

export const southLabDistrict:District={
 id:'south-lab',url:'/SouthLab.glb',
 bounds:[...Object.values(plan.plots).map(p=>p.bounds as Footprint),[-352,-120,-343,-291]],
 loadRadius:126,unloadRadius:167,reserve,
 canRetry:(x,z)=>!inWall(x,z,.96),
 collisions(){
  const remove=reserve(),detach=addWalkSurface(surface)
  return ()=>{detach();remove()}
 }
}

// Old saves can place either wheel or a pedestrian inside a building even
// before the first request. Resolve against the same plan, preserving yaw.
export function restoreSouthLab(p:{x:number,z:number,bx:number,bz:number,ba:number,ride:boolean}){
 function shift(x:number,z:number,bike:boolean){
  const r=bike?.39:.43
  const samples=bike?[0,-.55,.55]:[0]
  function blocked(x:number,z:number,all:boolean){
   return samples.some(t=>{
    const u=x+Math.sin(p.ba)*t,v=z-Math.cos(p.ba)*t
    return inWall(u,v,r)||(all&&obstacle(u,v,r))
   })
  }
  if(!blocked(x,z,false))return
  for(let d=.25;d<=24;d+=.25)for(let i=0;i<16;i++){
   const u=x+d*Math.cos(i*Math.PI/8),v=z+d*Math.sin(i*Math.PI/8)
   if(!blocked(u,v,true))return {x:u,z:v}
  }
 }
 const bike=shift(p.bx,p.bz,true)
 if(bike){p.bx=bike.x;p.bz=bike.z}
 const person=p.ride?bike:shift(p.x,p.z,false)
 if(person){p.x=person.x;p.z=person.z}
}

let atlas:T.Texture
function boards(){
 if(atlas)return atlas
 const labels=['南一门','嘉庚创新实验室  1 号楼','嘉庚创新实验室  2 号楼','嘉庚创新实验室',
               '南一门站  SOUTH GATE 1','南存钿楼站  NANCUNDIAN']
 atlas=texture(1024,1024,c=>{
  c.textAlign='center'
  c.textBaseline='middle'
  for(let i=0;i<8;i++){
   const y=128*(7-i)
   c.fillStyle=i>=6?'#f4ebd9':i>=4||!i?'#12504b':'#643624'
   c.fillRect(0,y,1024,128)
   c.fillStyle='#ffe6bf'
   c.font='bold 76px "PingFang SC","Noto Sans CJK SC",sans-serif'
   if(i<=5)c.fillText(labels[i],512,y+64,953)
   else{
    c.fillStyle='#106656'
    c.fillRect(190,y+24,16,80)
    for(let j=0;j<4;j++){
     c.fillRect(154,y+20+26*j,84,9)
     c.fillRect(315,y+20+26*j,j===i-5?563:401,8)
    }
   }
  }
 })
 atlas.flipY=false
 return atlas
}

// Capture the matrices of the linked bays before removing their old parents.
export function prepareSouthLab(scene:T.Group){
 scene.updateMatrixWorld(true)
 const groups=new Map<T.BufferGeometry,T.Mesh[]>()
 scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const mat=o.material as T.MeshStandardMaterial
  if(mat.name==='SouthWayfinding'){
   if(!mat.emissiveMap){
    mat.map=mat.emissiveMap=boards()
    glow(mat,0xffdc9c,1.12)
   }
   o.castShadow=false
  }
  const batch=groups.get(o.geometry)
  if(batch)batch.push(o)
  else groups.set(o.geometry,[o])
 })
 for(const [geometry,meshes] of groups){
  if(meshes.length<2)continue
  const base=meshes[0]
  const batch=new T.InstancedMesh(geometry,base.material,meshes.length)
  batch.name='SouthLab_'+base.name
  batch.castShadow=base.castShadow
  batch.receiveShadow=base.receiveShadow
  meshes.forEach((node,i)=>{
   batch.setMatrixAt(i,node.matrixWorld)
   node.removeFromParent()
  })
  scene.add(batch)
 }
}
