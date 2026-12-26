import {northeastDistrict,prepareNortheast} from './northeast'
import {baminDistrict,prepareBamin} from './bamin'
import {northCoreDistrict,prepareNorthCore} from './northCore'
import {medDistrict,prepareMed} from './med'
import {oceanDistrict,prepareOcean} from './ocean'
import {axisDistrict,prepareAxis} from './axis'
import {southLabDistrict,prepareSouthLab} from './southLab'
import {prepareSports,sportsDistrict} from './sports'
import {nanguangDistrict,prepareNanguang} from './nanguang'
import {furongDistrict,prepareFurong} from './furong'
import * as T from 'three'
import { world, cam, renderer, loader, prepare, normalSurfaces, glow, texture, sheet, darkness, wetness } from './engine'
import {elevation} from './terrain'
import south from './jingxianSouth.json'
import {addWalkSurface,bounds,obstacle} from './site'
import {streamDistricts,type District} from './stream'

Object.assign(normalSurfaces, {
 CampusPearl: ['campus-granite', 4.16, 3.57, .62],
 CampusRed: ['campus-brick', 1.91, 1.49, .5],
 CampusTiles: ['campus-roof', 2.16, 2.33, 1.03],
 CampusCut: ['cut', 1.63, 1.63, .36],
 CampusPale: ['cut', 2.86, 2.86, .17],
 CampusPiers: ['masonry', 3.5, 3.5, .35],
})

