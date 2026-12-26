import plan from './furong.json'
import type { Pad } from './landform'

// A stepped outline follows the oblique dormitories without reaching the
// centreline of Qunxian North Road or the approaches to the west bridge.
export function furongPads(grade:(x:number,z:number)=>number):Pad[]{
 const height=grade(351,-399)
 return [
  {id:'lin',bounds:[102,213,-412,-355],height:grade(206,-404),transition:16,roadBlend:3},
  {id:'furong-1a',bounds:[307,328,-392,-359],height,transition:8},
  {id:'furong-1b',bounds:[328,344,-409,-336],height,transition:7},
  {id:'furong-2',bounds:[344,361,-420,-336],height,transition:7},
  // Recess the outline opposite the southern arcade of building 4.
  {id:'furong-3',bounds:[361,388,-495,-427],height,transition:9},
  {id:'furong-link',bounds:[361,379,-427,-393],height,transition:9},
  {id:'furong-2b',bounds:[361,388,-393,-351],height,transition:9},
 ]
}

// Rotated buildings and gallery posts use their own local axes. Expanding
// an axis-aligned box would close the entire path between buildings 1 and 2.
const boxes=plan.walls.map(([x,y,w,d,a,h])=>({
 x,y,w:w/2,d:d/2,c:Math.cos(a),s:Math.sin(a),h,
}))
const regions=new Map<number,typeof boxes>()
for(const q of boxes){
 const reach=Math.abs(q.c)*q.w+Math.abs(q.s)*q.d
 for(let i=Math.floor((q.x-reach)/8);i<=Math.floor((q.x+reach)/8);i++){
  if(!regions.has(i))regions.set(i,[])
  regions.get(i)!.push(q)
 }
}
let active=0
export function reserveFurong(){
 active++
 return ()=>{active--}
}
export function furongBlocked(x:number,z:number,r:number,above=0,restore=false){
 if((!active&&!restore)||x<100-r||x>390+r||z> -335+r||z< -496-r)return false
 for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++){
  const list=regions.get(i)
  if(!list)continue
  for(const q of list){
   if(above>q.h)continue
   const u=x-q.x,v=-z-q.y
   const dx=Math.max(0,Math.abs(q.c*u+q.s*v)-q.w)
   const dy=Math.max(0,Math.abs(q.c*v-q.s*u)-q.d)
   if(dx*dx+dy*dy<r*r)return true
  }
 }
 return false
}

// Paint the approach paths directly on the terrain, outside the raised
// stone plaza. The bus pull-off tapers at both ends along the road tangent.
export function drawFurongPaths(c:CanvasRenderingContext2D){
 c.strokeStyle='#0000ef'
 c.lineWidth=4
 for(const route of [
  [[146,-325],[146,-357]],[[181,-334],[181,-357]],
  [[224,-342],[241,-351],[268,-365],[287,-378],[305,-396],[318,-411],[332,-431],[340,-450],[350,-481]],
  [[286,-377],[302,-361],[319,-348],[339,-332]],
  [[319,-348],[338,-368],[354,-386],[376,-412]],
  [[304,-395],[319,-409],[337,-427],[356,-449],[364,-487]],
  [[337,-445],[355,-438],[376,-416]],
 ]){
  c.beginPath()
  for(const [x,z] of route)c.lineTo(x,z)
  c.stroke()
 }
 c.fillStyle='#ff0000'
 c.beginPath()
 for(const [x,z] of [[246,-359],[252,-359],[265,-366],[277,-377],[280,-385]])
  c.lineTo(x,z)
 c.fill()
}
