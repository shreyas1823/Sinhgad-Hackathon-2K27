import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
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
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Texture,
  Vector3,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { CameraMode, EnergyCameraMotion } from './EnergyCameraMotion'

const MODEL_URL = '/models/energy.glb'
const CAPSULE_CORE_POS = new Vector3(4.0, 9.4, 0.1)

type ChapterDef = {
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
  haloIntensity: number
}

const CHAPTERS: ChapterDef[] = [
  {
    centre: 0.1,
    azimuth: 34,
    elevation: 11,
    target: [2.5, 4.5, 0],
    distance: 39,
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
    haloIntensity: 0.36,
  },
  {
    centre: 0.3,
    azimuth: -34,
    elevation: 22,
    target: [3.2, 7.5, 0.2],
    distance: 33,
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
    haloIntensity: 0.45,
  },
  {
    centre: 0.5,
    azimuth: 16,
    elevation: 7,
    target: [4.0, 9.4, 0.0],
    distance: 23,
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
    haloIntensity: 0.58,
  },
  {
    centre: 0.7,
    azimuth: 54,
    elevation: -8,
    target: [4.4, 8.7, 0.2],
    distance: 30.5,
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
    haloIntensity: 0.52,
  },
  {
    centre: 0.9,
    azimuth: -48,
    elevation: 9,
    target: [2.8, 7.6, 0],
    distance: 34,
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
    haloIntensity: 0.44,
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

// Centripetal Catmull-Rom splines with a front-sweep transit waypoint between Ch04 and Ch05
const SPLINE_POSITIONS = [
  posFromSpherical(CHAPTERS[0].azimuth, CHAPTERS[0].elevation, CHAPTERS[0].target, CHAPTERS[0].distance),
  posFromSpherical(CHAPTERS[1].azimuth, CHAPTERS[1].elevation, CHAPTERS[1].target, CHAPTERS[1].distance),
  posFromSpherical(CHAPTERS[2].azimuth, CHAPTERS[2].elevation, CHAPTERS[2].target, CHAPTERS[2].distance),
  posFromSpherical(CHAPTERS[3].azimuth, CHAPTERS[3].elevation, CHAPTERS[3].target, CHAPTERS[3].distance),
  posFromSpherical(8, 4, [2.9, 7.9, 0.1], 31),
  posFromSpherical(CHAPTERS[4].azimuth, CHAPTERS[4].elevation, CHAPTERS[4].target, CHAPTERS[4].distance),
]

const SPLINE_TARGETS = [
  new Vector3(...CHAPTERS[0].target),
  new Vector3(...CHAPTERS[1].target),
  new Vector3(...CHAPTERS[2].target),
  new Vector3(...CHAPTERS[3].target),
  new Vector3(2.9, 7.9, 0.1),
  new Vector3(...CHAPTERS[4].target),
]

const POS_CURVE = new CatmullRomCurve3(SPLINE_POSITIONS, false, 'centripetal', 0.5)
const TGT_CURVE = new CatmullRomCurve3(SPLINE_TARGETS, false, 'centripetal', 0.5)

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
  haloIntensity: number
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
    haloIntensity: CHAPTERS[0].haloIntensity,
  }
}

const _reducedPos = posFromSpherical(24, 10, [2.6, 5.0, 0], 39)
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

