import {createServer} from 'vite'
import {writeFile} from 'node:fs/promises'

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true}})
try{
 const load=id=>server.ssrLoadModule('/src/scene/'+id+'.ts')
 const {land,buildingPads}=await load('xiangan')
 const xs=[],ys=[],vertices=[],slots=[]
 const grades=Object.fromEntries(buildingPads.map(p=>[p.id,p.height]))
 for(let x=-280;x<=780;x+=4)xs.push(x)
 for(let w=330;w<=1500;w+=4)ys.push(w)
 for(const x of xs)for(const w of ys){
  const h=land.height(x,-w)
  const plaza=(x>=330&&x<=492&&w>736&&w<997)
  vertices.push([x,w,h])
  slots.push(land.roadDistance(x,-w)<=0?1:plaza?2:0)
 }
 await writeFile('.work/north-proof.json',JSON.stringify({vertices,slots,n:ys.length,grades}))
}finally{await server.close()}
