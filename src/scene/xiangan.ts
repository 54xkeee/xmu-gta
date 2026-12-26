import {northeastPads} from './northeastSite'
import {baminPads} from './baminPads'
import {northPads} from "./northCoreSite"
import {medPads} from './medSite'
import {hillRise,ridge,summit} from './medRidge'
import {oceanPads} from './oceanSite'
import {axisPads,stoneCrossing} from './axisSite'
import {southLabPads} from './southLabSite'
import {residencePads} from './nanguangSite'
import {furongPads} from './furongSite'
import vectors from './xiangan.json'
import {createLandform,mix,smooth,type CampusSurvey,type Pad} from './landform'
import {elevation,gradeAt} from './terrain'
import survey from './survey.json'

// The source DSM contains roof and canopy returns. A lower envelope followed
// by diffusion yields a shared, low-frequency grade at every intersection.
const {nx,nz,grid,ox,oz,spacing}=survey
function smoothRoads(){
 let field=Float32Array.from(grid,h=>h*.1)
 // Two sweeps limit the rise from every lower neighbour. DSM spikes then
 // cannot raise an isolated road sample by more than 1.8 m per 30 m cell.
 const rise=spacing*.06
 for(const dir of [1,-1])for(let n=0;n<field.length;n++){
  const k=dir===1?n:field.length-1-n
  if(n%nx)field[k]=Math.min(field[k],field[k-dir]+rise)
  if(n>=nx)field[k]=Math.min(field[k],field[k-dir*nx]+rise)
 }
 for(let pass=0;pass<6;pass++){
  const next=field.slice()
  for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){
   const k=j*nx+i
   const avg=(field[k-1]+field[k+1]+field[k-nx]+field[k+nx])*.25
   next[k]=mix(field[k],avg,.68)
  }
  field=next
 }
 return field
}
const filtered=smoothRoads()
export function roadGrade(x:number,z:number){
 const i=Math.max(0,Math.min(nx-1.001,(x-ox)/spacing))
 const j=Math.max(0,Math.min(nz-1.001,(z-oz)/spacing))
 const k=Math.floor(i)+nx*Math.floor(j),t=i%1
 const low=mix(filtered[k],filtered[k+1],t)
 const high=mix(filtered[k+nx],filtered[k+nx+1],t)
 const distance=Math.max(Math.abs(x)-14,-430-z,z-29)
 return mix(gradeAt(z),mix(low,high,j%1),smooth(distance/65))
}

// Crown and paving offsets are added separately by site.level(). The existing
// models were built on a 14 cm pavement above the floor of each named plot.
export const buildingPads:Pad[]=[
 ...residencePads(roadGrade),
 ...southLabPads(roadGrade),
 ...axisPads(roadGrade),
 ...oceanPads(roadGrade),
 ...medPads(roadGrade),
 ...northPads(roadGrade),
 ...baminPads(roadGrade),
 ...northeastPads(roadGrade),
 ...furongPads(roadGrade),
 {id:'labs',bounds:[-135,-31,-140,-35],height:elevation(-43,-82)+.14,transition:16},
 {id:'hemu-east',bounds:[-111,-33,-214,-178],height:elevation(-53,-190)+.14,transition:15},
 {id:'hemu-west',bounds:[-111,-33,-311,-236],height:elevation(-64,-264)+.14,transition:16},
 {id:'hemu-south',bounds:[-151,-126,-269,-191],height:elevation(-64,-264)+.14,transition:12},
 {id:'oval',bounds:[34,242,-175,-26],height:elevation(144,-37)+.14,transition:18},
 {id:'courts',bounds:[24,227,-308,-214],height:elevation(52,-250)+.14,transition:10},
]
const observatory=roadGrade(...summit)+hillRise
export const xiangan:CampusSurvey={
 id:'xiangan',relief:(x,z)=>ridge(x,z,observatory),roadGrade,pads:buildingPads,
 ...vectors as unknown as Pick<CampusSurvey,'boundary'|'roads'|'waters'>,
 roads:[...vectors.roads as unknown as CampusSurvey["roads"],stoneCrossing],
 fringe:180
}
export const land=createLandform(xiangan)
export function campusLimit(x:number,z:number,r=0){
 return land.blocked(x,z,r)
}
