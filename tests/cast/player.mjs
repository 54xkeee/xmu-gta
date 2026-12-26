// Run from the project root with node tests/cast/player.mjs.
// Exercise the shipped GLB and real rig without a DOM or WebGL context.
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const server=await createServer({
 configFile:false,envDir:false,envPrefix:[],optimizeDeps:{noDiscovery:true},
 server:{middlewareMode:true,hmr:false,watch:null},
 plugins:[{
  name:'headless-cast',
  load(id){
   if(id.endsWith('/src/scene/engine.ts'))
    return "import * as T from 'three'; export const cam=new T.PerspectiveCamera(),loader={}"
  }
 }]
})
try{
 const {cam,loader}=await server.ssrLoadModule('/src/scene/engine.ts')
 const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const requests=[]
 loader.loadAsync=async url=>{
  requests.push(url)
  const data=await readFile('public'+url)
  return gltf.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
 }
 const {loadPlayer}=await server.ssrLoadModule('/src/scene/player.ts')
 const player=await loadPlayer()
 assert.deepEqual(requests,['/Cast.glb'])
 const parent=new T.Group()
 parent.add(player.root)
 parent.position.set(12,.14,-100)
 cam.position.copy(parent.position).add(new T.Vector3(0,1.68,-5))
 const point=new T.Vector3()
 for(let i=0;i<48;i++){
  const crank=i*Math.PI/24
  player.pose(i/24,1/24,4,false,false,crank)
  parent.updateMatrixWorld(true)
  const rig=player.root.children[0]
  for(const s of [-1,1]){
   const foot=rig.getObjectByName('CampusB_Foot'+(s>0?'L':'R'))
   parent.worldToLocal(foot.getWorldPosition(point))
   point.y-=.089*rig.scale.y
   point.z+=.08
   const pedal=new T.Vector3(s*.167,.34+s*.16*Math.cos(crank)+.0175,s*.16*Math.sin(crank))
   assert.ok(pedal.distanceTo(point)<.005,'pedal contact '+i+' '+s+' '+pedal.distanceTo(point))
  }
  parent.worldToLocal(player.grip.getWorldPosition(point))
  assert.ok(point.distanceTo(new T.Vector3(.26,1.09,.28))<.005,'handlebar contact '+point.toArray())
 }
 player.pose(2,1/24,0,true,true)
 parent.updateMatrixWorld(true)
 parent.worldToLocal(player.grip.getWorldPosition(point))
 assert.ok(point.distanceTo(new T.Vector3(.414,.917,-.227))<.006,'dismount grip')
 const meshes=[]
 player.root.traverse(o=>{if(o.isSkinnedMesh&&o.visible)meshes.push(o)})
 assert.equal(meshes.length,1)
 assert.ok(meshes[0].name.endsWith('_Near'),'use world-space LOD on a translated player')
 const mesh=meshes[0],skin=mesh.geometry.getAttribute('skinIndex')
 const soles=[]
 for(let i=0;i<skin.count;i++){
  if(mesh.skeleton.bones[skin.getX(i)].name.includes('_Foot'))soles.push(i)
 }
 for(let i=0;i<48;i++){
  player.pose(2+i/24,1/24,i<12?0:1.72,i<12,true)
  parent.updateMatrixWorld(true)
  let bottom=Infinity
  for(const k of soles){
   mesh.getVertexPosition(k,point).applyMatrix4(mesh.matrixWorld)
   bottom=Math.min(bottom,point.y)
  }
  assert.ok(Math.abs(bottom-parent.position.y)<.012,'ground contact after dismount '+i+' '+bottom)
 }
}finally{await server.close()}
