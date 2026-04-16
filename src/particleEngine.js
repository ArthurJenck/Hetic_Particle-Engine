import {
    BufferGeometry,
    Float32BufferAttribute,
    Points,
    PointsMaterial,
} from 'three'

export class ParticleEngine {
    count = 0
    positions
    geometry
    material
    mesh
    #randomsArray

    constructor(scene, count, limitX = 0, limitY = 0, limitZ = 0) {
        if (!scene) throw new Error('Missing scene parameter')

        this.count = count

        const positionsArray = new Float32Array(count * 3)
        const randomsArray = new Float32Array(count * 3)

        for (let i = 0; i < count; i++) {
            const i3 = i * 3
            const randomX = Math.random()
            const randomY = Math.random()
            const randomZ = Math.random()

            randomsArray[i3] = randomX
            randomsArray[i3 + 1] = randomY
            randomsArray[i3 + 2] = randomZ

            positionsArray[i3] = (randomX - 0.5) * limitX
            positionsArray[i3 + 1] = (randomY - 0.5) * limitY
            positionsArray[i3 + 2] = (randomZ - 0.5) * limitZ
        }
        this.#randomsArray = randomsArray
        this.positions = positionsArray

        const bufferGeometry = new BufferGeometry()
        bufferGeometry.setAttribute(
            'position',
            new Float32BufferAttribute(positionsArray, 3),
        )
        this.geometry = bufferGeometry

        this.material = new PointsMaterial({ color: 0xff0000 })

        this.mesh = new Points(this.geometry, this.material)

        scene.add(this.mesh)
    }

    update(delta, speed = 1) {
        const positionsArray = this.geometry.attributes.position.array

        for (let i = 0; i < this.count; i++) {
            const i3 = i * 3

            positionsArray[i3] += this.#randomsArray[i3] * delta * speed
        }

        this.geometry.attributes.position.needsUpdate = true
    }
}
