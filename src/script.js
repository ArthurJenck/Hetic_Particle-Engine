import { GUI } from 'lil-gui'
import Stats from 'stats.js'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { ParticleEngine } from './particleEngine'

/**
 * GUI
 */
const gui = new GUI({
    // closeFolders: true,
    title: 'Configuration',
})

/**
 * Stats
 */
const stats = Stats()
document.body.appendChild(stats.dom)

/**
 * Textures
 */

const textureLoader = new THREE.TextureLoader()

/**
 * Canvas
 */
const canvas = document.querySelector('canvas.webgl')

const scene = new THREE.Scene()

const sizes = {
    width: window.innerWidth,
    height: window.innerHeight,
}

/**
 * Axes helper
 */
const axesHelper = new THREE.AxesHelper(sizes.width, sizes.height)
scene.add(axesHelper)

axesHelper.visible = false

/**
 * Camera
 */
const camera = new THREE.PerspectiveCamera(
    60,
    sizes.width / sizes.height,
    0.1,
    155,
)

camera.position.set(10, 10, 10)
camera.lookAt(0, 0, 0)

scene.add(camera)

/**
 * Easings
 */
const linearEasing = (x) => x

const easeEasing = (x) => {
    const n1 = 7.5625
    const d1 = 2.75

    if (x < 1 / d1) {
        return n1 * x * x
    } else if (x < 2 / d1) {
        return n1 * (x -= 1.5 / d1) * x + 0.75
    } else if (x < 2.5 / d1) {
        return n1 * (x -= 2.25 / d1) * x + 0.9375
    } else {
        return n1 * (x -= 2.625 / d1) * x + 0.984375
    }
}

/**
 * Objects
 */

const params = {
    maxCount: 10000,
    count: 100,
    particleAge: 60,
    ageDelta: 5,
    emitterAge: Infinity,
    particlesPerSecond: 50,
    basePosition: new THREE.Vector3(0, 0, 0),
    endPosition: new THREE.Vector3(0, 0, 0),
    positionDelta: new THREE.Vector3(10, 10, 10),
    baseSpeed: new THREE.Vector3(0, 0, 0),
    speedDelta: new THREE.Vector3(0, 0, 0),
    easingFunction: linearEasing,
}

gui.add(params, 'count')
    .min(0)
    .max(params.maxCount)
    .onChange((newCount) => particleEngine.updateCount(newCount))
    .name('Count')

gui.add(params, 'particleAge')
    .min(1)
    .max(3600)
    .step(0.001)
    .name('Life duration')
    .onChange((newDuration) => particleEngine.updateMaxAge(newDuration))

gui.add(params, 'ageDelta')
    .min(0)
    .max(1000)
    .step(0.001)
    .name('Age delta')
    .onChange((newDelta) => particleEngine.updateAgeDelta(newDelta))

const emitterFolder = gui.addFolder('Emitter')
emitterFolder
    .add(params, 'emitterAge')
    .min(0)
    .max(3600)
    .step(0.001)
    .name('Emitter age')
    .onChange((newAge) => particleEngine.updateEmitterAge(newAge))
emitterFolder
    .add(params, 'particlesPerSecond')
    .min(0)
    .max(1000)
    .step(1)
    .name('Particles / sec')
    .onChange((newRate) => particleEngine.updateParticlesPerSecond(newRate))

const positionFolder = gui.addFolder('Position')
const basePositionFolder = positionFolder.addFolder('Base position')
basePositionFolder.add(params.basePosition, 'x').min(-50).max(50).step(0.001)
basePositionFolder.add(params.basePosition, 'y').min(-50).max(50).step(0.001)
basePositionFolder.add(params.basePosition, 'z').min(-50).max(50).step(0.001)

const positionDeltaFolder = positionFolder.addFolder('Position delta')
positionDeltaFolder.add(params.positionDelta, 'x').min(0).max(50).step(0.001)
positionDeltaFolder.add(params.positionDelta, 'y').min(0).max(50).step(0.001)
positionDeltaFolder.add(params.positionDelta, 'z').min(0).max(50).step(0.001)

const endPositionFolder = positionFolder.addFolder('End position')
endPositionFolder.add(params.endPosition, 'x').min(-50).max(50).step(0.001)
endPositionFolder.add(params.endPosition, 'y').min(-50).max(50).step(0.001)
endPositionFolder.add(params.endPosition, 'z').min(-50).max(50).step(0.001)

const speedFolder = gui.addFolder('Speed')
const baseSpeedFolder = speedFolder.addFolder('Base speed')
baseSpeedFolder.add(params.baseSpeed, 'x').min(-5).max(5).step(0.1)
baseSpeedFolder.add(params.baseSpeed, 'y').min(-5).max(5).step(0.1)
baseSpeedFolder.add(params.baseSpeed, 'z').min(-5).max(5).step(0.1)

const speedDelta = speedFolder.addFolder('Speed delta')
speedDelta.add(params.speedDelta, 'x').min(0).max(10).step(0.001)
speedDelta.add(params.speedDelta, 'y').min(0).max(10).step(0.001)
speedDelta.add(params.speedDelta, 'z').min(0).max(10).step(0.001)

const particleEngine = new ParticleEngine(scene, params)
console.log(particleEngine)

/**
 * Lights
 */
const ambientLight = new THREE.AmbientLight(0xffffff, 3)
scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(0xffffff, 3)
directionalLight.position.set(-20, 20, -20)
directionalLight.castShadow = true

directionalLight.shadow.mapSize.width = 2056
directionalLight.shadow.mapSize.height = 2056
directionalLight.shadow.camera.top = 15
directionalLight.shadow.camera.right = 15
directionalLight.shadow.camera.bottom = -15
directionalLight.shadow.camera.left = -15
directionalLight.shadow.camera.near = 1
directionalLight.shadow.camera.far = 200

scene.add(directionalLight)

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
})
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap

renderer.render(scene, camera)

/**
 * Controls
 */
const controls = new OrbitControls(camera, renderer.domElement)

/**
 * Tick
 */
const clock = new THREE.Clock()

const tick = () => {
    const delta = clock.getDelta()
    particleEngine.update(delta)

    stats.update()
    controls.update()
    renderer.render(scene, camera)
    requestAnimationFrame(tick)
}

requestAnimationFrame(tick)
