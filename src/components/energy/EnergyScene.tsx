import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Box3, Group, PerspectiveCamera, PMREMGenerator, Vector3 } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { EnergyCameraMotion } from './EnergyCameraMotion'

const MODEL_URL = '/models/energy.glb'
const FOV = 36

type CameraPose = { target: Vector3; direction: Vector3; distance: number }
const CHAPTER_CENTRES = [0.1, 0.3, 0.5, 0.7, 0.9]

function focusedPose(viewportWidth: number) {
  if (viewportWidth < 500) return { target: new Vector3(4, 9.5, 0), direction: new Vector3(1, 0.22, 1).normalize(), distance: 22 }
  if (viewportWidth < 900) return { target: new Vector3(4, 9.5, 0), direction: new Vector3(0.9, 0.25, 1).normalize(), distance: 22 }
  return { target: new Vector3(4, 8, 0), direction: new Vector3(0.9, 0.25, 1).normalize(), distance: 25 }
}

function fitDistance(bounds: Box3, target: Vector3, direction: Vector3, aspect: number) {
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), direction).normalize()
  const up = new Vector3().crossVectors(direction, right).normalize()
  const vertical = Math.tan(FOV * Math.PI / 360)
  const horizontal = vertical * aspect
  let distance = 0
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const relative = new Vector3(x, y, z).sub(target)
        distance = Math.max(distance, relative.dot(direction) + Math.max(
          Math.abs(relative.dot(right)) / horizontal,
          Math.abs(relative.dot(up)) / vertical,
        ))
      }
    }
  }
  return distance * 1.08
}

function chapterPoses(bounds: Box3, aspect: number, mode: 'desktop' | 'tablet' | 'mobile'): CameraPose[] {
  const focus = focusedPose(mode === 'mobile' ? 390 : mode === 'tablet' ? 768 : 1440)
  const correction = Math.max(1, 0.7 / Math.max(aspect, 0.5))
  const focusDistance = focus.distance * correction
  const fullTarget = bounds.getCenter(new Vector3())
  const fullDirection = new Vector3(mode === 'mobile' ? 1 : 0.9, 0.25, 1).normalize()
  const fullDistance = Math.max(focusDistance * 1.25, fitDistance(bounds, fullTarget, fullDirection, aspect) * 0.72)
  const formationDirection = new Vector3(mode === 'desktop' ? 0.58 : 0.78, 0.3, 1).normalize()
  const connectionDirection = new Vector3(mode === 'desktop' ? 1.12 : 0.98, 0.3, mode === 'desktop' ? 0.9 : 1).normalize()
  return [
    { target: fullTarget.clone(), direction: fullDirection.clone(), distance: fullDistance },
    { target: new Vector3(mode === 'mobile' ? 2.5 : 3, mode === 'mobile' ? 6.5 : 7, 0), direction: formationDirection, distance: Math.max(focusDistance * 1.12, fullDistance * 0.82) },
    { target: focus.target, direction: focus.direction, distance: focusDistance },
    { target: new Vector3(mode === 'mobile' ? 2 : 2.5, mode === 'mobile' ? 5.5 : 6, 0), direction: connectionDirection, distance: Math.max(focusDistance * 1.18, fullDistance * 0.88) },
    { target: fullTarget.clone(), direction: fullDirection.clone(), distance: fullDistance },
  ]
}

function interpolatedPose(poses: CameraPose[], progress: number): CameraPose {
  if (progress <= CHAPTER_CENTRES[0]) return poses[0]
  if (progress >= CHAPTER_CENTRES[4]) return poses[4]
  const index = CHAPTER_CENTRES.findIndex((centre) => centre > progress) - 1
  const raw = (progress - CHAPTER_CENTRES[index]) / (CHAPTER_CENTRES[index + 1] - CHAPTER_CENTRES[index])
  const blend = raw * raw * (3 - 2 * raw)
  return {
    target: poses[index].target.clone().lerp(poses[index + 1].target, blend),
    direction: poses[index].direction.clone().lerp(poses[index + 1].direction, blend).normalize(),
    distance: poses[index].distance + (poses[index + 1].distance - poses[index].distance) * blend,
  }
}

