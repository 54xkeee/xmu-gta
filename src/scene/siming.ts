import {loadHaiyun,mountHaiyun} from './haiyun'
import {settleHaiyun} from './haiyunSite'
import { loadSimingCoast, mountSimingCoast } from './simingCoast'
import { settleCoast } from './simingCoastSite'
import { loadSimingCore, mountSimingCore, furongReflection } from './simingCore'
import { settleCore } from './simingCoreSite'
import { furongHills } from './furongHills'
import { renderer, cam as camera } from './engine'
import { furongWalk } from './furongWalk'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { loadTerrain, sea, lakes, contains } from './simingTerrain'
import { surface } from './simingSurface'
import { details } from './simingDetails'
import './siming.css'

const scene = new T.Scene()
camera.near = 0.08
camera.far = 7600
camera.fov = 57
renderer.toneMapping = T.NeutralToneMapping
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
// Fixed sun and scenery. Regenerate only when the user moves the shadow focus.
renderer.shadowMap.autoUpdate = false
function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)
const orbit = new OrbitControls(camera, renderer.domElement)
orbit.enableDamping = true
orbit.screenSpacePanning = false
orbit.minDistance = 12
orbit.maxDistance = 1620
orbit.maxPolarAngle = Math.PI * 0.49
const sun = new T.DirectionalLight(0xffeed4)
sun.castShadow = true
sun.shadow.mapSize.set(3072, 3072)
Object.assign(sun.shadow.camera, {
  left: -350,
  right: 350,
  top: 350,
  bottom: -350,
  near: 5,
  far: 1580,
})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias = 0.2
sun.shadow.bias = -0.0002
const sky = new T.HemisphereLight(0xdcecff, 0xd6bba1)
scene.add(sun, sun.target, sky)
const loader = new T.TextureLoader()
const [terrain, core, coast, haiyun, ...skies] = await Promise.all([
  loadTerrain(),
  loadSimingCore(),
  loadSimingCoast(),
  loadHaiyun(),
  ...['day', 'rain', 'night'].map(async (name) => {
    const texture = await loader.loadAsync('/materials/sky-' + name + '.webp')
    texture.mapping = T.EquirectangularReflectionMapping
    texture.colorSpace = T.SRGBColorSpace
    return texture
  }),
] as const)
settleCore(terrain)
settleCoast(terrain)
furongHills(terrain)
settleHaiyun(terrain)
const buildingWeather = mountSimingCore(core, skies)
const coastWeather = mountSimingCoast(coast, skies)
const haiyunWeather = mountHaiyun(haiyun, skies)
scene.add(core, coast, haiyun)
const time = surface(scene, terrain)
const bulb = details(scene, terrain)
const reflect = furongReflection(scene, renderer, camera, sea + lakes[0].level)

const rainPos = new Float32Array(2800 * 6)
for (let i = 0; i < rainPos.length; i += 6) {
  const x = Math.random() * 110 - 55,
    z = Math.random() * 110 - 55,
    y = Math.random() * 96 - 48
  rainPos.set([x, y, z, x + 0.16, y - 0.78, z], i)
}
const rainGeometry = new T.BufferGeometry()
rainGeometry.setAttribute('position', new T.BufferAttribute(rainPos, 3))
const rain = new T.LineSegments(
  rainGeometry,
  new T.LineBasicMaterial({
    color: 0xc7dae3,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  }),
)
scene.add(rain)

const stops: [string, number, number, number, number, number][] = [
  ['山海全景', -120, 646, -1130, 430, 920],
  ['芙蓉湖', -64, 519, -195, 76, 400],
  ['思源谷', 132, 1117, -108, 105, 1197],
  ['上弦场', -401, 430, -232, 63, 380],
  ['白城海岸', -550, 843, -766, 89, 1078],
  ['凌云坡道', -46, 940, -178, 108, 841],
  ['海韵园', -699, 2026, -1060, 164, 2295],
  ['演武匝道', -562, 643, -633, 71, 704],
  ['群贤楼群', -51, 187, -114, 22, 132],
  ['颂恩楼', 16, 373, -80, 96, 530],
  ['群贤校门', 0, 0, 14, 7, -27],
  ['大南校门', 202, 415, 229, 13, 404],
  ['湖心亭', -76, 505, -110, 9, 461],
  ['建南石阶', -327, 441, -420, 7, 403],
  ['上弦望海', -405, 427, -340, 16, 437],
  ['白城天桥', -514, 884, -583, 37, 815],
  ['演武场', -215, 186, -357, 94, 200],
  ['胡里山', -913, 1322, -1005, 45, 1411],
  ['海韵中庭', -683, 2011, -744, 59, 2115],
  ['海韵公寓', 27, 2114, -115, 99, 2167],
  ['海韵五号', 9, 2008, -14, 21, 2002],
  ['海韵入口', -102, 2026, -122, 24, 1973],
  ['凌云公寓', 44, 891, -65, 87, 774],
  ['凌云隧道', -255, 1355, -286, 40, 1349],
  ['芙蓉四', -160, 795, -191, 47, 736],
  ['思源谷入口', -13, 1006, -17, 52, 988],
]
const hud = document.querySelector('main')!
hud.className = 'siming'
hud.innerHTML = `
 <header>思明 · 山海地形<small>群贤校门为原点 · 高程为估算</small></header>
 <aside><button id="weather"></button><a href="?">返回翔安</a></aside>
 <nav aria-label="地形位置"></nav>
 <footer>拖动环视　滚轮缩放　右键平移　T 切换天气　H 隐藏界面</footer>`
