import {
    BufferGeometry,
    Color,
    Float32BufferAttribute,
    NormalBlending,
    Points,
    ShaderMaterial,
    TextureLoader,
    Vector3,
} from 'three'

const DEFAULT_TEXTURE_URL = 'https://i.ibb.co/0ptvNh8Z/smoke.png'
const POINT_MULTIPLIER = 500

export class ParticleEngine {
    #count
    #duration
    #basePosition
    #strength
    #gravity
    #baseSize
    #baseColor
    #useAnimatedColor
    #geometry
    #material
    #mesh
    #velocities
    #elapsed = 0
    #isExploding = false

    constructor(
        scene,
        {
            count = 500,
            duration = 3,
            basePosition = new Vector3(0, 0, 0),
            strength = 8,
            gravity = 4,
            size = 2,
            color = 0xffffff,
            animatedColor = true,
            texture = DEFAULT_TEXTURE_URL,
        } = {},
    ) {
        if (!scene) throw new Error('Missing scene parameter')

        this.#count = count
        this.#duration = duration
        this.#basePosition = basePosition
        this.#strength = strength
        this.#gravity = gravity
        this.#baseSize = size
        this.#baseColor = new Color(color)
        this.#useAnimatedColor = animatedColor

        this.#createGeometry()
        this.#createMaterial(texture)

        this.#mesh = new Points(this.#geometry, this.#material)
        this.#mesh.frustumCulled = false

        scene.add(this.#mesh)

        this.explode()
    }

    #createGeometry() {
        const geometry = new BufferGeometry()
        geometry.setAttribute(
            'position',
            new Float32BufferAttribute(new Float32Array(this.#count * 3), 3),
        )
        geometry.setAttribute(
            'size',
            new Float32BufferAttribute(new Float32Array(this.#count), 1),
        )
        geometry.setAttribute(
            'colour',
            new Float32BufferAttribute(new Float32Array(this.#count * 3), 3),
        )
        geometry.setAttribute(
            'opacity',
            new Float32BufferAttribute(new Float32Array(this.#count), 1),
        )
        geometry.setAttribute(
            'angle',
            new Float32BufferAttribute(new Float32Array(this.#count), 1),
        )

        this.#geometry = geometry
        this.#velocities = new Float32Array(this.#count * 3)
    }

    #createMaterial(textureOrUrl) {
        const diffuseTexture =
            typeof textureOrUrl === 'string'
                ? new TextureLoader().load(textureOrUrl)
                : textureOrUrl

        const vertexShader = `
            uniform float pointMultiplier;
            attribute float size;
            attribute vec3 colour;
            attribute float opacity;
            attribute float angle;
            varying vec3 vColour;
            varying float o;
            varying vec2 vAngle;

            void main() {
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_Position = projectionMatrix * mvPosition;
                gl_PointSize = size * pointMultiplier / gl_Position.w;
                vAngle = vec2(cos(angle), sin(angle));
                vColour = colour;
                o = opacity;
            }
        `

        const fragmentShader = `
            uniform sampler2D diffuseTexture;
            uniform float uProgress;
            uniform float uAnimated;
            varying vec3 vColour;
            varying vec2 vAngle;
            varying float o;

            void main() {
                vec2 coords = (gl_PointCoord - 0.5) * mat2(vAngle.x, vAngle.y, -vAngle.y, vAngle.x) + 0.5;

                // Dégradé temporel 3 stops : toutes les particules partagent la même
                // couleur à un instant T → rouge vif, puis orange, puis jaune.
                vec3 red = vec3(1.0, 0.1, 0.0);
                vec3 orange = vec3(1.0, 0.45, 0.05);
                vec3 yellow = vec3(1.0, 0.9, 0.2);
                float segment = smoothstep(0.0, 0.5, uProgress);
                vec3 animatedColor = mix(
                    mix(red, orange, segment),
                    yellow,
                    smoothstep(0.05, 0.3, uProgress)
                );

                vec3 finalColor = mix(vColour, animatedColor, uAnimated);

                gl_FragColor = vec4(finalColor, texture2D(diffuseTexture, coords).w * o);
            }
        `

        this.#material = new ShaderMaterial({
            uniforms: {
                pointMultiplier: { value: POINT_MULTIPLIER },
                diffuseTexture: { value: diffuseTexture },
                uProgress: { value: 0 },
                uAnimated: { value: this.#useAnimatedColor ? 1 : 0 },
            },
            transparent: true,
            depthWrite: false,
            blending: NormalBlending,
            vertexShader,
            fragmentShader,
        })
    }

    explode() {
        this.#elapsed = 0
        this.#isExploding = true
        this.#material.uniforms.uProgress.value = 0

        const positions = this.#geometry.attributes.position.array
        const sizes = this.#geometry.attributes.size.array
        const colours = this.#geometry.attributes.colour.array
        const opacities = this.#geometry.attributes.opacity.array
        const angles = this.#geometry.attributes.angle.array

        for (let i = 0; i < this.#count; i++) {
            const i3 = i * 3

            positions[i3] = this.#basePosition.x
            positions[i3 + 1] = this.#basePosition.y
            positions[i3 + 2] = this.#basePosition.z

            // Direction aléatoire uniformément distribuée sur une sphère unité
            const u = Math.random() * 2 - 1
            const theta = Math.random() * Math.PI * 2
            const r = Math.sqrt(1 - u * u)
            const dx = r * Math.cos(theta)
            const dy = u
            const dz = r * Math.sin(theta)

            const speed = this.#strength * (0.5 + Math.random() * 0.5)
            this.#velocities[i3] = dx * speed
            this.#velocities[i3 + 1] = dy * speed
            this.#velocities[i3 + 2] = dz * speed

            sizes[i] = this.#baseSize * (0.7 + Math.random() * 0.6)
            this.#writeColor(colours, i3)
            opacities[i] = 1
            angles[i] = Math.random() * Math.PI * 2
        }

        for (const attr of Object.values(this.#geometry.attributes)) {
            attr.needsUpdate = true
        }
    }

    #writeColor(colours, i3) {
        // En mode animé, le shader calcule la couleur à partir de uProgress
        // et ignore vColour, donc on met juste baseColor en fallback.
        colours[i3] = this.#baseColor.r
        colours[i3 + 1] = this.#baseColor.g
        colours[i3 + 2] = this.#baseColor.b
    }

    #rewriteAllColors() {
        const colours = this.#geometry.attributes.colour.array
        for (let i = 0; i < this.#count; i++) {
            this.#writeColor(colours, i * 3)
        }
        this.#geometry.attributes.colour.needsUpdate = true
    }

    update(delta) {
        if (!this.#isExploding) return

        this.#elapsed += delta
        const t = this.#elapsed / this.#duration

        const positions = this.#geometry.attributes.position.array
        const opacities = this.#geometry.attributes.opacity.array

        if (t >= 1) {
            this.#isExploding = false
            this.#material.uniforms.uProgress.value = 1
            for (let i = 0; i < this.#count; i++) opacities[i] = 0
            this.#geometry.attributes.opacity.needsUpdate = true
            return
        }

        this.#material.uniforms.uProgress.value = t

        // Fade quadratique : plus doux en début, s'accélère en fin
        const fade = 1 - t * t

        for (let i = 0; i < this.#count; i++) {
            const i3 = i * 3

            this.#velocities[i3 + 1] -= this.#gravity * delta

            positions[i3] += this.#velocities[i3] * delta
            positions[i3 + 1] += this.#velocities[i3 + 1] * delta
            positions[i3 + 2] += this.#velocities[i3 + 2] * delta

            opacities[i] = fade
        }

        this.#geometry.attributes.position.needsUpdate = true
        this.#geometry.attributes.opacity.needsUpdate = true
    }

    updateCount(newCount) {
        if (newCount === this.#count) return
        this.#count = newCount
        this.#geometry.dispose()
        this.#createGeometry()
        this.#mesh.geometry = this.#geometry
        this.explode()
    }

    updateDuration(newDuration) {
        this.#duration = newDuration
    }

    updateStrength(newStrength) {
        this.#strength = newStrength
    }

    updateGravity(newGravity) {
        this.#gravity = newGravity
    }

    updateSize(newSize) {
        this.#baseSize = newSize
    }

    updateColor(newColor) {
        this.#baseColor.set(newColor)
        // Choisir une couleur explicite désactive le mode animé
        this.#useAnimatedColor = false
        this.#material.uniforms.uAnimated.value = 0
        this.#rewriteAllColors()
    }

    updateAnimatedColor(isAnimated) {
        this.#useAnimatedColor = isAnimated
        this.#material.uniforms.uAnimated.value = isAnimated ? 1 : 0
        this.#rewriteAllColors()
    }
}
