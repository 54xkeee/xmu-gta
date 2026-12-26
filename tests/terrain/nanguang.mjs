import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const server=await createServer({
 configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true},
 plugins:[{name:'residence-test',load(id){
  if(id.endsWith('/src/scene/engine.ts'))return `
   import {MathUtils,Scene,Texture} from 'three'
   export const {clamp,lerp}=MathUtils,ramp=x=>clamp(x,0,1)
   export const world=new Scene(),cam={},renderer={compileAsync:async()=>{}},loader={},normalSurfaces={},prepare=x=>x
   export const glow=()=>{},sheet=()=>new Texture(),texture=()=>new Texture(),wetness={},darkness={}
  `
 }}]
})
try{
 const load=name=>server.ssrLoadModule('/src/scene/'+name+'.ts')
 const {world,loader}=await load('engine')
 const {level,obstacle,walls}=await load('site')
 const {streamCampus}=await load('campus')
 const {nanguangActive}=await load('nanguangSite')
 const {xiangan,land,roadGrade}=await load('xiangan')
 // Check the whole width. A pad may leave the centreline intact and
 // still tilt the outer traffic lane sharply beside the bend.
 let roadSamples=0
 for(const {points,width} of xiangan.roads.filter(r=>r.name==='南光路')){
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
 const {nanguangWalls}=await load('nanguangSite')
 const pads=xiangan.pads.filter(p=>p.id.startsWith('Nanguang_'))
 for(const [l,r,a,b] of nanguangWalls)for(const x of [l,r])for(const z of [a,b]){
  const y=land.height(x,z)
  assert.ok(pads.some(p=>Math.abs(y-p.height)<.002),'foundation mismatch at '+x+','+z)
 }
 const source=await readFile('public/NanguangLife.glb')
 const parser=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 let promise,unbatched=0
 loader.loadAsync=url=>{
  assert.equal(url,'/NanguangLife.glb')
  promise=parser.parseAsync(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),'')
  promise.then(({scene})=>{
   unbatched=0
   scene.traverse(node=>{if(node.isMesh)unbatched++})
  })
  return promise
 }
 const update=streamCampus()
 const entrances=[[312,-26.5],[347,-26.5],[382,-29.4],[311,-91],
                  [346,-91],[382,-96.8],[310,-155.6],[345,-155.6]]
 assert.ok(obstacle(316,-91,.43,0,'restore'),'save inside an unloaded wall')
 assert.equal(obstacle(316,-91,.43),'')
 let maxError=0,samples=0
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1)
 for(let cycle=0;cycle<2;cycle++){
  update(383,-91)
  assert.ok(obstacle(316,-91,.43),'entrance reserved before GLB decode')
  await promise
  await new Promise(resolve=>setImmediate(resolve))
  world.updateMatrixWorld(true)
  const plot=world.getObjectByName('nanguang-life')
  assert.ok(plot)
  assert.equal(nanguangActive.value,1)
  let draws=0,instances=0,triangles=0,disposals=0
  plot.traverse(node=>{
   if(!node.isMesh)return
   draws++
   triangles+=(node.geometry.index?.count??node.geometry.attributes.position.count)/3*(node.count??1)
   if(node.isInstancedMesh){
    instances++
    node.addEventListener('dispose',()=>disposals++)
   }
  })
  assert.ok(instances>10&&draws<150&&draws<unbatched*.25)
  for(const [door,mid] of entrances){
   for(const offset of [.65,1.32,1.71,1.91,2.11,2.31])for(const lateral of [-1.7,0,1.7]){
    const x=door-offset,z=mid+lateral
    assert.equal(obstacle(x,z,.43),'')
    ray.ray.origin.set(x,land.height(x,z)+.77,z)
    const hit=ray.intersectObject(plot,true)[0]
    assert.ok(hit,'missing tread '+x+','+z)
    const error=Math.abs(level(x,z)-hit.point.y)
    assert.ok(error<.002,'tread mismatch '+x+','+z+' error '+error)
    maxError=Math.max(error,maxError)
    samples++
   }
   assert.ok(obstacle(door,mid,.43))
   for(const side of [-1,1])assert.ok(obstacle(door-1.4,mid+2.38*side,.43))
  }
  // Full length of the shop arcade, through both gaps in the cycle racks.
  for(let w=258;w<=300.75;w+=.25)assert.equal(obstacle(292,-w,.43),'')
  const overhead=new Raycaster(new Vector3(),new Vector3(0,1,0),0,6)
  for(let w=258;w<=300.75;w+=.25){
   const ground=level(292,-w)
   overhead.ray.origin.set(292,ground,-w)
   const hit=overhead.intersectObject(plot,true)[0]
   assert.ok(hit&&hit.distance>3.9&&hit.distance<4.1,'arcade clearance at '+w)
  }
  for(let x=350;x<=378;x+=.25)assert.equal(obstacle(x,-295,.43),'')
  for(const [x,z] of [[290,-279.6],[319,-234.5],[354,-286],[323,-231]])
   assert.ok(obstacle(x,z,.43))
  for(const {points,name} of xiangan.roads.filter(r=>r.name==='南光路')){
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i]
    const n=Math.ceil(Math.hypot(x-u,z-v))
    for(let j=0;j<=n;j++)assert.equal(obstacle(x+(u-x)*j/n,z+(v-z)*j/n,.94),'',name)
   }
  }
  update(725,-91)
  assert.equal(nanguangActive.value,0)
  assert.equal(walls.length,0)
  assert.equal(disposals,instances)
  assert.equal(world.children.length,0)
  assert.equal(level(310,-26.5),land.height(310,-26.5))
  console.log({roadSamples,unbatched,draws,instances,triangles,samples,maxError})
 }
}finally{await server.close()}
