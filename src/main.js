import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createMiner } from './models.js'
import { createWorld } from './world.js'

const canvas = document.querySelector('canvas')
const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
if (!context) {
  const message = document.createElement('p')
  message.textContent = 'Cảnh này cần WebGL 2. Hãy bật tăng tốc đồ họa trong trình duyệt rồi mở lại trang.'
  canvas.replaceWith(message)
} else {
  start(context)
}

function start(context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene()
  const world = createWorld(scene)
  const miner = createMiner(scene, world.mats)

  const camera = new THREE.PerspectiveCamera(39, 1, 0.05, 100)
  camera.position.set(2.35, 1.93, 5.1)
  const controls = new OrbitControls(camera, canvas)
  controls.target.set(0, 1.17, 0)
  controls.enablePan = false
  controls.minDistance = 4
  controls.maxDistance = 8
  controls.minPolarAngle = 0.85
  controls.maxPolarAngle = 1.56
  controls.minAzimuthAngle = -0.22
  controls.maxAzimuthAngle = 1.15
  controls.update()
  controls.saveState()
  canvas.addEventListener('dblclick', () => controls.reset())

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // Giữ cả Steve và tảng đá trong khung hình dọc.
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(39 * Math.PI / 360) / Math.min(1, camera.aspect / 0.75)))
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  let paused = false
  let seconds = 0
  let last = performance.now()
  window.addEventListener('keydown', event => {
    if (event.code === 'Space' && !event.repeat) paused = !paused
  })
  renderer.setAnimationLoop(now => {
    if (!paused) seconds += THREE.MathUtils.clamp((now - last) / 1000, 0, 0.1)
    last = now
    world.update(seconds)
    miner.update(seconds)
    renderer.render(scene, camera)
  })
}
