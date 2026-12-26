import type { Pad } from './landform'
import plan from './southLab.json'

export function southLabPads(grade:(x:number,z:number)=>number):Pad[]{
 return Object.entries(plan.plots).map(([id,p])=>({
  id:'SouthLab_'+id,bounds:[p.bounds[0],p.bounds[1],p.bounds[2],p.bounds[3]],
  height:grade(p.sample[0],p.sample[1]),transition:p.transition
 }))
}

// Keep paving and transverse drives on the surface of the adaptive mesh.
// Draw before the surveyed street pass so paths never obscure lane paint.
export function southLabPaving(c:CanvasRenderingContext2D){
 c.fillStyle='#0000ff'
 for(const [x,w,dx,dw] of [
  [-326,89,21,9],[-323,36,8,118],[-316,148,172,6],[-316,33,174,6],
  [-282,39,20,109],[-262,71,4,7],[-239,39,6,109],[-206,39,11,109],
  [-199,65,8,7],[-209,90,8,8],[-149,35,7,120],[-157,114,9,7],
  [-345,334,7,13],[-341,70,5,14],[-435,328,32,18]
 ])c.fillRect(x,-w-dw,dx,dw)
}
