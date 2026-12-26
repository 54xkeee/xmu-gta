// Check all four terrain edits on the same grid, in the render order.
// A change at the back of a parcel can still reach a shared road via
// interpolation or displace a contact surface in the next parcel.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {Box3,Scene,Matrix4} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
try{
 const load=name=>server.ssrLoadModule('/src/scene/'+name+'.ts')
 const {loadTerrain,roads,walkLine,xs,zs,clearsRoads}=await load('simingTerrain')
 const {settleCore,coreObstacle,coreWings,coreSurface}=await load('simingCoreSite')
 const {settleCoast,coastObstacle,coastWings,coastSurface}=await load('simingCoastSite')
 const {furongHills,fitFurong}=await load('furongHills')
 const {point,length,pass}=await load('furongRoute')
 const {settleHaiyun,haiyunObstacle,eastWalk,toTeaching}=await load('haiyunSite')
 const {ground,heights}=await loadTerrain()
 const survey=heights.slice(),owners=new Set(),modified=[]
 for(const operation of [settleCore,settleCoast,furongHills,settleHaiyun]){
  const before=heights.slice()
  operation({ground,heights})
  let count=0
  for(let k=0;k<before.length;k++){
   if(before[k]===heights[k])continue
   const x=xs[k%xs.length],z=zs[Math.floor(k/xs.length)]
   assert.ok(!owners.has(k),'overlapping pad '+x+','+z)
   assert.ok(clearsRoads(x,z,2.75),'road vertex '+x+','+z)
   owners.add(k)
   count++
  }
  assert.ok(count>0)
  modified.push(count)
 }
 const routes=roads.flatMap(r=>[...walkLine(r.points,.5)].map(({x,z})=>[x,z,ground(x,z)]))
 const fitted=heights.slice()
 heights.set(survey)
 for(const [x,z,h] of routes)assert.equal(h,ground(x,z),'road height '+x+','+z)
 heights.set(fitted)
 // Check both diagonal sides of the old masonry wings against the other
 // plot. Include entry steps in addition to checking footprint overlap.
 let contacts=0
 for(const [wings,obstacle,level] of [[coreWings,coastObstacle,coreSurface],[coastWings,coreObstacle,coastSurface]]){
  for(const {x,z,L,D,c,s,label} of wings){
   for(let a=-L/2;a<=L/2;a+=.5)for(const b of [-D/2,0,D/2]){
    const u=x+a*c-b*s,v=z-a*s-b*c
    assert.equal(obstacle(u,v,.5),'','wing overlap '+label)
    contacts++
   }
   for(const d of [1.32,1.71,2.29,2.7]){
    const X=x+s*(D/2+d),Z=z+c*(D/2+d)
    assert.ok(ground(X,Z)<level(X,Z),'buried entry '+label)
   }
  }
 }
 // Check the corrected positions from the shipped, decoded mesh.
 const data=await readFile('public/sm/FurongTunnel.glb')
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
 fitFurong(scene)
 scene.updateMatrixWorld(true)
 // The vegetation generator reserves roads and also needs to follow
 // relocated buildings. Check the canopy after all four edits.
 const {details}=await load('simingDetails')
 const landscape=new Scene()
 details(landscape,{ground,heights})
 const trees=landscape.children.find(o=>o.geometry?.type==='IcosahedronGeometry')
 assert.ok(trees?.count>0)
 const transform=new Matrix4()
 const {axis}=JSON.parse(await readFile('src/scene/furongSites.json','utf8'))
 for(let i=0;i<trees.count;i++){
  trees.getMatrixAt(i,transform)
  const e=transform.elements,x=e[12],z=e[14]
  const radius=Math.hypot(e[0],e[2])
  for(let j=1;j<axis.length;j++){
   const [a,b,h]=axis[j-1],[u,v,k]=axis[j],dx=u-a,dz=v-b
   const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
   if(Math.hypot(x-a-dx*f,z-b-dz*f)>=radius+4)continue
   assert.ok(ground(x,z)>h+(k-h)*f+7,'tree in Lingyun tunnel')
  }
 }
 let blocks=0
 for(const o of scene.children){
  if(/Bore|Waves|Portal|Tunnel/.test(o.name))continue
  const {min,max}=new Box3().setFromObject(o,true)
  for(let i=0;i<trees.count;i++){
   trees.getMatrixAt(i,transform)
   const e=transform.elements,x=e[12],z=e[14]
   const radius=Math.hypot(e[0],e[2])
   const gap=Math.hypot(Math.max(0,x-max.x,min.x-x),Math.max(0,z-max.z,min.z-z))
   assert.ok(gap>=radius,'tree through '+o.name)
  }
  let lo=Infinity,hi=-Infinity
  // Inset one metre from the eaves to the column and base line.
  for(let x=min.x+1;x<max.x-1;x+=1.5)for(let z=min.z+1;z<max.z-1;z+=1.5){
   const h=ground(x,z)
   assert.ok(clearsRoads(x,z,.4),'building on road '+o.name)
   assert.ok(!coreObstacle(x,z,.4)&&!coastObstacle(x,z,.4)&&!haiyunObstacle(x,z,.4))
   lo=Math.min(lo,h)
   hi=Math.max(hi,h)
   contacts++
  }
  assert.ok(lo>min.y&&hi<max.y&&hi-lo<.2,'foundation '+o.name+' '+[lo,hi])
  blocks++
 }
 assert.equal(blocks,15)
 // Test the actual tunnel exit span and walk to Haiyun's teaching court.
 const first=point(length)
 assert.ok(Math.hypot(first.x-eastWalk[0][0],first.z-eastWalk[0][1])<1e-6)
 let exitError=0
 for(let i=0;i<=14;i+=.125)for(const u of [-3.5,0,3.5]){
  const {x,y,z}=point(length+i,u)
  if(!pass(length+i,u,.25))continue
  exitError=Math.max(exitError,Math.abs(ground(x,z)-y))
  assert.equal(haiyunObstacle(x,z,.5),'')
 }
 assert.ok(exitError<.032)
 let walk=0
 for(const path of [eastWalk,toTeaching])for(const {x,z} of walkLine(path,.5)){
  assert.ok(!coreObstacle(x,z)&&!coastObstacle(x,z)&&!haiyunObstacle(x,z,1.2))
  walk++
 }
 console.log({modified,trees:trees.count,centerline:routes.length,contacts,blocks,exitError,walk})
}finally{await server.close()}
