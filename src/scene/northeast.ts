import * as T from 'three'
import { glow, texture } from './engine'
import { bounds } from './site'
import type { District } from './stream'
import { buildingPads } from './xiangan'
import { inNortheastWall, northeastWalls } from './northeastSite'

const pads=buildingPads.filter(p=>p.id.startsWith('NE_'))
const heights=new Map(pads.map(p=>[p.id.slice(3),p.height]))

function reserve(){
 const release=northeastWalls.map(([l,r,a,b,h])=>bounds(l,r,a,b,h,'东北宿舍区'))
 return ()=>release.forEach(detach=>detach())
}
export const northeastDistrict:District={
 id:'xa-dorms-ne',url:'/XA_DormsNE.glb',
 bounds:pads.map(p=>[...p.bounds]),
 loadRadius:150,unloadRadius:197,reserve,collisions:reserve,
 canRetry:(x,z)=>!inNortheastWall(x,z,.94)
}

// Coarse balconies, gallery decks and the entire roof line remain visible.
// Compact each detail batch only when a section crosses the hysteresis band.
// Keep a conservative fixed bounding sphere for all possible subsets.
class ApartmentTrim extends T.LOD{
 readonly batches:{mesh:T.InstancedMesh,matrices:T.Matrix4[],active:boolean[]}[]=[]
 override update(camera:T.Camera){
  const {x,y,z}=camera.position
  for(const {mesh,matrices,active} of this.batches){
   let changed=false
   for(let i=0;i<matrices.length;i++){
    const m=matrices[i].elements
    const d=(x-m[12])**2+(y-m[13])**2+(z-m[14])**2
    const visible=d<(active[i]?98**2:85**2)
    if(visible!==active[i]){changed=true;active[i]=visible}
   }
   if(changed){
    let count=0
    for(let i=0;i<matrices.length;i++)if(active[i])mesh.setMatrixAt(count++,matrices[i])
    mesh.count=count
    mesh.visible=count!==0
    mesh.instanceMatrix.needsUpdate=true
   }
  }
 }
}

let atlas:T.Texture|undefined
function numbers(){
 if(!atlas)atlas=texture(1024,1024,c=>{
  c.font='bold 42px "PingFang SC","Noto Sans CJK SC",sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  for(let i=0;i<20;i++){
   const x=(i%4)*256,y=Math.floor(i/4)*128
   c.fillStyle=i<13?'#153e58':'#85301e'
   c.fillRect(x,y,256,128)
   c.strokeStyle='#e3c58c'
   c.lineWidth=3
   c.strokeRect(x+9,y+9,238,110)
   c.fillStyle='#fff6d9'
   c.fillText((i<13?'南安 '+(i+1):'芙蓉 '+(i-9))+' 号',x+128,y+65)
  }
 })
 return atlas
}

// One atlas and one draw for all the addresses. Each plaque follows its
// stair core even on the rotated southeast return of Furong 4.
function plaques(cores:Map<T.Object3D,string>){
 const positions:number[]=[],uv:number[]=[]
 for(const [node,key] of cores){
  const i=Number(key.slice(1))+(key.startsWith('N')?-1:9)
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const p=new T.Vector3(2.52+(u-.5)*.77,1.82+(v-.5)*.385,6.812)
   // Meshopt moves the quantisation origin to the centre of the
   // vertices. Use the original metric basis of the symmetric stair.
   p.applyQuaternion(node.quaternion)
   p.x+=node.position.x
   p.y+=heights.get(key)!
   p.z+=node.position.z
   positions.push(p.x,p.y,p.z)
   uv.push((i%4+.006+.988*u)/4,1-(Math.floor(i/4)+.994-.988*v)/8)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({map:numbers(),emissiveMap:numbers()})
 glow(m,0xffdea2,1.25)
 const labels=new T.Mesh(g,m)
 labels.name='Apartment numbers'
 return labels
}

export function prepareNortheast(scene:T.Group,glazing:(m:T.MeshStandardMaterial)=>void){
 const seen=new Set<T.Material>()
 const cores=new Map<T.Object3D,string>()
 const batches=new Map<T.BufferGeometry,{nodes:T.Mesh[],detail:boolean}>()
 for(const root of scene.children){
  const key=root.name.split('_')[0],height=heights.get(key)
  if(height===undefined)throw Error('Unknown dormitory '+root.name)
  root.position.y+=height
  if(root.name.includes('_Mass0'))cores.set(root,key)
  const detail=root.name.includes('_Trim')
  root.traverse(o=>{
   if(!(o instanceof T.Mesh)||Array.isArray(o.material))return
   const m=o.material as T.MeshStandardMaterial
   if(!seen.has(m)){
    if(m.name==='CampusGlass')glazing(m)
    if(m.name==='CampusLamp')glow(m,0xffdb9a,2.9)
    seen.add(m)
   }
   o.castShadow=!detail&&m.name!=='CampusGlass'
   let batch=batches.get(o.geometry)
   if(!batch)batches.set(o.geometry,batch={nodes:[],detail})
   batch.nodes.push(o)
  })
 }
 scene.updateMatrixWorld(true)
 scene.add(plaques(cores))
 const trim=new ApartmentTrim()
 trim.name='Apartment trim'
 scene.add(trim)
 for(const [geometry,{nodes,detail}] of batches){
  if(nodes.length<2)continue
  const base=nodes[0]
  const mesh=new T.InstancedMesh(geometry,base.material,nodes.length)
  mesh.name=(detail?'Trim_':'Silhouette_')+base.name
  mesh.castShadow=base.castShadow
  mesh.receiveShadow=base.receiveShadow
  const matrices=nodes.map(node=>node.matrixWorld)
  nodes.forEach((node,i)=>{
   mesh.setMatrixAt(i,matrices[i])
   node.removeFromParent()
  })
  mesh.computeBoundingSphere()
  if(detail){
   trim.batches.push({mesh,matrices,active:nodes.map(()=>true)})
   trim.add(mesh)
  }else scene.add(mesh)
 }
}