function updateFramePose(out: FramePose, progress: number, aspect: number, reducedMotion: boolean, compact: boolean) {
  const isPortraitCompact = compact && aspect < 1
  const isTabletContainer = compact && aspect >= 1
  const aspectScale = aspect < 1 ? Math.max(1, 0.98 / Math.max(aspect, 0.45)) : 1
  const tabletScale = isTabletContainer ? 1.12 : 1

  if (reducedMotion) {
    out.target.set(isPortraitCompact ? 2.8 : 2.6, isPortraitCompact ? 7.0 : 5.0, 0)
    const reducedScale = isPortraitCompact ? 0.70 : 1
    out.cameraPos.copy(out.target).addScaledVector(_reducedDir, 39 * aspectScale * reducedScale)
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
    out.haloIntensity = 0.36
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
  let mobileFramingScale = 1
  if (isPortraitCompact) {
    // Pull Chapter 1 closer and ease through Chapters 2-5 so the hand stays large without clipping the bulb or fingers
    const introPull = MathUtils.smoothstep(p, 0.1, 0.5)
    const outroPull = MathUtils.smoothstep(p, 0.5, 0.9)
    mobileFramingScale = p <= 0.5
      ? MathUtils.lerp(0.68, 0.86, introPull)
      : MathUtils.lerp(0.86, 0.72, outroPull)

    // Raise Chapter 1 target toward the palm/bulb (y~7.0) on portrait mobile so the bulb top cap has full headroom
    const ch1Lift = 1 - MathUtils.smoothstep(p, 0.1, 0.32)
    _scratchTgt.y += ch1Lift * 2.5
    _scratchPos.y += ch1Lift * 2.5
  }
  const effectiveScale = MathUtils.lerp(aspectScale, Math.min(aspectScale, 1.32), closeBlend) * mobileFramingScale * tabletScale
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
  out.haloIntensity = MathUtils.lerp(a.haloIntensity, b.haloIntensity, blend)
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

type MothOrbitSeed = {
  radius: number
  heightOffset: number
  speed: number
  orbitPhase: number
  cosTiltX: number
  sinTiltX: number
  cosTiltZ: number
  sinTiltZ: number
  tiltZ: number
  wingPhase: number
  wingFreq: number
  scale: number
}

function ProceduralMoths({
  smoothedProgressRef,
  framePoseRef,
  poseVersionRef,
  animTimeRef,
  reducedMotion,
  compact,
}: {
  smoothedProgressRef: React.RefObject<number>
  framePoseRef: React.RefObject<FramePose>
  poseVersionRef: React.RefObject<number>
  animTimeRef: React.RefObject<number>
  reducedMotion: boolean
  compact: boolean
}) {
  const count = compact ? 10 : 20
  const meshRef = useRef<InstancedMesh>(null)
  const lastPoseVersionRef = useRef(-1)
  const dummy = useMemo(() => new Object3D(), [])

  const seeds = useMemo<MothOrbitSeed[]>(() => {
    const rand = (n: number) => {
      const s = Math.sin(n * 91.345 + 17.13) * 43758.5453
      return s - Math.floor(s)
    }
    const list: MothOrbitSeed[] = []
    for (let i = 0; i < count; i++) {
      const tiltX = (rand(i * 5 + 1) - 0.5) * 0.7
      const tiltZ = (rand(i * 5 + 2) - 0.5) * 0.7
      list.push({
        radius: 2.4 + rand(i * 4 + 1) * 3.4,
        heightOffset: (rand(i * 4 + 2) - 0.5) * 4.6,
        speed: (0.45 + rand(i * 4 + 3) * 0.85) * (i % 2 === 0 ? 1 : -1),
        orbitPhase: rand(i * 4 + 4) * Math.PI * 2,
        cosTiltX: Math.cos(tiltX),
        sinTiltX: Math.sin(tiltX),
        cosTiltZ: Math.cos(tiltZ),
        sinTiltZ: Math.sin(tiltZ),
        tiltZ,
        wingPhase: rand(i * 5 + 3) * Math.PI * 2,
        wingFreq: 11.0 + rand(i * 5 + 4) * 7.0,
        scale: 0.65 + rand(i * 5 + 5) * 0.55,
      })
    }
    return list
  }, [count])

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array([
      -0.02, 0.0, 0.08,
      -0.32, 0.04, 0.18,
      -0.24, 0.0, -0.14,
      -0.02, 0.0, 0.04,
      -0.24, 0.0, -0.14,
      -0.03, 0.0, -0.18,
      0.02, 0.0, 0.08,
      0.24, 0.0, -0.14,
      0.32, 0.04, 0.18,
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

  useFrame(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const p = smoothedProgressRef.current ?? 0.1
    const pose = framePoseRef.current
    const t = reducedMotion ? 0 : animTimeRef.current

    const energyPeak = Math.max(0, 1 - Math.abs(p - 0.5) / 0.22)
    const releaseDispersal = MathUtils.smoothstep(p, 0.72, 0.92)

    const mat = mesh.material as ShaderMaterial
    mat.uniforms.uTime.value = t
    mat.uniforms.uFlapAmp.value = reducedMotion ? 0.15 : 0.62 + energyPeak * 0.28
    if (lastPoseVersionRef.current !== poseVersionRef.current) {
      lastPoseVersionRef.current = poseVersionRef.current
      mat.uniforms.uColor.value.copy(pose.mothColor)
    }
    mat.uniforms.uOpacity.value = 0.68 + energyPeak * 0.24 - releaseDispersal * 0.18

    for (let i = 0; i < count; i++) {
      const s = seeds[i]
      const angle = s.orbitPhase + t * s.speed * (1 + energyPeak * 0.55)
      const r = s.radius * (1 - energyPeak * 0.34 + releaseDispersal * 0.45)
      const localX = Math.cos(angle) * r
      const localZ = Math.sin(angle) * r
      const localY =
        s.heightOffset * (1 - energyPeak * 0.35 + releaseDispersal * 0.45) +
        Math.sin(t * 1.8 + s.orbitPhase) * 0.45 +
        releaseDispersal * 2.2

      const x = CAPSULE_CORE_POS.x + localX * s.cosTiltZ - localY * s.sinTiltZ
      const y = CAPSULE_CORE_POS.y + localY * s.cosTiltX + localZ * s.sinTiltX
      const z = CAPSULE_CORE_POS.z + localZ * s.cosTiltX - localX * s.sinTiltZ * 0.4

      dummy.position.set(x, y, z)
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
  poseVersionRef,
  animTimeRef,
  reducedMotion,
  compact,
  lowPower,
  onReady,
}: {
  framePoseRef: React.RefObject<FramePose>
  poseVersionRef: React.RefObject<number>
  animTimeRef: React.RefObject<number>
  reducedMotion: boolean
  compact: boolean
  lowPower: boolean
  onReady: () => void
}) {
  const { gl } = useThree()
  const gltf = useGLTF(MODEL_URL)
  const heroGroupRef = useRef<Group>(null)
  const lastPoseVersionRef = useRef(-1)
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

  const { model, negatedCenter, capsuleLocalPos } = useMemo(() => {
    const cloned = gltf.scene.clone(true)
    cloned.updateMatrixWorld(true)
    const boxCenter = new Box3().setFromObject(cloned).getCenter(new Vector3())
    const maxAniso = lowPower
      ? 1
      : compact
        ? Math.min(4, gl.capabilities.getMaxAnisotropy())
        : Math.min(8, gl.capabilities.getMaxAnisotropy())
    const capsulePos = CAPSULE_CORE_POS.clone()

    cloned.traverse((obj) => {
      if (obj instanceof Mesh) {
        const mat = obj.material
        if (mat instanceof MeshStandardMaterial) {
          if (maxAniso > 1) {
            const textures = [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap]
            textures.forEach((tex: Texture | null) => {
              if (tex) {
                tex.anisotropy = maxAniso
              }
            })
          }

          if (obj.parent?.name === 'Light_36' || mat.name === 'Material') {
            obj.material = mat.clone()
            new Box3().setFromObject(obj).getCenter(capsulePos).sub(boxCenter)
          } else if (obj.parent?.name === 'Glass_1_22' || mat.name === 'Glass.001') {
            obj.material = mat.clone()
          }
        }
      }
    })

    return {
      model: cloned,
      negatedCenter: boxCenter.clone().multiplyScalar(-1),
      capsuleLocalPos: capsulePos,
    }
  }, [gltf.scene, gl, compact, lowPower])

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
    return () => {
      emissiveMatRef.current?.dispose()
      glassMatRef.current?.dispose()
      emissiveMatRef.current = null
      glassMatRef.current = null
      mothsNodeRef.current = null
    }
  }, [model, onReady])

  useFrame(() => {
    const pose = framePoseRef.current
    const t = reducedMotion ? 0 : animTimeRef.current
    const poseChanged = lastPoseVersionRef.current !== poseVersionRef.current
    if (poseChanged) lastPoseVersionRef.current = poseVersionRef.current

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

    if (emissiveMatRef.current) {
      const pulse = reducedMotion ? 1 : 1 + Math.sin(t * 2.4) * 0.06
      if (poseChanged) {
        emissiveMatRef.current.color.copy(pose.emissiveColor)
        emissiveMatRef.current.emissive.copy(pose.emissiveColor)
      }
      emissiveMatRef.current.emissiveIntensity = pose.emissiveIntensity * pulse
    }

    if (poseChanged) {
      if (glassMatRef.current) glassMatRef.current.color.copy(pose.glassColor)
      if (coreLightRef.current) {
        coreLightRef.current.color.copy(pose.coreLightColor)
        coreLightRef.current.intensity = pose.coreLightIntensity
      }
      if (keyLightRef.current) keyLightRef.current.color.copy(pose.keyLightColor)
      if (rimLightRef.current) {
        rimLightRef.current.color.copy(pose.rimLightColor)
        rimLightRef.current.intensity = pose.rimLightIntensity
      }
      if (fillLightRef.current) fillLightRef.current.color.copy(pose.fillLightColor)
    }

    const haloPulse = reducedMotion ? 1 : 1 + Math.sin(t * 2.4) * 0.045
    const strengthNorm = MathUtils.clamp((pose.haloIntensity - 0.36) / 0.22, 0, 1)
    if (outerHaloRef.current) {
      const mat = outerHaloRef.current.material as SpriteMaterial
      if (poseChanged) mat.color.copy(pose.emissiveColor)
      mat.opacity = (0.28 + strengthNorm * 0.16) * haloPulse
      outerHaloRef.current.scale.set(9.2 * haloPulse, 11.4 * haloPulse, 1)
    }
    if (innerHaloRef.current) {
      const mat = innerHaloRef.current.material as SpriteMaterial
      if (poseChanged) mat.color.copy(pose.coreLightColor)
      mat.opacity = (0.22 + strengthNorm * 0.14) * haloPulse
      innerHaloRef.current.scale.set(4.2 * haloPulse, 5.5 * haloPulse, 1)
    }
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
        <primitive object={model} position={negatedCenter} />
      </group>
    </>
  )
}

function CinematicCamera({
  motion,
  animTimeRef,
  smoothedProgressRef,
  framePoseRef,
  poseVersionRef,
  compact,
  onModeChange,
}: {
  motion: EnergyCameraMotion
  animTimeRef: React.MutableRefObject<number>
  smoothedProgressRef: React.MutableRefObject<number>
  framePoseRef: React.MutableRefObject<FramePose>
  poseVersionRef: React.MutableRefObject<number>
  compact: boolean
  onModeChange: (mode: CameraMode) => void
}) {
  const { get, size, invalidate } = useThree()
  const targetProgressRef = useRef(0.1)
  const lastPoseProgressRef = useRef(-1)
  const lastAspectRef = useRef(-1)
  const modeRef = useRef<CameraMode>(motion.getMode())

  useEffect(() => {
    const sync = () => {
      const nextMode = motion.getMode()
      if (nextMode !== modeRef.current) {
        modeRef.current = nextMode
        onModeChange(nextMode)
      }
      targetProgressRef.current = MathUtils.lerp(0.1, 0.9, MathUtils.clamp(motion.getProgress(), 0, 1))
      invalidate()
    }
    const detach = motion.attach(sync)
    return detach
  }, [motion, invalidate, onModeChange])

  // Priority -1 runs deterministically BEFORE priority-0 consumers (moths, hand, lights)
  // without incrementing R3F's internal.priority render-takeover counter.
  useFrame((_, delta) => {
    const cam = get().camera
    if (!(cam instanceof PerspectiveCamera)) return

    const reducedMotion = modeRef.current === 'reduced'
    const clampedDelta = Math.min(delta, 0.05)
    if (!reducedMotion) {
      animTimeRef.current += clampedDelta
      const alpha = 1 - Math.exp(-clampedDelta * 5.8)
      smoothedProgressRef.current = MathUtils.lerp(
        smoothedProgressRef.current,
        targetProgressRef.current,
        alpha,
      )
    } else {
      smoothedProgressRef.current = targetProgressRef.current
    }

    const aspect = size.width / Math.max(size.height, 1)
    const pose = framePoseRef.current
    const progress = smoothedProgressRef.current
    if (
      lastPoseProgressRef.current < 0 ||
      Math.abs(progress - lastPoseProgressRef.current) > 1e-4 ||
      Math.abs(aspect - lastAspectRef.current) > 1e-3
    ) {
      lastPoseProgressRef.current = progress
      lastAspectRef.current = aspect
      updateFramePose(pose, progress, aspect, reducedMotion, compact)
      poseVersionRef.current += 1

      if (Math.abs(cam.fov - pose.fov) > 0.01 || Math.abs(cam.aspect - aspect) > 0.001) {
        cam.fov = pose.fov
        cam.aspect = aspect
        cam.near = 0.1
        cam.far = 500
        cam.updateProjectionMatrix()
      }

      cam.position.copy(pose.cameraPos)
      cam.lookAt(pose.target)
    }
  }, -1)

  return null
}

function VisibilityResume({ active }: { active: boolean }) {
  const { invalidate } = useThree()
  useEffect(() => {
    if (active) invalidate()
  }, [active, invalidate])
  return null
}

function detectLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  const nav = navigator as Navigator & {
    deviceMemory?: number
    connection?: { saveData?: boolean }
  }
  const saveData = nav.connection?.saveData === true
  const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4
  const lowCores =
    typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4
  return saveData || lowMemory || lowCores
}

export default function EnergyScene({ onReady, motion }: { onReady: () => void; motion: EnergyCameraMotion }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const animTimeRef = useRef(0)
  const smoothedProgressRef = useRef(0.1)
  const framePoseRef = useRef<FramePose>(createFramePose())
  const poseVersionRef = useRef(0)
  const [compact] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 900 : false,
  )
  const [lowPower] = useState(detectLowPowerDevice)
  const [mode, setMode] = useState<CameraMode>(() => motion.getMode())
  const [inViewport, setInViewport] = useState(true)
  const [pageVisible, setPageVisible] = useState(() =>
    typeof document !== 'undefined' ? !document.hidden : true,
  )

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const target = element.closest('.energy-sequence') ?? element
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInViewport(entry.isIntersecting && entry.intersectionRatio >= 0.01)
      },
      { rootMargin: '120px 0px', threshold: [0, 0.01] },
    )
    const onVisibilityChange = () => setPageVisible(!document.hidden)
    observer.observe(target)
    document.addEventListener('visibilitychange', onVisibilityChange)
    onVisibilityChange()
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  const reducedMotion = mode === 'reduced'
  const renderContinuously = !reducedMotion && inViewport && pageVisible

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <Canvas
        frameloop={renderContinuously ? 'always' : 'demand'}
        dpr={compact ? (lowPower ? [1, 1.25] : [1, 2]) : 1.5}
        camera={{ position: [26, 12, 36], fov: 38, near: 0.1, far: 500 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <NeutralEnvironment />
        <ambientLight intensity={0.5} />
        <hemisphereLight args={['#c8dbff', '#1c1836', 0.72]} />
        <directionalLight position={[0, 16, 26]} intensity={1.35} color="#dbe7ff" />

        <VisibilityResume active={renderContinuously} />
        <CinematicCamera
          motion={motion}
          animTimeRef={animTimeRef}
          smoothedProgressRef={smoothedProgressRef}
          framePoseRef={framePoseRef}
          poseVersionRef={poseVersionRef}
          compact={compact}
          onModeChange={setMode}
        />
        <ProceduralMoths
          smoothedProgressRef={smoothedProgressRef}
          framePoseRef={framePoseRef}
          poseVersionRef={poseVersionRef}
          animTimeRef={animTimeRef}
          reducedMotion={reducedMotion}
          compact={compact}
        />
        <Suspense fallback={null}>
          <EnergyHeroRig
            framePoseRef={framePoseRef}
            poseVersionRef={poseVersionRef}
            animTimeRef={animTimeRef}
            reducedMotion={reducedMotion}
            compact={compact}
            lowPower={lowPower}
            onReady={onReady}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
