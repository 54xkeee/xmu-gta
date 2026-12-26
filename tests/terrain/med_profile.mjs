import {createServer} from 'vite'
import {writeFile} from 'node:fs/promises'

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true}})
try{
 const load=id=>server.ssrLoadModule('/src/scene/'+id+'.ts')
 const {roadGrade}=await load('xiangan')
 const {hillRise,ridge,summit,trail}=await load('medRidge')
 const crest=roadGrade(...summit)+hillRise
 const posts=[]
 for(let j=0;j<=142;j++){
  const [x,z]=trail(j/142,1.87)
  posts.push([x,-z,ridge(x,z,crest)-crest])
 }
 const slopes=[]
 for(let x=-110;x<=-5;x++)for(let w=1212;w<=1317;w++){
  slopes.push([x,w,ridge(x,-w,crest)-crest])
 }
 const gate=roadGrade(-585,-1329)
 await writeFile('.work/med-profile.json',JSON.stringify({posts,slopes,crest,gate}))
 console.log({crest,gate})
}finally{await server.close()}
