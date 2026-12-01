import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import {
  AdditiveBlending,
  Box3,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  RGBAFormat,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'

const MODEL_URL = '/models/energy.glb'
const CAPSULE_CORE_POS = new Vector3(4.0, 9.4, 0.1)
// Temporary diagnostic toggle: bypass desktop EffectComposer/UnrealBloomPass
const ENABLE_DESKTOP_BLOOM = false

type ChapterDef = {
  index: string
  title: string
  line: string
  detail: string
  side: 'left' | 'right'
  centre: number
  azimuth: number
  elevation: number
  target: [number, number, number]
  distance: number
  fov: number
  handYaw: number
  handPitch: number
  emissiveHex: string
  emissiveIntensity: number
  glassHex: string
  coreLightHex: string
  coreLightIntensity: number
  keyLightHex: string
  rimLightHex: string
  rimLightIntensity: number
  fillLightHex: string
  mothHex: string
  bloomStrength: number
}

const CHAPTERS: ChapterDef[] = [
  {
    index: '01',
    title: 'Awakening',
    line: 'A spark finds its place.',
    detail: 'In the quiet before an idea takes shape, a single point of energy begins to glow.',
    side: 'left',
    centre: 0.1,
    azimuth: 34,
    elevation: 11,
    target: [2.5, 4.5, 0],
    distance: 44,
    fov: 38,
    handYaw: 0.04,
    handPitch: 0.02,
    emissiveHex: '#ff6414',
    emissiveIntensity: 5.5,
    glassHex: '#773b3b',
    coreLightHex: '#ff6a1a',
    coreLightIntensity: 20,
    keyLightHex: '#ffe6cc',
    rimLightHex: '#7398ff',
    rimLightIntensity: 2.2,
    fillLightHex: '#5a48cc',
    mothHex: '#ffd2a6',
    bloomStrength: 0.36,
  },
  {
    index: '02',
    title: 'Formation',
    line: 'Fragments find a direction.',
    detail: 'Separate pieces gather around a shared centre. What felt distant begins to connect.',
    side: 'right',
    centre: 0.3,
    azimuth: -34,
    elevation: 22,
    target: [3.2, 6.4, 0.2],
    distance: 34,
    fov: 36,
    handYaw: -0.08,
    handPitch: 0.04,
    emissiveHex: '#ff8a1f',
    emissiveIntensity: 8.5,
    glassHex: '#8f5646',
    coreLightHex: '#ff8a24',
    coreLightIntensity: 34,
    keyLightHex: '#ffebd6',
    rimLightHex: '#84a2ff',
    rimLightIntensity: 2.4,
    fillLightHex: '#7256d9',
    mothHex: '#ffe0b3',
    bloomStrength: 0.45,
  },
  {
    index: '03',
    title: 'Energy',
    line: 'Possibility becomes power.',
    detail: 'The centre grows brighter. Momentum builds as each new perspective adds to the whole.',
    side: 'left',
    centre: 0.5,
    azimuth: 16,
    elevation: 7,
    target: [4.0, 10.2, 0.0],
    distance: 22,
    fov: 34,
    handYaw: 0.02,
    handPitch: -0.02,
    emissiveHex: '#ffb338',
    emissiveIntensity: 12.5,
    glassHex: '#a87858',
    coreLightHex: '#ffa63b',
    coreLightIntensity: 54,
    keyLightHex: '#fff0dd',
    rimLightHex: '#ffb066',
    rimLightIntensity: 2.6,
    fillLightHex: '#7a52cc',
    mothHex: '#ffdf9e',
    bloomStrength: 0.58,
  },
  {
    index: '04',
    title: 'Connection',
    line: 'Ideas move together.',
    detail: 'One current reaches another. A network of thought takes shape through collaboration.',
    side: 'right',
    centre: 0.7,
    azimuth: 64,
    elevation: -8,
    target: [3.0, 5.6, 0.2],
    distance: 30,
    fov: 37,
    handYaw: 0.1,
    handPitch: -0.04,
    emissiveHex: '#0d6eff',
    emissiveIntensity: 14.0,
    glassHex: '#5cb0ff',
    coreLightHex: '#2e86ff',
    coreLightIntensity: 52,
    keyLightHex: '#cfe4ff',
    rimLightHex: '#3b82ff',
    rimLightIntensity: 3.4,
    fillLightHex: '#6e8bff',
    mothHex: '#9ed2ff',
    bloomStrength: 0.52,
  },
  {
    index: '05',
    title: 'Release',
    line: 'What comes next is ours to make.',
    detail: 'Energy moves beyond its source, carrying a new idea into the world.',
    side: 'left',
    centre: 0.9,
    azimuth: -48,
    elevation: 9,
    target: [2.8, 5.2, 0],
    distance: 38,
    fov: 38,
    handYaw: -0.05,
    handPitch: 0.01,
    emissiveHex: '#7c4dff',
    emissiveIntensity: 9.5,
    glassHex: '#a48cff',
    coreLightHex: '#8458ff',
    coreLightIntensity: 36,
    keyLightHex: '#e0d6ff',
    rimLightHex: '#8c5eff',
    rimLightIntensity: 3.0,
    fillLightHex: '#9b5cff',
    mothHex: '#c8b3ff',
    bloomStrength: 0.44,
  },
]

function posFromSpherical(azDeg: number, elDeg: number, target: [number, number, number], distance: number) {
  const az = MathUtils.degToRad(azDeg)
  const el = MathUtils.degToRad(elDeg)
  const dir = new Vector3(
    Math.cos(el) * Math.sin(az),
    Math.sin(el),
    Math.cos(el) * Math.cos(az),
  ).normalize()
  return new Vector3(...target).addScaledVector(dir, distance)
}

// Centripetal Catmull-Rom splines for camera position and target, including a front-sweep transit waypoint between Ch04 and Ch05
const SPLINE_POSITIONS = [
  posFromSpherical(CHAPTERS[0].azimuth, CHAPTERS[0].elevation, CHAPTERS[0].target, CHAPTERS[0].distance),
  posFromSpherical(CHAPTERS[1].azimuth, CHAPTERS[1].elevation, CHAPTERS[1].target, CHAPTERS[1].distance),
  posFromSpherical(CHAPTERS[2].azimuth, CHAPTERS[2].elevation, CHAPTERS[2].target, CHAPTERS[2].distance),
  posFromSpherical(CHAPTERS[3].azimuth, CHAPTERS[3].elevation, CHAPTERS[3].target, CHAPTERS[3].distance),
  posFromSpherical(8, 4, [2.9, 5.7, 0.1], 34),
  posFromSpherical(CHAPTERS[4].azimuth, CHAPTERS[4].elevation, CHAPTERS[4].target, CHAPTERS[4].distance),
]

const SPLINE_TARGETS = [
  new Vector3(...CHAPTERS[0].target),
  new Vector3(...CHAPTERS[1].target),
  new Vector3(...CHAPTERS[2].target),
  new Vector3(...CHAPTERS[3].target),
  new Vector3(2.9, 5.7, 0.1),
  new Vector3(...CHAPTERS[4].target),
]

const POS_CURVE = new CatmullRomCurve3(SPLINE_POSITIONS, false, 'centripetal', 0.5)
const TGT_CURVE = new CatmullRomCurve3(SPLINE_TARGETS, false, 'centripetal', 0.5)

// Map chapter centres [0.1, 0.3, 0.5, 0.7, 0.9] onto spline u [0, 0.2, 0.4, 0.6, 1.0] so Ch04->Ch05 traverses the transit waypoint smoothly
function progressToSplineU(progress: number) {
  const p = MathUtils.clamp(progress, 0.1, 0.9)
  if (p <= 0.7) return ((p - 0.1) / 0.6) * 0.6
  return 0.6 + ((p - 0.7) / 0.2) * 0.4
}

type FramePose = {
  cameraPos: Vector3
  target: Vector3
  fov: number
  handYaw: number
  handPitch: number
  emissiveColor: Color
  emissiveIntensity: number
  glassColor: Color
  coreLightColor: Color
  coreLightIntensity: number
  keyLightColor: Color
  rimLightColor: Color
  rimLightIntensity: number
  fillLightColor: Color
  mothColor: Color
  bloomStrength: number
}

function createFramePose(): FramePose {
  return {
    cameraPos: new Vector3(26, 12, 36),
    target: new Vector3(2.5, 4.5, 0),
    fov: 38,
    handYaw: 0.04,
    handPitch: 0.02,
    emissiveColor: new Color(CHAPTERS[0].emissiveHex),
    emissiveIntensity: CHAPTERS[0].emissiveIntensity,
    glassColor: new Color(CHAPTERS[0].glassHex),
    coreLightColor: new Color(CHAPTERS[0].coreLightHex),
    coreLightIntensity: CHAPTERS[0].coreLightIntensity,
    keyLightColor: new Color(CHAPTERS[0].keyLightHex),
    rimLightColor: new Color(CHAPTERS[0].rimLightHex),
    rimLightIntensity: CHAPTERS[0].rimLightIntensity,
    fillLightColor: new Color(CHAPTERS[0].fillLightHex),
    mothColor: new Color(CHAPTERS[0].mothHex),
    bloomStrength: CHAPTERS[0].bloomStrength,
  }
}

// Preallocated module-level scratch objects used strictly inside updateFramePose
const _reducedPos = posFromSpherical(24, 10, [2.6, 5.0, 0], 44)
const _reducedDir = _reducedPos.clone().sub(new Vector3(2.6, 5.0, 0)).normalize()
const _chapterColors = CHAPTERS.map((c) => ({
  emissive: new Color(c.emissiveHex),
  glass: new Color(c.glassHex),
  coreLight: new Color(c.coreLightHex),
  keyLight: new Color(c.keyLightHex),
  rimLight: new Color(c.rimLightHex),
  fillLight: new Color(c.fillLightHex),
  moth: new Color(c.mothHex),
}))
const _scratchPos = new Vector3()
const _scratchTgt = new Vector3()
const _scratchOffset = new Vector3()

function updateFramePose(out: FramePose, progress: number, aspect: number, reducedMotion: boolean) {
  const aspectScale = aspect < 1 ? Math.max(1, 0.98 / Math.max(aspect, 0.45)) : 1

  if (reducedMotion) {
    out.target.set(2.6, 5.0, 0)
    out.cameraPos.copy(out.target).addScaledVector(_reducedDir, 44 * aspectScale)
    out.fov = 38
    out.handYaw = 0
    out.handPitch = 0
    out.emissiveColor.copy(_chapterColors[0].emissive)
    out.emissiveIntensity = 7.0
    out.glassColor.copy(_chapterColors[0].glass)
    out.coreLightColor.copy(_chapterColors[0].coreLight)
    out.coreLightIntensity = 26
    out.keyLightColor.copy(_chapterColors[0].keyLight)
    out.rimLightColor.copy(_chapterColors[0].rimLight)
    out.rimLightIntensity = 2.2
    out.fillLightColor.copy(_chapterColors[0].fillLight)
    out.mothColor.copy(_chapterColors[0].moth)
    out.bloomStrength = 0.36
    return
  }

  const p = MathUtils.clamp(progress, CHAPTERS[0].centre, CHAPTERS[CHAPTERS.length - 1].centre)
  let idx = CHAPTERS.findIndex((c) => c.centre > p) - 1
  if (idx < 0) idx = 0
  if (idx >= CHAPTERS.length - 1) idx = CHAPTERS.length - 2

  const a = CHAPTERS[idx]
  const b = CHAPTERS[idx + 1]
  const ca = _chapterColors[idx]
  const cb = _chapterColors[idx + 1]
  const raw = (p - a.centre) / (b.centre - a.centre)
  const blend = raw * raw * (3 - 2 * raw)

  const u = progressToSplineU(p)
  TGT_CURVE.getPoint(u, _scratchTgt)
  POS_CURVE.getPoint(u, _scratchPos)

  const closeBlend = Math.max(0, 1 - Math.abs(p - 0.5) / 0.2)
  const effectiveScale = MathUtils.lerp(aspectScale, Math.min(aspectScale, 1.32), closeBlend)
  _scratchOffset.copy(_scratchPos).sub(_scratchTgt).multiplyScalar(effectiveScale)

  out.target.copy(_scratchTgt)
  out.cameraPos.copy(_scratchTgt).add(_scratchOffset)
  out.fov = MathUtils.lerp(a.fov, b.fov, blend)
  out.handYaw = MathUtils.lerp(a.handYaw, b.handYaw, blend)
  out.handPitch = MathUtils.lerp(a.handPitch, b.handPitch, blend)
  out.emissiveColor.copy(ca.emissive).lerp(cb.emissive, blend)
  out.emissiveIntensity = MathUtils.lerp(a.emissiveIntensity, b.emissiveIntensity, blend)
  out.glassColor.copy(ca.glass).lerp(cb.glass, blend)
  out.coreLightColor.copy(ca.coreLight).lerp(cb.coreLight, blend)
  out.coreLightIntensity = MathUtils.lerp(a.coreLightIntensity, b.coreLightIntensity, blend)
  out.keyLightColor.copy(ca.keyLight).lerp(cb.keyLight, blend)
  out.rimLightColor.copy(ca.rimLight).lerp(cb.rimLight, blend)
  out.rimLightIntensity = MathUtils.lerp(a.rimLightIntensity, b.rimLightIntensity, blend)
  out.fillLightColor.copy(ca.fillLight).lerp(cb.fillLight, blend)
  out.mothColor.copy(ca.moth).lerp(cb.moth, blend)
  out.bloomStrength = MathUtils.lerp(a.bloomStrength, b.bloomStrength, blend)
}

function NeutralEnvironment() {
  const { get } = useThree()
  useEffect(() => {
    const { gl, scene } = get()
    const generator = new PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const target = generator.fromScene(room, 0.04)
    const previous = scene.environment
    const previousIntensity = scene.environmentIntensity
    scene.environment = target.texture
    scene.environmentIntensity = 0.42
    gl.toneMappingExposure = 1.12
    return () => {
      scene.environment = previous
      scene.environmentIntensity = previousIntensity
      target.dispose()
      room.dispose()
      generator.dispose()
    }
  }, [get])
  return null
}

// Desktop-only controlled UnrealBloomPass via built-in Three.js postprocessing
function DesktopBloomComposer({
  framePoseRef,
}: {
  framePoseRef: React.RefObject<FramePose>
}) {
  const { get, size } = useThree()
  const bloomPassRef = useRef<UnrealBloomPass | null>(null)
  const composerRef = useRef<EffectComposer | null>(null)

  useEffect(() => {
    const { gl, scene, camera } = get()
    const pixelRatio = gl.getPixelRatio()
    const rt = new WebGLRenderTarget(
      Math.max(1, Math.floor(size.width * pixelRatio)),
      Math.max(1, Math.floor(size.height * pixelRatio)),
      { type: HalfFloatType, format: RGBAFormat },
    )
    const composer = new EffectComposer(gl, rt)
    composer.setPixelRatio(pixelRatio)
    composer.setSize(size.width, size.height)

    const renderPass = new RenderPass(scene, camera)
    renderPass.clearColor = new Color('#050814')
    renderPass.clearAlpha = 1
    const bloomPass = new UnrealBloomPass(
      new Vector2(size.width, size.height),
      0.38,
      0.42,
      0.9,
    )
    const outputPass = new OutputPass()

    composer.addPass(renderPass)
    composer.addPass(bloomPass)
    composer.addPass(outputPass)

    composerRef.current = composer
    bloomPassRef.current = bloomPass

    return () => {
      composer.dispose()
      rt.dispose()
      composerRef.current = null
      bloomPassRef.current = null
    }
  }, [get, size.width, size.height])

  useFrame(() => {
    if (!composerRef.current || !bloomPassRef.current) return
    bloomPassRef.current.strength = framePoseRef.current.bloomStrength
    composerRef.current.render()
  }, 1)

  return null
}

type MothOrbitSeed = {
  radius: number
  heightOffset: number
  speed: number
  orbitPhase: number
  tiltX: number
  tiltZ: number
  wingPhase: number
  wingFreq: number
  scale: number
}

// Genuine vertex-hinged wing-flapping procedural moths (1 draw call)
function ProceduralMoths({
  smoothedProgressRef,
  framePoseRef,
  reducedMotion,
  compact,
}: {
  smoothedProgressRef: React.RefObject<number>
  framePoseRef: React.RefObject<FramePose>
  reducedMotion: boolean
  compact: boolean
}) {
  const count = compact ? 10 : 20
  const meshRef = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  const seeds = useMemo<MothOrbitSeed[]>(() => {
    const rand = (n: number) => {
      const s = Math.sin(n * 91.345 + 17.13) * 43758.5453
      return s - Math.floor(s)
    }
    const list: MothOrbitSeed[] = []
    for (let i = 0; i < count; i++) {
      list.push({
        radius: 3.4 + rand(i * 4 + 1) * 5.6,
        heightOffset: (rand(i * 4 + 2) - 0.5) * 6.4,
        speed: (0.45 + rand(i * 4 + 3) * 0.85) * (i % 2 === 0 ? 1 : -1),
        orbitPhase: rand(i * 4 + 4) * Math.PI * 2,
        tiltX: (rand(i * 5 + 1) - 0.5) * 0.7,
        tiltZ: (rand(i * 5 + 2) - 0.5) * 0.7,
        wingPhase: rand(i * 5 + 3) * Math.PI * 2,
        wingFreq: 11.0 + rand(i * 5 + 4) * 7.0,
        scale: 0.65 + rand(i * 5 + 5) * 0.55,
      })
    }
    return list
  }, [count])

  const { geometry, material } = useMemo(() => {
    // Thorax spine at x=0; left/right wings extend outward to +-0.32
    const positions = new Float32Array([
      // Left forewing
      -0.02, 0.0, 0.08,
      -0.32, 0.04, 0.18,
      -0.24, 0.0, -0.14,
      // Left hindwing
      -0.02, 0.0, 0.04,
      -0.24, 0.0, -0.14,
      -0.03, 0.0, -0.18,
      // Right forewing
      0.02, 0.0, 0.08,
      0.24, 0.0, -0.14,
      0.32, 0.04, 0.18,
      // Right hindwing
      0.02, 0.0, 0.04,
      0.03, 0.0, -0.18,
      0.24, 0.0, -0.14,
    ])
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(positions, 3))

    const wingAttr = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      wingAttr[i * 2] = seeds[i].wingPhase
      wingAttr[i * 2 + 1] = seeds[i].wingFreq
    }
    geo.setAttribute('aWingSeed', new InstancedBufferAttribute(wingAttr, 2))

    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uFlapAmp: { value: 0.68 },
        uColor: { value: new Color('#ffd2a6') },
        uOpacity: { value: 0.72 },
      },
      vertexShader: `
        attribute vec2 aWingSeed;
        uniform float uTime;
        uniform float uFlapAmp;
        varying float vWingDist;

        void main() {
          vec3 pos = position;
          float absX = abs(pos.x);
          vWingDist = clamp(absX / 0.32, 0.0, 1.0);

          // Genuine angular wing hinge around thorax axis (x = 0)
          if (absX > 0.025) {
            float angle = sin(uTime * aWingSeed.y + aWingSeed.x) * uFlapAmp;
            float c = cos(angle);
            float s = sin(angle);
            float hingedX = absX * c - pos.y * s;
            float hingedY = absX * s + pos.y * c;
            pos.x = sign(pos.x) * hingedX;
            pos.y = hingedY;
          }

          vec4 worldPos = instanceMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vWingDist;

        void main() {
          float glow = mix(1.0, 0.55, vWingDist);
          gl_FragColor = vec4(uColor * (1.25 * glow), uOpacity * glow);
        }
      `,
    })

    return { geometry: geo, material: mat }
  }, [count, seeds])

  useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  useFrame(({ clock }) => {
    const mesh = meshRef.current
    if (!mesh) return
    const p = smoothedProgressRef.current ?? 0.1
    const pose = framePoseRef.current
    const t = reducedMotion ? 0 : clock.getElapsedTime()

    const energyPeak = Math.max(0, 1 - Math.abs(p - 0.5) / 0.22)
    const releaseDispersal = MathUtils.smoothstep(p, 0.72, 0.92)

    const mat = mesh.material as ShaderMaterial
    mat.uniforms.uTime.value = t
    mat.uniforms.uFlapAmp.value = reducedMotion ? 0.15 : 0.62 + energyPeak * 0.28
    mat.uniforms.uColor.value.copy(pose.mothColor)
    mat.uniforms.uOpacity.value = 0.68 + energyPeak * 0.24 - releaseDispersal * 0.18

    for (let i = 0; i < count; i++) {
      const s = seeds[i]
      const angle = s.orbitPhase + t * s.speed * (1 + energyPeak * 0.55)
      // Tighter attraction during Energy; graceful outward dispersal during Release
      const r = s.radius * (1 - energyPeak * 0.34 + releaseDispersal * 0.65)
      const localX = Math.cos(angle) * r
      const localZ = Math.sin(angle) * r
      const localY =
        s.heightOffset * (1 - energyPeak * 0.35 + releaseDispersal * 0.45) +
        Math.sin(t * 1.8 + s.orbitPhase) * 0.45 +
        releaseDispersal * 2.2

      // Apply tilted orbital plane around capsule core
      const x = CAPSULE_CORE_POS.x + localX * Math.cos(s.tiltZ) - localY * Math.sin(s.tiltZ)
      const y = CAPSULE_CORE_POS.y + localY * Math.cos(s.tiltX) + localZ * Math.sin(s.tiltX)
      const z = CAPSULE_CORE_POS.z + localZ * Math.cos(s.tiltX) - localX * Math.sin(s.tiltZ) * 0.4

      dummy.position.set(x, y, z)
      // Face tangent direction of orbit with subtle banking
      const heading = Math.atan2(-Math.sin(angle) * s.speed, Math.cos(angle) * s.speed)
      dummy.rotation.set(0.18 * Math.sin(t * 2 + s.wingPhase), heading, s.tiltZ * 0.35)
      dummy.scale.setScalar(s.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={meshRef} args={[geometry, material, count]} frustumCulled={false} />
}

function EnergyHeroRig({
  framePoseRef,
  reducedMotion,
  onReady,
}: {
  framePoseRef: React.RefObject<FramePose>
  reducedMotion: boolean
  onReady: () => void
}) {
  const { gl } = useThree()
  const gltf = useGLTF(MODEL_URL)
  const heroGroupRef = useRef<Group>(null)
  const coreLightRef = useRef<PointLight>(null)
  const keyLightRef = useRef<DirectionalLight>(null)
  const rimLightRef = useRef<DirectionalLight>(null)
  const fillLightRef = useRef<DirectionalLight>(null)
  const emissiveMatRef = useRef<MeshStandardMaterial | null>(null)
  const glassMatRef = useRef<MeshStandardMaterial | null>(null)
  const mothsNodeRef = useRef<Object3D | null>(null)
  const outerHaloRef = useRef<Sprite>(null)
  const innerHaloRef = useRef<Sprite>(null)

  const haloTexture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const img = ctx.createImageData(size, size)
    const half = (size - 1) / 2
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - half) / half
        const dy = (y - half) / half
        const r2 = dx * dx + dy * dy
        const r = Math.sqrt(r2)
        // Smooth C1 falloff reaching exact 0 well before r=0.85 so no circular sprite edge is ever visible
        const u = Math.min(1, r / 0.85)
        const smooth = 1 - u * u * (3 - 2 * u)
        const alpha = Math.exp(-r2 * 9.5) * smooth * smooth
        const idx = (y * size + x) * 4
        img.data[idx] = 255
        img.data[idx + 1] = 255
        img.data[idx + 2] = 255
        img.data[idx + 3] = Math.round(Math.min(1, alpha) * 255)
      }
    }
    ctx.putImageData(img, 0, 0)
    const tex = new Texture(canvas)
    tex.needsUpdate = true
    return tex
  }, [])

  useEffect(() => () => haloTexture?.dispose(), [haloTexture])

  const { model, center, capsuleLocalPos } = useMemo(() => {
    const cloned = gltf.scene.clone(true)
    cloned.updateMatrixWorld(true)
    const boxCenter = new Box3().setFromObject(cloned).getCenter(new Vector3())
    const maxAniso = Math.min(8, gl.capabilities.getMaxAnisotropy())
    const capsulePos = CAPSULE_CORE_POS.clone()

    cloned.traverse((obj) => {
      if (obj instanceof Mesh) {
        const mat = obj.material
        if (mat instanceof MeshStandardMaterial) {
          const textures = [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap]
          textures.forEach((tex: Texture | null) => {
            if (tex) {
              tex.anisotropy = maxAniso
              tex.needsUpdate = true
            }
          })

          // Clone only Light_36 and Glass_1_22 runtime materials; leave all other GLB materials untouched
          if (obj.parent?.name === 'Light_36' || mat.name === 'Material') {
            obj.material = mat.clone()
            // Measure exact capsule filament center in centered heroGroupRef coordinates
            new Box3().setFromObject(obj).getCenter(capsulePos).sub(boxCenter)
          } else if (obj.parent?.name === 'Glass_1_22' || mat.name === 'Glass.001') {
            obj.material = mat.clone()
          }
        }
      }
    })

    return {
      model: cloned,
      center: boxCenter,
      capsuleLocalPos: capsulePos,
    }
  }, [gltf.scene, gl])

  useEffect(() => {
    emissiveMatRef.current = null
    glassMatRef.current = null
    mothsNodeRef.current = null
    model.traverse((obj) => {
      if (obj.name === 'moths_37') mothsNodeRef.current = obj
      if (obj instanceof Mesh && obj.material instanceof MeshStandardMaterial) {
        if (obj.parent?.name === 'Light_36' || obj.material.name === 'Material') {
          emissiveMatRef.current = obj.material
        } else if (obj.parent?.name === 'Glass_1_22' || obj.material.name === 'Glass.001') {
          glassMatRef.current = obj.material
        }
      }
    })
    onReady()
  }, [model, onReady])

  useFrame(({ clock }) => {
    const pose = framePoseRef.current
    const t = reducedMotion ? 0 : clock.getElapsedTime()

    if (heroGroupRef.current) {
      const floatY = reducedMotion ? 0 : Math.sin(t * 0.9) * 0.28
      const breathePitch = reducedMotion ? 0 : Math.sin(t * 0.65) * 0.018
      const breatheRoll = reducedMotion ? 0 : Math.cos(t * 0.55) * 0.014

      heroGroupRef.current.position.y = floatY
      heroGroupRef.current.rotation.set(
        pose.handPitch + breathePitch,
        pose.handYaw,
        breatheRoll,
      )
    }

    if (mothsNodeRef.current && !reducedMotion) {
      mothsNodeRef.current.rotation.y = Math.sin(t * 0.45) * 0.035
    }

    // Drive BOTH color and emissive on Light_36 so orange -> blue -> violet reads vividly
    if (emissiveMatRef.current) {
      const pulse = reducedMotion ? 1 : 1 + Math.sin(t * 2.4) * 0.06
      emissiveMatRef.current.color.copy(pose.emissiveColor)
      emissiveMatRef.current.emissive.copy(pose.emissiveColor)
      emissiveMatRef.current.emissiveIntensity = pose.emissiveIntensity * pulse
    }

    // Shift Glass.001 transmission tint so blue/violet light is not absorbed by warm glass
    if (glassMatRef.current) {
      glassMatRef.current.color.copy(pose.glassColor)
    }

    if (coreLightRef.current) {
      coreLightRef.current.color.copy(pose.coreLightColor)
      coreLightRef.current.intensity = pose.coreLightIntensity
    }

    // Localized capsule-attached additive halo synced with chapter color & bloomStrength
    const haloPulse = reducedMotion ? 1 : 1 + Math.sin(t * 2.4) * 0.045
    const strengthNorm = MathUtils.clamp((pose.bloomStrength - 0.36) / 0.22, 0, 1)
    if (outerHaloRef.current) {
      const mat = outerHaloRef.current.material as SpriteMaterial
      mat.color.copy(pose.emissiveColor)
      mat.opacity = (0.28 + strengthNorm * 0.16) * haloPulse
      outerHaloRef.current.scale.set(9.2 * haloPulse, 11.4 * haloPulse, 1)
    }
    if (innerHaloRef.current) {
      const mat = innerHaloRef.current.material as SpriteMaterial
      mat.color.copy(pose.coreLightColor)
      mat.opacity = (0.22 + strengthNorm * 0.14) * haloPulse
      innerHaloRef.current.scale.set(4.2 * haloPulse, 5.5 * haloPulse, 1)
    }

    if (keyLightRef.current) keyLightRef.current.color.copy(pose.keyLightColor)
    if (rimLightRef.current) {
      rimLightRef.current.color.copy(pose.rimLightColor)
      rimLightRef.current.intensity = pose.rimLightIntensity
    }
    if (fillLightRef.current) fillLightRef.current.color.copy(pose.fillLightColor)
  })

  return (
    <>
      <directionalLight ref={keyLightRef} position={[18, 24, 20]} intensity={3.8} color="#ffe6cc" />
      <directionalLight ref={rimLightRef} position={[-22, 8, -16]} intensity={2.4} color="#7398ff" />
      <directionalLight ref={fillLightRef} position={[6, -14, -18]} intensity={1.8} color="#5a48cc" />
      <group ref={heroGroupRef}>
        <pointLight
          ref={coreLightRef}
          position={[capsuleLocalPos.x, capsuleLocalPos.y, capsuleLocalPos.z]}
          intensity={20}
          distance={30}
          decay={1.55}
          color="#ff6a1a"
        />
        {haloTexture && (
          <>
            <sprite
              ref={outerHaloRef}
              position={[capsuleLocalPos.x, capsuleLocalPos.y, capsuleLocalPos.z]}
              scale={[8.8, 10.8, 1]}
            >
              <spriteMaterial
                map={haloTexture}
                color="#ff6414"
                transparent
                opacity={0.3}
                blending={AdditiveBlending}
                depthWrite={false}
                depthTest
              />
            </sprite>
            <sprite
              ref={innerHaloRef}
              position={[capsuleLocalPos.x, capsuleLocalPos.y, capsuleLocalPos.z]}
              scale={[4.2, 5.5, 1]}
            >
              <spriteMaterial
                map={haloTexture}
                color="#ff6a1a"
                transparent
                opacity={0.24}
                blending={AdditiveBlending}
                depthWrite={false}
                depthTest
              />
            </sprite>
          </>
        )}
        <primitive object={model} position={center.clone().multiplyScalar(-1)} />
      </group>
    </>
  )
}

