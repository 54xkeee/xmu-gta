// Exercise both shipped scene graphs, mesh ownership and the real collision grid
// without a GPU. Run from the project root with node tests/arch/stream.mjs.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import * as T from 'three'

const server=await createServer({
 configFile:false,envDir:false,server:{middlewareMode:true,hmr:false,watch:null},
 plugins:[{
  name:'headless-campus',
  load(id){
   if(id.endsWith('/src/scene/engine.ts'))return `
    import * as T from 'three'
    export const world=new T.Scene(),loader={},normalSurfaces={},lights=[]
    export const {clamp,lerp}=T.MathUtils,ramp=x=>clamp(x,0,1)
    export const prepare=()=>{},darkness={value:0},wetness={value:0}
    export const glow=m=>lights.push({m})
    export const shared=new T.Texture(),sheet=()=>shared,texture=()=>shared
   `
  }
 }]
})

try{
 const {world,loader,lights,shared}=await server.ssrLoadModule('/src/scene/engine.ts')
 const {bounds,obstacle,walls,plan}=await server.ssrLoadModule('/src/scene/site.ts')
 const {campus,updateCampus,campusBlocks}=await server.ssrLoadModule('/src/scene/campus.ts')
 const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const requests=[]
 loader.loadAsync=async url=>{
  requests.push(url)
  const data=await readFile('public'+url)
  const asset=await gltf.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  const [x0,x1,z0,z1]=campusBlocks.find(block=>block.url===url).bounds
  const box=new T.Box3().setFromObject(asset.scene,true)
  assert.ok(box.min.x>=x0&&box.max.x<=x1&&box.min.z>=z0&&box.max.z<=z1,url+' footprint')
  return asset
 }
 const near=()=>campus(plan.spawn.x,plan.spawn.z)
 const east=()=>obstacle(-33,-60,.2)
 const west=()=>obstacle(-34,-193,.2)
 const remove=bounds(-32,-31,-63,-62,2,'邻墙')
 const neighbor=()=>obstacle(-31.5,-62.5,.2)
 let sharedDisposals=0
 shared.addEventListener('dispose',()=>sharedDisposals++)
 await Promise.all([near(),near()])
 assert.deepEqual(requests,['/Campus.glb','/CampusWest.glb'])
 assert.equal(world.children.length,2)
 assert.equal(world.getObjectByName('Jingxian_E05').position.y,0)
 assert.equal(east(),'建筑')
 assert.equal(west(),'建筑')
 assert.equal(neighbor(),'邻墙')
 const counts=[walls.length,lights.length]
 assert.ok(lights.length>0)
 const owned=new Set()
 world.traverse(node=>{
  if(node.isMesh){owned.add(node.geometry);owned.add(node.material)}
 })
 const pending=new Set(owned)
 for(const item of owned)item.addEventListener('dispose',()=>assert.ok(pending.delete(item),'double disposal'))

 // West remains close while the eastern block is already outside the unload band.
 updateCampus(0,-550)
 assert.equal(world.children.length,1)
 assert.equal(east(),'')
 assert.equal(west(),'建筑')
 assert.equal(neighbor(),'邻墙')
 updateCampus(0,-900)
 assert.equal(world.children.length,0)
 assert.equal(west(),'')
 assert.equal(walls.length,1)
 assert.equal(neighbor(),'邻墙')
 assert.equal(lights.length,0)
 assert.equal(pending.size,0)
 assert.equal(sharedDisposals,0)
 await near()
 assert.equal(requests.length,4)
 assert.equal(east(),'建筑')
 assert.equal(west(),'建筑')
 assert.deepEqual([walls.length,lights.length],counts)
 updateCampus(0,-900)
 remove()
 assert.equal(walls.length,0)

 // A fresh instance reproduces the no-argument architecture viewer entry.
 const viewer=await server.ssrLoadModule('/src/scene/campus.ts?viewer')
 const {elevation}=await server.ssrLoadModule('/src/scene/terrain.ts')
 await viewer.campus()
 assert.equal(world.children.length,2)
 assert.equal(world.getObjectByName('Jingxian_E05').position.y,elevation(-43,-82))
 viewer.updateCampus(0,-900)
 assert.equal(walls.length,0)
 assert.equal(sharedDisposals,0)
 console.log('Campus streaming, collision teardown, GLB disposal and survey preview passed')
}finally{await server.close()}
