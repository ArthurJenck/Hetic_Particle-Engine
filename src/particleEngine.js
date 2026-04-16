import {
    BufferGeometry,
    Float32BufferAttribute,
    Points,
    PointsMaterial,
    Vector3,
} from 'three'

export class ParticleEngine {
    #count
    #baseSpeed
    #speedDelta
    #randomsArray
    #geometry
    #material
    #mesh

    constructor(
        scene,
        {
            count = 0,
            baseSpeed = new Vector3(0, 0, 0),
            speedDelta = new Vector3(0, 0, 0),
            basePosition = new Vector3(0, 0, 0),
            positionDelta = new Vector3(0, 0, 0),
        } = {},
    ) {
        if (!scene) throw new Error('Missing scene parameter')

        this.#count = count
        this.#baseSpeed = baseSpeed
        this.#speedDelta = speedDelta

        const positionsArray = new Float32Array(this.#count * 3)
        const randomsArray = new Float32Array(this.#count * 3)

        for (let i = 0; i < count; i++) {
            const i3 = i * 3
            const randomX = Math.random()
            const randomY = Math.random()
            const randomZ = Math.random()

            randomsArray[i3] = randomX
            randomsArray[i3 + 1] = randomY
            randomsArray[i3 + 2] = randomZ

            positionsArray[i3] =
                basePosition.x + (randomX - 0.5) * positionDelta.x
            positionsArray[i3 + 1] =
                basePosition.y + (randomY - 0.5) * positionDelta.y
            positionsArray[i3 + 2] =
                basePosition.z + (randomZ - 0.5) * positionDelta.z
        }
        this.#randomsArray = randomsArray
        // this.#positions = positionsArray

        const bufferGeometry = new BufferGeometry()
        bufferGeometry.setAttribute(
            'position',
            new Float32BufferAttribute(positionsArray, 3),
        )
        this.#geometry = bufferGeometry

        this.#material = new PointsMaterial({ color: 0xff0000 })

        this.#mesh = new Points(this.#geometry, this.#material)

        scene.add(this.#mesh)
    }

    update(clockDelta) {
        const positionsArray = this.#geometry.attributes.position.array

        for (let i = 0; i < this.#count; i++) {
            const i3 = i * 3

            positionsArray[i3] +=
                clockDelta *
                (this.#randomsArray[i3] * this.#speedDelta.x +
                    this.#baseSpeed.x)
            positionsArray[i3 + 1] +=
                clockDelta *
                (this.#randomsArray[i3] * this.#speedDelta.y +
                    this.#baseSpeed.y)
            positionsArray[i3 + 2] +=
                clockDelta *
                (this.#randomsArray[i3] * this.#speedDelta.z +
                    this.#baseSpeed.z)
        }

        this.#geometry.attributes.position.needsUpdate = true
    }
}
