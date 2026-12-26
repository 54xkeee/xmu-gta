import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const server=await createServer({
 configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true},
 plugins:[{name:'northeast-test',load(id){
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
 const {streamCampus,districts}=await load('campus')
 const {northeastDistrict}=await load('northeast')
 // Isolate the asset's lifecycle even when adjoining plots also stream.
 districts.splice(0,districts.length,northeastDistrict)
 const {xiangan,land,roadGrade}=await load('xiangan')
 // Check the whole width. A pad may leave the centreline intact and
 // still tilt the outer traffic lane sharply beside the bend.
 let roadSamples=0
 for(const {points,width} of xiangan.roads.filter(r=>r.name==='南强北路')){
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
 const {northeastWalls}=await load('northeastSite')
 const pads=xiangan.pads.filter(p=>p.id.startsWith('NE_'))
 for(const [l,r,a,b] of northeastWalls)for(const x of [l,r])for(const z of [a,b]){
  const y=land.height(x,z)
  assert.ok(pads.some(p=>Math.abs(y-p.height)<.002),'foundation mismatch at '+x+','+z)
 }
 const source=await readFile('public/XA_DormsNE.glb')
 const parser=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 let promise,unbatched=0
 loader.loadAsync=url=>{
  assert.equal(url,'/XA_DormsNE.glb')
  promise=parser.parseAsync(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),'')
  promise.then(({scene})=>{
   unbatched=0
   scene.traverse(node=>{if(node.isMesh)unbatched++})
  })
  return promise
 }
 const update=streamCampus()
 const sites=pads.filter(p=>/^NE_[NF]\d+$/.test(p.id))
 assert.equal(sites.length,20)
 const stair=[494,-408.1]
 assert.ok(obstacle(...stair,.43,0,'restore'))
 assert.equal(obstacle(...stair,.43),'')
 const ray=new Raycaster(new Vector3(),new Vector3(0,1,0),0,5)
 for(let cycle=0;cycle<2;cycle++){
  update(487,-408.1)
  assert.ok(obstacle(...stair,.43),'reserved before decode')
  await promise
  await new Promise(resolve=>setImmediate(resolve))
  world.updateMatrixWorld(true)
  const plot=world.getObjectByName('xa-dorms-ne')
  assert.ok(plot)
  const trim=plot.getObjectByName('Apartment trim')
  const labels=plot.getObjectByName('Apartment numbers')
  assert.equal(labels.geometry.attributes.position.count,41*6)
  const address=new Raycaster(new Vector3(486,level(494,-408.1)+1.82,-405.58),new Vector3(1,0,0),0,3)
  const hits=address.intersectObject(plot,true)
  assert.ok(hits.length>1)
  assert.equal(hits[0].object,labels)
  assert.ok(Math.abs(hits[1].distance-hits[0].distance-.052)<.003,'number plate must fit stair wall')
  let draws=0,instances=0,disposals=0,full=0
  plot.traverse(node=>{
   if(!node.isMesh)return
   draws++
   full+=(node.geometry.index?.count??node.geometry.attributes.position.count)/3*(node.count??1)
   if(node.isInstancedMesh){
    instances++
    node.addEventListener('dispose',()=>disposals++)
   }
  })
  assert.ok(instances>25&&draws<98&&draws<unbatched*.1)
  const faces=()=>trim.children.reduce((n,m)=>n+m.count*m.geometry.index.count/3,0)
  const allTrim=faces()
  trim.update({position:new Vector3(494,10,-397)})
  const near=faces()
  assert.ok(near>0&&near<allTrim*.5)
  trim.update({position:new Vector3(865,15,-397)})
  assert.equal(faces(),0)
  trim.update({position:new Vector3(494,10,-397)})
  assert.ok(faces()>0&&faces()<=near)
  for(const site of sites){
   const [l,r,a,b]=site.bounds
   const x=site.id==='NE_F4'?418.8:site.id==='NE_F9'?441:(l+r)/2
   const z=site.id==='NE_F4'?-464.85:(a+b)/2-(b-a===58?0:1.85)
   for(let i=-8;i<=8;i+=.5)assert.equal(obstacle(x+i,z,.43),'',site.id+' open bay')
   const ground=level(x,z)
   ray.ray.origin.set(x,ground+.001,z)
   const hit=ray.intersectObject(plot,true)[0]
   assert.ok(hit&&hit.distance>=3.1&&hit.distance<=3.32,site.id+' clearance '+hit?.distance)
  }
  for(const [x,z] of [stair,[488.09,-397],[420.09,-168.85],[462,-266.1],[418.8,-427.24]])
   assert.ok(obstacle(x,z,.43),x+','+z)
  update(890,-397)
  assert.equal(walls.length,0)
  assert.equal(disposals,instances)
  assert.equal(world.children.length,0)
  assert.equal(obstacle(...stair,.43),'')
  console.log({roadSamples,unbatched,draws,instances,full,far:full-allTrim,near:full-allTrim+near})
 }
}finally{await server.close()}