// Independent, view-dependent interiors behind the opaque glass. Local UVs span a
// single opening. The linear red component selects a room and a blind position.
function glazing(m:T.MeshStandardMaterial) {
 const sky={value:world.environment},twist={value:0}
 const canopy=sheet('campus-canopy',1,1,false,false)
 canopy.wrapT=T.ClampToEdgeWrapping
 m.onBeforeRender=()=>{
  sky.value=world.environment
  twist.value=world.environmentRotation.y/(Math.PI*2)
 }
 m.envMapIntensity=.76
 m.metalness=.43
 m.roughness=.21
 m.onBeforeCompile=s=>{
  s.uniforms.skyCampus=sky
  s.uniforms.spinCampus=twist
  s.uniforms.canopy={value:canopy}
  s.uniforms.nightRoom=darkness
  s.uniforms.rainOnPane=wetness
  s.vertexShader='varying vec2 paneUV; varying vec3 eye, paneN;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    paneUV=vec2(uv.x,1.-uv.y);
    mat4 paneWorld=modelMatrix;
    #ifdef USE_INSTANCING
     paneWorld*=instanceMatrix;
    #endif
    eye=(paneWorld*vec4(transformed,1.)).xyz-cameraPosition;
    paneN=normalize(mat3(paneWorld)*normal);
  `)
  s.fragmentShader='varying vec2 paneUV; varying vec3 eye, paneN;uniform float nightRoom,rainOnPane,spinCampus;uniform sampler2D skyCampus,canopy;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    vec3 ray=normalize(eye);
    vec3 tangentRoom=vec3(paneN.z,0.,-paneN.x);
    vec3 localRay=vec3(dot(ray,tangentRoom)*.72,ray.y,max(.01,-dot(ray,paneN)));
    vec3 roomPos=vec3(clamp(paneUV,.001,.999),0.);
    vec3 hit=(step(vec3(0.),localRay)-roomPos)/(localRay+vec3(.000001));
    float t=min(min(hit.x,hit.y),hit.z);
    vec3 p=clamp(roomPos+localRay*t,0.,1.);
    float seed=.5;
    #ifdef USE_COLOR
     seed=vColor.r;
    #endif
    float index=fract(seed*76.724);
    float blind=step(1.-index*index*.826,paneUV.y);
    float filterFade=1.-smoothstep(.007,.041,fwidth(paneUV.y));
    float slats=.77+.18*filterFade*sin(paneUV.y*281.22);
    float roof=step(.996,p.y);
    float printWall=step(.992,p.z)*step(.31,p.y)*step(p.y,.81)*step(.49,p.x)*step(p.x,.81);
    vec2 tube=abs(fract(p.xz*vec2(2.,3.))-.5);
    float strip=roof*(1.-smoothstep(.215,.265,tube.x))*(1.-smoothstep(.046,.115,tube.y));
    float cornerShade=.64+.36*smoothstep(.02,.27,min(min(p.z,p.y+.1),min(1.-p.x,p.x)+.1));
    float inner=cornerShade*mix(.4,.76,p.y)*(.63+.52*seed);
    float sunBlind=mix(inner,slats*1.36,blind);
    diffuseColor.rgb*=sunBlind*(1.-.22*rainOnPane);
    // A camera-relative sky and two depths of roadside foliage in the reflection.
    // The panorama follows the same yaw as the background in engine.light.
    vec3 bounce=reflect(ray,paneN);
    vec3 surfaceAt=cameraPosition+eye;
    float row=dot(bounce,paneN);
    vec3 prospect=surfaceAt+bounce*(14.0/max(.13,row));
    vec2 planter=vec2(dot(prospect,tangentRoom)/47.,prospect.y/16.);
    vec3 leaves=texture2D(canopy,planter).rgb;
    float reflectionAngle=atan(bounce.z,bounce.x)*.15915494+.5+spinCampus;
    float reflectionH=asin(clamp(bounce.y,-1.,1.))*.31830988+.5;
    vec3 skytone=texture2D(skyCampus,vec2(reflectionAngle,reflectionH)).rgb;
    vec3 canopyTint=vec3(.025,.036,.041)+vec3(.027,.092,.052)*leaves.g;
    vec3 floorTint=vec3(.143,.142,.129)*(.7+.21*cos(prospect.x*.5));
    // The baked canopy occupies only part of a pane. Preserve the overcast
    // sky between leaves and avoid a second opaque silhouette in the glass.
    vec3 mirror0=mix(skytone,canopyTint,leaves.b*(.68-.15*rainOnPane));
    vec3 reflected=mix(floorTint,mirror0,smoothstep(-1.,1.5,prospect.y));
    float energy=.102+.123*pow(1.-clamp(row,.0,1.),2.);
    float FresnelFloor=smoothstep(-.1,.72,bounce.y)*.051;
    float foil=1.-.14*step(.5,fract(4.*paneUV.x));
    totalEmissiveRadiance+=reflected*(energy+FresnelFloor)*foil*(1.-.96*nightRoom);
    totalEmissiveRadiance+=vec3(.026,.032,.036)*filterFade*sunBlind*(1.-nightRoom);
    float lit=nightRoom*step(.66,fract(seed*25.64));
    float indirect=inner*(1.-.45*printWall)+.86*strip;
    vec3 bulb=mix(vec3(.77,.85,1.),vec3(1.,.672,.334),seed);
    totalEmissiveRadiance+=lit*bulb*mix(indirect,slats*.21,blind)*1.16;
   `)
 }
 m.customProgramCacheKey=()=> 'Xiangan-glazing-v4'
}


type Plot = {pad:[number,number], bounds:[number,number,number,number]}
// Plan coordinates match Blender at grade +0.14. Each plot moves rigidly with
// its own terrain sample. This avoids skewing roof ridges across a sloping drive.
export const campusParcels:Record<string,Plot>={
 E05:{pad:[-43,-82], bounds:[-55,-33,-139,-36]},
 E05R:{pad:[-43,-82],bounds:[-79,-59,-139,-104]},
 E04:{pad:[-43,-82], bounds:[-134,-84,-139,-36]},
 HMC:{pad:[-53,-190],bounds:[-110,-35,-212,-180]},
 HMA:{pad:[-64,-264],bounds:[-55,-35,-310,-238]},
 HMB:{pad:[-64,-264],bounds:[-110,-90,-310,-252]},
 HMS:{pad:[-64,-264],bounds:[-150,-127,-268,-192]},
 OVAL:{pad:[144,-98],bounds:[35,241,-174,-27]},
 STAND:{pad:[144,-98],bounds:[108,166,-53,-27]},
 COURT:{pad:[52,-250],bounds:[24.4,121,-306,-216]},
 TENNIS:{pad:[52,-250],bounds:[155,226,-307,-215]},
}
export const eastSteps=[
 ...[-58.945,-116.055].map(z=>({z,x:-31.28,width:6.32,count:3})),
 ...[-79.52,-87.5,-95.48].map(z=>({z,x:-31.78,width:6.47,count:2}))
].map(p=>({...p,rise:.119,run:.365}))

