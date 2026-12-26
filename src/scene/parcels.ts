// World metres, glTF axes (+X north, -Z west). Distance is to the nearest
// point of the footprint, not to the centre of a potentially very long block.
export type Footprint = readonly [minX:number,maxX:number,minZ:number,maxZ:number]
export interface Parcel {
 id:string
 url:string
 bounds:Footprint
 loadRadius?:number
 unloadRadius?:number
}

// A completed download owns its resources even if the player has moved away.
// Only mount may add nodes and collisions. dispose also handles unmounted tiles.
export interface ParcelAsset {
 mount():void
 dispose():void
}

export function streamParcels<P extends Parcel>(
 parcels:readonly P[], load:(parcel:P)=>Promise<ParcelAsset>,
 report:(id:string,error:unknown)=>void=(id,error)=>console.warn('Campus parcel '+id,error),
 now:()=>number=()=>performance.now()
){
 const ids=new Set<string>()
 const slots=parcels.map(parcel=>{
  const {id,bounds,loadRadius=320,unloadRadius=loadRadius+40}=parcel
  const [left,right,back,front]=bounds
  if(!id||ids.has(id)||![...bounds,loadRadius,unloadRadius].every(Number.isFinite)||
     left>right||back>front||loadRadius<0||unloadRadius<=loadRadius)
   throw Error('Invalid or duplicate campus parcel: '+id)
  ids.add(id)
  let wanted=false,asset:ParcelAsset|undefined,pending:Promise<void>|undefined
  let retryAt=0,failures=0

  async function request(){
   let next:ParcelAsset|undefined
   try{
    next=await load(parcel)
    if(!wanted){next.dispose();return}
    next.mount()
    asset=next
    failures=0
   }catch(error){
    if(!wanted)return
    next?.dispose()
    retryAt=now()+Math.min(30000,1000*2**failures++)
    report(id,error)
   }
  }

  return (x:number,z:number,time:number)=>{
   const dx=Math.max(left-x,0,x-right),dz=Math.max(back-z,0,z-front)
   const radius=wanted?unloadRadius:loadRadius
   wanted=dx*dx+dz*dz<=radius*radius
   if(!wanted){
    asset?.dispose()
    asset=undefined
    return
   }
   // Keep one in-flight request across boundary crossings. A late arrival
   // checks current demand before it can register a single wall or light.
   if(!asset&&!pending&&time>=retryAt)
    pending=request().finally(()=>{pending=undefined})
   return pending
  }
 })

 return {
  async start(x:number,z:number){
   const time=now()
   await Promise.all(slots.map(tick=>tick(x,z,time)))
  },
  update(x:number,z:number){
   const time=now()
   for(const tick of slots)tick(x,z,time)
  }
 }
}