// Keep attribution visible in photo mode. Xiang'an may already supply the OSM link.
const credit = document.createElement('div')
credit.className = 'siming-credit'
const osm =
  document.querySelector<HTMLAnchorElement>('a.credit[href="https://www.openstreetmap.org/copyright"]') ??
  document.createElement('a')
osm.classList.remove('credit')
osm.href = 'https://www.openstreetmap.org/copyright'
osm.target = '_blank'
osm.rel = 'noopener'
osm.textContent = '© OpenStreetMap contributors'
credit.append(osm, ' · Copernicus GLO-30')
document.body.append(credit)
const walk = await furongWalk(scene, camera)
const weather = document.querySelector<HTMLButtonElement>('#weather')!
let mode = 0
function setWeather(m: number) {
  mode = m
  buildingWeather(m)
  coastWeather(m)
  haiyunWeather(m)
  weather.textContent = ['晴天', '雨天', '夜晚'][mode] + '  ↻'
  scene.background = skies[m]
  scene.backgroundIntensity = [1.05, 0.76, 0.175][m]
  scene.fog = new T.FogExp2([0xcfdfe7, 0x9eacb4, 0x17253b][m], [0.00064, 0.00128, 0.00091][m])
  sky.intensity = [1.21, 1.03, 0.39][m]
  sun.intensity = [3.38, 0.6, 0.28][m]
  sun.color.setHex([0xffeed4, 0xe7f3ff, 0x9bb9f6][m])
  bulb.color.setHex(0xffd288).multiplyScalar(m === 2 ? 6 : 1)
  rain.visible = m === 1
}
weather.onclick = () => setWeather((mode + 1) % 3)
setWeather(0)
const controls = stops.map(([label, x, z, u, v, w]) => {
  const button = document.createElement('button')
  button.textContent = label
  button.onclick = () => {
    for (const b of Array.from(hud.querySelectorAll('nav button'))) b.setAttribute('aria-pressed', String(b === button))
    orbit.enabled = true
    walk.enter(0)
    orbit.target.set(x, floor(x, z), z)
    camera.position.set(u, v, w)
    orbit.update()
  }
  hud.querySelector('nav')!.append(button)
  return button
})
function floor(x: number, z: number) {
  const level = lakes.find((l) => contains(l.points, x, z))?.level ?? 0
  return Math.max(sea + level, terrain.ground(x, z))
}
for (const [name, side] of [
  ['隧道西口', 1],
  ['隧道中段', 2],
  ['隧道东口', -1],
] as const) {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = () => {
    for (const item of Array.from(hud.querySelectorAll('nav button')))
      item.setAttribute('aria-pressed', String(button === item))
    orbit.enabled = false
    walk.enter(side)
  }
  hud.querySelector('nav')!.append(button)
}
controls[0].click()
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'KeyT') setWeather((mode + 1) % 3)
  if (e.code === 'KeyH') hud.hidden = !hud.hidden
  if (e.code.startsWith('Digit')) controls[Number(e.key) - 1]?.click()
})
let previous = 0
function animate(ms: number) {
  const dt = Math.min(0.1, (ms - previous) / 1000)
  previous = ms
  time.value = ms / 1000
  if (walk.frame(ms / 1000, dt, mode)) {
    rain.visible = false
    if (!sun.shadow.map || camera.position.distanceTo(sun.target.position) > 48) {
      sun.target.position.copy(camera.position)
      sun.position.copy(camera.position).add(new T.Vector3(-412, 660, 378))
      renderer.shadowMap.needsUpdate = true
    }
    renderer.render(scene, camera)
    requestAnimationFrame(animate)
    return
  }
  rain.visible = mode === 1
  orbit.update()
  const target = orbit.target
  target.x = T.MathUtils.clamp(target.x, -1120, 1430)
  target.z = T.MathUtils.clamp(target.z, -390, 2700)
  target.y = floor(target.x, target.z)
  const eye = camera.position
  eye.y = Math.max(eye.y, floor(eye.x, eye.z) + 3)
  camera.lookAt(target)
  if (target.distanceTo(sun.target.position) > 85 || !sun.shadow.map) {
    sun.target.position.copy(target)
    sun.position.copy(target).add(new T.Vector3(-412, 660, 378))
    renderer.shadowMap.needsUpdate = true
  }
  if (rain.visible) {
    rain.position.copy(eye)
    for (let i = 1; i < rainPos.length; i += 6) {
      rainPos[i] -= dt * 34
      if (rainPos[i] < -48) rainPos[i] += 96
      rainPos[i + 3] = rainPos[i] - 0.78
    }
    rainGeometry.attributes.position.needsUpdate = true
  }
  reflect(ms, mode)
  renderer.render(scene, camera)
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
