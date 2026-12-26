import assert from 'node:assert/strict'
import test from 'node:test'
import {streamParcels} from '../src/scene/parcels.ts'

const east={id:'east',url:'/East.glb',bounds:[-10,10,-100,-20],loadRadius:5,unloadRadius:8}
const west={...east,id:'west',url:'/West.glb',bounds:[-10,10,-200,-120]}

function asset(id,events){
 return {
  mount(){events.push('mount '+id)},
  dispose(){events.push('dispose '+id)}
 }
}

test('distance to an elongated footprint, hysteresis and independent blocks',async()=>{
 const events=[]
 const stream=streamParcels([east,west],async p=>asset(p.id,events))
 await stream.start(14,-16) // diagonal distance sqrt(32), outside
 assert.deepEqual(events,[])
 await stream.start(13,-16) // exactly 5 m from the corner
 stream.update(18,-85)
 assert.deepEqual(events,['mount east'])
 await stream.start(0,-120)
 assert.deepEqual(events,['mount east','dispose east','mount west'])
 await stream.start(0,-100)
 stream.update(0,0)
 stream.update(0,0)
 assert.deepEqual(events,['mount east','dispose east','mount west','dispose west','mount east','dispose east'])
})

test('late loads are released without mounting, re-entry shares a pending load',async()=>{
 const events=[]
 let resolve,requests=0
 const stream=streamParcels([east],()=>new Promise(done=>{requests++;resolve=done}))
 const first=stream.start(0,-90)
 stream.update(0,-91)
 stream.update(0,100)
 resolve(asset('stale',events))
 await first
 assert.deepEqual(events,['dispose stale'])
 const second=stream.start(0,-90)
 stream.update(0,100)
 stream.update(0,-90)
 resolve(asset('current',events))
 await second
 assert.equal(requests,2)
 assert.deepEqual(events,['dispose stale','mount current'])
})

test('network failure and partial mount roll back and retry at bounded frequency',async()=>{
 let time=0,requests=0
 const events=[]
 const stream=streamParcels([east],async p=>{
  requests++
  if(requests===1)throw Error('offline')
  if(requests===2)return {...asset('failed',events),mount(){throw Error('bad plot')}}
  return asset(p.id,events)
 },(id,error)=>events.push(id+' '+error.message),()=>time)
 await stream.start(0,-30)
 for(time=0;time<1000;time++)stream.update(0,-30)
 assert.equal(requests,1)
 await stream.start(0,-30)
 time=2999
 stream.update(0,-30)
 assert.equal(requests,2)
 time=3000
 await stream.start(0,-30)
 assert.deepEqual(events,['east offline','dispose failed','east bad plot','mount east'])
})

test('reject inconsistent parcel records before triggering a load',()=>{
 const load=()=>assert.fail('unexpected load')
 assert.throws(()=>streamParcels([east,east],load),/east/)
 for(const patch of [{bounds:[1,0,1,2]},{bounds:[0,1,2,NaN]},{loadRadius:-1},{unloadRadius:5}])
  assert.throws(()=>streamParcels([{...east,...patch}],load),/east/)
})
