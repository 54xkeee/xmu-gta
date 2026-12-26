import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

// Read the packed district instead of deriving expected tread heights from
// the collision table. No canvas, network requests or rendering are needed.
const server=await createServer({
 configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true},
 plugins:[{name:'ocean-test',load(id){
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
 const {level,obstacle,restoreBikeHeading}=await load('site')
 const {land,xiangan,roadGrade}=await load('xiangan')
 const {default:plan}=await server.ssrLoadModule('/src/scene/ocean.json')
 const {streamCampus}=await load('campus')
 const {registerOceanRails}=await load('oceanSite')
 const fallback={visible:true}
 registerOceanRails(fallback)
 const pads=xiangan.pads.filter(p=>['JQ','NCD','XP','ZLQ'].includes(p.id))
 assert.equal(pads.length,4)
 // Check the curved route against the active land survey, including every
 // railing foot. A stale profile catches both creek and road changes.
 const shore=land.waters.find(w=>w.name.includes('东园溪'))
 for(const [x,z] of plan.bank){
  assert.ok(shore.distance(x,z,2)>.72,'rail in water '+x+','+z)
  assert.ok(shore.distance(x,z,2)<1.33,'rail too far inland')
  assert.equal(obstacle(x,z,.43,0,'restore'),'东园溪学院区')
  assert.equal(obstacle(x,z+2.03,.43,0,'restore'),'')
 }
 const local=([x,y,w,d,a],u,v)=>[x+Math.cos(a)*u-Math.sin(a)*v,-y-Math.sin(a)*u-Math.cos(a)*v]
 let minRoad=Infinity
 for(const q of [...plan.walls,...plan.decks]){
  const [x,y,w,d]=q
  if(y>490)continue
  for(const u of [-w/2,0,w/2])for(const v of [-d/2,0,d/2]){
   const [X,Z]=local(q,u,v)
   minRoad=Math.min(minRoad,land.roadDistance(X,Z))
   assert.ok(pads.some(p=>Math.abs(land.height(X,Z)-p.height)<.001),'off pad at '+X+','+Z)
  }
 }
 assert.ok(minRoad>5)
 const parser=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const pending=[]
 loader.loadAsync=url=>{
  assert.equal(url,'/XA_OceanEco.glb')
  const promise=readFile('public/XA_OceanEco.glb').then(data=>
   parser.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),''))
  pending.push(promise)
  return promise
 }
 const update=streamCampus()
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1.8)
 let samples=0,maxError=0,draws=0,instances=0,triangles=0,unbatched=0,maxBridgeError=0
 for(let i=0;i<2;i++){
  assert.equal(obstacle(-282,-389.1,.43),'')
  assert.equal(obstacle(-282,-389.1,.43,0,'restore'),'东园溪学院区')
  assert.equal(restoreBikeHeading(-282,-389.1,.21),undefined)
  update(-226,-492)
  assert.ok(fallback.visible)
  assert.equal(obstacle(-282,-389.1,.43),'东园溪学院区')
  await Promise.all(pending.splice(0))
  await new Promise(resolve=>setImmediate(resolve))
  world.updateMatrixWorld(true)
  const plot=world.getObjectByName('xa-ocean-eco')
  assert.ok(plot)
  assert.equal(fallback.visible,false)
  let disposed=0
  draws=triangles=instances=unbatched=0
  plot.traverse(o=>{
   if(!o.isMesh)return
   draws++
   triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
   unbatched+=o.count??1
   if(o.isInstancedMesh){
    instances++
    o.addEventListener('dispose',()=>disposed++)
   }
  })
  assert.ok(draws<unbatched&&instances>24)
  for(const [id,x,y,a] of plan.gates){
   const datum=pads.find(p=>p.id===id).height
   const place=(u,v)=>local([x,y,0,0,a],u,v)
   for(const u of [-4,0,4])for(const offset of [-1,0,1])for(let j=0;j<4;j++){
    for(const t of [.17,.5,.83]){
     const [X,Z]=place(u+offset,-5.45+.385*(j+t))
     assert.equal(obstacle(X,Z,.43),'')
     ray.ray.origin.set(X,datum+1.35,Z)
     const [hit]=ray.intersectObject(plot)
     assert.ok(hit,id+' missing step '+j)
     const error=Math.abs(level(X,Z)-hit.point.y)
     maxError=Math.max(maxError,error)
     assert.ok(error<.002,id+' step '+j+' error '+error)
     assert.ok(Math.abs(level(X,Z)-datum-.145*(j+1))<.00001)
     samples++
    }
   }
   assert.equal(obstacle(...place(2,-3.47),.43),'东园溪学院区')
   assert.equal(obstacle(...place(0,-3.47),.43),'')
   assert.equal(obstacle(...place(0,1),.43),'东园溪学院区')
  }
  for(const b of land.bridges.filter(b=>b.z< -490&&b.z> -530)){
   const n=Math.round(b.length/1.79)
   for(let j=0;j<=n;j++){
    for(const sign of [-1,1]){
     const [x,y,z]=b.point(j*b.length/n,sign*b.half)
     assert.equal(obstacle(x,z,.43),'桥栏')
     ray.ray.origin.set(x,y+1.5,z)
     const [hit]=ray.intersectObject(plot)
     assert.ok(hit,b.name+' railing post missing')
     maxBridgeError=Math.max(maxBridgeError,Math.abs(hit.point.y-y-1.066))
    }
    const [u,,v]=b.point(j*b.length/n,0)
    assert.equal(obstacle(u,v,.94),'')
   }
  }
  assert.ok(maxBridgeError<.005,'bridge profile mismatch '+maxBridgeError)
  for(const [x,z] of plan.bank){
   assert.equal(obstacle(x,z,.43),'东园溪学院区')
   ray.ray.origin.set(x,land.height(x,z)+1.44,z)
   const [hit]=ray.intersectObject(plot)
   assert.ok(hit&&Math.abs(hit.point.y-land.height(x,z)-.9725)<.003)
  }
  update(800,-800)
  assert.equal(disposed,instances)
  assert.equal(fallback.visible,true)
  assert.equal(world.getObjectByName('xa-ocean-eco'),undefined)
 }
 console.log({samples,maxError,maxBridgeError,minRoad,draws,instances,unbatched,triangles})
}finally{await server.close()}