// E05_North and E05_Court are mirrored about the centre of the building.
// The Blender model places both on a 14 cm pavement above the surveyed pad.
function entranceCollisions(){
 const {bounds:[back,front],pad}=campusParcels.E05
 const mirror=back+front
 const base=elevation(...pad)+.14
 const remove=[addWalkSurface((x,z)=>{
  const u=Math.max(x,mirror-x)
  if(u<front||u>-31)return
  for(const s of eastSteps){
   if(u>s.x||Math.abs(z-s.z)>s.width/2)continue
   const tread=Math.min(s.count,1+Math.floor((s.x-u)/s.run))
   return base+s.rise*tread
  }
 })]
 // Keep projecting piers solid, but recess the blocker at entrances so even
 // the shorter two-step doors can be approached with a 43 cm player radius.
 let start=-139.36
 for(const s of [...eastSteps].sort((a,b)=>a.z-b.z)){
  const left=s.z-s.width/2,right=s.z+s.width/2
  remove.push(bounds(-55.41,-32.65,start,left),bounds(back,front,left,right))
  for(const z of [left,right]){
   remove.push(bounds(front,s.x+.045,z-.174,z+.174),
               bounds(mirror-s.x-.045,back,z-.174,z+.174))
  }
  start=right
 }
 remove.push(bounds(-55.41,-32.65,start,-35.64))
 return ()=>remove.forEach(fn=>fn())
}

// Recheck only when a parcel finishes loading or an old save is restored.
// New beds, posts and rails can otherwise trap a person or a parked wheel.
export let southRevision=0
function addition(l:number,r:number,a:number,b:number,height=6){
 return bounds(l,r,a,b,height,'建筑',{recoverOnLoad:true})
}
type Traveller={x:number;z:number;bx:number;bz:number;ba:number;ride:boolean}
export function clearSouthOverlap(p:Traveller){
 function nearby(x:number,z:number,bike:boolean){
  if(x< -152||x> -30||z< -312||z> -33)return
  const radius=bike?.39:.43,along=bike?[0,-.55,.55]:[0]
  function blocked(x:number,z:number,building=false){
   return along.some(t=>{
    const tag=obstacle(x+Math.sin(p.ba)*t,z-Math.cos(p.ba)*t,radius)
    return building?tag==='建筑':Boolean(tag)
   })
  }
  if(!blocked(x,z,true))return
  // Search outwards from the old centre, retaining the original heading.
  for(let r=.25;r<=5;r+=.25)for(let i=0;i<16;i++){
   const u=x+r*Math.cos(i*Math.PI/8),v=z+r*Math.sin(i*Math.PI/8)
   if(!blocked(u,v))return {x:u,z:v}
  }
 }
 const bike=nearby(p.bx,p.bz,true)
 if(bike){p.bx=bike.x;p.bz=bike.z}
 const moved=p.ride?bike:nearby(p.x,p.z,false)
 if(moved){p.x=moved.x;p.z=moved.z}
 return Boolean(moved)
}

