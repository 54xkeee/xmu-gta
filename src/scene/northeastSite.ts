import plan from './northeast.json'
import type { Pad } from './landform'

// Matching keys in Blender, terrain and collisions. Pad centres sample the
// smoothed local road grade, including the two wings of Furong 4 as one.
export function northeastPads(grade:(x:number,z:number)=>number):Pad[]{
 return Object.entries(plan.pads).map(([id,p])=>({
  id:'NE_'+id,bounds:[p.bounds[0],p.bounds[1],p.bounds[2],p.bounds[3]],
  transition:p.transition,height:grade(p.sample[0],p.sample[1])
 }))
}
export const northeastWalls=plan.walls as [number,number,number,number,number][]
export function inNortheastWall(x:number,z:number,r:number){
 if(x<391-r||x>507+r||z>r||z< -571-r)return false
 return northeastWalls.some(([l,h,a,b])=>{
  const dx=Math.max(l-x,0,x-h),dz=Math.max(a-z,0,z-b)
  return dx*dx+dz*dz<r*r
 })
}

// Paint walkable stone under the open ground floors and across the
// service alleys using the shared terrain mask, including the F4 dogleg.
export function drawNortheastPaths(c:CanvasRenderingContext2D){
 c.save()
 c.fillStyle=c.strokeStyle='#0000e9'
 for(const [key,{bounds:[l,r,a,b]}] of Object.entries(plan.pads)){
  if(key==='F4')continue
  c.fillRect(l-3,a,r-l+4,b-a)
 }
 c.fillRect(409,-496,18,75)
 c.lineWidth=18
 c.beginPath()
 c.moveTo(397,-404)
 c.lineTo(417,-426)
 c.stroke()
 for(const [x,w,dx,dw] of [[462,45,5,482],[410,78,105,5],[404,130,112,5],
     [383,203,132,5],[382,285,134,5],[388,355,128,5],[424,429,91,5],[393,501,122,5]])
  c.fillRect(x,-w-dw,dx,dw)
 c.restore()
}
