import plan from './simingCore.json'
import {xs,zs,clearsRoads,contains,lakes,type Terrain} from './simingTerrain'

export const coreWings=plan.wings.map(([label,...row])=>{
 const [x,z,a,L,D,n]=row as number[]
 const h=plan.levels[label as keyof typeof plan.levels] as number
 return {label:String(label),x,z,a,L,D,h,n,c:Math.cos(a),s:Math.sin(a)}
})

// Local facade coordinates, along the opening and inward from the threshold.
export function coreObstacle(x:number,z:number,r=.43){
 for(const wing of coreWings){
  const dx=x-wing.x,dz=z-wing.z
  if(Math.abs(dx)>64+r||Math.abs(dz)>64+r)continue
  const u=dx*wing.c-dz*wing.s,v=-dx*wing.s-dz*wing.c
  const distance=Math.hypot(Math.max(0,Math.abs(u)-wing.L/2-.24),Math.max(0,Math.abs(v)-wing.D/2-.4))
  if(distance<r)return wing.label
  if(wing.n>=4&&Math.abs(Math.abs(u)-3.14)<r+.28&&Math.abs(v+wing.D/2+2.34)<r+.31)
   return '门柱'
 }
 for(const [X,Z,a] of plan.gate){
  const c=Math.cos(a),s=Math.sin(a)
  if(Math.abs(Math.abs((x-X)*c-(z-Z)*s)-10.52)<1.85+r&&Math.abs((x-X)*s+(z-Z)*c)<2.32+r)
   return '校门柱'
 }
 if(Math.hypot(x-plan.statue[0],z-plan.statue[1])<3.42+r)return '纪念台'
 const dx=x-plan.square[0],dz=z-plan.square[1]
 if(Math.abs(.914*dx+.406*dz)<6.23+r&&Math.abs(.406*dx-.914*dz)<.77+r)return '鲁迅广场'
 const [X,a,b]=plan.crossing
 if(z>=a-r&&z<=b+r&&Math.abs(Math.abs(x-X)-1.94)<.13+r)return '桥栏'
 for(const [u,v] of plan.palms)if(Math.hypot(x-u,z-v)<r+.3)return '棕榈'
 for(const u of [-1,1])for(const v of [-1,1])
  if(Math.hypot(x+76-u*1.96,z-505-v*1.87)<r+.25)return '亭柱'
 return ''
}

function arch(j:number){return .64+.77*Math.sin(j*Math.PI/26)-.84*j/26}

export function coreSurface(x:number,z:number){
 const [X,a,b]=plan.crossing
 if(Math.abs(x-X)<=2.06&&z>=a&&z<=b){
  const t=(z-a)/2.5,i=Math.min(25,Math.floor(t))
  return arch(i)+(arch(i+1)-arch(i))*(t-i)
 }
 if(Math.hypot(x-plan.island[0],z-plan.island[1])<=4.78)return -.2
 for(const wing of coreWings){
  const dx=x-wing.x,dz=z-wing.z
  const u=dx*wing.c-dz*wing.s,d=dx*wing.s+dz*wing.c-wing.D/2
  if(d>=0&&d<=2.88&&Math.abs(u)<=2.72)
   return wing.h+.132*(d>2.49?1:d>2.1?2:3)
 }
}

// Keep the survey immutable on disk. Regrade vertices on both triangles of
// the actual 4 m grid before terrain, water and planting are constructed.
export function settleCore(terrain:Terrain){
 const {heights}=terrain
 for(let j=0;j<zs.length;j++){
  const z=zs[j]
  if(z<0||z>550)continue
  for(let i=0;i<xs.length;i++){
   const x=xs[i]
   if(x< -264||x>136)continue
   let blend=0,target=0
   for(const wing of coreWings){
    const dx=x-wing.x,dz=z-wing.z
    const u=Math.abs(dx*wing.c-dz*wing.s)-wing.L/2
    const v=Math.abs(dx*wing.s+dz*wing.c)-wing.D/2
    const k=Math.min(1,Math.max(0,(13-Math.max(u,v))/6))
    if(k>blend){blend=k;target=wing.h}
   }
   if(!blend||!clearsRoads(x,z,2.8)||contains(lakes[0].points,x,z))continue
   const k=i+j*xs.length
   heights[k]+=(target-heights[k])*blend*blend*(3-2*blend)
  }
 }
}

export function corePaths(c:CanvasRenderingContext2D){
 c.fillStyle='#d6cebb'
 for(const wing of coreWings){
  c.save()
  c.translate(wing.z,wing.x)
  c.rotate(wing.a+Math.PI/2)
  c.fillRect(-wing.L/2-2,-wing.D/2-2,wing.L+4,wing.D+4)
  c.fillRect(-3.36,-wing.D/2-10,6.72,10)
  c.restore()
 }
 c.beginPath()
 c.arc(174.5,-79.5,10,0,2*Math.PI)
 c.fill()
 c.fillRect(335,-78,16,22)
}
