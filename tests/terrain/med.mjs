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
 plugins:[{name:'med-test',load(id){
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
 const {default:plan}=await server.ssrLoadModule('/src/scene/med.json')
 const {streamCampus,districts}=await load('campus')
 const {summit,trail}=await load('medRidge')
 const grade=id=>xiangan.pads.find(p=>p.id===id).height
 const local=(x,y,a,u,v)=>[x+Math.cos(a)*u-Math.sin(a)*v,-y-Math.sin(a)*u-Math.cos(a)*v]
 const crest=grade('OBS')
 let climb=0,previous,steepest=0
 for(let j=0;j<=710;j++){
  const [x,z]=trail(j/710)
  assert.equal(obstacle(x,z,.43,0,'restore'),'','trail '+x+','+z)
  const h=land.height(x,z)
  if(previous){
   const [u,v,y]=previous,d=Math.hypot(x-u,z-v)
   climb+=d
   steepest=Math.max(steepest,Math.abs(h-y)/d)
  }
  previous=[x,z,h]
 }
 assert.ok(steepest<.21&&climb>300)
 assert.ok(Math.abs(land.height(...summit)-crest)<.0001)
 let minRoad=Infinity
 for(const [id,x,y,w,d,a,h] of [...plan.walls,...plan.steps]){
  if(id==='SW'||(id==='OBS'&&h===1.01))continue
  for(const u of [-w/2,0,w/2])for(const v of [-d/2,0,d/2]){
   const [X,Z]=local(x,y,a,u,v)
   minRoad=Math.min(minRoad,land.roadDistance(X,Z))
   assert.ok(Math.abs(land.height(X,Z)-grade(id))<.001,'off terrace '+id+' '+X+','+Z)
  }
 }
 assert.ok(minRoad>5)
 const parser=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const pending=[]
 loader.loadAsync=url=>{
  assert.equal(url,'/XA_MedBio.glb')
  const promise=readFile('public/XA_MedBio.glb').then(data=>
   parser.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),''))
  pending.push(promise)
  return promise
 }
 // The cold-load fixture supplies only this asset. A neighbouring district
 // may legitimately request the same position on an integrated campus.
 const target=districts.find(d=>d.url==='/XA_MedBio.glb')
 assert.ok(target)
 const registry=districts.splice(0,districts.length,target)
 const update=streamCampus()
 districts.splice(0,1,...registry)
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,3)
 let samples=0,maxError=0,draws=0,instances=0,triangles=0,unbatched=0,maxTrailError=0
 for(let i=0;i<2;i++){
  assert.equal(obstacle(...summit,.43),'')
  assert.equal(obstacle(...summit,.43,0,'restore'),'医药学部')
  assert.equal(restoreBikeHeading(...summit,.21),undefined)
  // Old saves can be inside the rear half-cylinder behind the window band.
  assert.equal(obstacle(-51.8,-1260.28,.43,0,'restore'),'医药学部')
  update(-66,-1265)
  assert.equal(obstacle(...summit,.43),'医药学部')
  await Promise.all(pending.splice(0))
  await new Promise(resolve=>setImmediate(resolve))
  world.updateMatrixWorld(true)
  const plot=world.getObjectByName('xa-med-bio')
  assert.ok(plot)
  assert.ok(!plot.children.some(o=>o.name.includes('_Bay')&&!o.isMesh&&!o.children.length))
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
  assert.ok(draws<unbatched/3&&instances>14)
  for(const [id,x,y,w,d,a,h] of plan.steps){
   if(d>.39)continue
   for(const u of [-1.1,0,1.1])for(const v of [-.119,0,.119]){
    const [X,Z]=local(x,y,a,u,v)
    assert.equal(obstacle(X,Z,.43),'')
    const expect=grade(id)+h
    ray.ray.origin.set(X,expect+.43,Z)
    const [hit]=ray.intersectObject(plot)
    assert.ok(hit,id+' missing step '+h)
    const error=Math.abs(level(X,Z)-hit.point.y)
    maxError=Math.max(maxError,error)
    assert.ok(error<.0025,id+' step '+h+' error '+error)
    assert.ok(Math.abs(level(X,Z)-expect)<.00001)
    samples++
   }
  }
  for(const [id,x,y,a] of plan.entries){
   for(let i=0;i<=34;i++)assert.equal(obstacle(...local(x,y,a,0,-1-i*.21),.43),'',id)
   assert.equal(obstacle(...local(x,y,a,0,1),.43),'医药学部')
  }
  for(let j=0;j<=142;j++){
   const [x,z]=trail(j/142,1.87)
   assert.equal(obstacle(x,z,.43),'医药学部')
   const h=land.height(x,z)
   const top=j%13===6?3.11:.991
   ray.ray.origin.set(x,h+top+.38,z)
   const [hit]=ray.intersectObject(plot)
   assert.ok(hit)
   maxTrailError=Math.max(maxTrailError,Math.abs(hit.point.y-h-top))
  }
  assert.ok(maxTrailError<.015,'trail error '+maxTrailError)
  for(const road of xiangan.roads.filter(r=>['南3门接线','群贤西路','博学路','凌云路'].includes(r.name))){
   for(let j=1;j<road.points.length;j++){
    const [x,z]=road.points[j-1],[u,v]=road.points[j]
    const d=Math.hypot(u-x,v-z),n=Math.ceil(d)
    for(let k=0;k<=n;k++)for(const t of [-.5,0,.5]){
     const a=x+(u-x)*k/n+t*road.width*(v-z)/d,b=z+(v-z)*k/n-t*road.width*(u-x)/d
     if(b> -1100||a>84)continue
     assert.equal(obstacle(a,b,.43),'',road.name+' occupied')
     assert.ok(Math.abs(land.height(a,b)-roadGrade(a,b))<.001,'grade '+a+','+b)
    }
   }
  }
  update(800,-800)
  assert.equal(disposed,instances)
  assert.equal(world.getObjectByName('xa-med-bio'),undefined)
 }
 console.log({samples,maxError,maxTrailError,minRoad,crest,climb,steepest,draws,instances,unbatched,triangles})
}finally{await server.close()}
