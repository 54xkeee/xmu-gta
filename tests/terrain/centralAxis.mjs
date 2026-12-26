// Probe the packed Dewang stairs, gate, promenade and streamed skyline.
// Run with node tests/terrain/centralAxis.mjs.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const plan=JSON.parse(await readFile('src/scene/centralAxis.json','utf-8'))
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
 for(const d of districts.slice())if(d.id!=="central-axis")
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
 const {restoreAxis}=await load('axis')
 const {buildingPads}=await load('xiangan')
 const {axisSkyline}=await load('axisSkyline')
 const sky=axisSkyline()
 const {land}=await load('xiangan')
 for(const [id,h] of Object.entries(plan.grade)){
  const p=buildingPads.find(p=>p.id==='Axis_'+id)
  assert.ok(Math.abs(p.height-h)<.00001,id+' stale grade')
 }
 const bridge=land.bridges.find(b=>b.name==='芙蓉湖步行')
 for(const [i,[x,l,r]] of plan.Bridge.entries()){
  const {left,right}=bridge.sections[i+1]
  assert.ok(Math.abs(x-left[0])<.0001&&Math.abs(l-left[1])<.0001&&Math.abs(r-right[1])<.0001)
 }
 const samples=[]
 function sample(x,z){samples.push([x,z,level(x,z)])}
 for(const s of [-1,1])for(let j=0;j<30;j++)for(const d of [.24,.72])for(const t of [-2,0,2]){
  sample(-275.1+.325*(j+d),-848+s*18.8+t)
 }
 for(const i of [6,7,10,13,16]){
  const [,l,,a,b]=plan.blocks[i]
  for(const d of [1.65,2.32,2.72])for(const t of [-1.7,0,1.7])sample(l-d,-(a+b)/2+t)
 }
 for(const t of [-18.8,0,18.8])sample(-262,-848+t)
 let restored=0,disposed=0,maxError=0
 for(let cycle=0;cycle<2;cycle++){
  sky.update()
  assert.ok(sky.children[0].visible)
  update(-266,-840)
  assert.equal(pending.length,1)
  assert.equal(obstacle(-243,-843,.43),'中轴建筑','reserve while decoding')
  await Promise.all(pending.splice(0))
  await new Promise(resolve=>setImmediate(resolve))
  world.updateMatrixWorld(true)
  const district=world.getObjectByName('central-axis')
  assert.ok(district)
  sky.update()
  assert.equal(sky.children[0].visible,false)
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
   const y=level(x,z)
   down.ray.origin.set(x,y+.54,z)
   const hit=down.intersectObject(district,true)[0]
   assert.ok(hit&&hit.point.y>ground+.018,'missing tread '+[x,z])
   const error=Math.abs(level(x,z)-hit.point.y)
   assert.ok(error<.003,'foot error '+error+' at '+[x,z])
   maxError=Math.max(maxError,error)
  }
  for(const [x,w,h] of plan.Shore){
   assert.equal(obstacle(x,-w,.43),'中轴建筑')
   assert.ok(Math.abs(level(x,-w)-h)<.52,'shore lamp '+[x,w])
  }
  for(const s of [-1,1])assert.equal(obstacle(-262,-848+s*22.72,.43),"中轴建筑","terrace side")
  for(let d=-9;d<=9;d+=.25)
   assert.equal(obstacle(-489.5+d,-812.3-.164*d,.43),'','gate crossing')
  for(const s of [-1,1]){
   for(let i=0;i<=30;i++){
    const d=i*.325
    const y=level(-275.1+d+.16,-848+18.8*s)
    assert.ok(Math.abs(y-plan.grade.Library-.144*Math.min(i+1,30))<1e-6)
   }
  }
  for(const w of walls)for(const ride of [true,false]){
   const x=(w.l+w.r)/2,z=(w.a+w.b)/2
   const p={x,z,bx:x,bz:z,ba:restored*Math.PI/17,ride}
   restoreAxis(p)
   restored++
   assert.equal(obstacle(p.x,p.z,ride?.39:.43),'')
   if(ride)assert.deepEqual([p.x,p.z],[p.bx,p.bz])
   for(const t of [-.55,0,.55])
    assert.equal(obstacle(p.bx+Math.sin(p.ba)*t,p.bz-Math.cos(p.ba)*t,.39),'')
  }
  update(660,-30)
  assert.equal(disposed,batches*(cycle+1))
  assert.equal(walls.length,0)
  assert.equal(world.children.length,0)
  for(const [x,z,ground] of samples)assert.equal(level(x,z),ground)
 }
 console.log({centralAxis:samples.length,maxError,restored,disposed})
}finally{await server.close()}