function CinematicCamera({
  targetProgressRef,
  smoothedProgressRef,
  framePoseRef,
  railFillRef,
  reducedMotion,
}: {
  targetProgressRef: React.RefObject<number>
  smoothedProgressRef: React.MutableRefObject<number>
  framePoseRef: React.MutableRefObject<FramePose>
  railFillRef: React.RefObject<HTMLDivElement | null>
  reducedMotion: boolean
}) {
  const { get, size } = useThree()

  // Priority -1 runs deterministically BEFORE all priority-0 consumers (moths, hand, lights) and priority-1 bloom,
  // without incrementing R3F's internal.priority render-takeover counter.
  useFrame((_, delta) => {
    const cam = get().camera
    if (!(cam instanceof PerspectiveCamera)) return
    const target = targetProgressRef.current ?? 0.1

    if (reducedMotion) {
      smoothedProgressRef.current = target
    } else {
      const alpha = 1 - Math.exp(-Math.min(delta, 0.05) * 5.8)
      smoothedProgressRef.current = MathUtils.lerp(smoothedProgressRef.current, target, alpha)
    }

    const aspect = size.width / Math.max(size.height, 1)
    const pose = framePoseRef.current
    updateFramePose(pose, smoothedProgressRef.current, aspect, reducedMotion)

    if (Math.abs(cam.fov - pose.fov) > 0.01 || Math.abs(cam.aspect - aspect) > 0.001) {
      cam.fov = pose.fov
      cam.aspect = aspect
      cam.near = 0.1
      cam.far = 500
      cam.updateProjectionMatrix()
    }

    cam.position.copy(pose.cameraPos)
    cam.lookAt(pose.target)

    if (railFillRef.current) {
      const normalized = MathUtils.clamp((smoothedProgressRef.current - 0.1) / 0.8, 0, 1)
      railFillRef.current.style.transform = `scaleX(${normalized})`
    }
  }, -1)

  return null
}

