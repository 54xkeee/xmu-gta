// Cross-check both packed districts after streaming. Independent GPU-free test.
// Run with node tests/terrain/south.mjs.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const plan=JSON.parse(await readFile('src/scene/jingxianSouth.json','utf-8'))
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
 const {streamCampus,districts,clearSouthOverlap}=await load('campus')
 // Isolate the two tested packs even if other optional districts are installed.
 for(const d of districts.slice())if(!['campus','campus-west'].includes(d.id))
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
 const samples=[]
 for(const [key,{x,west,width,axis}] of Object.entries(plan.landings)){
  const nx=axis==='N'?1:axis==='S'?-1:0,nz=axis==='E'?1:axis==='W'?-1:0
  for(let i=0;i<3;i++)for(const at of [.25,.5,.75])for(const offset of [-1,0,1]){
   const distance=1.86-.365*(i+at)
   const u=x+distance*nx+offset*nz,v=-west+distance*nz+offset*nx
   samples.push({key,x:u,z:v,ground:level(u,v)})
  }
 }
 let maxError=0,disposed=0,restored=0
 for(let cycle=0;cycle<2;cycle++){
  update(-67,-79)
  assert.equal(pending.length,2)
  await Promise.all(pending.splice(0))
  await new Promise(resolve=>setImmediate(resolve))
  world.updateMatrixWorld(true)
  for(const {key,x,z,ground} of samples){
   const plot=world.getObjectByName('Jingxian_'+key.split('_')[0])
   assert.ok(plot,key+' missing')
   assert.equal(obstacle(x,z,.43),'',key+' step inaccessible '+[x,z])
   down.ray.origin.set(x,ground+.7,z)
   const hit=down.intersectObject(plot,true)[0]
   assert.ok(hit&&hit.point.y>ground+.08,key+' missing step '+[x,z])
   const error=Math.abs(level(x,z)-hit.point.y)
   assert.ok(error<.002,key+' height difference '+error+' at '+[x,z])
   maxError=Math.max(maxError,error)
  }
  for(const [key,{x,west,width,axis}] of Object.entries(plan.landings)){
   const nx=axis==='N'?1:axis==='S'?-1:0,nz=axis==='E'?1:axis==='W'?-1:0
   for(const side of [-1,1]){
    assert.equal(obstacle(x+nx+nz*side*width/2,-west+nz+nx*side*width/2,.43),'建筑',key+' rail')
   }
   assert.equal(obstacle(x,-west,.43),'建筑',key+' entrance')
   // A continuous stone sill used to run across the final landing.
   const plot=world.getObjectByName('Jingxian_'+key.split('_')[0])
   const beam=new Raycaster(new Vector3(x+2.2*nx+.4*nz,level(x+nx,-west+nz)+.15,-west+2.2*nz+.4*nx),
    new Vector3(-nx,0,-nz),0,3)
   const face=beam.intersectObject(plot,true)[0]
   assert.ok(face&&face.distance>2.24,key+' door blocked by plinth '+face?.distance)
  }
  for(const [key,{x,west,length,depth,pairs}] of Object.entries(plan.links)){
   const plot=world.getObjectByName(key)
   assert.ok(plot,key)
   for(let i=0;i<pairs;i++){
    const u=x+.59+(length-1.18)*i/(pairs-1)
    for(const v of [west+.52,west+depth-.52]){
     assert.equal(obstacle(u,-v,.43),'建筑',key+' pier')
     const ray=new Raycaster(new Vector3(u,level(u,-v)+1.5,-west-depth/2),
      new Vector3(0,0,Math.sign(west+depth/2-v)),0,depth/2)
     const hit=ray.intersectObject(plot,true)[0]
     assert.ok(hit&&Math.abs(Math.abs(hit.point.z+v)-.517)<.003,key+' post width')
    }
   }
   for(let i=1;i<=length-1;i+=.25)
    assert.equal(obstacle(x+i,-west-depth/2,.43),'',key+' passage '+i)
  }
  for(const [id,{x,west}] of Object.entries(plan.beds)){
   const bed=world.getObjectByName(id+'_Planting')
   assert.ok(bed?.isInstancedMesh,id+' planting not instanced')
   assert.equal(bed.count,west.length)
   bed.addEventListener('dispose',()=>disposed++)
   for(const w of west){
    assert.equal(obstacle(x,-w,.43),'建筑')
    assert.equal(obstacle(x+1.2,-w,.43),'')
   }
  }
  for(const [x,z] of [[-108,-72],[-91,-118],[-92,-136],[-106,-103],[-60,-64]])
   assert.equal(obstacle(x,z,.43),'','courtyard blocked '+[x,z])
  for(const w of walls.filter(w=>w.recoverOnLoad))for(const ride of [true,false])for(let i=0;i<8;i++){
   const x=(w.l+w.r)/2,z=(w.a+w.b)/2
   if(obstacle(x,z,.43,0,'restore'))continue // existing building envelope
   const p={x,z,bx:x,bz:z,ba:i*Math.PI/8,ride}
   restored++
   assert.equal(obstacle(p.x,p.z,.43,0,'restore'),'')
   assert.equal(clearSouthOverlap(p),true)
   assert.equal(obstacle(p.x,p.z,ride?.39:.43),'')
   for(const t of [0,-.55,.55])
    assert.equal(obstacle(p.bx+Math.sin(p.ba)*t,p.bz-Math.cos(p.ba)*t,.39),'')
   assert.equal(clearSouthOverlap(p),false)
   if(ride)assert.deepEqual([p.x,p.z],[p.bx,p.bz])
  }
  assert.ok(restored>500)
  update(440,-90)
  assert.equal(disposed,2*(cycle+1))
  assert.equal(walls.length,0)
  assert.equal(world.children.length,0)
  for(const {x,z,ground} of samples)assert.equal(level(x,z),ground)
 }
 console.log({steps:samples.length,maxError,disposed,restored})
}finally{await server.close()}
