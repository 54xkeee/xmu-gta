import type {Pad} from './landform'
import {hillRise,summit,trail} from './medRidge'
import plan from './med.json'

export function medPads(grade:(x:number,z:number)=>number):Pad[]{
 const clinic=grade(-356,-1252),forum=grade(-518,-1407)
 return [
  {id:'OBS',bounds:[-72,-47,-1279,-1250],height:grade(...summit)+hillRise,transition:2},
  {id:'ZJ',bounds:[-60,34,-1220,-1175],height:grade(-7,-1164),transition:9},
  {id:'ZJ-N',bounds:[5,34,-1175,-1109],height:grade(-7,-1164),transition:9},
  {id:'ZH',bounds:[-105,-53,-1366,-1319],height:grade(-80,-1344),transition:10},
  {id:'ZX',bounds:[-206,-124,-1369,-1288],height:grade(-165,-1330),transition:9},
  {id:'YJ',bounds:[-223,-173,-1269,-1193],height:grade(-201,-1234),transition:10},
  {id:'HC',bounds:[-408,-277,-1347,-1184],height:clinic,transition:5},
  {id:'HC-N',bounds:[-277,-267,-1347,-1270],height:clinic,transition:10},
  {id:'AL',bounds:[-229,-131,-1519,-1428],height:grade(-186,-1477),transition:10},
  {id:'CZ',bounds:[-303,-249,-1526,-1450],height:grade(-275,-1484),transition:9},
  {id:'CY',bounds:[-380,-323,-1544,-1466],height:grade(-351,-1494),transition:8},
  {id:'CW',bounds:[-452,-391,-1510,-1427],height:grade(-422,-1476),transition:8},
  {id:'INT',bounds:[-564,-508,-1454,-1368],height:forum,transition:7},
  {id:'INT-N',bounds:[-508,-462,-1454,-1392],height:forum,transition:7},
  {id:'KG',bounds:[-566,-513,-1509,-1455],height:forum,transition:9},
 ]
}

export type Zone={id:string;x:number;y:number;w:number;d:number;c:number;s:number;h:number}
export function zone(record:(string|number)[]):Zone{
 const [x,y,w,d,a,h]=record.slice(1) as number[]
 return {id:record[0] as string,x,y,w:w/2,d:d/2,c:Math.cos(a),s:Math.sin(a),h}
}
export function intersects(q:Zone,x:number,z:number,r:number){
 const u=x-q.x,v=-z-q.y
 const du=Math.max(0,Math.abs(u*q.c+v*q.s)-q.w)
 const dv=Math.max(0,Math.abs(v*q.c-u*q.s)-q.d)
 return du*du+dv*dv<=r*r
}

const buckets=new Map<number,Zone[]>()
const cell=(x:number)=>Math.floor(x/12)
for(const q of plan.walls.map(zone)){
 const span=Math.abs(q.c)*q.w+Math.abs(q.s)*q.d
 for(let i=cell(q.x-span);i<=cell(q.x+span);i++){
  if(!buckets.has(i))buckets.set(i,[])
  buckets.get(i)!.push(q)
 }
}
let active=0
export function reserveMed(){
 active++
 return ()=>{active--}
}
export function medBlocked(x:number,z:number,r:number,above=0,restore=false){
 if((!active&&!restore)||x>35+r||x< -596-r||z> -1107+r||z< -1545-r)return false
 for(let i=cell(x-r);i<=cell(x+r);i++){
  if(buckets.get(i)?.some(q=>q.h>=above&&intersects(q,x,z,r)))return true
 }
 return false
}

export function drawMedPaths(c:CanvasRenderingContext2D){
 const path=(pts:readonly (readonly number[])[],width:number)=>{
  c.beginPath()
  for(const [x,z] of pts)c.lineTo(x,z)
  c.strokeStyle='#0000ef'
  c.lineWidth=width
  c.stroke()
 }
 path([[-6,-1204],[-2,-1227],[-6,-1256],...Array.from({length:143},(_,k)=>trail(k/142)),[-69,-1262.4]],3.2)
 for(const route of plan.paths)path(route,4.6)
 for(const [name,...values] of plan.entries){
  if(name==='OBS')continue
  const [x,y,a]=values as number[]
  path([[x,-y],[x+Math.sin(a)*13,-y+Math.cos(a)*13]],7)
 }
 for(const pts of [
  [[-334,-1416],[-346,-1442],[-352,-1477]],
  [[-143,-1392],[-129,-1373],[-116,-1342],[-120,-1287],[-142,-1240],[-152,-1164]],
  [[-548,-1335],[-569,-1370],[-571,-1447],[-566,-1489]],
  [[-364,-1151],[-361,-1214],[-361,-1274],[-349,-1374],[-350,-1411]],
  [[-432,-1215],[-417,-1252],[-382,-1265]],
  [[-254,-1414],[-246,-1449],[-242,-1483],[-238,-1536]],
  [[-236,-1221],[-147,-1238],[-121,-1227],[-85,-1223],[-37,-1217],[-6,-1204]],
  [[-54,-1398],[-61,-1378],[-72,-1357]],
  [[-196,-1401],[-180,-1378],[-167,-1370],[-149,-1360]],
 ])path(pts,4.5)
}
