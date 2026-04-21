import { GUI } from 'lil-gui'
import Stats from 'stats.js'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { ParticleEngine } from './particleEngine'

/**
 * GUI
 */
const gui = new GUI({
    title: 'Configuration',
})

/**
 * Stats
 */
const stats = Stats()
document.body.appendChild(stats.dom)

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
 * Particles
 */
const params = {
    count: 500,
    duration: 3,
    strength: 8,
    gravity: 4,
    size: 2,
    color: '#ffffff',
    animatedColor: true,
    basePosition: new THREE.Vector3(0, 0, 0),
    explode: () => particleEngine.explode(),
}

const particleEngine = new ParticleEngine(scene, params)

gui.add(params, 'explode').name('Explode')

gui.add(params, 'count')
    .min(1)
    .max(5000)
    .step(1)
    .name('Count')
    .onChange((v) => particleEngine.updateCount(v))

gui.add(params, 'duration')
    .min(0.5)
    .max(10)
    .step(0.1)
    .name('Duration (s)')
    .onChange((v) => particleEngine.updateDuration(v))

gui.add(params, 'strength')
    .min(0)
    .max(30)
    .step(0.1)
    .name('Strength')
    .onChange((v) => particleEngine.updateStrength(v))

gui.add(params, 'gravity')
    .min(-20)
    .max(30)
    .step(0.1)
    .name('Gravity')
    .onChange((v) => particleEngine.updateGravity(v))

gui.add(params, 'size')
    .min(0.1)
    .max(10)
    .step(0.1)
    .name('Size')
    .onChange((v) => particleEngine.updateSize(v))

const animatedColorController = gui
    .add(params, 'animatedColor')
    .name('Animated color')
    .onChange((v) => particleEngine.updateAnimatedColor(v))

gui.addColor(params, 'color')
    .name('Color')
    .onChange((v) => {
        particleEngine.updateColor(v)
        params.animatedColor = false
        animatedColorController.updateDisplay()
    })

const positionFolder = gui.addFolder('Origin position')
positionFolder.add(params.basePosition, 'x').min(-20).max(20).step(0.1)
positionFolder.add(params.basePosition, 'y').min(-20).max(20).step(0.1)
positionFolder.add(params.basePosition, 'z').min(-20).max(20).step(0.1)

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
