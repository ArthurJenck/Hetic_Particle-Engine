import {
    BufferGeometry,
    Float32BufferAttribute,
    Points,
    PointsMaterial,
    Vector3,
} from 'three'

export class ParticleEngine {
    #count = 0
    #speed = 1
    #positions
    #geometry
    #material
    #mesh
    #randomsArray

    constructor(scene, params) {
        if (!scene) throw new Error('Missing scene parameter')

        this.#count = params.count
        this.#speed = params.speed

        const basePosition = params.basePosition
            ? { ...params.basePosition }
            : new Vector3(0, 0, 0)

        const limitX = params.limitX ?? 100
        const limitY = params.limitY ?? 100
        const limitZ = params.limitZ ?? 100

        const positionsArray = new Float32Array(this.#count * 3)
        const randomsArray = new Float32Array(this.#count * 3)

        for (let i = 0; i < this.#count; i++) {
            const i3 = i * 3
            const randomX = Math.random()
            const randomY = Math.random()
            const randomZ = Math.random()

            randomsArray[i3] = randomX
            randomsArray[i3 + 1] = randomY
            randomsArray[i3 + 2] = randomZ

            positionsArray[i3] = (randomX - 0.5) * limitX + basePosition.x
            positionsArray[i3 + 1] = (randomY - 0.5) * limitY + basePosition.y
            positionsArray[i3 + 2] = (randomZ - 0.5) * limitZ + basePosition.z
        }
        this.#randomsArray = randomsArray
        this.#positions = positionsArray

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

    update(delta) {
        const positionsArray = this.#geometry.attributes.position.array

        for (let i = 0; i < this.#count; i++) {
            const i3 = i * 3

            positionsArray[i3] += this.#randomsArray[i3] * delta * this.#speed
        }

        this.#geometry.attributes.position.needsUpdate = true
    }
}
