// Run under tools/slot against a dev or preview server. Use the game's own
// save/load to jump between checkpoints, independent of the machine's FPS.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const url=new URL(process.argv[2]??'http://127.0.0.1:4187/')
const browser=await chromium.launch({
 ...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),
 args:['--enable-gpu','--enable-unsafe-swiftshader']
})
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 const errors=[],models=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{
  if(m.type()==='error'||m.text().startsWith('Campus parcel '))errors.push(m.text())
 })
 page.on('request',r=>{
  const name=new URL(r.url()).pathname
  if(name.endsWith('.glb'))models.push(name)
 })
 const key=page.keyboard
 const until=text=>page.locator('footer').filter({hasText:text}).waitFor({timeout:90000})
 const save=async()=>{
  await key.press('k')
  return page.evaluate(()=>JSON.parse(localStorage.jingxian1))
 }
 const checkpoint=async(x,z)=>{
  await page.evaluate(([x,z])=>{
   const data=JSON.parse(localStorage.jingxian1)
   localStorage.jingxian1=JSON.stringify({...data,x,z})
  },[x,z])
  await key.press('l')
 }
 const shot=name=>page.screenshot({path:'.work/public-'+url.port+'-'+name+'.png',timeout:90000})
 try{
  await page.goto(url.href)
  await until('WASD')
  assert.deepEqual(await page.locator('canvas').evaluate(c=>[c.width,c.height]),[1920,1080])
  const manifest=JSON.parse(await readFile('art/manifest.json','utf8'))
  const publicPaths=new Set(manifest.assets.filter(a=>a.visibility==='public').map(a=>a.output))
  for(const name of models)assert.ok(publicPaths.has('public'+name),'unexpected model '+name)
  for(const name of ['/Campus.glb','/CampusWest.glb','/Cast.glb','/Gate.glb'])
   assert.equal(models.filter(m=>m===name).length,1,'expected one request for '+name)
  console.log(browser.version(),models)
  await shot('spawn')
  const spawn=await save()
  const initial=await page.locator('aside').innerText()
  await key.down('w')
  await page.waitForFunction(start=>document.querySelector('aside').innerText!==start,initial,{timeout:90000})
  await key.up('w')
  assert.ok((await save()).z<spawn.z)
  await checkpoint(10.84,18)
  await until('箱子')
  await key.press('e')
  assert.equal((await save()).status,1)
  // Restore the initial choice to exercise the independent check-in path.
  await page.evaluate(data=>{localStorage.jingxian1=JSON.stringify(data)},spawn)
  await checkpoint(10.84,18)
  await until('箱子')
  await key.press('q')
  assert.equal((await save()).status,2)
  await checkpoint(11.35,-37)
  await until('办理新生报到')
  await key.press('e')
  await until('已报到')
  assert.equal((await save()).status,3)
  await shot('desk')
  await checkpoint(spawn.bx,spawn.bz)
  await until('借用')
  await key.press('f')
  await until('下车')
  assert.equal((await save()).ride,true)
  await shot('bike')
  for(const mode of [1,2,0]){
   await key.press('t')
   assert.equal((await save()).mode,mode)
   if(mode)await shot(mode===1?'rain':'night')
  }
  await key.press('f')
  await until('借用')
  assert.equal((await save()).ride,false)
  assert.deepEqual(errors,[])
  console.log('PASS walk, accept/decline help, check in, board, weather, dismount')
 }finally{
  if(errors.length)console.error(errors)
 }
}finally{await browser.close()}
