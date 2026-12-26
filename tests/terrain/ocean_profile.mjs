// Derive architectural sections from the same road datum and shoreline
// used by the terrain renderer. Intermediate file stays in the local cache.
import {createServer} from 'vite'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const server=await createServer({configFile:false,
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}})
try{
 const {land,buildingPads}=await server.ssrLoadModule('/src/scene/xiangan.ts')
 const stream=land.waters.find(w=>w.name.includes('东园溪'))
 const spans=land.bridges.filter(b=>b.x> -360&&b.x< -150&&b.z< -490&&b.z> -530)
 assert.equal(spans.length,2)
 const bridges=spans.map(({x,z,dx,dz,length,half,sections})=>
  ({x,z,dx,dz,length,half,sections:sections.slice(1,-1).map(({t,left,right})=>[t,left[1],right[1]])}))
 const bend=stream.points.filter(([x,z])=>x<=-190&&x>=-330&&z>=-511.6)
 assert.ok(bend.length>8)
 const rail=[]
 const add=(x,z)=>rail.push([x,-z,land.height(x,z)])
 for(let i=1;i<bend.length;i++){
  const [x,z]=bend[i-1],[u,v]=bend[i],d=Math.hypot(u-x,v-z)
  assert.ok(u<x&&d<38)
  // Follow the curved bank rather than spanning its convex coves.
  const n=Math.ceil(d/2.18)
  for(let j=0;j<n;j++)add(x+(u-x)*j/n,z+(v-z)*j/n+1.24)
 }
 add(bend.at(-1)[0],bend.at(-1)[1]+1.24)
 await writeFile('.work/ocean-profile.json',JSON.stringify({bridges,water:stream.level,rail}))
 // Rebuild an independent proof mesh in Blender from the same survey.
 const samples=[],roads=[],xs=[],ys=[]
 for(let x=-710;x<=420;x+=x>=-388&&x< -142?2:4)xs.push(x)
 for(let y=-240;y<=1010;y+=y>=470&&y<=540?1:4)ys.push(y)
 for(const x of xs)for(const y of ys){
  samples.push([x,y,land.height(x,-y,true)])
  roads.push(land.roadDistance(x,-y)<0)
 }
 const grades=Object.fromEntries(buildingPads.map(p=>[p.id,p.height]))
 await writeFile('.work/dongyuan-proof.json',JSON.stringify({
  samples,roads,n:ys.length,grades,spans:spans.map(b=>b.sections),
  waterline:stream.points.map(([x,z])=>[x,-z,stream.level])
 }))
 console.log({water:stream.level,bridges,posts:rail.length})
}finally{await server.close()}
