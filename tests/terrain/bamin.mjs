import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const server=await createServer({
 configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true},
 plugins:[{name:'bamin-test',load(id){
  if(id.endsWith('/src/scene/engine.ts'))return `
   import {MathUtils,Scene,Texture} from 'three'
   export const {clamp,lerp}=MathUtils,ramp=x=>clamp(x,0,1)
   export const clockTime={value:0},world=new Scene(),cam={},renderer={compileAsync:async()=>{}},loader={},normalSurfaces={},prepare=x=>x
   export const glow=()=>{},sheet=()=>new Texture(),texture=()=>new Texture(),wetness={},darkness={}
  `
 }}]
})
try{
 const load=name=>server.ssrLoadModule('/src/scene/'+name+'.ts')
 const {world,loader,clockTime}=await load('engine')
 const {level,obstacle,walls}=await load('site')
 const {streamCampus,districts}=await load('campus')
 const {baminDistrict}=await load('bamin')
 // Isolate the asset's lifecycle even when adjoining plots also stream.
 districts.splice(0,districts.length,baminDistrict)
 const {xiangan,land,roadGrade}=await load('xiangan')
 // Check the whole width. A pad may leave the centreline intact and
 // still tilt the outer traffic lane sharply beside the bend.
 let roadSamples=0
 for(const {points,width} of xiangan.roads.filter(r=>r.name==='凌云路'||r.name==='八闽园支路')){
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i],d=Math.hypot(x-u,z-v)
   const n=Math.ceil(d*4)
   for(let j=0;j<=n;j++)for(let y=-width/2;y<=width/2;y+=.5){
    const a=x+j/n*(u-x)+y*(v-z)/d,b=z+j/n*(v-z)-y*(u-x)/d
    assert.ok(Math.abs(land.height(a,b)-roadGrade(a,b))<.001,'pad over road '+a+','+b)
    roadSamples++
   }
  }
 }
 assert.ok(roadSamples>25000)
 const {baminWalls,baminPaths,inBaminWall}=await load('baminSite')
 for(const path of baminPaths)for(let i=1;i<path.length;i++){
  const [x,w]=path[i-1],[u,v]=path[i],distance=Math.hypot(x-u,w-v)
  const n=Math.ceil(distance*4)
  let h=land.height(x,-w)
  for(let j=0;j<=n;j++){
   const a=x+(u-x)*j/n,b=-w-(v-w)*j/n
   assert.ok(!inBaminWall(a,b,.43)&&!land.blocked(a,b,.43),'blocked path '+a+','+b)
   const y=land.height(a,b)
   assert.ok(Math.abs(y-h)*n/distance<.21,'steep path '+a+','+b)
   h=y
  }
 }
 const pads=Object.fromEntries(xiangan.pads.map(p=>[p.id,p.height]))
 const pond=land.waters.find(w=>w.name==='天鹅池')
 assert.ok(Math.abs(pond.level+.24-pads.Lakeside)<1e-6)
 for(const [l,r,a,b] of baminWalls){
  assert.ok(land.roadDistance((l+r)*.5,(a+b)*.5)>0,'wall in road '+l+','+a)
 }
 const source=await readFile('public/XA_BaminHill.glb')
 const parser=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 let promise,unbatched=0
 loader.loadAsync=url=>{
  assert.equal(url,'/XA_BaminHill.glb')
  promise=parser.parseAsync(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),'')
  promise.then(({scene})=>{
   unbatched=0
   scene.traverse(node=>{if(node.isMesh)unbatched++})
  })
  return promise
 }
 const update=streamCampus()
 for(let cycle=0;cycle<2;cycle++){
  assert.equal(obstacle(754,-951,.43),'')
  assert.ok(obstacle(754,-951,.43,0,'restore'))
  update(703,-951)
  assert.ok(obstacle(754,-951,.43))
  await promise
  await new Promise(resolve=>setImmediate(resolve))
  world.updateMatrixWorld(true)
  const plot=world.getObjectByName('xa-bamin-hill')
  assert.ok(plot)
  const flock=plot.getObjectByName('Swan Pond')
  assert.equal(plot.children.filter(n=>n.name.startsWith('Swan')&&n!==flock).length,4)
  for(const tick of [0,1.6,3.2]){
   clockTime.value=tick
   flock.update()
   for(const node of plot.children.filter(n=>n.name.startsWith('Swan')&&n!==flock)){
    const {x,z}=node.position
    assert.ok(pond.distance(x,z,100)< -1.5)
    assert.ok(land.height(x,z)<pond.level-.36)
   }
  }
  let draws=0,instances=0,disposals=0,triangles=0
  plot.traverse(node=>{
   if(!node.isMesh)return
   draws++
   triangles+=(node.geometry.index?.count??node.geometry.attributes.position.count)/3*(node.count??1)
   if(node.isInstancedMesh){
    instances++
    node.addEventListener('dispose',()=>disposals++)
   }
  })
  assert.ok(instances>16&&draws<175&&draws<unbatched*.34)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.99)
  let maxError=0,samples=0
  function walk(x,z){
   assert.equal(obstacle(x,z,.43),'','path at '+x+','+z)
   const y=level(x,z)
   ray.ray.origin.set(x,y+.68,z)
   const hit=ray.intersectObject(plot,true)[0]
   assert.ok(hit,'missing walking surface at '+x+','+z)
   const error=Math.abs(hit.point.y-y)
   assert.ok(error<.003,'contact mismatch '+x+','+z+' '+error)
   maxError=Math.max(maxError,error)
   samples++
  }
  for(let w=945.25;w<979;w+=.5)walk(795,-w)
  for(let x=795;x<=807.75;x+=.5)walk(x,-978)
  for(let x=908.2;x<=914.84;x+=.2)walk(x,-786)
  assert.ok(obstacle(913.64,-792.5,.43))
  assert.ok(obstacle(840,-953,.43))
  assert.ok(obstacle(1057,-676,.43))
  for(let x=710;x<723;x+=.5)assert.equal(obstacle(x,-951,.43),'')
  update(90,-1710)
  assert.equal(walls.length,0)
  assert.equal(disposals,instances)
  assert.equal(world.children.length,0)
  assert.equal(level(795,-966),land.height(795,-966))
  console.log({roadSamples,unbatched,draws,instances,triangles,samples,maxError})
 }
}finally{await server.close()}
