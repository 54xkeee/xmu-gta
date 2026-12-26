import plan from './simingCoast.json'
import {xs,zs,clearsRoads,type Terrain} from './simingTerrain'

export const coastWings=plan.wings.map(([label,...row])=>{
 const [x,z,a,L,D,n]=row as number[]
 const h=plan.levels[label as keyof typeof plan.levels] as number
 return {label:String(label),x,z,a,L,D,h,n,c:Math.cos(a),s:Math.sin(a)}
})
const f=plan.field,C=Math.cos(f.a),S=Math.sin(f.a)
const [ox,oz,angle,length,width]=plan.yanwu
const c=Math.cos(angle),s=Math.sin(angle)

function stand(x:number,z:number){
 const u=(x-f.x)*C-(z-f.z)*S,v=-(x-f.x)*S-(z-f.z)*C
 const p=Math.max(0,Math.abs(u)-f.straight)
 const r=Math.hypot(p,v)
 // Use the same faceted arc (32 chords per quadrant) as the mesh.
 const theta=Math.atan2(p,v),half=Math.PI/128
 const radius=r*Math.cos(theta%(2*half)-half)/Math.cos(half)
 return {u,v,radius}
}

type Vertex=[number,number,number]
const sections=plan.ramp.map(([x,z,h],i)=>{
 const a=plan.ramp[Math.max(0,i-1)],b=plan.ramp[Math.min(i+1,plan.ramp.length-1)]
 const length=Math.hypot(b[0]-a[0],b[1]-a[1])
 const vertex=(t:number):Vertex=>[x+t*(b[1]-a[1])/length,z-t*(b[0]-a[0])/length,h]
 return {left:vertex(-2),right:vertex(2)}
})
function at(x:number,z:number,a:Vertex,b:Vertex,d:Vertex){
 const u=b[0]-a[0],v=b[1]-a[1],p=d[0]-a[0],q=d[1]-a[1],area=u*q-v*p
 const i=((x-a[0])*q-(z-a[1])*p)/area,j=(u*(z-a[1])-v*(x-a[0]))/area
 if(i>=-1e-6&&j>=-1e-6&&i+j<=1.000001)return a[2]+i*(b[2]-a[2])+j*(d[2]-a[2])
}

export function coastSurface(x:number,z:number){
 if(x< -465&&x> -569&&z>828&&z<927){
  for(let i=1;i<sections.length;i++){
   const a=sections[i-1],b=sections[i]
   const h=at(x,z,a.left,b.left,b.right)??at(x,z,a.left,b.right,a.right)
   if(h!==undefined)return h
  }
 }
 const {u,v,radius}=stand(x,z)
 if(v>=0&&radius>=f.inner&&radius<f.inner+f.run*f.rows){
  const k=Math.abs(u)<f.straight&&Math.abs(u-Math.round(u/23.5)*23.5)<=2.35?2:1
  return f.h+f.rise*(1+Math.floor(k*(radius-f.inner)/f.run))/k
 }
 for(const wing of coastWings){
  const dx=x-wing.x,dz=z-wing.z
  const a=dx*wing.c-dz*wing.s,d=dx*wing.s+dz*wing.c-wing.D/2
  if(wing.label==='Jiannan'){
   if(d>=0&&d<=4.8&&Math.abs(a)<=11.7)return wing.h+.725
   if(d>4.8&&d<=8&&Math.abs(a)<=4.3)return wing.h+.18*Math.min(4,1+Math.floor((8-d)/.4))
  }else if(d>=0&&d<=2.81&&Math.abs(a)<=2.825)
   return wing.h+.13*(d>2.43?1:d>2.05?2:3)
 }
}