// A corridor blocks only the masonry under each post. Keep the centre
// passage and the transverse routes across the court open at ground level.
function exterior(east:boolean){
 southRevision++
 const remove:(()=>void)[]=[]
 for(const [id,{x,west,length,depth,pairs}] of Object.entries(south.links)){
  if(east!==(id==='E05_Bridge'))continue
  for(let i=0;i<pairs;i++){
   const u=x+.59+(length-1.18)*i/(pairs-1)
   for(const v of [west+.52,west+depth-.52]){
    remove.push(addition(u-.595,u+.595,-v-.59,-v+.59))
   }
  }
 }
 const row=east?south.beds.E05:south.beds.HMA
 for(const west of row.west)remove.push(addition(row.x-.545,row.x+.545,-west-2.405,-west+2.405,1.1))
 return ()=>remove.forEach(fn=>fn())
}

function westCollisions(){
 const remove=[
  exterior(false),
  // Model the two wings and the enclosed link independently. The old
  // envelope also covered the 7 m passage and most of the open court.
  bounds(-105.47,-83.69,-97.61,-35.39),
  bounds(-134.47,-111.69,-139.61,-35.39),
  bounds(-112,-105,-52,-36),
  bounds(-79.31,-58.69,-139.61,-103.39),
  bounds(-110.21,-34.79,-212.31,-179.69),
  bounds(-110.5,-108.45,-213.3,-178.7),
  bounds(-36.55,-34.5,-213.3,-178.7),
  bounds(-55.36,-34.68,-310.59,-237.41),
  bounds(-110.36,-89.68,-310.59,-251.41),
  bounds(-150.36,-126.68,-268.59,-191.41),
 ]
 for(const [key,{x,west,axis,width}] of Object.entries(south.landings)){
  const north=axis==='N'?1:axis==='S'?-1:0
  const east=axis==='E'?1:axis==='W'?-1:0
  const height=.14+elevation(...campusParcels[key.split('_')[0]].pad)
  const z=-west,front=1.86
  for(const sign of [-1,1]){
   const half=width*.5*sign
   const cx=x+north*front*.5+east*half,cz=z+east*front*.5+north*half
   const dx=north?front*.5+.045:.174,dz=east?front*.5+.045:.174
   remove.push(addition(cx-dx,cx+dx,cz-dz,cz+dz,1.48))
  }
  remove.push(addWalkSurface((u,v)=>{
   const depth=(u-x)*north+(v-z)*east
   if(depth<0||depth>front||Math.abs((u-x)*east+(v-z)*north)>width*.5)return
   return height+.119*Math.min(3,1+Math.floor((front-depth)/.365))
  }))
 }
 return ()=>remove.forEach(fn=>fn())
}

