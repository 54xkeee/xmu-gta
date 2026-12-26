import assert from 'node:assert/strict'
import {createServer} from 'vite'

// Build the actual indexed street geometry without a canvas, props or WebGL.
const server=await createServer({
 configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true},
 plugins:[{name:'paving-test',load(id){
  if(id.endsWith('/src/scene/landscape.ts'))return 'export const mountLandscape=()=>{}'
  if(id.endsWith('/src/scene/props.ts'))return 'export const box=()=>({rotation:{}}),rod=()=>{},bake=()=>{}'
  if(id.endsWith('/src/scene/engine.ts'))return `
   import {MathUtils,Scene} from 'three'
   export const {clamp,lerp}=MathUtils,ramp=x=>clamp(x,0,1),rand=()=>.5,pi=Math.PI
   export const world=new Scene(),surface=m=>m,wetness={},clockTime={}
  `
 }}]
})
try{
 const load=name=>server.ssrLoadModule('/src/scene/'+name+'.ts')
 const {world}=await load('engine')
 const {streets}=await load('streets')
 const {terrainFloor,setTerrainSampler,level}=await load('site')
 const {buildingPads}=await load('xiangan')
 // Near-field terrain has one-metre cells with diagonals through odd/odd
 // vertices. Sample just the street footprint instead of loading every tile.
 const heights=new Map()
 function node(x,z){
  // Far-west pads extend beyond one kilometre. The former 1024 m stride
  // aliased (-32, -1220) at Zhuang Jin with (-33, -196) at the east gate.
  const key=x+','+z
  if(!heights.has(key))heights.set(key,Math.fround(terrainFloor(x,z)))
  return heights.get(key)
 }
 function ground(x,z){
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
  const a=node(i,j),b=node(i+1,j),c=node(i,j+1),d=node(i+1,j+1)
  if((i+j)&1)return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)
  return u>=v?a+(b-a)*u+(d-b)*v:a+(d-c)*u+(c-a)*v
 }
 streets()
 setTerrainSampler(ground)
 let faces=0,area=0,maxContact=0,maxOverlap=0,maxSeam=0,maxPadError=0
 for(const name of ['Approach','敬贤路 • granite slabs','Sidewalk','Verges','Kerbstones','Channels','沙美路']){
  const mesh=world.getObjectByName(name)
  assert.ok(mesh?.geometry.index.count,name)
  const p=mesh.geometry.attributes.position,index=mesh.geometry.index.array
  function check(x,y,z){
   const error=Math.abs(level(x,z)-y),overlap=ground(x,z)-y
   if(!(error<1e-6))assert.fail(name+' contact '+error+' at '+x+','+z)
   if(!(overlap<.002))assert.fail(name+' terrain overlap '+overlap+' at '+x+','+z)
   maxContact=Math.max(maxContact,error)
   maxOverlap=Math.max(maxOverlap,overlap)
  }
  for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2]
   const x=p.getX(a)+p.getX(b)+p.getX(c),y=p.getY(a)+p.getY(b)+p.getY(c),z=p.getZ(a)+p.getZ(b)+p.getZ(c)
   const twiceArea=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))
   assert.ok(twiceArea>0,name)
   area+=twiceArea/2
   // Check both faces of each quad and all their endpoints and shared edges.
   // A T junction can match at the centroid while the neighbouring rows split.
   check(x/3,y/3,z/3)
   for(const k of [a,b,c]){
    check(p.getX(k),p.getY(k),p.getZ(k))
    check((x-p.getX(k))/2,(y-p.getY(k))/2,(z-p.getZ(k))/2)
   }
   faces++
  }
 }
 // The detailed strip and the city road must cover both rectangles.
 assert.ok(Math.abs(area-(64*349+300*40))<1e-5,'paving area '+area)
 // Sample across the perimeter, including the ends of the first and last rows.
 function seam(x,z,dx,dz){
  const jump=Math.abs(level(x,z)-level(x+dx,z+dz))
  maxSeam=Math.max(maxSeam,jump)
  if(!(jump<.002))assert.fail('paving seam '+jump+' at '+x+','+z)
 }
 for(const s of [-1,1]){
  for(let z=-320;z<=29;z+=.25)seam(s*32,z,s*.001,0)
  for(let z=29;z<=69;z+=.25)seam(s*150,z,s*.001,0)
 }
 for(let x=-32;x<=32;x+=.25)seam(x,-320,0,-.001)
 for(let x=-150;x<=150;x+=.25){
  seam(x,29,0,Math.abs(x)<=32 ? .001 : -.001)
  seam(x,69,0,.001)
 }
 for(const pad of buildingPads){
  const [l,r,a,b]=pad.bounds
  for(let x=Math.max(l,-32);x<=Math.min(r,32);x+=.5)for(let z=a;z<=b;z+=.5){
   const error=Math.abs(level(x,z)-pad.height)
   maxPadError=Math.max(maxPadError,error)
   if(!(error<.001))assert.fail(pad.id+' at '+x+','+z)
  }
 }
 console.log({faces,maxContact,maxOverlap,maxSeam,maxPadError})
}finally{await server.close()}