export function coastObstacle(x:number,z:number,r=.43,y?:number){
 for(const wing of coastWings){
  const dx=x-wing.x,dz=z-wing.z
  const u=dx*wing.c-dz*wing.s,v=-dx*wing.s-dz*wing.c
  if(Math.abs(u)<wing.L/2+r+.3&&Math.abs(v)<wing.D/2+r+.3)return wing.label
  const d=v+wing.D/2
  if(wing.label==='Jiannan'){
   if(Math.abs(d+3.25)<.72+r)for(let i=0;i<6;i++)
    if(Math.hypot(d+3.25,u-(i-2.5)*4.21)<.71+r)return '建南石柱'
  }else if(Math.abs(Math.abs(u)-3.24)<r+.31&&Math.abs(d+2.31)<r+.32)return '门柱'
 }
 const {u,v,radius}=stand(x,z)
 if(v>=0&&Math.abs(u)<47&&radius>39-r&&radius<59+r&&Math.abs(Math.abs(u-Math.round(u/23.5)*23.5)-2.32)<r+.07)
  return '看台扶手'
 const along=(x-ox)*c-(z-oz)*s,across=-(x-ox)*s-(z-oz)*c
 if(Math.abs(along)<length*.305+r&&Math.abs(across-width/2-3.36)<1.86+r)return '演武看台'
 if(Math.abs(Math.abs(along)-length*.38)<r+.21&&Math.abs(Math.abs(across)-width/2-2)<r+.21)return '场灯'
 if(Math.abs(Math.abs(along)-length*.32)<r+.085&&Math.abs(Math.abs(across)-3.66)<r+.085)return '球门柱'
 for(const [px,pz] of plan.shore)if(Math.hypot(x-px,z-pz)<r+.29)return '海滩棕榈'
 const dx=x-plan.fort[0],dz=z-plan.fort[1]
 const east=dx*Math.cos(.24)-dz*Math.sin(.24),south=dx*Math.sin(.24)+dz*Math.cos(.24)
 if(Math.abs(east-3)<48+r&&Math.abs(south)<1.87+r)return '炮台'
 for(const u of [-45,3,39])if(Math.hypot(east-u,south-2.6)<r+6.5)return '炮台'
 const [gx,gz,ga]=plan.gate
 if(Math.abs(Math.abs((x-gx)*Math.cos(ga)-(z-gz)*Math.sin(ga))-11.05)<r+4&&
    Math.abs((x-gx)*Math.sin(ga)+(z-gz)*Math.cos(ga))<r+1.35)return '白城校门'
 if(x< -465&&x> -569&&z>828&&z<927){
  for(let i=8;i<sections.length;i+=8){
   if(i>=57&&i<=82)continue
   const [X,Z,h]=plan.ramp[i]
   if((y===undefined||y<h-.5)&&Math.hypot(x-X,z-Z)<r+.54)return '天桥墩'
  }
  for(let i=1;i<sections.length;i++)for(const side of ['left','right'] as const){
   const a=sections[i-1][side],b=sections[i][side]
   const X=b[0]-a[0],Z=b[1]-a[1]
   const t=Math.min(1,Math.max(0,((x-a[0])*X+(z-a[1])*Z)/(X*X+Z*Z||1)))
   if(y!==undefined&&Math.abs(a[2]+t*(b[2]-a[2])-y)>1.9)continue
   if(Math.hypot(x-a[0]-t*X,z-a[1]-t*Z)<r+.1)return '天桥栏杆'
  }
 }
 return ''
}

export function settleCoast({heights}:Terrain){
 for(let j=0;j<zs.length;j++){
  const z=zs[j]
  if(z< -32||z>650)continue
  for(let i=0;i<xs.length;i++){
   const x=xs[i]
   if(x< -442||x> -11)continue
   const index=i+j*xs.length
   let weight=0,y=heights[index]
   for(const wing of coastWings){
    const dx=x-wing.x,dz=z-wing.z
    const d=Math.max(Math.abs(dx*wing.c-dz*wing.s)-wing.L/2,Math.abs(dx*wing.s+dz*wing.c)-wing.D/2)
    const k=Math.min(1,Math.max(0,(12-d)/6))
    if(k>weight){weight=k;y=wing.h}
   }
   const Y=Math.max(Math.abs((x-ox)*c-(z-oz)*s)-length/2,Math.abs((x-ox)*s+(z-oz)*c)-width/2)
   if(Y<8&&weight===0){weight=Math.min(1,(8-Y)/6);y=plan.levels.yanwu}
   const {v,radius}=stand(x,z)
   if(v> -3&&radius>34&&radius<62){
    weight=1
    y=f.h+Math.max(0,radius-f.inner-2.05)*f.rise/f.run
   }
   if(weight&&!clearsRoads(x,z,2.75))continue
   heights[index]+=(y-heights[index])*weight*weight*(3-2*weight)
  }
 }
}

export function coastTreeClear(x:number,z:number,r:number){
 if(coastObstacle(x,z,r))return false
 const u=Math.abs((x-ox)*c-(z-oz)*s),v=Math.abs((x-ox)*s+(z-oz)*c)
 return u>length/2+r||v>width/2+r
}

export function coastPaths(ctx:CanvasRenderingContext2D){
 ctx.fillStyle='#dfd8c1'
 for(const wing of coastWings){
  ctx.save()
  ctx.translate(wing.z,wing.x)
  ctx.rotate(wing.a+Math.PI/2)
  ctx.fillRect(-wing.L/2-3,-wing.D/2-10,wing.L+6,wing.D+13)
  ctx.restore()
 }
 ctx.save()
 ctx.translate(oz,ox)
 ctx.rotate(angle+Math.PI/2)
 for(let j=0;j<6;j++){
  const w=width-j*1.81,L=length-j*1.81
  ctx.beginPath()
  ctx.roundRect(-L/2,-w/2,L,w,w/2)
  ctx.fillStyle=j===5?'#749059':'#ab6555'
  ctx.fill()
  ctx.lineWidth=.24
  ctx.strokeStyle='#fff1df'
  ctx.stroke()
 }
 ctx.strokeRect(-length*.32,-22,length*.64,44)
 ctx.restore()
}
