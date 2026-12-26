import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const server=await createServer({
 configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}
})
try{
 const load=name=>server.ssrLoadModule('/src/scene/'+name+'.ts')
 const {loadTerrain,clearsRoads,xs,zs}=await load('simingTerrain')
 const {settleHaiyun,haiyunObstacle,haiyunTreeExclusion,eastWalk,toTeaching}=await load('haiyunSite')
 const terrain=await loadTerrain(),original=terrain.heights.slice()
 const sites=settleHaiyun(terrain),{ground}=terrain
 let changed=0
 terrain.heights.forEach((h,i)=>{
  if(h===original[i])return
  changed++
  assert.ok(clearsRoads(xs[i%xs.length],zs[Math.floor(i/xs.length)],3))
 })
 assert.ok(changed>480)
 assert.equal(sites.filter(s=>s.bays).length,16)
 let maxError=0,points=0
 for(const b of sites){
  for(const dx of [-b.depth/2-2.16,-b.depth/2,b.depth/2]){
   for(let dz=-b.width/2;dz<=b.width/2;dz+=.5){
    maxError=Math.max(maxError,Math.abs(ground(b.x+dx,b.z+dz)-b.y))
    points++
   }
  }
  assert.equal(haiyunObstacle(b.x,b.z),b.name)
 }
 assert.ok(maxError<.001)
 assert.deepEqual(eastWalk[0],[-122,1966.9])
 assert.deepEqual(eastWalk.at(-1),toTeaching[0])
 let distance=0,gradient=0
 for(const path of [eastWalk,toTeaching])for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i]
  const d=Math.hypot(u-x,v-z),n=Math.ceil(d*4)
  distance+=d
  let y=ground(x,z)
  for(let j=1;j<=n;j++){
   const a=x+(u-x)*j/n,b=z+(v-z)*j/n,h=ground(a,b)
   assert.equal(haiyunObstacle(a,b,1.2),'')
   assert.ok(haiyunTreeExclusion(a,b,3))
   assert.ok(Number.isFinite(h))
   gradient=Math.max(gradient,Math.abs(h-y)*n/d)
   y=h
  }
 }
 assert.ok(gradient<.15,'steep approach')
 for(let t=0;t<=14;t+=.2){
  const h=ground(-122+t*.06895,1966.9+t*.99762)
  assert.ok(Math.abs(h-(19.739-.0064*t))<.032,'tunnel grade mismatch '+t)
 }
 console.log({changed,maxError,points,distance,gradient})
 const raw=await readFile('public/sm/Haiyun.glb')
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const {scene}=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')
 scene.updateMatrixWorld(true)
 const geometries=new Set(),materials=new Set()
 let linked=0
 scene.traverse(o=>{
  if(!o.isMesh)return
  if(geometries.has(o.geometry))linked++
  geometries.add(o.geometry)
  materials.add(o.material.name)
 })
 assert.ok(linked>200)
 for(const name of ['CampusGlass','CampusRed','CampusLamp','HaiyunLetter','HaiyunGreen'])assert.ok(materials.has(name),name)
 for(const b of sites){
  const entry=b.x-b.depth/2
  const ray=new Raycaster(new Vector3(entry-6,b.y+3.51,b.z),new Vector3(1,0,0),0,5.5)
  const hit=ray.intersectObject(scene,true)[0]
  assert.equal(hit?.object.material.name,'HaiyunLetter',b.name)
  assert.ok(Math.abs(hit.point.x-(entry-2.787))<.003)
 }
 const above=new Raycaster(new Vector3(),new Vector3(0,1,0),0,36)
 const common=sites.find(b=>b.name==='H10')
 for(let t=-9;t<=9;t+=.2){
  const x=common.x+t,z=common.z+10.44
  assert.equal(haiyunObstacle(x,z,1.2),'')
  above.ray.origin.set(x,ground(x,z)+.1,z)
  const hit=above.intersectObject(scene,true)[0]
  if(Math.abs(t)<6)assert.ok(hit.distance>3)
 }
 for(const x of [-740,-660]){
  above.ray.origin.set(x,ground(x,2018),2018)
  const hit=above.intersectObject(scene,true)[0]
  assert.ok(hit.distance>4&&Math.abs(hit.point.y-30.995)<.003,'skywalk clearance '+x)
 }
 console.log({geometries:geometries.size,linked})
}finally{await server.close()}
