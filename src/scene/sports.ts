import * as T from 'three'
import { bounds } from './site'
import { courts, sportsBlockedOnLoad, sportsMounted, sportsWalls, stadium } from './sportsSite'
import type { District } from './stream'
import { darkness } from './engine'
import plan from './sports.json'

// The paired heads shine onto the two court rows on either side. Use
// the actual mast axes; one shared material may also appear on the track.
function floodlight(m:T.MeshStandardMaterial){
 const dx=plan.lightColumns.map(x=>'abs(courtXZ.x-' + x.toFixed(4) + ')').reduce((a,b)=>'min('+a+','+b+')')
 const dy=plan.lightRows.map(z=>'abs(courtXZ.y+' + z.toFixed(4) + ')').reduce((a,b)=>'min('+a+','+b+')')
 m.customProgramCacheKey=()=>'sports-court-lights'
 m.onBeforeCompile=s=>{
  s.uniforms.courtNight=darkness
  s.vertexShader='varying vec2 courtXZ;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   courtXZ=(modelMatrix*vec4(transformed,1.)).xz;
  `)
  s.fragmentShader='varying vec2 courtXZ; uniform float courtNight;\n'+s.fragmentShader
   .replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if(courtNight>0. && courtXZ.y < -215.) {
     vec2 delta=vec2(${dx},${dy})/vec2(25.,31.);
     float beam=1.-smoothstep(0.,1.1,dot(delta,delta));
     totalEmissiveRadiance+=diffuseColor.rgb*vec3(.93,.94,1.)*(.085+.29*beam);
    }
   `)
 }
}

function reserve(){
 const remove=sportsWalls.map(([l,r,a,b,height])=>bounds(l,r,a,b,height,'一期运动场'))
 return ()=>remove.forEach(fn=>fn())
}

export const sportsDistrict:District = {
 id:'sports-phase1',url:'/SportsPhase1.glb',
 bounds:[[35,241,-174,-33],[25,121,-306,-215],[154,226,-306,-215]],
 loadRadius:112,unloadRadius:150,
 reserve,
 canRetry:(x,z)=>!sportsBlockedOnLoad(x,z,.55+.39),
 collisions(){
  const remove=reserve()
  sportsMounted.value++
  return ()=>{
   sportsMounted.value--
   remove()
  }
 }
}

// Blender linked meshes can be split into several primitives by glTF.
// Gather each geometry/material pair once after composing its world matrix.
export function prepareSports(scene:T.Group){
 const batches=new Map<T.BufferGeometry,Map<T.Material,T.Mesh[]>>()
 for(const child of scene.children){
  const id=child.name.split('_')[0]
  if(!['STAND','OVAL','COURT','TENNIS'].includes(id))
   throw Error('Unexpected sports parcel: '+child.name)
  child.position.y+=id==='STAND'||id==='OVAL'?stadium:courts
 }
 scene.updateMatrixWorld(true)
 const lit=new Set<T.Material>()
 scene.traverse(o=>{
  if(!(o instanceof T.Mesh)||Array.isArray(o.material))return
  if(o.material instanceof T.MeshStandardMaterial&&!lit.has(o.material)&&
      (o.material.name.startsWith('Field')||o.material.name==='CourtSage')){
   floodlight(o.material)
   lit.add(o.material)
  }
  if(o.material.name==='FieldWire'||o.material.name==='FieldChalk')o.castShadow=false
  let group=batches.get(o.geometry)
  if(!group)batches.set(o.geometry,group=new Map())
  let list=group.get(o.material)
  if(!list)group.set(o.material,list=[])
  list.push(o)
 })
 for(const group of batches.values())for(const parts of group.values()){
  if(parts.length<2)continue
  const sample=parts[0]
  const instances=new T.InstancedMesh(sample.geometry,sample.material,parts.length)
  instances.name='STAND_Batch_'+sample.name
  instances.receiveShadow=sample.receiveShadow
  instances.castShadow=sample.castShadow
  parts.forEach((o,i)=>{
   instances.setMatrixAt(i,o.matrixWorld)
   o.removeFromParent()
  })
  instances.computeBoundingSphere()
  scene.add(instances)
 }
}
