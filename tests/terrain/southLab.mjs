// Probe the packed laboratory stairs, bypass lanes, stops and linked palms.
// Run with node tests/terrain/southLab.mjs.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const plan=JSON.parse(await readFile('src/scene/southLab.json','utf-8'))
const server=await createServer({
 configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true},
 plugins:[{name:'south-test',load(id){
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
 // Isolate the tested pack even if other optional districts are installed.
 for(const d of districts.slice())if(d.id!=="south-lab")
  districts.splice(districts.indexOf(d),1)
 const parser=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const pending=[]
 loader.loadAsync=url=>{
  const promise=readFile('public'+url).then(data=>
   parser.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),''))
  pending.push(promise)
  return promise
 }
 const update=streamCampus()
 const down=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1)
 const {restoreSouthLab}=await load('southLab')
 const {buildingPads}=await load('xiangan')
 for(const id of ['Labs','TK3','Gate']){
  const base=buildingPads.find(p=>p.id==='SouthLab_'+id)
  assert.ok(Math.abs(base.height-plan.grade[id])<.0001,id+' stale model level')
 }
 const samples=[]
 function sample(x,z){samples.push([x,z,level(x,z)])}
 for(const [,l,r,a,b,,side] of plan.wings){
  if(!side)continue
  const x=side>0?r:l
  for(const d of [1.17,1.6,2.1,2.5])for(const t of [-2,-1,0,1,2])
   sample(x+side*d,-(a+b)/2+t)
 }
 for(const [x,w,angle] of plan.stops)for(const u of [-2.5,0,2.5]){
  sample(x+.78*Math.cos(angle)-u*Math.sin(angle),-w-.78*Math.sin(angle)-u*Math.cos(angle))
 }
 const [gate,west]=plan.gate
 sample(gate+3.38,-west)
 let restored=0,disposed=0,maxError=0
 for(let cycle=0;cycle<2;cycle++){
  update(-325,-81)
  assert.equal(pending.length,1)
  assert.equal(obstacle(-290,-90,.43),'南一门片区','reserve while decoding')
  await Promise.all(pending.splice(0))
  await new Promise(resolve=>setImmediate(resolve))
  world.updateMatrixWorld(true)
  const district=world.getObjectByName('south-lab')
  assert.ok(district)
  let batches=0
  district.traverse(o=>{
   if(o.isInstancedMesh){
    batches++
    o.addEventListener('dispose',()=>disposed++)
   }
  })
  assert.ok(batches>=8,'missing instanced bays or palms')
  for(const [x,z,ground] of samples){
   assert.equal(obstacle(x,z,.43),'','blocked step '+[x,z])
   down.ray.origin.set(x,ground+.67,z)
   const hit=down.intersectObject(district,true)[0]
   assert.ok(hit&&hit.point.y>ground+.018,'missing tread '+[x,z])
   const error=Math.abs(level(x,z)-hit.point.y)
   assert.ok(error<.003,'foot error '+error+' at '+[x,z])
   maxError=Math.max(maxError,error)
  }
  for(const [x,w,h] of plan.avenue){
   assert.equal(obstacle(x,-w,.43),'南一门片区')
   assert.ok(Math.abs(level(x,-w)-h)<.46,'exposed root '+[x,w])
  }
  for(const side of [-1,1]){
   assert.equal(obstacle(gate-side*2.15,-west+side*3,.43),'南一门片区')
   for(let u=-12;u<=12;u+=.2)
    assert.equal(obstacle(gate+u,-west+side*4.94,.43),'','cycle bypass closed')
  }
  for(const w of walls)for(const ride of [true,false]){
   const x=(w.l+w.r)/2,z=(w.a+w.b)/2
   const p={x,z,bx:x,bz:z,ba:restored*Math.PI/17,ride}
   restoreSouthLab(p)
   restored++
   assert.equal(obstacle(p.x,p.z,ride?.39:.43),'')
   if(ride)assert.deepEqual([p.x,p.z],[p.bx,p.bz])
   for(const t of [-.55,0,.55])
    assert.equal(obstacle(p.bx+Math.sin(p.ba)*t,p.bz-Math.cos(p.ba)*t,.39),'')
  }
  update(-850,-820)
  assert.equal(disposed,batches*(cycle+1))
  assert.equal(walls.length,0)
  assert.equal(world.children.length,0)
  for(const [x,z,ground] of samples)assert.equal(level(x,z),ground)
 }
 console.log({southLab:samples.length,maxError,restored,disposed})
}finally{await server.close()}
