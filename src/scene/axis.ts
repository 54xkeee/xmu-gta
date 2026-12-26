import * as T from 'three'
import {texture,glow} from './engine'
import {addWalkSurface,bounds,obstacle} from './site'
import type {District,Footprint} from './stream'
import {axisMounted} from './axisSite'
import plan from './centralAxis.json'

const walls:[...Footprint,number][]=[]
const porches:{x:number,w:number,h:number}[]=[]
const grade=plan.grade as Record<string,number>
for(const [index,block] of plan.blocks.entries()){
 const [id,...coords]=block
 const [l,r,a,b,n]=coords as number[]
 walls.push([l-.57,r+.57,-b-.61,-a+.61,n*4.08])
 if(![6,7,10,13,16].includes(index))continue
 const w=(a+b)/2
 porches.push({x:l,w,h:grade[id]})
 for(const s of [-1,1])walls.push([l-2.33,l-1.51,-w+s*3.14-.39,-w+s*3.14+.39,4.46])
}
for(const s of [-1,1]){
 const w=848+s*18.8
 const side=-848+s*22.72
 walls.push([-265.44,-260,side-.48,side+.48,4.32])
 for(const t of [-1,1]){
  const z=-w+t*3.43
  walls.push([-275.14,-265.35,z-.08,z+.08,5.3])
 }
 for(const u of [2.76,8.3,11.61]){
  const z=-848+s*u
  walls.push([-264.79,-263.09,z-.84,z+.84,12.5])
 }
 for(const u of [6.55,14.6,21.8]){
  const z=-812.3+s*u
  walls.push([-491.12,-487.88,z-1.62,z+1.62,10])
 }
 const z=-812.3+s*18.23
 walls.push([-490.02,-488.98,z-2.72,z+2.72,2.72])
}
// The only unobstructed approach to the raised terrace is via the stairs.
walls.push([-265.36,-265.21,-863.43,-832.57,4.32])
walls.push([-376.82,-370.38,-835.32,-828.88,5.5])
for(const [x,w] of plan.Shore){
 walls.push([x-.26,x+.26,-w-.26,-w+.26,5.3])
 for(const s of [-1,1])
  walls.push([x-.46,x+.46,-w+s*4-2.79,-w+s*4+2.79,1.22])
}

function surface(x:number,z:number){
 const w=Math.abs(z+848)
 if(x>=-265.35&&x<=-260&&w<=23.2)return grade.Library+4.32
 if(x>=-275.1&&x< -265.35&&Math.abs(w-18.8)<=3.4)
  return grade.Library+.144*Math.min(30,1+Math.floor((x+275.1)/.325))
 for(const door of porches){
  const d=door.x-x
  if(d>=0&&d<=2.91&&Math.abs(z+door.w)<=2.775)
   return door.h+.14*(d>2.508?1:d>2.106?2:3)
 }
}

function inWall(x:number,z:number,r:number){
 return walls.some(([l,h,a,b])=>{
  const dx=Math.max(l-x,0,x-h),dz=Math.max(a-z,0,z-b)
  return dx*dx+dz*dz<r*r
 })
}

function reserve(){
 const remove=walls.map(([l,r,a,b,h])=>bounds(l,r,a,b,h,'中轴建筑',{recoverOnLoad:true}))
 return ()=>remove.forEach(fn=>fn())
}

export const axisDistrict:District={
 id:'central-axis',url:'/CentralAxis.glb',
 bounds:[...Object.values(plan.plots).map(p=>p.bounds as Footprint),[-147,34,-952,-592]],
 loadRadius:191,unloadRadius:250,reserve,
 canRetry:(x,z)=>!inWall(x,z,.96),
 collisions(){
  const remove=reserve(),detach=addWalkSurface(surface)
  axisMounted.value++
  return ()=>{axisMounted.value--;detach();remove()}
 }
}

// Old saves can place either wheel or a pedestrian inside a building even
// before the first request. Resolve against the same plan, preserving yaw.
export function restoreAxis(p:{x:number,z:number,bx:number,bz:number,ba:number,ride:boolean}){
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
  for(let d=.25;d<=38;d+=.25)for(let i=0;i<16;i++){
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
 const labels=['厦门大学德旺图书馆','翔安校区管委会','学 武 楼','坤 銮 楼','文 宣 楼','健康医疗大数据研究院','厦 门 大 学']
 atlas=texture(1024,1024,c=>{
  c.textAlign='center'
  c.textBaseline='middle'
  for(const [i,line] of labels.entries()){
   const y=(7-i)*128
   c.fillStyle=i===6?'#642416':'#584531'
   c.fillRect(0,y,1024,128)
   c.fillStyle='#fff1b4'
   c.font='bold 84px "PingFang SC","Noto Sans CJK SC",sans-serif'
   c.fillText(line,512,y+64,950)
  }
 })
 atlas.flipY=false
 return atlas
}

// Capture the matrices of the linked bays before removing their old parents.
export function prepareAxis(scene:T.Group){
 scene.updateMatrixWorld(true)
 const groups=new Map<T.BufferGeometry,T.Mesh[]>()
 scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const mat=o.material as T.MeshStandardMaterial
  if(mat.name==='AxisLettering'){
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
  batch.name='Axis_'+base.name
  batch.castShadow=base.castShadow
  batch.receiveShadow=base.receiveShadow
  meshes.forEach((node,i)=>{
   batch.setMatrixAt(i,node.matrixWorld)
   node.removeFromParent()
  })
  scene.add(batch)
 }
}
