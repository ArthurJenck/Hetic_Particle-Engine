import {
    BufferGeometry,
    Float32BufferAttribute,
    Points,
    PointsMaterial,
    Vector3,
} from 'three'

const DEAD_POSITION = -1e9

export class ParticleEngine {
    #count
    #maxCount
    #elapsed = 0
    #baseAge
    #ageDelta
    #particlesDeathTime
    #aliveParticles
    #emitterAge
    #particlesPerSecond
    #emittedCount = 0
    #lastEmittedIndex = -1
    #baseSpeed
    #basePosition
    #positionDelta
    #speedDelta
    #randomsArray
    #progressArray
    #endPosition
    #geometry
    #material
    #mesh
    #easingFunction

    constructor(
        scene,
        {
            maxCount = 0,
            count = 0,
            particleAge = Infinity,
            ageDelta = 0,
            emitterAge = Infinity,
            particlesPerSecond = 0,
            basePosition = new Vector3(0, 0, 0),
            endPosition = new Vector3(0, 0, 0),
            positionDelta = new Vector3(0, 0, 0),
            baseSpeed = new Vector3(0, 0, 0),
            speedDelta = new Vector3(0, 0, 0),
            easingFunction = (x) => x,
        } = {},
    ) {
        if (!scene) throw new Error('Missing scene parameter')

        this.#maxCount = maxCount
        this.#count = count
        this.#baseAge = particleAge
        this.#ageDelta = ageDelta
        this.#emitterAge = emitterAge
        this.#particlesPerSecond = particlesPerSecond
        this.#particlesDeathTime = new Float32Array(maxCount)
        this.#aliveParticles = new Float32Array(maxCount)
        this.#basePosition = basePosition
        this.#endPosition = endPosition
        this.#positionDelta = positionDelta
        this.#baseSpeed = baseSpeed
        this.#speedDelta = speedDelta
        this.#progressArray = new Float32Array(maxCount * 3)
        this.#easingFunction = easingFunction

        this.#generateRandoms()
        this.createGeometry()
        this.#resetPool()
        this.#geometry.setDrawRange(0, count)
        this.createMaterial()

        this.#mesh = new Points(this.#geometry, this.#material)
        this.#mesh.frustumCulled = false

        scene.add(this.#mesh)
    }

    createGeometry() {
        const positionsArray = new Float32Array(this.#maxCount * 3)
        const bufferGeometry = new BufferGeometry()
        bufferGeometry.setAttribute(
            'position',
            new Float32BufferAttribute(positionsArray, 3),
        )

        this.#geometry = bufferGeometry
    }

    createMaterial() {
        this.#material = new PointsMaterial({ color: 0xff0000 })
    }

    #createParticle(i, positionsArray) {
        const lifespan =
            this.#baseAge + (Math.random() - 0.5) * 2 * this.#ageDelta
        this.#particlesDeathTime[i] = this.#elapsed + lifespan

        this.#aliveParticles[i] = true

        const i3 = i * 3

        this.#progressArray[i3] = 0
        this.#progressArray[i3 + 1] = 0
        this.#progressArray[i3 + 2] = 0

        positionsArray[i3] =
            this.#basePosition.x +
            (this.#randomsArray[i3] - 0.5) * this.#positionDelta.x
        positionsArray[i3 + 1] =
            this.#basePosition.y +
            (this.#randomsArray[i3 + 1] - 0.5) * this.#positionDelta.y
        positionsArray[i3 + 2] =
            this.#basePosition.z +
            (this.#randomsArray[i3 + 2] - 0.5) * this.#positionDelta.z
    }

    #updateParticle(i, positionsArray, delta) {
        if (!this.#aliveParticles[i]) return
        if (this.#elapsed >= this.#particlesDeathTime[i]) {
            this.#killParticle(i)
            return
        }

        const i3 = i * 3

        this.#updateAxis(i3, positionsArray, delta, 'x', 0)
        this.#updateAxis(i3, positionsArray, delta, 'y', 1)
        this.#updateAxis(i3, positionsArray, delta, 'z', 2)
    }

    #updateAxis(i3, positionsArray, delta, axis, offset) {
        const speed =
            this.#baseSpeed[axis] +
            this.#randomsArray[i3 + offset] * this.#speedDelta[axis]

        let progress = this.#progressArray[i3 + offset] + speed * delta
        if (progress < 0) progress = 0
        else if (progress > 1) progress = 1
        this.#progressArray[i3 + offset] = progress

        const randomOffset =
            (this.#randomsArray[i3 + offset] - 0.5) * this.#positionDelta[axis]
        const start = this.#basePosition[axis] + randomOffset
        const end = this.#endPosition[axis] + randomOffset

        positionsArray[i3 + offset] =
            start + (end - start) * this.#easingFunction(progress)
    }

    #resetPool() {
        const positionsArray = this.#geometry.attributes.position.array

        for (let i = 0; i < this.#count; i++) {
            this.#aliveParticles[i] = false

            const i3 = i * 3
            positionsArray[i3] = DEAD_POSITION
            positionsArray[i3 + 1] = DEAD_POSITION
            positionsArray[i3 + 2] = DEAD_POSITION
        }

        this.#geometry.attributes.position.needsUpdate = true
    }

    #emit(positionsArray) {
        if (this.#particlesPerSecond <= 0) return

        const emissionTime = Math.min(this.#elapsed, this.#emitterAge)
        const targetEmissions = Math.floor(
            emissionTime * this.#particlesPerSecond,
        )

        while (this.#emittedCount < targetEmissions) {
            const slot = this.#findDeadSlot()
            if (slot === -1) break

            this.#createParticle(slot, positionsArray)
            this.#emittedCount++
        }
    }

    #findDeadSlot() {
        if (this.#count === 0) return -1

        const start = (this.#lastEmittedIndex + 1) % this.#count
        for (let offset = 0; offset < this.#count; offset++) {
            const i = (start + offset) % this.#count
            if (!this.#aliveParticles[i]) {
                this.#lastEmittedIndex = i
                return i
            }
        }

        return -1
    }

    #generateRandoms() {
        const randomsArray = new Float32Array(this.#maxCount * 3)

        for (let i = 0; i < this.#maxCount; i++) {
            const i3 = i * 3

            const randomX = Math.random()
            const randomY = Math.random()
            const randomZ = Math.random()

            randomsArray[i3] = randomX
            randomsArray[i3 + 1] = randomY
            randomsArray[i3 + 2] = randomZ
        }

        this.#randomsArray = randomsArray
    }

    updateCount(newCount) {
        this.#count = newCount
        this.#geometry.setDrawRange(0, newCount)

        this.reset()
    }

    updateMaxAge(newDuration) {
        this.#baseAge = newDuration

        this.reset()
    }

    updateAgeDelta(newDelta) {
        this.#ageDelta = newDelta

        this.reset()
    }

    updateEmitterAge(newEmitterAge) {
        this.#emitterAge = newEmitterAge

        this.reset()
    }

    updateParticlesPerSecond(newRate) {
        this.#particlesPerSecond = newRate

        this.reset()
    }

    #killParticle(i) {
        this.#aliveParticles[i] = false

        const i3 = i * 3
        const positionsArray = this.#geometry.attributes.position.array

        positionsArray[i3] = DEAD_POSITION
        positionsArray[i3 + 1] = DEAD_POSITION
        positionsArray[i3 + 2] = DEAD_POSITION
    }

    reset() {
        this.#elapsed = 0
        this.#emittedCount = 0
        this.#lastEmittedIndex = -1
        this.#mesh.visible = true
        this.#resetPool()
    }

    update(delta) {
        this.#elapsed += delta
        const positionsArray = this.#geometry.attributes.position.array

        this.#emit(positionsArray)

        for (let i = 0; i < this.#count; i++) {
            this.#updateParticle(i, positionsArray, delta)
        }

        this.#geometry.attributes.position.needsUpdate = true
    }
}