function getNearestChapterIndex(p: number) {
  let best = 0
  let bestDist = Infinity
  for (let i = 0; i < CHAPTERS.length; i++) {
    const d = Math.abs(p - CHAPTERS[i].centre)
    if (d < bestDist) {
      bestDist = d
      best = i
    }
  }
  return best
}

export default function EnergyRedesignPreview() {
  const scrollTrackRef = useRef<HTMLDivElement>(null)
  const railFillRef = useRef<HTMLDivElement>(null)
  const targetProgressRef = useRef(0.1)
  const smoothedProgressRef = useRef(0.1)
  const framePoseRef = useRef<FramePose>(createFramePose())
  const trackTopRef = useRef(0)
  const scrollableRef = useRef(1)
  const activeIndexRef = useRef(0)
  const autoplayRef = useRef(true)
  const lastTickRef = useRef(0)
  const autoplayRafRef = useRef(0)

  const [activeIndex, setActiveIndex] = useState(0)
  const [ready, setReady] = useState(false)
  const [compact] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 900 : false,
  )
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
  )
  const [autoplay, setAutoplay] = useState(() =>
    typeof window !== 'undefined' ? !window.matchMedia('(prefers-reduced-motion: reduce)').matches : true,
  )

  useEffect(() => {
    autoplayRef.current = autoplay
  }, [autoplay])

  const handleReady = useCallback(() => setReady(true), [])

  const syncActiveChapter = useCallback((p: number) => {
    const next = getNearestChapterIndex(p)
    if (next !== activeIndexRef.current) {
      activeIndexRef.current = next
      setActiveIndex(next)
    }
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotionChange = () => {
      setReducedMotion(mq.matches)
      if (mq.matches) setAutoplay(false)
    }
    const measureTrack = () => {
      const track = scrollTrackRef.current
      if (!track) return
      const rect = track.getBoundingClientRect()
      trackTopRef.current = rect.top + window.scrollY
      scrollableRef.current = Math.max(1, track.offsetHeight - window.innerHeight)
    }
    measureTrack()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureTrack) : null
    if (ro && scrollTrackRef.current) ro.observe(scrollTrackRef.current)
    mq.addEventListener('change', onMotionChange)
    window.addEventListener('resize', measureTrack, { passive: true })
    return () => {
      ro?.disconnect()
      mq.removeEventListener('change', onMotionChange)
      window.removeEventListener('resize', measureTrack)
    }
  }, [])

  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY <= 4 && autoplayRef.current) return
      const p = MathUtils.clamp((window.scrollY - trackTopRef.current) / scrollableRef.current, 0, 1)
      const next = MathUtils.lerp(0.1, 0.9, p)
      targetProgressRef.current = next
      if (autoplayRef.current) setAutoplay(false)
      syncActiveChapter(next)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [syncActiveChapter])

  useEffect(() => {
    if (!autoplay || reducedMotion || !ready) return
    lastTickRef.current = performance.now()
    const step = (now: number) => {
      const dt = Math.min((now - lastTickRef.current) / 1000, 0.05)
      lastTickRef.current = now
      let next = targetProgressRef.current + dt * 0.036
      if (next > 0.92) next = 0.08
      targetProgressRef.current = next
      syncActiveChapter(next)
      autoplayRafRef.current = requestAnimationFrame(step)
    }
    autoplayRafRef.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(autoplayRafRef.current)
  }, [autoplay, reducedMotion, ready, syncActiveChapter])

  const activeChapter = CHAPTERS[activeIndex]

  const jumpToChapter = (index: number) => {
    const clamped = MathUtils.clamp(index, 0, CHAPTERS.length - 1)
    setAutoplay(false)
    const nextProgress = CHAPTERS[clamped].centre
    targetProgressRef.current = nextProgress
    syncActiveChapter(nextProgress)

    if (reducedMotion && railFillRef.current) {
      const normalized = MathUtils.clamp((nextProgress - 0.1) / 0.8, 0, 1)
      railFillRef.current.style.transform = `scaleX(${normalized})`
    }

    const track = scrollTrackRef.current
    if (track && !reducedMotion) {
      const normalized = (nextProgress - 0.1) / 0.8
      window.scrollTo({ top: trackTopRef.current + normalized * scrollableRef.current, behavior: 'smooth' })
    }
  }

  const auraMode =
    activeIndex === 2
      ? 'is-climax'
      : activeIndex === 3
        ? 'is-electric'
        : activeIndex === 4
          ? 'is-violet'
          : ''

  return (
    <div className="er-shell">
      <div ref={scrollTrackRef} className="er-scroll-track">
        <div className="er-stage">
          <div className="er-aura" aria-hidden="true">
            <div className={`er-aura-blue ${activeIndex === 3 ? 'is-electric' : activeIndex === 4 ? 'is-violet' : ''}`} />
            <div className={`er-aura-ember ${auraMode}`} />
          </div>

          <div className="er-canvas-wrap" aria-hidden="true">
            <Canvas
              frameloop={reducedMotion ? 'demand' : 'always'}
              dpr={1.5}
              camera={{ position: [26, 12, 36], fov: 38, near: 0.1, far: 500 }}
              gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            >
              <NeutralEnvironment />
              <ambientLight intensity={0.5} />
              <hemisphereLight args={['#c8dbff', '#1c1836', 0.72]} />
              <directionalLight position={[0, 16, 26]} intensity={1.35} color="#dbe7ff" />

              <CinematicCamera
                targetProgressRef={targetProgressRef}
                smoothedProgressRef={smoothedProgressRef}
                framePoseRef={framePoseRef}
                railFillRef={railFillRef}
                reducedMotion={reducedMotion}
              />
              <ProceduralMoths
                smoothedProgressRef={smoothedProgressRef}
                framePoseRef={framePoseRef}
                reducedMotion={reducedMotion}
                compact={compact}
              />
              <Suspense fallback={null}>
                <EnergyHeroRig
                  framePoseRef={framePoseRef}
                  reducedMotion={reducedMotion}
                  onReady={handleReady}
                />
              </Suspense>
              {ENABLE_DESKTOP_BLOOM && !compact && !reducedMotion && (
                <DesktopBloomComposer framePoseRef={framePoseRef} />
              )}
            </Canvas>
          </div>

          <div className="er-vignette" aria-hidden="true" />

          <header className="er-topbar">
            <div className="er-brand">
              <span className="er-brand-dot" aria-hidden="true" />
              <span>Sinhgad 2K27</span>
              <span className="er-brand-sub">· Energy Study</span>
            </div>

            <div className="er-controls">
              <button
                type="button"
                className="er-btn er-btn-icon"
                aria-label="Previous chapter"
                onClick={() => jumpToChapter(activeIndex - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="er-btn er-btn-icon"
                aria-label="Next chapter"
                onClick={() => jumpToChapter(activeIndex + 1)}
              >
                <ChevronRight size={16} />
              </button>
              {!reducedMotion && (
                <button
                  type="button"
                  className={`er-btn ${autoplay ? 'is-active' : ''}`}
                  aria-pressed={autoplay}
                  onClick={() => setAutoplay((v) => !v)}
                >
                  {autoplay ? <Pause size={14} /> : <Play size={14} />}
                  <span>{autoplay ? 'Autoplay On' : 'Autoplay'}</span>
                </button>
              )}
            </div>
          </header>

          <main className="er-editorial-layer" aria-live="polite">
            <article className={`er-chapter-card is-${activeChapter.side}`} key={activeChapter.index}>
              <p className="er-chapter-eyebrow">
                <span>{activeChapter.index} / 05</span>
                <span className="er-chapter-eyebrow-line" aria-hidden="true" />
              </p>
              <h1 className="er-chapter-title">{activeChapter.title}</h1>
              <p className="er-chapter-line">{activeChapter.line}</p>
              <p className="er-chapter-detail">{activeChapter.detail}</p>
              <div className="er-telemetry">
                <span>Az {activeChapter.azimuth > 0 ? `+${activeChapter.azimuth}` : activeChapter.azimuth}°</span>
                <span>·</span>
                <span>El {activeChapter.elevation > 0 ? `+${activeChapter.elevation}` : activeChapter.elevation}°</span>
                <span>·</span>
                <span>FOV {activeChapter.fov}°</span>
              </div>
            </article>
          </main>

          <footer className="er-bottombar">
            <div className="er-rail" aria-hidden="true">
              <div ref={railFillRef} className="er-rail-fill" />
            </div>
            <div className="er-nav-row">
              <nav className="er-chapter-pills" aria-label="Energy chapters">
                {CHAPTERS.map((chapter, idx) => (
                  <button
                    key={chapter.index}
                    type="button"
                    className={`er-pill ${idx === activeIndex ? 'is-active' : ''}`}
                    aria-current={idx === activeIndex ? 'step' : undefined}
                    onClick={() => jumpToChapter(idx)}
                  >
                    <span className="er-pill-num">{chapter.index}</span>
                    <span className="er-pill-label">{chapter.title}</span>
                  </button>
                ))}
              </nav>
              <span className="er-scroll-hint">Scroll or select a chapter</span>
            </div>
          </footer>

          {!ready && (
            <div className="er-loading" role="status">
              Loading Energy 3D Stage…
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