function NeutralEnvironment() {
  const { gl, get } = useThree()
  useEffect(() => {
    const scene = get().scene
    const generator = new PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const target = generator.fromScene(room, 0.04)
    const previous = scene.environment
    const previousIntensity = scene.environmentIntensity
    scene.environment = target.texture
    scene.environmentIntensity = 0.25
    return () => {
      scene.environment = previous
      scene.environmentIntensity = previousIntensity
      target.dispose()
      room.dispose()
      generator.dispose()
    }
  }, [gl, get])
  return null
}

function CameraFraming({ bounds, onReady, motion }: { bounds: Box3 | null; onReady: () => void; motion: EnergyCameraMotion }) {
  const { get, size, invalidate } = useThree()
  useLayoutEffect(() => {
    const camera = get().camera
    if (!bounds || bounds.isEmpty() || !(camera instanceof PerspectiveCamera)) return
    const span = bounds.getSize(new Vector3()).length()
    const aspect = size.width / Math.max(size.height, 1)
    const poses = {
      desktop: chapterPoses(bounds, aspect, 'desktop'),
      tablet: chapterPoses(bounds, aspect, 'tablet'),
      mobile: chapterPoses(bounds, aspect, 'mobile'),
    }
    camera.fov = FOV
    camera.aspect = aspect
    camera.near = 0.05
    camera.far = Math.max(500, ...Object.values(poses).flat().map((pose) => pose.distance + span * 2))
    camera.updateProjectionMatrix()
    const apply = () => {
      const mode = motion.getMode()
      const pose = mode === 'reduced'
        ? (() => {
          const focused = focusedPose(window.innerWidth)
          return { ...focused, distance: focused.distance * Math.max(1, 0.7 / Math.max(aspect, 0.5)) }
        })()
        : interpolatedPose(poses[mode], motion.getProgress())
      camera.position.copy(pose.target).addScaledVector(pose.direction, pose.distance)
      camera.lookAt(pose.target)
      invalidate()
    }
    const detach = motion.attach(apply)
    onReady()
    return detach
  }, [bounds, get, size.width, size.height, invalidate, onReady, motion])
  return null
}

function EnergyModel({ onBounds }: { onBounds: (bounds: Box3) => void }) {
  const gltf = useGLTF(MODEL_URL)
  const model = useMemo(() => gltf.scene.clone(true), [gltf.scene])
  const center = useMemo(() => new Box3().setFromObject(model).getCenter(new Vector3()), [model])
  const rootRef = useRef<Group>(null)
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    root.updateWorldMatrix(true, true)
    onBounds(new Box3().setFromObject(root, true))
  }, [model, center, onBounds])
  return <group ref={rootRef}><primitive object={model} position={center.clone().multiplyScalar(-1)} /></group>
}

function SceneContent({ onReady, motion }: { onReady: () => void; motion: EnergyCameraMotion }) {
  const [bounds, setBounds] = useState<Box3 | null>(null)
  return <>
    <color attach="background" args={['#0b1226']} />
    <NeutralEnvironment />
    <ambientLight intensity={1.7} />
    <hemisphereLight args={['#e0e9ff', '#45405b', 1.4]} />
    <directionalLight position={[18, 22, 24]} intensity={3.2} color="#dbe7ff" />
    <directionalLight position={[-20, 5, -15]} intensity={1.5} color="#a6a0ed" />
    <directionalLight position={[0, 16, 28]} intensity={2.3} color="#e9efff" />
    <directionalLight position={[-22, 4, 18]} intensity={1.2} color="#c5d3f0" />
    <Suspense fallback={null}><EnergyModel onBounds={setBounds} /></Suspense>
    <CameraFraming bounds={bounds} onReady={onReady} motion={motion} />
  </>
}

export default function EnergyScene({ onReady, motion }: { onReady: () => void; motion: EnergyCameraMotion }) {
  return <Canvas frameloop="demand" dpr={[1, 1.5]}
    camera={{ position: [25, 5, 58], fov: FOV, near: 0.1, far: 500 }}
    gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}>
    <SceneContent onReady={onReady} motion={motion} />
  </Canvas>
}
