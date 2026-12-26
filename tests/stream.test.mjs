import test from 'node:test'
import assert from 'node:assert/strict'
import {streamDistricts} from '../src/scene/stream.ts'

const district={
 id:'test',url:'/test.glb',bounds:[[0,10,0,10],[100,110,100,110]],
 loadRadius:5,unloadRadius:8,
}

test('failed reservations wait for the player to clear the vacant footprint',async t=>{
 t.mock.method(console,'warn',()=>{})
 const clock=t.mock.method(performance,'now',()=>10)
 let attempts=0,reserved=0,mounts=0
 const update=streamDistricts([{
  ...district,
  canRetry:x=>x>3,
  reserve(){reserved++;return ()=>reserved--},
 }],async()=>{
  if(++attempts===1)throw Error('offline')
  return 1
 },()=>mounts++,()=>{})
 update(1,1)
 await Promise.resolve()
 clock.mock.mockImplementation(()=>5010)
 update(1,1)
 assert.deepEqual([attempts,reserved,mounts],[1,0,0])
 update(4,1)
 assert.equal(reserved,1)
 await Promise.resolve()
 assert.deepEqual([attempts,reserved,mounts],[2,0,1])
 update(50,50)
 update(1,1)
 await Promise.resolve()
 assert.deepEqual([attempts,reserved,mounts],[3,0,2])
})

test('nearest footprint, hysteresis and collision lifetime',async()=>{
 const events=[]
 const update=streamDistricts([{
  ...district,
  collisions(){events.push('walls');return ()=>events.push('remove')},
 }],async d=>{events.push(d.url);return 1},()=>events.push('mount'),()=>events.push('release'))
 update(50,50)
 update(-4,-4)
 assert.deepEqual(events,[])
 update(-3,-4)
 update(0,0)
 await Promise.resolve()
 update(18,10)
 assert.deepEqual(events,['/test.glb','mount','walls'])
 update(18.01,10)
 update(20,10)
 assert.deepEqual(events.slice(3),['remove','release'])
 update(101,103)
 await Promise.resolve()
 assert.deepEqual(events.slice(5),['/test.glb','mount','walls'])
})

test('moving away during decode releases the asset without mounting it',async()=>{
 const events=[]
 const update=streamDistricts([district],async()=>1,()=>events.push('mounted'),()=>events.push('released'),
  async()=>{events.push('warmup')})
 update(1,1)
 update(50,50)
 await Promise.resolve()
 assert.deepEqual(events,['released'])
})

function pendingWarmup(){
 const events=[]
 const ready=Promise.withResolvers()
 let attempts=0
 const update=streamDistricts([{
  ...district,
  collisions(){events.push('walls');return ()=>events.push('remove')},
 }],async()=>{events.push('load');return 1},()=>events.push('mount'),()=>events.push('release'),
  ()=>{events.push('warmup');return ++attempts===1?ready.promise:Promise.resolve()})
 return {events,ready,update}
}

test('leaving during shader warmup releases the scene without adding walls',async()=>{
 const {events,ready,update}=pendingWarmup()
 update(1,1)
 await Promise.resolve()
 assert.deepEqual(events,['load','warmup'])
 update(50,50)
 ready.resolve()
 await Promise.resolve()
 assert.deepEqual(events,['load','warmup','release'])
})

test('re-entering during warmup mounts the same scene and walls together',async()=>{
 const {events,ready,update}=pendingWarmup()
 update(1,1)
 await Promise.resolve()
 update(50,50)
 update(1,1)
 assert.deepEqual(events,['load','warmup'])
 ready.resolve()
 await Promise.resolve()
 update(50,50)
 assert.deepEqual(events,['load','warmup','mount','walls','remove','release'])
})

test('a failed warmup releases the detached scene and backs off before reloading',async t=>{
 t.mock.method(console,'warn',()=>{})
 const clock=t.mock.method(performance,'now',()=>100)
 const {events,ready,update}=pendingWarmup()
 update(1,1)
 await Promise.resolve()
 ready.reject(Error('compile failed'))
 await Promise.resolve()
 update(1,1)
 assert.deepEqual(events,['load','warmup','release'])
 clock.mock.mockImplementation(()=>5100)
 update(1,1)
 await Promise.resolve()
 await Promise.resolve()
 assert.deepEqual(events,['load','warmup','release','load','warmup','mount','walls'])
})

test('re-entering before completion reuses the pending load',async()=>{
 let loads=0,mounts=0
 const update=streamDistricts([district],async()=>++loads,()=>mounts++,()=>{})
 update(1,1)
 update(50,50)
 update(1,1)
 await Promise.resolve()
 assert.equal(loads,1)
 assert.equal(mounts,1)
})

test('a failed request backs off and retries without interrupting the frame loop',async t=>{
 const warn=t.mock.method(console,'warn',()=>{})
 const clock=t.mock.method(performance,'now',()=>100)
 let attempts=0,mounts=0
 const update=streamDistricts([district],async()=>{
  if(++attempts===1)throw Error('offline')
  return 1
 },()=>mounts++,()=>{})
 update(1,1)
 await Promise.resolve()
 update(1,1)
 assert.equal(attempts,1)
 assert.equal(warn.mock.callCount(),1)
 clock.mock.mockImplementation(()=>5100)
 update(1,1)
 await Promise.resolve()
 assert.equal(mounts,1)
})

test('temporary entrance reservations are released on cancel, failure and handover',async()=>{
 for(const result of ['cancel','failure','mount']){
  const data=Promise.withResolvers(),events=[]
  const tick=streamDistricts([{
   ...district,
   reserve(){events.push('reserve');return ()=>events.push('free')},
   collisions(){events.push('walls');return ()=>events.push('remove')},
  }],()=>data.promise,()=>events.push('mount'),()=>events.push('release'))
  tick(0,0);tick(1,1)
  assert.deepEqual(events,['reserve'])
  if(result==='cancel')tick(40,40)
  const warn=console.warn
  try{
   if(result==='failure'){
    console.warn=()=>events.push('error')
    data.reject(Error('decode'))
   }else data.resolve(1)
   await new Promise(resolve=>setImmediate(resolve))
  }finally{console.warn=warn}
  tick(40,40)
  assert.deepEqual(events,result==='cancel'?['reserve','release','free']:
   result==='failure'?['reserve','error','free']:['reserve','mount','walls','free','remove','release'])
 }
})
