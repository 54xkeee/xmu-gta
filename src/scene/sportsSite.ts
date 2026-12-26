import plan from './sports.json'
import { elevation } from './terrain'

// All placements are in metres. The stadium and courts sit on separate
// surveyed pads. A 12 mm cap leaves the top row above the grass at its lip.
export const stadium = elevation(144, -37) + .14 + .012
export const courts = elevation(52, -250) + .14
export const sportsMounted = { value: 0 }
export const sportsWalls = plan.walls as [number,number,number,number,number][]

// A save may load before the district decodes. Check the same fixed walls
// in that case instead of trapping the player once the seats have arrived.
export function sportsBlockedOnLoad(x:number,z:number,r:number){
 if(x<24-r||x>244+r||z> -32+r||z< -307-r)return false
 return sportsWalls.some(([l,h,a,b])=>{
  const dx=Math.max(l-x,0,x-h), dz=Math.max(a-z,0,z-b)
  return dx*dx+dz*dz<r*r
 })
}

export function sportsFloor(x:number,z:number){
 if(!sportsMounted.value||x<25||x>242)return
 const w=-z
 if(w>=216&&w<=305&&((x>=26&&x<=120)||(x>=155&&x<=225)))return courts+.035
 if(w>=26&&w<=34&&x>=80&&x<=196)return stadium
 if(w>=34&&w<42&&x>=89.4&&x<=186.6)return stadium
 if(w<34||w>172)return
 if(w<=52.22){
  for(const centre of plan.ramps)
   if(Math.abs(x-centre)<=1.9)return stadium-.15*Math.max(0,Math.min(17,w-35))
 }
 if(x>=89.4&&x<=186.6&&w>=42&&w<=62){
  if(w<52)return stadium
  return stadium-.15*Math.min(20,1+Math.floor((w-52)*2.5+1e-8))
 }
 const dx=Math.max(0,Math.abs(x-138)-42.195)
 let r=Math.hypot(dx,w-112)
 // The 120 straight chords of each curved riser sit up to 5 mm inside
 // the ideal circle. Only test the nearest chord in that narrow strip.
 if(dx>0&&r>50.99&&r<59.11){
  const edge=51+.9*Math.round((r-51)/.9)
  if(r<edge&&r>edge-.006){
   const start=Math.asin(6.405/edge)
   const step=(Math.PI-start)/120
   const angle=Math.atan2(dx,112-w)-start
   const mid=(Math.floor(angle/step)+.5)*step
   if(angle>=0&&r*Math.cos(angle-mid)>=edge*Math.cos(step*.5))r=edge
  }
 }
 if(r<51)return stadium-3
 if(r<=60)return stadium+.3*(Math.min(9,Math.floor((r-51)/.9+1e-8))-9)
}

// The game keeps its adaptive terrain tiles alive across district loads.
// Cut only the grass over the bowl and the four garage approaches. Every
// exposed face, including the sides of the stairs, belongs to the GLB.
export const sportsCut = `
 if (sportsReady > 0.0 && ground.x > 34.0 && ground.x < 242.0 &&
     ground.y < -34.0 && ground.y > -172.0) {
   vec2 q = vec2(max(abs(ground.x-138.0)-42.195,0.0),ground.y+112.0);
   if (dot(q,q) < 59.9*59.9) discard;
   if (ground.y < -35.0 && ground.y > -52.1 &&
       (${plan.ramps.map(x=>'abs(ground.x-'+x+') < 1.78').join(' || ')})) discard;
   if (ground.y < -52.0 && ground.y > -61.0 &&
       ground.x > 89.4 && ground.x < 186.6) discard;
 }
`
