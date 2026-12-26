import plan from './nanguang.json'
import type { Pad } from './landform'

// Coordinates in the contact schedule use glTF X/Z. Only the entrance
// centre is stored as a positive westing to match the architectural drawing.
export function residencePads(grade:(x:number,z:number)=>number):Pad[]{
 return Object.entries(plan.pads).map(([id,p])=>({
  id:'Nanguang_'+id,bounds:[p.bounds[0],p.bounds[1],p.bounds[2],p.bounds[3]],
  transition:p.transition,height:grade(p.sample[0],p.sample[1])
 }))
}

export const nanguangWalls=plan.walls as [number,number,number,number,number][]
export function inResidenceWall(x:number,z:number,r:number){
 if(x<269-r||x>400+r||z>r||z< -328-r)return false
 return nanguangWalls.some(([l,h,a,b])=>{
  const dx=Math.max(l-x,0,x-h),dz=Math.max(a-z,0,z-b)
  return dx*dx+dz*dz<r*r
 })
}

// Footpaths are painted on the actual terrain triangles so the slopes
// between the three terraces always match the walking and cycling surface.
export function drawNanguangPaths(c:CanvasRenderingContext2D){
 c.fillStyle='#0000ed'
 for(const [x,w,dx,dw] of [
   [302,0,11,184],[338,0,10,184],[374,0,10,128],
   [269,54,128,6],[269,123,106,5],[269,183,113,10],
   [279,191,7,96],[277,254,18,48],[296,189,28,78],
   [309,248,11,46],[316,267,68,6],[348,272,34,48],
   [374,128,7,66]
 ]){
  c.fillRect(x,-w-dw,dx,dw)
 }
 c.beginPath()
 c.moveTo(286,-300)
 c.lineTo(265,-319)
 c.lineWidth=7
 c.strokeStyle=c.fillStyle
 c.stroke()
}

// Use the existing terrain pass for square-jointed stone paving and warm
// bands beneath the six canopy lamps. Both follow the terrain at every LOD.
export const nanguangActive={value:0}
export const nanguangPaving=`
 if (ground.x>269. && ground.x<402. && ground.y<1. && ground.y> -330. && path.b>.001) {
    vec2 fw=max(fwidth(ground),vec2(.002));
    vec2 joint=abs(fract(ground/1.2+.5)-.5)*1.2;
    vec2 grout=1.-smoothstep(vec2(.009),vec2(.009)+fw,joint);
    float seam=max(grout.x,grout.y)*(1.-smoothstep(.04,.27,max(fw.x,fw.y)));
    float accent=1.-smoothstep(.11,.11+fw.y,abs(fract(ground.y/7.2+.5)-.5)*7.2);
    vec3 slab=mix(vec3(.36,.34,.31),vec3(.26,.118,.079),accent);
    shoulder=mix(turf,slab*(.81+tar.r*.84)*(1.-.48*seam),path.b);
    if(nanguangActive>0. && nanguangNight>0. && ground.y< -258. && ground.y> -301.2){
       vec2 local=vec2((ground.x-291.)/7.,(mod(-ground.y-258.,7.2)-3.6)/5.);
       float lightPool=1.-smoothstep(.08,1.08,dot(local,local));
       totalEmissiveRadiance+=nanguangNight*lightPool*shoulder*vec3(.88,.49,.21);
    }
 }
`
