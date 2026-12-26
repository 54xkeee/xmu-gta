import * as T from 'three'
import { world, loader, prepare, normalSurfaces, glow, lights, texture, sheet, darkness, wetness } from './engine'
import {elevation} from './terrain'
import {bounds,plan} from './site'
import {streamParcels,type Parcel,type ParcelAsset} from './parcels'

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
 m.envMapIntensity=.97
 m.metalness=.43
 m.roughness=.15
 m.onBeforeCompile=s=>{
  s.uniforms.skyCampus=sky
  s.uniforms.spinCampus=twist
  s.uniforms.canopy={value:canopy}
  s.uniforms.nightRoom=darkness
  s.uniforms.rainOnPane=wetness
  s.vertexShader='varying vec2 paneUV; varying vec3 eye, paneN;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    paneUV=vec2(uv.x,1.-uv.y);
    eye=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;
    paneN=normalize(mat3(modelMatrix)*normal);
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
    vec3 mirror0=mix(skytone,canopyTint,leaves.b);
    vec3 reflected=mix(floorTint,mirror0,smoothstep(-1.,1.5,prospect.y));
    float energy=.113+.157*pow(1.-clamp(row,.0,1.),2.);
    float FresnelFloor=smoothstep(-.1,.72,bounce.y)*.051;
    float foil=1.-.14*step(.5,fract(4.*paneUV.x));
    totalEmissiveRadiance+=reflected*(energy+FresnelFloor)*foil*(1.-.96*nightRoom);
    totalEmissiveRadiance+=vec3(.026,.032,.036)*filterFade*sunBlind*(1.-nightRoom);
    float lit=nightRoom*step(.66,fract(seed*25.64));
    float indirect=inner*(1.-.45*printWall)+.86*strip;
    vec3 bulb=mix(vec3(.77,.85,1.),vec3(1.,.672,.334),seed);
    totalEmissiveRadiance+=lit*bulb*mix(indirect,slats*.21,blind)*1.53;
   `)
 }
 m.customProgramCacheKey=()=> 'Xiangan-glazing-v3'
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
   const name=node.name.replace(/^Detail_/,'')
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
function finishes(scene:T.Object3D) {
 prepare(scene)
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
}
// The architecture viewer uses a surveyed terrain mesh. The playable road
// currently has a flat 14 cm sidewalk, already included in the GLB's grade.
function jingxian(scene:T.Object3D,surveyed:boolean){
 const parts:T.Object3D[]=[]
 const plots=new Map<string,T.Group>()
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
   if(surveyed)root.position.y=elevation(...plot.pad)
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
}

interface CampusBlock extends Parcel {
 layout?:(scene:T.Object3D,surveyed:boolean)=>void
 collisions?:(scene:T.Object3D)=>Parameters<typeof bounds>[]
}

function eastWalls():Parameters<typeof bounds>[]{
 const walls:Parameters<typeof bounds>[]=[[-55.41,-32.65,-139.36,-35.64]]
 for(const step of eastSteps){
  const half=step.width*.5
  walls.push([-33,step.x,step.z-half,step.z+half,step.rise*step.count,'台阶'])
  for(const z of [step.z-half,step.z+half])
   walls.push([-33,step.x+.045,z-.174,z+.174,1.5,'扶手'])
 }
 return walls
}

// Add world-space GLBs here. Only the two original packs need Jingxian's
// named subplots and facade LOD. Bounds include bridges and roof overhangs.
export const campusBlocks:readonly CampusBlock[]=[
 {id:'campus',url:'/Campus.glb',bounds:[-85,-30,-142,-33],
  layout:jingxian,collisions:eastWalls},
 {id:'campus-west',url:'/CampusWest.glb',bounds:[-153,-31,-313,-33],
  layout:jingxian,collisions:()=>[
   [-110.5,-33.82,-213.16,-178.84],
   [-55.36,-34.46,-310.54,-237.46],
   [-35,-33.12,-281.92,-275.08],
  ]},
]

async function loadBlock(block:CampusBlock,surveyed:boolean):Promise<ParcelAsset>{
 const {scene}=await loader.loadAsync(block.url)
 const removeWalls:(()=>void)[]=[]
 // Capture only resources owned by this GLB, before prepare() assigns shared
 // engine textures, glazing uniforms or the canvas signage atlas.
 const geometry=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),maps=new Set<T.Texture>()
 scene.traverse(node=>{
  if(!(node instanceof T.Mesh))return
  geometry.add(node.geometry)
  for(const m of Array.isArray(node.material)?node.material:[node.material])materials.add(m)
 })
 for(const m of materials)for(const v of Object.values(m))if(v instanceof T.Texture)maps.add(v)
 return {
  mount(){
   finishes(scene)
   block.layout?.(scene,surveyed)
   scene.updateMatrixWorld(true)
   for(const wall of block.collisions?.(scene)??[])removeWalls.push(bounds(...wall))
   world.add(scene)
  },
  dispose(){
   scene.removeFromParent()
   for(const remove of removeWalls)remove()
   for(let i=lights.length-1;i>=0;i--)if(materials.has(lights[i].m))lights.splice(i,1)
   for(const g of geometry)g.dispose()
   for(const m of materials)m.dispose()
   for(const map of maps)map.dispose()
  }
 }
}

function createCampus(surveyed:boolean){
 return streamParcels(campusBlocks,block=>loadBlock(block,surveyed))
}
let stream:ReturnType<typeof createCampus>
// Preserve the no-argument entry point for tests/arch's surveyed preview.
export function campus(x?:number,z?:number){
 stream??=createCampus(x===undefined)
 return stream.start(x??plan.spawn.x,z??plan.spawn.z)
}
export function updateCampus(x:number,z:number){
 stream.update(x,z)
}
