import {createServer} from 'vite'
import {writeFile} from 'node:fs/promises'

// Prepare the same terrain for a reopened Blender model, with a finer
// grid beneath the two stairs and the switchback at the summit.
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true}})
try{
 const load=id=>server.ssrLoadModule('/src/scene/'+id+'.ts')
 const {land,buildingPads,roadGrade}=await load('xiangan')
 const {trail}=await load('medRidge')
 const xs=[],ys=[],vertices=[],slots=[]
 const grades=Object.fromEntries(buildingPads.map(p=>[p.id,p.height]))
 grades.SW=roadGrade(-585,-1329)
 for(let x=-750;x<=270;x+=x>=-109&&x< -4?.5:4)xs.push(x)
 for(let w=710;w<=1820;w+=w>=1210&&w<1319?.5:4)ys.push(w)
 for(const x of xs)for(const w of ys){
  const h=land.height(x,-w)
  let slot=land.roadDistance(x,-w)<=0?1:0
  const r=Math.hypot(x+57.5,w-1264.5)
  if(r>18&&r<46){
   const angle=Math.atan2(w-1264.5,x+57.5)
   for(let n=0;n<3;n++){
    const u=(angle+2*Math.PI*n)/(3*Math.PI)
    if(u<0||u>1)continue
    const [tx,z]=trail(u)
    if(Math.hypot(x-tx,w+z)<1.71)slot=2
   }
  }
  vertices.push([x,w,h])
  slots.push(slot)
 }
 await writeFile('.work/med-proof.json',JSON.stringify({vertices,slots,n:ys.length,grades}))
}finally{await server.close()}
