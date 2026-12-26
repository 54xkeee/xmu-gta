import * as T from 'three'
import {axisMounted} from './axisSite'
import plan from './centralAxis.json'

// One persistent draw on the East Gate approach. Render to the same survey
// and roof elevations as the streamed courts. No additional GLB request.
export function axisSkyline(){
 const position:number[]=[],tone:number[]=[]
 type Pt=[number,number,number]
 function face(color:number,a:Pt,b:Pt,c:Pt,d?:Pt){
  const tint=new T.Color(color)
  for(const point of d?[a,b,c,a,c,d]:[a,b,c]){
   position.push(...point)
   tone.push(tint.r,tint.g,tint.b)
  }
 }
 for(const [i,row] of plan.blocks.entries()){
  const [key,...values]=row
  const [l,r,a,b,n]=values as number[]
  const base=(plan.grade as Record<string,number>)[key]
  const top=base+n*4.08+.36
  const over=i===0?3.16:key==='Library'?2.48:1.92
  const e=(r-l)/2,d=(b-a)/2,u=l+e,v=a+d
  const crest=top+.31+Math.min(5.9,Math.min(e,d)*.326)
  for(const s of [-1,1]){
   const x=u+s*(e+over),z=-v+s*(d+over)
   const w1=-v-d-over,w2=-v+d+over
   const x1=l-over,x2=r+over
   const t=Math.max(0,d-e),y=Math.max(0,e-d)
   face(0xbb563c,[x,top,w1],[x,top,w2],[u+s*y,crest,-v+t],[u+s*y,crest,-v-t])
   face(0xbb563c,[x1,top,z],[x2,top,z],[u+y,crest,-v+s*t],[u-y,crest,-v+s*t])
   face(0xe5d8c4,[x,top-.85,w1],[x,top-.85,w2],[x,top,w2],[x,top,w1])
   face(0xe5d8c4,[x1,top-.85,z],[x2,top-.85,z],[x2,top,z],[x1,top,z])
   const X=u+s*e,Z=-v+s*d
   face(0xc8bbb0,[X,base-1,-a],[X,base-1,-b],[X,top,-b],[X,top,-a])
   face(0xc8bbb0,[l,base-1,Z],[r,base-1,Z],[r,top,Z],[l,top,Z])
   for(let j=0;j<n;j++){
    const h=base+4.08*j+1.03
    face(0x586674,[X+.23*s,h,-a-1],[X+.23*s,h,1-b],[X+.23*s,h+2.46,1-b],[X+.23*s,h+2.46,-a-1])
    face(0x586674,[l+1,h,Z+.23*s],[r-1,h,Z+.23*s],[r-1,h+2.46,Z+.23*s],[l+1,h+2.46,Z+.23*s])
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(tone,3))
 geometry.computeVertexNormals()
 const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 class Skyline extends T.LOD{
  override update(){mesh.visible=!axisMounted.value}
 }
 const group=new Skyline()
 group.name='Dewang skyline'
 group.add(mesh)
 return group
}
