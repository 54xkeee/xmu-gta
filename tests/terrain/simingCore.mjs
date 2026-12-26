// Siming local coordinates only. Probe the packed treads after instancing.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {Raycaster,Vector3,Mesh,MeshPhongMaterial,PerspectiveCamera} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
try{
 const load=name=>server.ssrLoadModule('/src/scene/'+name+'.ts')
 const {loadTerrain,roads,walkLine}=await load('simingTerrain')
 const {settleCore,coreSurface,coreObstacle,coreWings}=await load('simingCoreSite')
 const {mountSimingCore,furongReflection}=await load('simingCore')
 const terrain=await loadTerrain()
 const route=roads.flatMap(r=>[...walkLine(r.points,2)].filter(p=>p.x<230&&p.x> -275&&p.z> -30&&p.z<550)
                   .map(({x,z})=>[x,z,terrain.ground(x,z)]))
 settleCore(terrain)
 for(const [x,z,y] of route)assert.equal(terrain.ground(x,z),y,'road changed '+[x,z])
 const data=await readFile('public/sm/QunxianSongen.glb')
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
 const weather=mountSimingCore(scene,[null,null,null])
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
 let error=0,count=0
 function probe(x,z){
  const y=coreSurface(x,z)
  assert.ok(Number.isFinite(y),'no surface '+[x,z])
  assert.equal(coreObstacle(x,z,.39),'','blocked '+[x,z])
  ray.ray.origin.set(x,y+.34,z)
  const hit=ray.intersectObject(scene,true)[0]
  assert.ok(hit,'no tread '+[x,z])
  const diff=Math.abs(hit.point.y-y)
  assert.ok(diff<.004,'height error '+diff+' at '+[x,z]+' '+hit.object.name)
  count++
  error=Math.max(error,diff)
 }
 for(const {label,x,z,s,c,D} of coreWings){
  assert.equal(coreObstacle(x,z,.43),label)
  for(const u of [-1.4,0,1.4])for(const d of [1.32,1.71,2.29,2.7]){
   const X=x+c*u+s*(D/2+d),Z=z-s*u+c*(D/2+d)
   assert.ok(terrain.ground(X,Z)<coreSurface(X,Z),'buried '+[label,d,u,terrain.ground(X,Z),coreSurface(X,Z)])
   probe(X,Z)
  }
 }
 for(let j=0;j<26;j++)for(const d of [.25,.7])for(const t of [-1,0,1])probe(-76+t,437+2.5*(j+d))
 probe(-76,505)
 for(const [x,z] of [[0,0],[201.8,415.2]])assert.equal(coreObstacle(x,z,.43),'')
 // A still camera should not pay for another reflection pass. Moving it
 // to the other side of the district also releases the work completely.
 const pond=new Mesh(undefined,new MeshPhongMaterial())
 pond.name='芙蓉湖'
 scene.add(pond)
 const camera=new PerspectiveCamera(57,16/9,.8,7600)
 camera.position.set(-110,9,461)
 camera.lookAt(-76,0,505)
 let bound=null,passes=0
 const mock={
  setRenderTarget(t){bound=t},
  getRenderTarget(){return bound},
  render(root,mirror){
   assert.equal(root,scene)
   assert.equal(pond.visible,false)
   assert.equal(bound.width,480)
   assert.equal(bound.height,270)
   assert.ok(Math.abs(mirror.position.y+10.72)<1e-6)
   passes++
  }
 }
 const reflect=furongReflection(scene,mock,camera,-.86)
 reflect(0,0)
 reflect(120,0)
 camera.position.x+=1
 reflect(140,0)
 reflect(160,2)
 camera.position.set(-800,100,1400)
 reflect(290,2)
 assert.equal(passes,3)
 assert.equal(pond.visible,true)
 assert.equal(bound,null)
 console.log({roads:route.length,count,error,batches,passes})
}finally{await server.close()}
