import type {Pad,Road} from './landform'
import plan from './centralAxis.json'

export function axisPads(grade:(x:number,z:number)=>number):Pad[]{
 return Object.entries(plan.plots).map(([key,{bounds,transition}])=>{
  const [l,r,a,b]=bounds
  return {id:'Axis_'+key,bounds:[l,r,a,b],height:grade((l+r)/2,(a+b)/2),transition}
 })
}

export const stoneCrossing:Road={
 name:'芙蓉湖步行',bridge:true,width:5.4,points:plan.bridge.map(([x,z])=>[x,z])
}

export const axisMounted={value:0}
export function axisPaving(c:CanvasRenderingContext2D){
 c.fillStyle='#0000ff'
 for(const [id,plot] of Object.entries(plan.plots)){
  const [l,r,a,b]=plot.bounds
  if(id==='Statue'||id==='Gate')continue
  for(const [x,w] of [[l,a],[r,a]])c.fillRect(x-4,w,8,b-a)
  for(const z of [a,b])c.fillRect(l,z-4,r-l,8)
  for(const [owner,u,v,left,right] of plan.blocks){
   if(owner!==id)continue
   c.fillRect(+u-7,-Number(right),7,Number(right)-Number(left))
   c.fillRect(+v,-Number(right),6,Number(right)-Number(left))
  }
 }
 for(const [x,w,d,l] of [
  [-285,818,25,60],[-341,804,29,89],[-186,835,35,26],
  [-144,753,12,141],[-153,893,16,64],[14,793,28,153],[-31,724,77,8],
  [-147,724,20,9],[-146,592,13,69],[-133,652,14,38],[-320,537,12,221],
  [-185,551,10,199],[-378,1028,18,89],[-350,945,19,74]
 ])c.fillRect(x,-w-l,d,l)
 // The ceremonial walk points along the surveyed gate and memorial,
 // rather than following the Cartesian axes of the map.
 c.strokeStyle='#0000ff'
 c.lineWidth=46
 c.beginPath()
 c.moveTo(-496,-811.4);c.lineTo(-373.6,-832.1);c.lineTo(-311,-845.5)
 c.stroke()
}
