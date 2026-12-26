// Metropolitan survey. Origin projects to the middle arch. One world unit = one metre.
import {clamp,lerp,ramp} from './engine'

export const plan={
 entrance:{x:10.84,z:0},spawn:{x:10.84,z:26.35},
 desk:{x:11.35,z:-37},bike:{x:10.82,z:-71.6},ring:{x:0,z:-332},
 roadHalfWidth:6.18,sidewalk:13.8,building:{x:-35,z:-30}
}
// Top heights matter to the trailing camera. A kerbstone and a wall of a building should not block it equally.
export type Wall={l:number;r:number;a:number;b:number;height:number;tag:string}
export const walls:Wall[]=[]
const cells=new Map<number,Wall[]>(),cell=8
export function bounds(l:number,r:number,a:number,b:number,height=6,tag='建筑'){
 const q={l,r,a,b,height,tag};walls.push(q)
 const keys:number[]=[]
 for(let i=Math.floor(l/cell);i<=Math.floor(r/cell);i++){
  for(let j=Math.floor(a/cell);j<=Math.floor(b/cell);j++){
   const k=1000*i+j
   let c=cells.get(k);if(!c){c=[];cells.set(k,c)}
   c.push(q)
   keys.push(k)
  }
 }
 // A parcel may unload while a neighbouring wall still occupies the same cells.
 return ()=>{
  const index=walls.indexOf(q)
  if(index<0)return
  walls.splice(index,1)
  for(const key of keys){
   const bucket=cells.get(key)!
   bucket.splice(bucket.indexOf(q),1)
   if(!bucket.length)cells.delete(key)
  }
 }
}
export function solid(x:number,z:number,w:number,d:number,height=6,tag='设施'){bounds(x-w*.5,x+w*.5,z-d*.5,z+d*.5,height,tag)}
export function obstacle(x:number,z:number,r:number,y=0,checkLimit=true){
 // Traversable portion of the site. World continues visually behind these limits.
 if(checkLimit && (x>23.55-r||x< -34.67+r||z>28.25-r||z< -349+r))return '街区边界'
 for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++){
  const c=cells.get(i*1000+j)
  if(!c)continue
  for(let k=0;k<c.length;k++){
   const q=c[k];if(q.height<y)continue
   let u=x-clamp(x,q.l,q.r),v=z-clamp(z,q.a,q.b)
   if(u*u+v*v<r*r)return q.tag
  }
 }
 return ''
}
export function clearLine(x:number,z:number,X:number,Z:number,r:number,y=0){
 let n=Math.ceil(Math.hypot(x-X,z-Z)/.22)
 for(let i=1;i<=n;i++)if(obstacle(lerp(x,X,i/n),lerp(z,Z,i/n),r,y,false))return false
 return true
}
export const roadJunctions=[-12,-81,-152,-235,-332]
// Signed distance along the walking path from an opening. Eastern transverse lane,
// the two southern service drives and the roundabout do not share the same width.
export function junction(side:number,z:number){
 return Math.min(Math.abs(z+12)-3.85,side<0?Math.min(Math.abs(z+81)-3.7,Math.abs(z+152)-4.6):Math.abs(z+235)-5,Math.abs(z+332)-12.2,31-z)
}
export function roadEdge(s:number,z:number){
 let base=plan.roadHalfWidth
 if(z>=-4&&z<30)base+=1.48*ramp((z+4)/10)+1.17*ramp((z-16)/12)**2
 const j=junction(s,z)
 return base+(j>0?Math.max(0,2.2-j)**2*.42:0)
}
export function section(s:number,z:number){
 const j=junction(s,z)
 const top=ramp(j/2.4)
 return {edge:roadEdge(s,z),top}
}
export function level(x:number,z:number){
 const ax=Math.abs(x),e=roadEdge(x,z),j=junction(x,z)
 let flat=ramp(j/2.4)
 const crown=.047*(1-ramp(ax/e))*ramp(j/3.1)
 if(ax<=e)return crown
 if(j<=0)return 0
 // Broken curb face in front of the gate and at crossings.
 const access=Math.max(ramp(1-Math.abs(z-16)/3),ramp(1-Math.abs(z+53)/3))
 const gutter=ramp((ax-e)/.085)*(.14-.123*access)
 return flat*(gutter+.123*access*ramp((ax-e)/1.75))
}
export function gateSolids(){
 for(const s of [-1,1]){
  solid(6.83*s,0,4.59,2.21,13,'拱门墙体')
  solid(13.77*s,0,2.5,2.2,10,'侧门墙体')
  for(const x of [6.01,8.26,13.98]){
   solid(x*s,0,2.23,5.07,2.33,'柱脚')
   solid(x*s,0,1.48,4.32,x>12?10:13,'门柱')
  }
  solid(s*24.18,0,10.62,8.69,5,'门卫室')
 }
 solid(0,-332,10.55,10.55,1.01,'环岛')
}
