import {mkdir,writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
const server=await createServer({
 configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}
})
try{
 const load=id=>server.ssrLoadModule('/src/scene/'+id+'.ts')
 const {loadTerrain}=await load('simingTerrain')
 const {settleHaiyun}=await load('haiyunSite')
 const t=await loadTerrain()
 const sites=settleHaiyun(t)
 const grid=[]
 for(let x=-960;x<=252;x+=4){
  const row=[]
  for(let z=1664;z<=2520;z+=4)row.push(+t.ground(x,z).toFixed(3))
  grid.push(row)
 }
 for(const {x,z,y,depth,width,name} of sites){
  let max=0
  for(let i=-depth/2-2.6;i<=depth/2+.5;i+=.5)for(let j=-width/2-.4;j<=width/2+.4;j+=.5)
    max=Math.max(max,Math.abs(t.ground(x+i,z+j)-y))
  console.log(name,x,z,y.toFixed(3),max.toFixed(3))
 }
 await mkdir('.work',{recursive:true})
 await writeFile('.work/haiyun-ground.json',JSON.stringify({sites,grid}))
}finally{await server.close()}
