import type {Pad} from './landform'
import plan from './ocean.json'

export function oceanPads(grade:(x:number,z:number)=>number):Pad[]{
 return [
  {id:'NCD',bounds:[-420,-344,-185,-36],height:grade(-374,-104),transition:5},
  {id:'XP',bounds:[-306,-196,-272,-190],height:grade(-251,-228),transition:13},
  {id:'JQ',bounds:[-143,-34,-466,-368],height:grade(-93,-416),transition:11},
  {id:'ZLQ',bounds:[-308,-208,-475,-341],height:grade(-263,-414),transition:13},
 ]
}

// Occupied rectangles are rotated in the same local frame as the walls.
// This keeps the paths between the oblique lab wings and the creek open.
export function oriented([x,y,w,d,a,h]:number[]){
 const c=Math.cos(a),s=Math.sin(a)
 return {x,y,w:w/2,d:d/2,c,s,h}
}
type Box=ReturnType<typeof oriented>
export function within(q:Box,x:number,z:number,r:number){
 const u=x-q.x,v=-z-q.y
 const du=Math.max(0,Math.abs(q.c*u+q.s*v)-q.w)
 const dv=Math.max(0,Math.abs(q.c*v-q.s*u)-q.d)
 return du*du+dv*dv<=r*r
}
const buckets=new Map<number,Box[]>()
const cell=(n:number)=>Math.floor(n/12)
for(const q of plan.walls.map(oriented)){
 const span=Math.abs(q.c)*q.w+Math.abs(q.s)*q.d
 for(let i=cell(q.x-span);i<=cell(q.x+span);i++){
  if(!buckets.has(i))buckets.set(i,[])
  buckets.get(i)!.push(q)
 }
}
let active=0
export function reserveOcean(){
 active++
 return ()=>{active--}
}
export function oceanBlocked(x:number,z:number,r:number,above=0,restore=false){
 if((!restore&&!active)||x< -420-r||x> -34+r||z> -36+r||z< -512-r)return false
 for(let i=cell(x-r);i<=cell(x+r);i++){
  const list=buckets.get(i)
  if(list?.some(q=>above<=q.h&&within(q,x,z,r)))return true
 }
 return false
}

// A load failure leaves the original rails visible. Neither the drivable
// deck nor its physical limits change when switching to stone balusters.
let fallback:{visible:boolean}|undefined
let mounted=0
export function registerOceanRails(group:{visible:boolean}){
 fallback=group
 fallback.visible=!mounted
}
export function showOceanRails(){
 mounted++
 if(fallback)fallback.visible=false
 return ()=>{
  mounted--
  if(fallback)fallback.visible=!mounted
 }
}

export function drawOceanPaths(c:CanvasRenderingContext2D){
 function path(points:number[][],w=4){
  c.strokeStyle='#0000ef'
  c.lineWidth=w
  c.beginPath()
  for(const [x,z] of points)c.lineTo(x,z)
  c.stroke()
 }
 path([[-173,-486],[-187,-493],...plan.bank.map(([x,z])=>[x,z+2.03]),[-340,-494],[-349,-491]],3.6)
 path([[-172,-416],[-131,-416]],8)
 path([[-332,-231],[-295,-231]],8)
 path([[-333,-125],[-351,-125]],8)
 path([[-175,-356],[-196,-357],[-208,-388],[-217,-403],[-246,-400]],6)
 path([[-216,-500],[-216,-487],[-233,-462],[-233,-332],[-239,-300]],4)
 path([[-346,-447],[-314,-450],[-310,-459],[-291,-461]],5)
 for(const route of plan.paths)path(route,4.7)
 for(const [x,z,length] of [[-64,-355,121],[-105,-347,126],[-226,-166,134],
     [-267,-166,133],[-373,-34,163]])path([[x,z],[x,z-length]],4)
}
