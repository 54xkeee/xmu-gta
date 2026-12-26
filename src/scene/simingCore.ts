import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

export async function loadSimingCore(){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 return (await loader.loadAsync('/sm/QunxianSongen.glb')).scene
}

function plaques(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const c=canvas.getContext('2d')!
 c.font='bold 81px "PingFang SC","Noto Sans CJK SC",sans-serif'
 c.textAlign='center'
 c.textBaseline='middle'
 const names=['群 賢 樓','廈 門 大 學','頌 恩 樓','科学艺术中心','厦 门 大 学','厦 门 大 学','鲁 迅 广 场']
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
export function mountSimingCore(root:T.Group,skies:T.Texture[]){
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
  m.name='Qunxian_'+items[0].name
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

// One reduced planar pass for the island and shoreline. Reuse the last frame
// when the orbit is stationary. Waves remain animated by the water shader.
export function furongReflection(scene:T.Scene,renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,y:number){
 const target=new T.WebGLRenderTarget(480,270)
 const reflected=new T.PerspectiveCamera()
 const matrix=new T.Matrix4()
 const eye=new T.Vector3(),look=new T.Vector3()
 const water=scene.getObjectByName('芙蓉湖') as T.Mesh<T.BufferGeometry,T.MeshPhongMaterial>
 const render=water.material.onBeforeCompile.bind(water.material)
 const amount={value:0}
 water.material.customProgramCacheKey=()=>'FurongLakeReflection'
 water.material.onBeforeCompile=(shader,r)=>{
  render(shader,r)
  shader.uniforms.mirrorMatrix={value:matrix}
  shader.uniforms.mirrorMap={value:target.texture}
  shader.uniforms.reflectionStrength=amount
  shader.fragmentShader='uniform mat4 mirrorMatrix; uniform sampler2D mirrorMap; uniform float reflectionStrength;\n'+
   shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 surface=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec4 q=mirrorMatrix*vec4(surface,1.);
    vec2 uvLake=q.xy/max(.001,q.w)*.5+.5;
    uvLake+=.005*vec2(a,b);
    float edge=min(min(uvLake.x,uvLake.y),min(1.-uvLake.x,1.-uvLake.y));
    vec3 rippled=texture2D(mirrorMap,clamp(uvLake,.001,.999)).rgb;
    outgoingLight=mix(outgoingLight,rippled,smoothstep(0.,.05,edge)*reflectionStrength);
    #include <opaque_fragment>
   `)
 }
 let stamp=-Infinity,weather=-1
 const previous=new T.Matrix4()
 return (now:number,mode:number)=>{
  const distance=camera.position.distanceTo(eye.set(-76,0,505))
  amount.value=.44*(1-T.MathUtils.smoothstep(distance,235,370))
  if(amount.value<=0)return
  camera.updateMatrixWorld(true)
  if(weather===mode&&(previous.equals(camera.matrixWorld)||now-stamp<98))return
  stamp=now
  weather=mode
  previous.copy(camera.matrixWorld)
  reflected.copy(camera)
  camera.getWorldDirection(look).add(camera.position)
  look.y=2*y-look.y
  reflected.position.y=2*y-camera.position.y
  reflected.up.y=-1
  reflected.lookAt(look)
  reflected.updateMatrixWorld(true)
  matrix.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse)
  water.visible=false
  const old=renderer.getRenderTarget()
  try{
   renderer.setRenderTarget(target)
   renderer.render(scene,reflected)
  }finally{
   renderer.setRenderTarget(old)
   water.visible=true
  }
 }
}
