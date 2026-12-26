import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

export async function loadSimingCoast(){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 return (await loader.loadAsync('/sm/ShangxianBaicheng.glb')).scene
}

function plaques(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const c=canvas.getContext('2d')!
 c.font='bold 81px "PingFang SC","Noto Sans CJK SC",sans-serif'
 c.textAlign='center'
 c.textBaseline='middle'
 const names=['建 南 大 礼 堂','成 义 楼','南 光 楼','成 伟 楼','联 兴 楼','明 培 体 育 馆','王清明游泳馆','白 城 校 门']
 names.forEach((text,row)=>{
  const y=(7-row)*128
  c.fillStyle=row<2?'#732f20':'#503527'
  c.fillRect(0,y,1024,128)
  c.fillStyle='#ffe1a9'
  c.fillText(text,512,y+64)
 })
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.flipY=false
 return map
}

// Siming owns a different camera, scene, sky and weather clock. Use pane
// coordinates from the GLB and update bindings without loading Xiangan.
export function mountSimingCoast(root:T.Group,skies:T.Texture[]){
 const sky={value:skies[0]},night={value:0},rain={value:0}
 const seen=new Set<T.MeshStandardMaterial>()
 const groups=new Map<T.BufferGeometry,T.Mesh[]>()
 root.updateMatrixWorld(true)
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const m=o.material as T.MeshStandardMaterial
  const items=groups.get(o.geometry)
  if(items)items.push(o)
  else groups.set(o.geometry,[o])
  o.receiveShadow=true
  o.castShadow=!['CampusGlass','CampusLamp','SimingLettering'].includes(m.name)
  if(seen.has(m))return
  seen.add(m)
  if(m.name==='SimingLettering')m.map=m.emissiveMap=plaques()
  if(m.name==='CampusPearl'){
   // High-frequency repeats use the project's normal texture, with
   // independently shaded seat courses and actual mortar joints.
   const normal=new T.TextureLoader().load('/materials/campus-granite-n.webp')
   normal.wrapS=normal.wrapT=T.RepeatWrapping
   normal.repeat.set(.58,.58)
   m.normalMap=normal
   m.normalScale.set(.66,.66)
  }
  if(m.name==='CampusGlass'){
   m.roughness=.23
   m.metalness=.26
   m.onBeforeCompile=s=>{
    s.uniforms.smSky=sky
    s.uniforms.smNight=night
    s.uniforms.smRain=rain
    s.vertexShader='varying vec2 pane; varying vec3 facing,ray;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      mat4 basis=modelMatrix;
      #ifdef USE_INSTANCING
       basis*=instanceMatrix;
      #endif
      pane=uv;
      facing=normalize(mat3(basis)*normal);
      ray=(basis*vec4(position,1.)).xyz-cameraPosition;
    `)
    s.fragmentShader='uniform sampler2D smSky;uniform float smNight,smRain; varying vec2 pane;varying vec3 facing,ray;\n'+
     s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 eye=normalize(ray),mirrorRay=reflect(eye,facing);
      vec2 coord=vec2(atan(mirrorRay.z,mirrorRay.x)*.159155+.5,asin(clamp(mirrorRay.y,-1.,1.))*.31831+.5);
      vec3 bounce=texture2D(smSky,coord).rgb;
      vec3 p=vec3(clamp(pane,.002,.998),.001);
      vec3 dir=vec3(dot(eye,vec3(facing.z,0.,-facing.x)),eye.y,max(.01,-dot(eye,facing)));
      vec3 dist=(step(vec3(0.),dir)-p)/(dir+.000001);
      p+=min(dist.x,min(dist.y,dist.z))*dir;
      float light=1.-smoothstep(.012,.082,abs(p.x-.48));
      float lamp=light*step(p.y,.008);
      float lit=.7;
      #ifdef USE_COLOR
       lit=step(.61,fract(vColor.r*38.27));
      #endif
      totalEmissiveRadiance+=bounce*(.11+.15*smRain)*(1.-smNight*.89);
      totalEmissiveRadiance+=vec3(1.,.63,.29)*smNight*lit*(.22+.22*(1.-p.y)+lamp);
     `)
   }
  }
 })
 for(const [geometry,items] of groups){
  if(items.length<2)continue
  const m=new T.InstancedMesh(geometry,items[0].material,items.length)
  m.name='Jiannan_'+items[0].name
  m.castShadow=items[0].castShadow
  m.receiveShadow=true
  items.forEach((o,i)=>{m.setMatrixAt(i,o.matrixWorld);o.removeFromParent()})
  root.add(m)
 }
 return (mode:number)=>{
  sky.value=skies[mode]
  rain.value=mode===1?1:0
  night.value=mode===2?1:0
  for(const m of seen){
   if(m.name==='CampusLamp'||m.name==='SimingLettering'){
    m.emissive.setHex(0xffd08e)
    m.emissiveIntensity=night.value*(m.name==='CampusLamp'?2.35:1.13)
   }
   if(m.name==='CampusTiles'||m.name==='SimingCeladon')m.roughness=mode===1?.32:.64
  }
 }
}
