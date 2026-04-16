import {
    BufferGeometry,
    Float32BufferAttribute,
    Points,
    PointsMaterial,
    Vector3,
} from 'three'

export class ParticleEngine {
    #count
    #maxCount
    #baseSpeed
    #basePosition
    #positionDelta
    #speedDelta
    #randomsArray
    #geometry
    #material
    #mesh

    constructor(
        scene,
        {
            maxCount = 0,
            count = 0,
            basePosition = new Vector3(0, 0, 0),
            positionDelta = new Vector3(0, 0, 0),
            baseSpeed = new Vector3(0, 0, 0),
            speedDelta = new Vector3(0, 0, 0),
        } = {},
    ) {
        if (!scene) throw new Error('Missing scene parameter')

        this.#maxCount = maxCount
        this.#count = count
        this.#basePosition = basePosition
        this.#positionDelta = positionDelta
        this.#baseSpeed = baseSpeed
        this.#speedDelta = speedDelta

        this.#generateRandoms()
        this.createGeometry()
        this.positionParticles()
        this.#geometry.setDrawRange(0, count)
        this.createMaterial()

        this.#mesh = new Points(this.#geometry, this.#material)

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
        const i3 = i * 3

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
        const i3 = i * 3

        positionsArray[i3] +=
            delta *
            (this.#randomsArray[i3] * this.#speedDelta.x + this.#baseSpeed.x)
        positionsArray[i3 + 1] +=
            delta *
            (this.#randomsArray[i3] * this.#speedDelta.y + this.#baseSpeed.y)
        positionsArray[i3 + 2] +=
            delta *
            (this.#randomsArray[i3] * this.#speedDelta.z + this.#baseSpeed.z)
    }

    positionParticles() {
        const positionsArray = this.#geometry.attributes.position.array

        for (let i = 0; i < this.#maxCount; i++) {
            this.#createParticle(i, positionsArray)
        }

        this.#geometry.attributes.position.needsUpdate = true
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
    }

    update(delta) {
        const positionsArray = this.#geometry.attributes.position.array

        for (let i = 0; i < this.#count; i++) {
            this.#updateParticle(i, positionsArray, delta)
        }

        this.#geometry.attributes.position.needsUpdate = true
    }
}