let signs:T.Texture
function signage(){
 if(signs)return signs
 signs=texture(1024,1024,c=>{
  const fill=(color:string)=>{c.fillStyle=color}
  const write=(s:string,x:number,y:number,size:number)=>{
   c.font='600 '+size+'px "PingFang SC","Noto Sans CJK SC",sans-serif'
   c.textAlign='center'
   c.textBaseline='middle'
   c.fillText(s,x,y)
  }
  fill('#203a4b');c.fillRect(0,0,1024,1024)
  fill('#fff1ce');write('一期运动场',512,121,133)
  fill('#242c2f');c.fillRect(0,256,1024,256)
  fill('#f8d99c');write('和 木 楼',512,384,138)
  const wood=c.createLinearGradient(0,510,0,762)
  wood.addColorStop(0,'#38261f');wood.addColorStop(.42,'#714b34');wood.addColorStop(1,'#493022')
  c.fillStyle=wood;c.fillRect(0,512,1024,256)
  c.strokeStyle='#e1b36c';c.lineWidth=5;c.strokeRect(17,530,989,220)
  fill('#fbd899')
  Array.from('嘉庚创新实验室').forEach((letter,i)=>{
   c.save();c.translate(112+i*133,640);c.rotate(-Math.PI*.5)
   write(letter,0,0,104);c.restore()
  })
  fill('#164662');c.fillRect(0,768,1024,256)
  c.strokeStyle='#e6e5db';c.lineWidth=4;c.strokeRect(12,780,1000,232)
  fill('#fffbe9');write('5',160,900,169)
  c.fillRect(267,806,4,174)
  write('能源材料大楼',640,871,94)
  write('ENERGY  &  MATERIALS',640,960,37)
 })
 signs.flipY=false
 return signs
}
function perforated(m:T.MeshStandardMaterial){
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 grill;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   grill=uv*29.;
  `)
  s.fragmentShader='varying vec2 grill;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float aperture=smoothstep(.28,.38,length(fract(grill)-.5));
   float visibility=1.-smoothstep(.23,1.07,length(fwidth(grill)));
   diffuseColor.rgb*=mix(.76,mix(.08,1.,aperture),visibility);
  `)
 }
 m.customProgramCacheKey=()=> 'Campus-perforated'
}
// An inaccessible rear arcade should not cost 15k triangles whenever the
// camera stands directly opposite the main frontage. This test only removes
// facades fully behind an opaque wall and leaves the roof silhouette intact.
class Frontage extends T.LOD{
 constructor(readonly parts:T.Object3D[]){
  super()
  this.name='Jingxian sight lines'
 }
 override update(camera:T.Camera){
  const {x,y,z}=camera.position
  for(const node of this.parts){
   const name=node.name.replace(/^Detail_/,'').replace(/_LOD$/,'')
   let visible=true
   if(name==='E05_Court')visible=x<-52||y>17
   if(name==='E05_East')visible=z>-38.5||y>17
   if(name==='E05_West')visible=z<-136.5||y>17
   if(name.startsWith('E04_')||name.startsWith('E05R_')||name==='E05_Bridge')
    visible=x< -32||y>17||z> -36.8||z< -138.2
   if(name==='HMC_South') visible=x< -105||y>13
   node.visible=visible
  }
 }
}
function instancePlantings(scene:T.Group){
 // A linked planter mesh is authored once per district. Keep its quantized
 // local transform when replacing copies with one instanced draw per row.
 const beds=scene.children.filter((node):node is T.Mesh=>
  node instanceof T.Mesh&&node.name.includes('_Planter_'))
 if(beds.length&&beds.every(b=>b.geometry===beds[0].geometry&&b.material===beds[0].material)){
  const group=new T.InstancedMesh(beds[0].geometry,beds[0].material,beds.length)
  group.name=beds[0].name.split('_')[0]+'_Planting'
  group.castShadow=group.receiveShadow=true
  beds.forEach((bed,i)=>{
   bed.updateMatrix()
   group.setMatrixAt(i,bed.matrix)
   bed.removeFromParent()
  })
  group.computeBoundingSphere()
  scene.add(group)
 }
}
function prepareDistrict(d:CampusDistrict,scene:T.Group,ground:typeof elevation) {
 scene.name=d.id
 prepare(scene)
 const sports=d.id===sportsDistrict.id
 if(d.id===nanguangDistrict.id)return prepareNanguang(scene,glazing)
 const furong=d.id===furongDistrict.id
 if(d.id===baminDistrict.id)return prepareBamin(scene,glazing)
 if(d.id===northeastDistrict.id)return prepareNortheast(scene,glazing)
 if(!d.parcels&&!sports&&!furong&&d.id!==axisDistrict.id&&d.id!==oceanDistrict.id&&d.id!==medDistrict.id&&d.id!==northCoreDistrict.id&&d.id!==southLabDistrict.id)return
 const seen=new Set<T.Material>()
 scene.traverse(node=>{
  if (!(node instanceof T.Mesh)) return
  const m=node.material as T.MeshStandardMaterial
  if (m.name==='CampusGlass'||m.name==='CampusLamp'||node.parent?.name.startsWith('Detail_')) node.castShadow=false
  if (seen.has(m))return
  seen.add(m)
  if (m.name==='CampusGlass') glazing(m)
  if (m.name==='CampusVent') perforated(m)
  if (m.name==='CampusLamp') glow(m,0xffddaa,2.65)
  if (m.name==='CampusInsignia') m.map=signage()
 })
 if(d.id===axisDistrict.id)return prepareAxis(scene)
 if(d.id===oceanDistrict.id)return prepareOcean(scene)
 if(d.id===medDistrict.id)return prepareMed(scene)
 if(d.id===northCoreDistrict.id)return prepareNorthCore(scene)
 if(sports)return prepareSports(scene)
 if(d.id===southLabDistrict.id)return prepareSouthLab(scene)
 if(furong)return prepareFurong(scene)
 const parts:T.Object3D[]=[]
 const plots=new Map<string,T.Group>()
 instancePlantings(scene)
 for(const node of [...scene.children]){
  const detail=node.name.startsWith('Detail_')
  const id=node.name.replace(/^Detail_/,'').split('_')[0]
  const plot=campusParcels[id]
  if(!plot)throw Error('Missing building footprint for '+node.name)
  let root=plots.get(id)
  if(!root){
   root=new T.Group()
   plots.set(id,root)
   root.name='Jingxian_'+id
   root.position.y=ground(...plot.pad)
   scene.add(root)
  }
  root.add(node)
  if(detail){
   const lod=new T.LOD()
   lod.name=node.name+'_LOD'
   lod.position.copy(node.position)
   root.add(lod)
   parts.push(lod)
   node.position.set(0,0,0)
   lod.addLevel(node,0)
   lod.addLevel(new T.Group(),node.name.includes('North')||node.name.includes('Crest')?87:56,.12)
  } else parts.push(node)
 }
 scene.add(new Frontage(parts))
 // Visibility runs before child projection during Three's recursive scene walk.
 scene.children.unshift(scene.children.pop()!)
 scene.updateMatrixWorld(true)
}
// New world-space GLBs need only a URL and streaming bounds. The existing
// architecture exports also have per-building pads and authored facade LODs.
type CampusDistrict=District & {parcels?:boolean}
export const districts:CampusDistrict[]=[
 axisDistrict,
 oceanDistrict,
 medDistrict,
 northCoreDistrict,
 baminDistrict,
 northeastDistrict,
 southLabDistrict,
 sportsDistrict,
 nanguangDistrict,
 furongDistrict,
 {
  id:'campus',url:'/Campus.glb',parcels:true,
  bounds:[campusParcels.E05.bounds],loadRadius:145,unloadRadius:185,
  collisions(){
   const remove=entranceCollisions(),clear=exterior(true)
   return ()=>{clear();remove()}
  },
 },
 {
  id:'campus-west',url:'/CampusWest.glb',parcels:true,
  bounds:['E04','E05R','HMA','HMB','HMC','HMS'].map(id=>campusParcels[id].bounds),
  loadRadius:105,unloadRadius:145,
  collisions:westCollisions,
 },
]

function release(scene:T.Group){
 scene.removeFromParent()
 const meshes=new Set<T.BufferGeometry>(),materials=new Set<T.Material>()
 scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  if(o instanceof T.InstancedMesh)o.dispose()
  meshes.add(o.geometry)
  for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)
 })
 // Surface maps and signage are shared by both districts.
 meshes.forEach(g=>g.dispose())
 materials.forEach(m=>m.dispose())
}

// Game and architecture viewer use the same surveyed pads.
export function streamCampus(){
 return streamDistricts(districts,async d=>(await loader.loadAsync(d.url)).scene,
  (_,scene)=>world.add(scene),release,
  async (d,scene)=>{
   prepareDistrict(d,scene,elevation)
   // Compile with the world's lights and fog before the first visible draw.
   await renderer.compileAsync(scene,cam,world)
  })
}

export async function campus(){
 await Promise.all(districts.map(async d=>{
  const {scene}=await loader.loadAsync(d.url)
  prepareDistrict(d,scene,elevation)
  world.add(scene)
  if(d.id===sportsDistrict.id)d.collisions?.()
 }))
}
