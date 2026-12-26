import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { loadTerrain, sea, lakes, contains } from './simingTerrain'
import { surface } from './simingSurface'
import { details } from './simingDetails'
import './siming.css'

const scene = new T.Scene()
const camera = new T.PerspectiveCamera(57, 1, 0.8, 7600)
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
document.body.append(renderer.domElement)
renderer.toneMapping = T.NeutralToneMapping
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
// Fixed sun. Refresh on a new focus or once the canopy LOD settles.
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
Object.assign(sun.shadow.camera, { left: -350, right: 350, top: 350, bottom: -350, near: 5, far: 1580 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias = 0.2
sun.shadow.bias = -0.0002
const sky = new T.HemisphereLight(0xdcecff, 0xd6bba1)
scene.add(sun, sun.target, sky)
const loader = new T.TextureLoader()
const [terrain, ...skies] = await Promise.all([
  loadTerrain(),
  ...['day', 'rain', 'night'].map(async (name) => {
    const texture = await loader.loadAsync('/materials/sky-' + name + '.webp')
    texture.mapping = T.EquirectangularReflectionMapping
    texture.colorSpace = T.SRGBColorSpace
    return texture
  }),
] as const)
const time = surface(scene, terrain)
const { bulb, updateCrowns } = details(scene, terrain)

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
const osm = document.querySelector<HTMLAnchorElement>('a.credit[href="https://www.openstreetmap.org/copyright"]') ?? document.createElement('a')
osm.classList.remove('credit')
osm.href = 'https://www.openstreetmap.org/copyright'
osm.target = '_blank'
osm.rel = 'noopener'
osm.textContent = '© OpenStreetMap contributors'
credit.append(osm, ' · Copernicus GLO-30')
document.body.append(credit)
const weather = document.querySelector<HTMLButtonElement>('#weather')!
let mode = 0
function setWeather(m: number) {
  mode = m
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
    for (const b of controls) b.setAttribute('aria-pressed', String(b === button))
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
controls[0].click()
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'KeyT') setWeather((mode + 1) % 3)
  if (e.code === 'KeyH') hud.hidden = !hud.hidden
  if (e.code.startsWith('Digit')) controls[Number(e.key) - 1]?.click()
})
let previous = 0
let canopyShadowAt = Infinity
function animate(ms: number) {
  const dt = Math.min(0.1, (ms - previous) / 1000)
  previous = ms
  time.value = ms / 1000
  orbit.update()
  const target = orbit.target
  target.x = T.MathUtils.clamp(target.x, -1120, 1430)
  target.z = T.MathUtils.clamp(target.z, -390, 2700)
  target.y = floor(target.x, target.z)
  const eye = camera.position
  eye.y = Math.max(eye.y, floor(eye.x, eye.z) + 3)
  camera.lookAt(target)
  if (updateCrowns(eye)) canopyShadowAt = ms + 200
  if (target.distanceTo(sun.target.position) > 85 || !sun.shadow.map || ms >= canopyShadowAt) {
    sun.target.position.copy(target)
    sun.position.copy(target).add(new T.Vector3(-412, 660, 378))
    renderer.shadowMap.needsUpdate = true
    canopyShadowAt = Infinity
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
  renderer.render(scene, camera)
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
