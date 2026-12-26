import {drawNortheastPaths} from './northeastSite'
import {drawBaminPaths} from './baminSite'
import {drawNorthPaths} from './northCoreSite'
import {drawMedPaths} from './medSite'
import {drawOceanPaths,registerOceanRails} from './oceanSite'
import {axisPaving} from './axisSite'
import {axisSkyline} from './axisSkyline'
import {southLabPaving} from './southLabSite'
import {sportsMounted,sportsCut} from './sportsSite'
import {drawNanguangPaths,nanguangPaving,nanguangActive} from './nanguangSite'
import {drawFurongPaths} from './furongSite'
import * as T from 'three'
import {clockTime,darkness,sheet,texture,wetness,world} from './engine'
import {bake,box,rod} from './props'
import {land,xiangan} from './xiangan'
import south from './jingxianSouth.json'
import {setTerrainSampler,terrainFloor} from './site'
import {createTerrainMesh} from './terrainMesh'

// Bake only the plan view. Roads and markings are shaded on the same triangles
// as grass, so neither a new elevation nor a LOD transition can separate them.
function roadMask(){
 const atlas=texture(4096,4096,c=>{
  c.fillStyle='black'
  c.fillRect(0,0,4096,4096)
  c.scale(4096/2304,4096/2304)
  c.translate(1024,2240)
  c.lineJoin=c.lineCap='round'
  // Use the existing shoulder channel so court paths and stone thresholds
  // follow the same height samples, even across the 32 m street boundary.
  c.lineWidth=3.1
  c.strokeStyle='#0000ff'
  function walk(...points:number[][]){
   c.beginPath()
   for(const [x,z] of points)c.lineTo(x,z)
   c.stroke()
  }
  for(const {x,west,length,depth} of Object.values(south.links))
   walk([x,-west-depth/2],[x+length,-west-depth/2])
  walk([-60,-29],[-60,-100],[-82,-100],[-82,-126])
  walk([-82,-46],[-82,-100])
  walk([-108.5,-31],[-108.5,-126])
  walk([-55,-58.945],[-60,-58.945])
  walk([-55,-116.055],[-59,-116.055])
  walk([-55,-87.5],[-82,-87.5])
  walk([-79,-112.75],[-82,-112.75])
  walk([-36,-177],[-111,-177])
  walk([-36,-215],[-111,-215])
  walk([-88,-262],[-88,-302])
  walk([-125,-199],[-125,-265])
  for(const {x,west,axis} of Object.values(south.landings)){
   const dx=axis==='N'?3:axis==='S'?-3:0
   const dz=axis==='E'?3:axis==='W'?-3:0
   walk([x,-west],[x+dx,-west+dz])
  }
  // Blue fringe distinguishes pale stone banks from the inland grass.
  c.lineWidth=3.6
  c.strokeStyle='#0000aa'
  for(const {points} of xiangan.waters){
   c.beginPath()
   for(const [x,z] of points)c.lineTo(x,z)
   c.closePath()
   c.stroke()
  }
  drawNanguangPaths(c)
  drawFurongPaths(c)
  axisPaving(c)
  drawOceanPaths(c)
  drawMedPaths(c)
  drawNorthPaths(c)
  drawBaminPaths(c)
  drawNortheastPaths(c)
  southLabPaving(c)
  for(const layer of ['edge','paving','paint']){
   // The inspection island has two physical splitter lines. Mask out
   // the underlying dashed line on the gate apron only.
   c.save()
   if(layer==='paint'){
    c.beginPath()
    c.rect(-1024,-2240,2304,2304)
    c.rect(-433.4,-340,28,6)
    c.clip('evenodd')
   }
   for(const {points,width,name} of xiangan.roads){
    if(layer==='paint'&&width<8)continue
    c.beginPath()
    for(const [x,z] of points)c.lineTo(x,z)
    c.lineWidth=layer==='edge'?width+1.4:layer==='paving'?width:.19
    c.strokeStyle=layer==='edge'?'#0000ff':layer==='paving'?'#ff0000':'#ffff00'
    if(name==='芙蓉湖步行')c.strokeStyle='#0000ff'
    if(layer==='paint')c.setLineDash([3,5])
    c.stroke()
   }
   c.restore()
  }
 })
 atlas.flipY=false
 atlas.colorSpace=T.NoColorSpace
 return atlas
}
function landscapeMaterial(){
 const mask=roadMask(),asphalt=sheet('tarmac',5.95),grass=sheet('grass',4.25)
 const material=new T.MeshStandardMaterial({map:grass,roughness:.96})
 material.onBeforeCompile=s=>{
  s.uniforms.sportsReady=sportsMounted
  s.uniforms.paving={value:asphalt}
  s.uniforms.planView={value:mask}
  s.uniforms.nanguangActive=nanguangActive
  s.uniforms.nanguangNight=darkness
  s.fragmentShader='uniform float nanguangActive,nanguangNight;\n'+s.fragmentShader
  s.uniforms.rain=wetness
  s.vertexShader='varying vec2 ground;varying float altitude;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    ground=position.xz; altitude=position.y;
  `)
  s.fragmentShader='uniform float sportsReady;uniform sampler2D paving,planView;uniform float rain;varying vec2 ground;varying float altitude;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    #include <map_fragment>
    ${sportsCut}
    vec3 path=texture2D(planView,(ground+vec2(1024.,2240.))/2304.).rgb;
    vec3 mottling=texture2D(map,ground*.009).rgb;
    float patches=texture2D(map,ground*.0037+vec2(.41,.0)).g;
    float ridge=smoothstep(10.,39.,altitude+14.*(patches-.25));
    vec3 lowland=mix(vec3(.29,.57,.22),vec3(.70,.87,.34),smoothstep(.12,.44,mottling.g));
    vec3 woods=mix(vec3(.17,.39,.23),vec3(.31,.54,.29),smoothstep(.1,.42,patches));
    vec3 turf=diffuseColor.rgb*mix(lowland,woods,ridge)*(.71+1.4*patches);
    vec3 tar=texture2D(paving,ground/5.95).rgb*vec3(.76,.79,.82);
    vec3 shoulder=mix(turf,vec3(.31,.29,.25),path.b);
    ${nanguangPaving}
    diffuseColor.rgb=mix(shoulder,tar,path.r)+path.g*vec3(.76,.57,.27);
    diffuseColor.rgb*=1.-rain*(.18+.24*path.r);
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor-=rain*(.10+.63*path.r);
   `)
 }
 return material
}
function addWater(){
 const water=new T.MeshStandardMaterial({color:0x346564,roughness:.22,metalness:.26})
 water.onBeforeCompile=s=>{
  s.uniforms.ripple={value:sheet('grass-n',4.25,4.25,false)}
  s.uniforms.time=clockTime
  s.uniforms.rain=wetness
  s.vertexShader='varying vec2 lake;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   lake=position.xz;
  `)
  s.fragmentShader='uniform sampler2D ripple;varying vec2 lake;uniform float time,rain;\n'+s.fragmentShader
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    float amount=(.22+.18*rain)/(1.+length(fwidth(lake)));
    vec2 swell=texture2D(ripple,lake*vec2(.019,.048)+time*vec2(.014,-.008)).rg;
    vec2 chop=texture2D(ripple,lake.yx*vec2(.035,-.012)+time*vec2(.007,.011)).gr;
    vec2 slope=swell+chop-1.;
    normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*amount);
   `)
 }
 // An 8 m triangle can cross a narrow dam and interpolate below either
 // shoreline. Keep the full water footprint and join its contour to the
 // submerged bank. One batch covers all basins, including shared dams.
 const banks:number[]=[],faces:number[]=[]
 for(const {points,level,name} of land.waters){
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
  const geometry=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,level,0)
  const surface=new T.Mesh(geometry,water)
  surface.name=name
  surface.receiveShadow=true
  world.add(surface)
  const start=banks.length/3
  for(const [x,z] of points){
   const a=banks.length/3,b=a===start?start+2*(points.length-1):a-2
   // The lowest sample in a shoreline cell is 4.18 m below its water.
   banks.push(x,level,z,x,level-5,z)
   faces.push(b,b+1,a,a,b+1,a+1)
  }
 }
 if(!faces.length)return
 const wall=new T.BufferGeometry()
 wall.setAttribute('position',new T.Float32BufferAttribute(banks,3))
 wall.setIndex(faces)
 wall.computeVertexNormals()
 const shore=new T.Mesh(wall,new T.MeshStandardMaterial({
  color:0x827b6f,roughness:.96,side:T.DoubleSide
 }))
 shore.name='Shoreline'
 shore.receiveShadow=true
 world.add(shore)
 world.add(axisSkyline())
}
// The deck and tyres use the same grade. Underneath, the terrain follows
// the channel. Keep the end slabs embedded in the bank at both approaches.
function addBridges(material:T.Material){
 const rails=new T.Group()
 for(const b of land.bridges){
  const lastSection=b.sections.length-1,w=b.half
  const points:number[]=[],uv:number[]=[],indices:number[]=[]
  for(let i=0;i<=lastSection;i++){
   const {t,left,right,depth}=b.sections[i]
   for(const [j,[x,y,z]] of [left,left,right,right].entries()){
    points.push(x,j===0||j===3?y-depth:y,z)
    uv.push(x,-z)
   }
   if(i)for(let j=0;j<3;j++){
    const k=(i-1)*4+j
    indices.push(k,k+1,k+4,k+1,k+5,k+4)
   }
   // Railings and foundations stop at the surveyed ends of the span.
   if(i===0||i===lastSection)continue
   for(const r of [-w,w]){
    const [x,y,z]=b.point(t,r)
    const post=box(rails,0xb5b4a6,x,y+.43,z,.23,1.24,.23)
    post.rotation.y=-Math.atan2(b.dz,b.dx)
    if(i===1)continue
    for(const h of [.12,.49,.97])
     rod(rails,h===.12?0xa1a194:0x56615b,h===.12?.14:.048,
      b.point(b.sections[i-1].t,r,h),b.point(t,r,h))
   }
   if(t>6&&b.length-t>6&&(i-1)%6===0)for(const r of [-w*.62,w*.62]){
    const [x,y,z]=b.point(t,r)
    box(rails,0x8e8c80,x,y-3.35,z,.68,6,.68)
   }
  }
  // End caps and soffit close the shell for views from below the span.
  const last=lastSection*4
  indices.push(0,2,1,0,3,2,last,last+1,last+2,last,last+2,last+3)
  for(let i=0;i<lastSection;i++){
   const k=i*4
   indices.push(k,k+4,k+3,k+3,k+4,k+7)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  // The slab edge is a hard crease. Averaging its side normals into the
  // deck produces bright bands across the asphalt.
  const slab=geometry.toNonIndexed()
  slab.computeVertexNormals()
  geometry.dispose()
  const deck=new T.Mesh(slab,material)
  deck.name=b.name+'桥'
  deck.receiveShadow=deck.castShadow=true
  world.add(deck)
 }
 bake(rails)
}
let terrain:ReturnType<typeof createTerrainMesh>
export function updateTerrain(x:number,z:number){
 terrain.update(x,z)
}
export function mountLandscape(){
 const material=landscapeMaterial()
 terrain=createTerrainMesh(terrainFloor,material)
 addBridges(material)
 world.add(terrain.root)
 setTerrainSampler(terrain.sample)
 addWater()
}
