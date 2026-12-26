// Siming local coordinates only. Probe the packed treads after instancing.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {Raycaster,Vector3,Box3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
try{
 const load=name=>server.ssrLoadModule('/src/scene/'+name+'.ts')
 const {loadTerrain,roads,walkLine,viaduct}=await load('simingTerrain')
 const {settleCoast,coastSurface,coastObstacle,coastWings}=await load('simingCoastSite')
 const {mountSimingCoast}=await load('simingCoast')
 const terrain=await loadTerrain()
 const route=roads.flatMap(r=>[...walkLine(r.points,2)].filter(p=>p.x<0&&p.x> -640&&p.z> -40&&p.z<1340)
                   .map(({x,z})=>[x,z,terrain.ground(x,z)]))
 settleCoast(terrain)
 for(const [x,z,y] of route)assert.equal(terrain.ground(x,z),y,'road changed '+[x,z])
 const data=await readFile('public/sm/ShangxianBaicheng.glb')
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
 globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){}}),createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
 const weather=mountSimingCoast(scene,[null,null,null])
 scene.updateMatrixWorld(true)
 let batches=0,stamp=0
 for(const m of [0,1,2]){
  weather(m)
  scene.traverse(o=>{
   if(o.isInstancedMesh&&m===0)batches++
   if(o.material?.name==='CampusLamp'){
    assert.equal(o.material.emissiveIntensity,m===2?2.35:0)
    stamp++
   }
  })
 }
 assert.ok(batches>=8&&stamp>=3)
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.61)
 const meshes=[]
 scene.traverse(o=>{
  if(o.isMesh)meshes.push([o,new Box3().setFromObject(o)])
 })
 let error=0,count=0
 function probe(x,z){
  const y=coastSurface(x,z)
  assert.ok(Number.isFinite(y),'no surface '+[x,z])
  assert.equal(coastObstacle(x,z,.39,y),'','blocked '+[x,z])
  ray.ray.origin.set(x,y+.34,z)
  const nearby=meshes.filter(([,b])=>ray.ray.intersectsBox(b)).map(([o])=>o)
  const hit=ray.intersectObjects(nearby,false)[0]
  assert.ok(hit,'no tread '+[x,z])
  const diff=Math.abs(hit.point.y-y)
  assert.ok(diff<.004,'height error '+diff+' at '+[x,z]+' '+hit.object.name)
  count++
  error=Math.max(error,diff)
 }
 const plan=JSON.parse(await readFile('src/scene/simingCoast.json'))
 for(const {label,x,z,s,c,D} of coastWings){
  assert.equal(coastObstacle(x,z,.43),label)
  const offsets=label==='Jiannan'?[2,5,6.6,7,7.4,7.8]:[1.5,2.25,2.65]
  for(const u of [-1,0,1])for(const d of offsets){
   const X=x+c*u+s*(D/2+d),Z=z-s*u+c*(D/2+d)
   assert.ok(terrain.ground(X,Z)<coastSurface(X,Z),'buried '+[label,d,u,terrain.ground(X,Z),coastSurface(X,Z)])
   probe(X,Z)
  }
 }
 const f=plan.field,c=Math.cos(f.a),s=Math.sin(f.a)
 function seats(u,v){
  const x=f.x+c*u-s*v,z=f.z-s*u-c*v
  assert.ok(terrain.ground(x,z)<coastSurface(x,z),'buried seat '+[u,v,terrain.ground(x,z),coastSurface(x,z)])
  probe(x,z)
 }
 for(let i=0;i<f.rows;i++){
  const r=f.inner+(i+.5)*f.run
  for(const u of [-46,-23,1,24,46])for(const d of [-.2,.2])seats(u,r+d)
  for(const side of [-1,1]){
   seats(14.6*side,r)
   for(const t of [.42,.85,1.31])seats(side*(47+Math.sin(t)*r),Math.cos(t)*r)
  }
 }
 // The upper carriageway overhangs the north approach. Project each
 // section onto each overlapping span and check the actual beam soffit.
 let headroom=Infinity
 const [gx,gz,ga]=plan.gate
 for(const {road,width} of viaduct(terrain))for(let i=1;i<road.length;i++){
  const a=road[i-1],b=road[i]
  const dx=b.x-a.x,dz=b.z-a.z
  function deck(x,z,r){
   const t=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
   if(Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<r+width/2)return a.y+t*(b.y-a.y)-1.36
   return Infinity
  }
  for(const [x,z,y] of plan.ramp)headroom=Math.min(headroom,deck(x,z,2.2)-y)
  for(const u of [-11,0,11])assert.equal(deck(gx+u*Math.cos(ga),gz-u*Math.sin(ga),3.2),Infinity)
 }
 assert.ok(Number.isFinite(headroom)&&headroom>2.5,'bridge clearance '+headroom)
 for(let i=1;i<plan.ramp.length;i++){
  const [x,z]=plan.ramp[i-1],[X,Z]=plan.ramp[i]
  probe((x+X)*.5,(z+Z)*.5)
  // A tight turn can twist one edge across the previous cross-section.
  // Check both lanes and the two actual handrails at the southern bend.
  if(i>=73&&i<=89){
   const len=Math.hypot(X-x,Z-z)
   for(const side of [-1,1]){
    const dx=side*(Z-z)/len,dz=-side*(X-x)/len
    probe((x+X)*.5+dx,(z+Z)*.5+dz)
    assert.equal(coastObstacle((x+X)*.5+1.91*dx,(z+Z)*.5+1.91*dz,.39,plan.ramp[i][2]),'天桥栏杆')
   }
  }
  if(i===1||i===plan.ramp.length-1){
   const [north,east,h]=i===1?plan.ramp[0]:plan.ramp.at(-1)
   assert.ok(Math.abs(terrain.ground(north,east)-h)<.0001)
  }
 }
 assert.equal(coastObstacle(...plan.gate.slice(0,2)),'')
 const [x,z,h]=plan.ramp[24]
 assert.equal(coastObstacle(x,z,.43,h),'')
 assert.equal(coastObstacle(x,z,.43,terrain.ground(x,z)),'天桥墩')
 for(const [x,z] of plan.shore)assert.equal(coastObstacle(x,z),'海滩棕榈')
 console.log({roads:route.length,count,error,batches,headroom})
}finally{await server.close()}
