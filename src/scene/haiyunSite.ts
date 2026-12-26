import { xs, zs, clearsRoads, type Terrain } from './simingTerrain'

// The tunnel and the exit-side footway meet at the same point. Elevations
// come from the shared grid. Ease the drop beyond the 14 m east apron.
export const eastWalk=[
 [-122,1966.9],[-120,1996],[-112,2013],[-21,2134],[-13,2147],[-9,2164],
 [-13,2186],[-30,2212],[-97,2283],[-123.4,2307.7]
]
export const toTeaching=[
 [-123.4,2307.7],[-135,2292],[-176,2237],[-243,2158],[-310.2,2053.2],
 [-396.9,2078.3],[-447.8,2088.5],[-496.5,2121.2],[-561.4,2157.2],
 [-593,2126],[-651,2082],[-659,2018]
]

const dorms=[
 [100,2008,8,6],[105,2063,8,6],[55,2008,8,6],[60,2063,8,6],
 [9,2008,8,4],[110,2124,12,6],[65,2124,12,6],[20,2124,12,6],
 [-55,2287,8,6],[-20,2287,8,6],[15,2223,8,6],[15,2287,8,6],
 [95,2223,8,6],[89,2287,8,6],[55,2223,8,6],[52,2287,8,6]
]
export const haiyunBuildings=[
 ...dorms.map(([x,z,bays,n],i)=>({name:'H'+(i+1),x,z,width:bays*3.6,depth:13,bays,n})),
 ...[
  ['Teaching',-617,2015,70,24,8],['Lab',-703,2009,57,34,6],
  ['Admin',-768,2003,72,22,6],['Library',-701,1932,51,27,7],
  ['Law',-734,1881,42,18,5],['Art',-798,1900,49,20,5]
 ].map(([name,x,z,width,depth,n])=>({
  name:String(name),x:Number(x),z:Number(z),width:Number(width),depth:Number(depth),n:Number(n),bays:0
 }))
]
export function haiyunObstacle(x:number,z:number,r=.43){
 if(x< -825-r||x>150+r||z<1850-r||z>2314+r)return ''
 for(const b of haiyunBuildings){
  const u=Math.max(0,Math.abs(x-b.x)-b.depth/2-.38)
  const open=b.name==='H10'
  const v=Math.max(0,Math.abs(z-b.z)-(open?3.6:b.width/2)-.28)
  if(open){
   for(const dz of [6.96,13.92])for(const dx of [0,5.79]){
    if(Math.abs(Math.abs(x-b.x)-dx)<r+.33&&Math.abs(Math.abs(z-b.z)-dz)<r+.33)
     return '门柱'
   }
  }
  if(u*u+v*v<r*r)return b.name
  if(Math.abs(x-b.x+b.depth/2+2.16)<r+.22&&Math.abs(Math.abs(z-b.z)-2.28)<r+.22)
   return '门柱'
 }
 return ''
}

export function settleHaiyun({ground,heights}:Terrain){
 const sites=haiyunBuildings.map(b=>({...b,y:ground(b.x,b.z)}))
 for(let j=0;j<zs.length;j++){
  const z=zs[j]
  if(z<1840||z>2330)continue
  for(let i=0;i<xs.length;i++){
   const x=xs[i]
   if(x< -840||x>160)continue
   // Continue the centreline of the 14 m apron without duplicating the
   // tunnel geometry. The unfiltered surface drops 2.4 m in 9 m here.
   if(x>= -145&&x<= -65&&z>=1964&&z<=2060){
    const advance=z-1966.9
    const center=advance<29.1?-122+advance*(69.4/1004.1):-120+(advance-29.1)*.568
    const lateral=Math.abs(x-center)
    const blend=Math.min(1,Math.max(0,(17-lateral)/10))
    const target=19.733-.0064*Math.min(17,advance)-.091*Math.max(0,advance-17)
    const k=i+j*xs.length
    const rise=advance<18?target-heights[k]:Math.max(0,target-heights[k])
    heights[k]+=rise*blend*blend*(3-2*blend)
   }
   if(x< -100&&x> -575)continue
   let target=0,blend=0
   for(const b of sites){
    const d=Math.max(Math.abs(x-b.x)-b.depth/2,Math.abs(z-b.z)-b.width/2)
    const weight=Math.max(0,Math.min(1,(15-d)/8))
    if(weight>blend){target=b.y;blend=weight}
   }
   if(!blend||!clearsRoads(x,z,3))continue
   const k=i+j*xs.length
   heights[k]+=(target-heights[k])*blend*blend*(3-2*blend)
  }
 }
 return sites
}

const footways=[eastWalk,toTeaching,[[-734,1881],[-751,1921],[-817,1975],[-846,2044]]]
export function haiyunTreeExclusion(x:number,z:number,r:number){
 if(z<1840||z>2330||x< -870||x>150)return false
 if(haiyunObstacle(x,z,r+1))return true
 for(const path of footways)for(let i=1;i<path.length;i++){
  const [u,v]=path[i-1]
  const a=path[i][0]-u,b=path[i][1]-v
  const t=Math.min(1,Math.max(0,((x-u)*a+(z-v)*b)/(a*a+b*b)))
  if(Math.hypot(x-u-a*t,z-v-b*t)<r+2.9)return true
 }
 return false
}

export function haiyunPaths(c:CanvasRenderingContext2D){
 c.save()
 c.fillStyle='#d4cebb'
 for(const b of haiyunBuildings){
  c.fillRect(b.z-b.width/2-2,b.x-b.depth/2-4,b.width+4,b.depth+6)
  c.fillRect(b.z-3,b.x-b.depth/2-11,6,11)
 }
 c.fillRect(1953,-684,120,38)
 c.fillRect(1981,-754,54,36)
 c.strokeStyle='#b7ab93'
 for(const path of footways){
  c.beginPath()
  for(const [x,z] of path)c.lineTo(z,x)
  c.lineWidth=5.8
  c.stroke()
 }
 c.restore()
}
