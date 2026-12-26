import {receiveLampLight} from './jingxianLights'
import {mountLandscape} from './landscape'
import {gradeAt} from './terrain'
import * as T from 'three'
import {ramp,rand,world,pi,lerp,surface,wetness,darkness,V,texture,clockTime} from './engine'
import {setPavingSampler,section,level,roadEdge,plan,junction,solid,roadJunctions} from './site'
import {box,rod,make,bake} from './props'

type Point=[number,number,number]
class Patches{
 p:number[]=[];uv:number[]=[];c:number[]=[];i:number[]=[]
 add(pts:Point[],uv?:number[][],ao=1){
  const k=this.p.length/3
  const a=pts[0],b=pts[1],c=pts[2]
  const top=(b[2]-a[2])*(c[0]-a[0])>(b[0]-a[0])*(c[2]-a[2])
  for(let j=0;j<pts.length;j++){
   const [x,y,z]=pts[j];this.p.push(x,y,z)
   this.uv.push(...(uv?uv[j]:[x,-z]));this.c.push(ao,ao,ao)
   if(j>1)this.i.push(k,top?k+j-1:k+j,top?k+j:k+j-1)
  }
 }
 patch(l:number,r:number,a:number,b:number,extra=.0,ao=1){
  this.add([[l,level(l,a)+extra,a],[l,level(l,b)+extra,b],[r,level(r,b)+extra,b],[r,level(r,a)+extra,a]],undefined,ao)
 }
 finish(m:T.Material,name:string){
  if(!this.p.length)return
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  geo.setIndex(this.i);geo.computeVertexNormals();geo.computeBoundingSphere()
  const o=new T.Mesh(geo,m)
  o.name=name;o.receiveShadow=true;world.add(o)
  return o
 }
}
// Each half-metre row is made of trapezoids split from near left to far right.
// Reuse the GPU position buffers so a wheel on a curved kerb follows its actual
// triangular face. Paint, tactile strips and drain covers have no collision.
function indexPaving(meshes:T.Mesh[]){
 const rows=Array.from({length:698},()=>[] as {p:ArrayLike<number>,i:number}[])
 for(const mesh of meshes){
  const p=mesh.geometry.getAttribute('position').array
  for(let i=0;i<p.length;i+=12)rows[(p[i+2]+320)*2].push({p,i})
 }
 return (x:number,z:number)=>{
  const row=Math.min(rows.length-1,Math.floor((z+320)*2))
  const t=(z+320)*2-row
  for(const {p,i} of rows[row]){
   const left=lerp(p[i],p[i+3],t),right=lerp(p[i+9],p[i+6],t)
   if((x-left)*(x-right)>0)continue
   const diagonal=lerp(p[i],p[i+6],t)
   const h=lerp(p[i+1],p[i+7],t)
   if((x-diagonal)*(right-left)<0)
    return h+(x-diagonal)*(p[i+7]-p[i+4])/(p[i+6]-p[i+3])
   return h+(x-diagonal)*(p[i+10]-p[i+1])/(p[i+9]-p[i])
  }
  return gradeAt(z)
 }
}
const surfaces:T.MeshStandardMaterial[]=[]
function road(key:string,w:number,h:number,tint:number,r:number,norm:number,mult=1){
 const m=surface(new T.MeshStandardMaterial({color:tint,roughness:r,vertexColors:true}),key,w,h,norm)
 m.color.multiplyScalar(mult);surfaces.push(m)
 const inner=m.onBeforeCompile
 m.onBeforeCompile=(s,renderer)=>{
  inner(s,renderer)
  s.uniforms.wet=wetness;s.uniforms.t=clockTime
  s.vertexShader='varying vec3 roadP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroadP=position;')
  s.fragmentShader='varying vec3 roadP;uniform float wet,t;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  vec2 street=roadP.xz;
  // Vary the albedo over long distances. Mud at the gutter, irregular rain runoff.
  vec3 detail=texture2D(map,(street+vec2(29.,17.))*.061).rgb;
  float patchiness=detail.g*.85+.11*sin(street.y*1.24+sin(street.x*2.3))+.045*cos(street.x*5.7);
  float gutter=(1.-smoothstep(.01,.77,abs(abs(street.x)-6.02)))*.68;
  float water=wet*smoothstep(.30,.56,patchiness+.25*gutter);
  float dirt=1.-.43*gutter;
  diffuseColor.rgb*=dirt*mix(.87,1.13,smoothstep(.02,.58,detail.g))*(1.-.33*wet-.22*water);
  `).replace('normal=normalize(tbn*vec3(slope,',`
  slope*=1.-water*.93;
  normal=normalize(tbn*vec3(slope,`).replace('#include <clearcoat_normal_fragment_maps>',`
    #include <clearcoat_normal_fragment_maps>
    roughnessFactor=mix(roughnessFactor,0.115,water*.88+.12*wet);
  `)
 }
 m.customProgramCacheKey=()=>'roadPBR02'
 return receiveLampLight(m,darkness)
}
export function streets(){
 const tar=road('tarmac',5.95,5.95,0xd1d2d5,.92,.62,1.12)
 const pad=road('sidewalk',3.66,3.66,0xcac8c4,.83,.85,1.14)
 const lane=road('setts',4.94,3.58,0xd4d4d4,.76,.82,1.12)
 const concrete=road('cut',1.8,1.8,0xc2bcb5,.87,.51),lawn=road('grass',4.25,4.25,0x9ec772,.99,.94,1.13)
 const asphalt=new Patches(),roadway=new Patches(),paths=new Patches(),fields=new Patches(),curbs=new Patches(),white=new Patches(),yellow=new Patches(),gutter=new Patches()
 const edgeBlocks=new T.Group()
 const service= (s:number,z:number)=>junction(s,z)<=0
 for(const s of [-1,1]){
  for(let idx=-640;idx<58;idx++){
   const z=idx/2,Z=z+.5,E=roadEdge(s,z),F=roadEdge(s,Z)
   const p=(d:number,v:number,h=0):Point=>{
    // Outer row meets the metre-grid terrain. Its midpoint must lie on
    // the same straight edge even where the shoulder curves in elevation.
    const y=d===32&&!Number.isInteger(v)
     ?(level(d*s,v-.5)+level(d*s,v+.5))*.5:level(d*s,v)
    return [s*d,y+h,v]
   }
   const strip=(g:Patches,left:number,farLeft:number,right:number,farRight:number,ao=1,off=0)=>{
    const n=left>=13.8?Math.ceil((right-left)/1.4):1
    for(let i=0;i<n;i++){
     const t=i/n,u=(i+1)/n
     g.add([p(lerp(left,right,t),z,off),p(lerp(farLeft,farRight,t),Z,off),
            p(lerp(farLeft,farRight,u),Z,off),p(lerp(left,right,u),z,off)],undefined,ao)
    }
   }
   const cross=service(s,z+.25)
   const roadMat=z>=-2?asphalt:roadway
   strip(roadMat,0,0,E-.38,F-.38)
   strip(gutter,E-.38,F-.38,E,F,.84)
   if(!cross){
    const topZ=level(s*(E+.1),z)-gradeAt(z),topF=level(s*(F+.1),Z)-gradeAt(Z)
    const a=[p(E,z),p(F,Z),p(F+.085,Z),p(E+.085,z)] as Point[]
    curbs.add(a,[[0,0],[.5,0],[.5,topF],[0,topZ]],.78)
    strip(curbs,E+.085,F+.085,E+.34,F+.34,.82+.16*rand())
    if(idx%2===0&&E<12&&topZ>.04)box(edgeBlocks,0x565451,(E+.21)*s,gradeAt(z)+topZ+.0006,z,.235,.002,.009)
    strip(paths,E+.34,F+.34,E+1.77,F+1.77,.95)
    strip(paths,E+1.77,F+1.77,13.8,13.8,1)
   }else{
    // Keep identical vertices on the kerb and the flush crossing.
    strip(roadMat,E,F,E+.085,F+.085)
    strip(roadMat,E+.085,F+.085,E+.34,F+.34)
    strip(roadMat,E+.34,F+.34,E+1.77,F+1.77)
    strip(roadMat,E+1.77,F+1.77,13.8,13.8)
   }
   const verge=cross?asphalt:z>=-6?paths:fields
   if(s<0){
    const serviceDrive=!cross&&z< -21&&z> -157
    // Route from the service drive and sidewalk to the lab and Hemu
    // stairs. Reuse the existing triangles for rain, grade and contact.
    const lobby=(z>=-62&&z<-56)||(z>=-119&&z<-113)||(z>=-101&&z<-63)
    const hemu=z>=-277&&z<-271
    const labEdge=(serviceDrive&&lobby)||hemu?paths:verge
    strip(hemu?paths:verge,13.8,13.8,21.6,21.6)
    strip(serviceDrive?asphalt:labEdge,21.6,21.6,26.6,26.6)
    strip(labEdge,26.6,26.6,31,31)
    strip(labEdge,31,31,31.8,31.8)
    strip(serviceDrive?paths:labEdge,31.8,31.8,32,32)
   }else{
    strip(verge,13.8,13.8,24,24)
    strip(verge,24,24,32,32)
   }
   if(z< -20&&!cross&&junction(s,z)>4.5&&z> -316){
    strip(white,5.59,5.59,5.714,5.714,.89,.005)
    if(s===1&&Math.abs(idx)%20<8)strip(yellow,-.066,-.066,.066,.066,.85,.006)
   }
  }
 }
 // Worn zebra paint. Split at road crown to avoid floating or clipping.
 for(let z of [17.2,-4.45,-19.25,-53,-73,-144,-160,-233,-314]){
  const half=z>0?8:5.83
  for(let i=-Math.floor(half/.86);i<=Math.floor(half/.86);i++){
   const x=i*.86
   for(let k=0;k<6;k++){
    let a=z-1.65+k*.55
    white.patch(x-.223,x+.223,a,a+.55,.009,.73+.19*rand())
   }
  }
 }
 // Sha Mei Road crosses the outer approach.
 const city=new Patches()
 for(const [a,b] of [[29,38],[38,40],[40,49],[49,69]]){
  city.add([[-150,0,a],[-150,0,b],[150,0,b],[150,0,a]])
 }
 for(let i=-25;i<25;i++)for(let z of [31.78,34.92,43.08,46.18]){
  const x=i*6;white.add([[x,.007,z],[x,.007,z+.11],[x+2.9,.007,z+.11],[x+2.9,.007,z]])
 }
 city.finish(tar,'沙美路')
 const paving=indexPaving([
  asphalt.finish(tar,'Approach')!,roadway.finish(lane,'敬贤路 • granite slabs')!,paths.finish(pad,'Sidewalk')!,
  fields.finish(lawn,'Verges')!,curbs.finish(concrete,'Kerbstones')!,gutter.finish(concrete,'Channels')!
 ])
 const worn=surface(new T.MeshStandardMaterial({color:0xf8ecd3,vertexColors:true,roughness:.83}),'cut',.78,.78,.46)
 receiveLampLight(worn,darkness)
 worn.color.multiplyScalar(1.52)
 white.finish(worn,'Zebra crossings');let ypaint=worn.clone();ypaint.onBeforeCompile=worn.onBeforeCompile;ypaint.customProgramCacheKey=worn.customProgramCacheKey
 ypaint.color.setHex(0xffcc66);yellow.finish(ypaint,'Median')
 const tactile=new Patches(),caps=new Patches()
 for(const s of [1,-1]){
  for(let idx=-895;idx<70;idx++){
   const z=idx*.36,Z=z+.354
   if(junction(s,z)<.5||junction(s,Z)<.5||z< -318)continue
   const x=s*(9.35+1.5*ramp((z+5)/10))
   tactile.patch(x-.18,x+.18,z,Z,.006,.84+.14*rand())
   if(junction(s,z)>1.12){
    for(const q of [-.128,-.043,.043,.128])caps.patch(x+q-.016,x+q+.016,z+.022,Z-.024,.013)
   }else{
    for(let k=-1;k<=1;k++)for(let j=0;j<3;j++)rod(edgeBlocks,0xe9ad56,.018,[x+k*.106,level(x,z+j*.11)+.008,z+.04+j*.11],[x+k*.106,level(x,z+j*.11)+.017,z+.04+j*.11])
   }
  }
 }
 const tactileMat=surface(new T.MeshStandardMaterial({color:0xdaa054,roughness:.88,vertexColors:true}),'cut',1,1,.55)
 receiveLampLight(tactileMat,darkness)
 tactileMat.color.multiplyScalar(1.53);tactile.finish(tactileMat,'Tactile slabs')
 caps.finish(receiveLampLight(new T.MeshStandardMaterial({color:0xe9b96d,roughness:.91}),darkness),'Raised strips')
 const metal=0x484849
 for(let s of [-1,1])for(let z=21;z> -324;z-=13){
  if(junction(s,z)<2.4)continue
  const x=s*(roadEdge(s,z)-.198)
  box(edgeBlocks,0x242526,x,gradeAt(z)+.005,z,.332,.014,.662)
  for(let i=-6;i<=6;i++)box(edgeBlocks,metal,x,gradeAt(z)+.016,z+i*.05,.302,.016,.024)
  for(let u of [-.155,0,.155])box(edgeBlocks,metal,x+u,gradeAt(z)+.016,z,.014,.018,.644)
 }
 for(let z=7;z> -322;z-=22.8){
  if(junction(-1,z)<4)continue
  const x=(Math.round(z)%2?-1:1)*4.57
  const h=level(x,z)
  for(let [r,c,k] of [[.365,0x514e4b,.014],[.341,0x252525,.018],[.329,0x555350,.02],[.119,0x302e2d,.022]])rod(edgeBlocks,c,r,[x,h-.018,z],[x,h+k,z])
  for(let i=0;i<36;i++){
   let a=i*Math.PI/18
   box(edgeBlocks,metal,x+.242*Math.cos(a),h+.023,z+.242*Math.sin(a),.112,.008,.008).rotation.y=-a
  }
 }
 // The central planting bed shares the radius of the ring collision hull.
 const ring=gradeAt(plan.ring.z)
 rod(edgeBlocks,0xb9b4a2,plan.ring.radius,[0,ring-.35,plan.ring.z],[0,ring+.23,plan.ring.z])
 rod(edgeBlocks,0x627f3e,plan.ring.radius-.19,[0,ring+.22,plan.ring.z],[0,ring+.28,plan.ring.z])
 bake(edgeBlocks)
 setPavingSampler(paving)
 mountLandscape()
}
