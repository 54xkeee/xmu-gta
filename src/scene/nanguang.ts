import * as T from 'three'
import { texture, glow } from './engine'
import { bounds, addWalkSurface } from './site'
import type { District } from './stream'
import { buildingPads } from './xiangan'
import { nanguangActive, nanguangWalls, inResidenceWall } from './nanguangSite'
import plan from './nanguang.json'

const heights=new Map(buildingPads.map(p=>[p.id,p.height]))

function height(key:string){
 const y=heights.get('Nanguang_'+key)
 if(y===undefined)throw Error('Missing Nanguang pad '+key)
 return y
}

function reserve(){
 const remove=nanguangWalls.map(([l,h,a,b,y])=>bounds(l,h,a,b,y,'南光生活区'))
 return ()=>remove.forEach(fn=>fn())
}

const stairs=plan.stairs.map(([id,x,w])=>({x:Number(x),z:-Number(w),base:height(String(id))}))
export const nanguangDistrict:District={
 id:'nanguang-life',url:'/NanguangLife.glb',
 bounds:buildingPads.filter(p=>p.id.startsWith('Nanguang_')).map(p=>[...p.bounds]),
 loadRadius:142,unloadRadius:188,reserve,
 canRetry:(x,z)=>!inResidenceWall(x,z,.94),
 collisions(){
  const remove=reserve()
  const detach=addWalkSurface((x,z)=>{
   if(x<304||x>383||z< -184||z>0)return
   for(const step of stairs){
    const d=step.x-x
    if(d>=0&&d<=2.4&&Math.abs(step.z-z)<=2.45)
     return step.base+.14*(d>2?1:d>1.6?2:3)
   }
  })
  nanguangActive.value++
  return ()=>{nanguangActive.value--;detach();remove()}
 }
}

let atlas:T.Texture|undefined
function signs(){
 if(atlas)return atlas
 const boards=['生活超市','南光茶咖','自助图文','校园书店','邮政服务','自助银行']
 const colors=['#216853','#913120','#246186','#a24a1e','#18745c','#962334']
 atlas=texture(1024,1024,c=>{
  c.textAlign='center'
  c.textBaseline='middle'
  for(let i=0;i<16;i++){
   c.save()
   c.translate(i%2*512+256,Math.floor(i/2)*128+64)
   c.fillStyle=i<8?'#174564':colors[i-8]??'#923f2c'
   c.fillRect(-256,-64,512,128)
   c.strokeStyle='#ffd880'
   c.lineWidth=3
   c.strokeRect(-243,-54,486,108)
   c.font='bold 72px "PingFang SC","Noto Sans CJK SC",sans-serif'
   c.fillStyle='#fff2ca'
   if(i===15){
    for(const [j,letter] of Array.from('競豐餐廳').entries()){
     c.save()
     c.translate((1.5-j)*111,0)
     c.rotate(Math.PI/2)
     c.fillText(letter,0,0)
     c.restore()
    }
   }else c.fillText(i<8?'南光 '+(i+1)+' 号楼':boards[i-8]??'一期综合楼',0,0)
   c.restore()
  }
 })
 atlas.flipY=false
 return atlas
}

// Linked storeys, entrance walls and bicycle racks share geometry. The
// original meshes are removed only after world matrices have been captured.
export function prepareNanguang(scene:T.Group,glazing:(m:T.MeshStandardMaterial)=>void){
 for(const child of scene.children)child.position.y+=height(child.name.split('_')[0])
 scene.updateMatrixWorld(true)
 const seen=new Set<T.Material>()
 const batches=new Map<T.BufferGeometry,Map<T.Material,T.Mesh[]>>()
 scene.traverse(o=>{
  if(!(o instanceof T.Mesh)||Array.isArray(o.material))return
  const m=o.material as T.MeshStandardMaterial
  if(['CampusGlass','CampusLamp','NanguangSign'].includes(m.name))o.castShadow=false
  if(!seen.has(m)){
   if(m.name==='CampusGlass'){
    glazing(m)
    // Keep the shops and the ground-floor dining windows open after
    // sundown. Upper-floor rooms retain the default randomised blinds.
    const apply=m.onBeforeCompile.bind(m)
    m.customProgramCacheKey=()=>'nanguang-storefront'
    m.onBeforeCompile=(shader,renderer)=>{
     apply(shader,renderer)
     shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      if(nightRoom>0. && (
          (abs(surfaceAt.x-294.)<.05 && surfaceAt.y<7. && surfaceAt.z< -257.) ||
          (abs(surfaceAt.x-323.)<.05 && surfaceAt.y<9. && surfaceAt.z< -201.))){
       totalEmissiveRadiance+=vec3(1.,.61,.29)*(.19+.69*indirect);
      }
     `)
    }
   }
   if(m.name==='CampusLamp')glow(m,0xffcb85,2.6)
   if(m.name==='NanguangSign'){
    m.map=m.emissiveMap=signs()
    glow(m,0xffdfa1,1.62)
   }
   seen.add(m)
  }
  let group=batches.get(o.geometry)
  if(!group)batches.set(o.geometry,group=new Map())
  let meshes=group.get(m)
  if(!meshes)group.set(m,meshes=[])
  meshes.push(o)
 })
 for(const group of batches.values())for(const meshes of group.values()){
  if(meshes.length<2)continue
  const base=meshes[0]
  const batch=new T.InstancedMesh(base.geometry,base.material,meshes.length)
  batch.name='Nanguang_'+base.name
  batch.castShadow=base.castShadow
  batch.receiveShadow=base.receiveShadow
  meshes.forEach((node,i)=>{
   batch.setMatrixAt(i,node.matrixWorld)
   node.removeFromParent()
  })
  batch.computeBoundingSphere()
  scene.add(batch)
 }
}
