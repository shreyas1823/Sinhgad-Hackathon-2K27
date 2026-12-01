import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Box3, Group, MathUtils, Mesh, MeshPhysicalMaterial, PerspectiveCamera, PMREMGenerator, Vector3 } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

gsap.registerPlugin(ScrollTrigger, useGSAP)

type Mode = 'inspect' | 'object' | 'camera' | 'components' | 'lighting' | 'scroll'
type Part = 'Hand_24' | 'capsule' | 'Glass_1_22' | 'Glass_2_23' | 'Light_36' | 'moths_37'

const parts: Part[] = ['Hand_24', 'capsule', 'Glass_1_22', 'Glass_2_23', 'Light_36', 'moths_37']
type CameraStudy = 'full' | 'threeQuarter' | 'focused'
type LightStudy = 'current' | 'key' | 'fill' | 'rim' | 'glass' | 'hand' | 'combined'
const cameraDirection = { full: [0.35, 0.1, 1], threeQuarter: [1, 0.22, 1], focused: [0.9, 0.25, 1] } as const
function focusedComposition(width: number) {
  if (width < 500) return { target: new Vector3(3.5, 7, 0), direction: new Vector3(1, 0.22, 1).normalize(), distance: 32 }
  if (width < 900) return { target: new Vector3(4, 7.5, 0), direction: new Vector3(0.9, 0.25, 1).normalize(), distance: 29 }
  return { target: new Vector3(4, 8, 0), direction: new Vector3(0.9, 0.25, 1).normalize(), distance: 25 }
}
const modes: { id: Mode; label: string; note: string }[] = [
  { id: 'inspect', label: 'A · Inspect', note: 'Drag to orbit. Pinch or wheel to zoom.' },
  { id: 'object', label: 'B · Object', note: 'Rotate, reposition and scale the full scene.' },
  { id: 'camera', label: 'C · Camera', note: 'Compare perspective and a restrained orbit.' },
  { id: 'components', label: 'D · Components', note: 'Move exported groups within a small, reversible range.' },
  { id: 'lighting', label: 'E · Lighting', note: 'Compare ambient and key light. Materials stay original.' },
  { id: 'scroll', label: 'F · Scroll', note: 'Scroll the story below to scrub a cinematic path.' },
]

function setCameraFraming(camera: PerspectiveCamera, bounds: Box3, distance: number, fov: number, study: CameraStudy, width: number) {
  const focused = focusedComposition(width)
  const center = study === 'focused' ? focused.target : bounds.getCenter(new Vector3())
  const direction = study === 'focused' ? focused.direction : new Vector3(...cameraDirection[study]).normalize()
  const span = bounds.getSize(new Vector3()).length()
  camera.fov = fov
  camera.near = Math.max(0.05, distance - span * 1.5)
  camera.far = distance + span * 2
  camera.position.copy(center).addScaledVector(direction, distance)
  camera.lookAt(center)
  camera.updateProjectionMatrix()
  return center
}

function Model({ rootRef, onReady }: { rootRef: React.RefObject<Group | null>; onReady: (scene: Group, bounds: Box3) => void }) {
  const gltf = useGLTF('/models/energy.glb')
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene])
  const bounds = useMemo(() => new Box3().setFromObject(scene), [scene])
  const center = useMemo(() => bounds.getCenter(new Vector3()), [bounds])
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    root.updateWorldMatrix(true, true)
    // Measure the mounted hierarchy, including both Sketchfab wrappers and our centering transform.
    onReady(scene, new Box3().setFromObject(root, true))
  }, [scene, rootRef, onReady])

  return <group ref={rootRef}><primitive object={scene} position={center.clone().multiplyScalar(-1)} /></group>
}

function NeutralEnvironment({ enabled, intensity }: { enabled: boolean; intensity: number }) {
  const { gl, get } = useThree()
  useEffect(() => {
    if (!enabled) return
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
  }, [enabled, gl, get])
  useEffect(() => {
    if (enabled) get().scene.environmentIntensity = intensity
  }, [enabled, intensity, get])
  return null
}

function CameraRig({ controlsRef, bounds, autoOrbit, fov, resetKey, study }: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>; bounds: Box3 | null; autoOrbit: boolean; fov: number; resetKey: number; study: CameraStudy
}) {
  const { size } = useThree()
  const fitDistance = useMemo(() => {
    if (!bounds || bounds.isEmpty()) return 55
    const direction = new Vector3(...cameraDirection[study]).normalize()
    const right = new Vector3().crossVectors(new Vector3(0, 1, 0), direction).normalize()
    const up = new Vector3().crossVectors(direction, right).normalize()
    const center = bounds.getCenter(new Vector3())
    const verticalTan = Math.tan(MathUtils.degToRad(fov) / 2)
    const horizontalTan = verticalTan * (size.width / Math.max(size.height, 1))
    let required = 0
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z]) {
          const corner = new Vector3(x, y, z).sub(center)
          const depth = corner.dot(direction)
          required = Math.max(required, depth + Math.abs(corner.dot(right)) / horizontalTan,
            depth + Math.abs(corner.dot(up)) / verticalTan)
        }
    // Keep a modest viewport-specific margin around the complete projected bounds.
    return study === 'focused' ? focusedComposition(size.width).distance : required * (size.width < 500 ? 1.09 : size.width < 900 ? 1.08 : 1.06)
  }, [bounds, fov, size.width, size.height, study])
  useEffect(() => {
    const perspective = controlsRef.current?.object as PerspectiveCamera | undefined
    if (!perspective || !bounds) return
    const center = setCameraFraming(perspective, bounds, fitDistance, fov, study, size.width)
    controlsRef.current?.target.copy(center)
    controlsRef.current?.update()
  }, [controlsRef, bounds, fitDistance, fov, resetKey, study, size.width])

  return <OrbitControls ref={controlsRef} enablePan={false} enableDamping dampingFactor={0.08}
    autoRotate={autoOrbit} autoRotateSpeed={0.32} minDistance={fitDistance * 0.65}
    maxDistance={fitDistance * 1.8} minPolarAngle={0.62} maxPolarAngle={2.45} />
}

function Slider({ label, value, min, max, step, onChange, suffix = '' }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void; suffix?: string
}) {
  return <label className="ep-slider"><span>{label}<output>{value.toFixed(step < 0.1 ? 2 : 1)}{suffix}</output></span>
    <input type="range" min={min} max={max} step={step} value={value}
      onChange={(event) => onChange(Number(event.target.value))} /></label>
}

export default function EnergyPreview() {
  const root = useRef<HTMLDivElement>(null)
  const modelRoot = useRef<Group>(null)
  const controls = useRef<OrbitControlsImpl>(null)
  const sceneRef = useRef<Group | null>(null)
  const originals = useRef(new Map<string, Vector3>())
  const [mode, setMode] = useState<Mode>('inspect')
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  const [bounds, setBounds] = useState<Box3 | null>(null)
  const [resetKey, setResetKey] = useState(0)
  const [rotationX, setRotationX] = useState(0)
  const [rotationY, setRotationY] = useState(0)
  const [scale, setScale] = useState(1)
  const [offsetX, setOffsetX] = useState(0)
  const [offsetY, setOffsetY] = useState(0)
  const [fov, setFov] = useState(45)
  const [autoOrbit, setAutoOrbit] = useState(false)
  const [part, setPart] = useState<Part>('Hand_24')
  const [partOffset, setPartOffset] = useState(0)
  const [ambient, setAmbient] = useState(2.3)
  const [keyLight, setKeyLight] = useState(4)
  const [cameraStudy, setCameraStudy] = useState<CameraStudy>('full')
  const [lightStudy, setLightStudy] = useState<LightStudy>('current')
  const [neutralEnvironment, setNeutralEnvironment] = useState(false)
  const [environmentIntensity, setEnvironmentIntensity] = useState(0.25)
  const [glassView, setGlassView] = useState<'both' | 'first' | 'second'>('both')
  const [glassFacts, setGlassFacts] = useState('')
  const [progress, setProgress] = useState(0)
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const onReady = useMemo(() => (scene: Group, worldBounds: Box3) => {
    sceneRef.current = scene
    const positions = new Map<string, Vector3>()
    scene.traverse((object) => {
      if (object.name === 'Hand_24' || object.name === 'Glass_1_22' || object.name === 'Glass_2_23' ||
          object.name === 'Light_36' || object.name === 'moths_37' || object.name.startsWith('Bulb')) {
        positions.set(object.name, object.position.clone())
      }
    })
    originals.current = positions
    const facts = ['Glass_1_22', 'Glass_2_23'].map((name) => {
      const group = scene.getObjectByName(name)
      const mesh = group?.getObjectByProperty('isMesh', true) as Mesh | undefined
      const material = mesh?.material as MeshPhysicalMaterial | undefined
      return `${name}: ${material?.type ?? 'missing'}, opacity ${material?.opacity ?? 'n/a'}, transmission ${material?.transmission ?? 'n/a'}, roughness ${material?.roughness ?? 'n/a'}, IOR ${material?.ior ?? 'n/a'}, depthWrite ${material?.depthWrite ?? 'n/a'}, depthTest ${material?.depthTest ?? 'n/a'}, side ${material?.side ?? 'n/a'}, renderOrder ${mesh?.renderOrder ?? 'n/a'}`
    })
    setGlassFacts(facts.join('\n'))
    setBounds(worldBounds)
    setLoaded(true)
  }, [])

  useEffect(() => {
    const model = modelRoot.current
    if (!model || mode === 'scroll') return
    model.rotation.set(MathUtils.degToRad(rotationX), MathUtils.degToRad(rotationY), 0)
    model.position.set(offsetX, offsetY, 0)
    model.scale.setScalar(scale)
  }, [loaded, mode, rotationX, rotationY, offsetX, offsetY, scale])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    const targets = part === 'capsule'
      ? [...originals.current.keys()].filter((name) => name.startsWith('Bulb') || name.startsWith('Glass') || name === 'Light_36')
      : [part]
    for (const [name, position] of originals.current) {
      const target = scene.getObjectByName(name)
      if (target) target.position.copy(position).add(new Vector3(0, targets.includes(name) ? partOffset : 0, 0))
    }
  }, [part, partOffset, loaded])

  useEffect(() => {
    if (!loaded || !sceneRef.current) return
    const first = sceneRef.current.getObjectByName('Glass_1_22')
    const second = sceneRef.current.getObjectByName('Glass_2_23')
    if (first) first.visible = glassView !== 'second'
    if (second) second.visible = glassView !== 'first'
  }, [glassView, loaded])

  useGSAP(() => {
    if (!loaded || mode !== 'scroll' || !modelRoot.current || !root.current) return
    const model = modelRoot.current
    model.position.set(0, 0, 0)
    model.rotation.set(0, 0, 0)
    model.scale.setScalar(1)
    const motion = { x: 0, y: 0, s: 1, rx: 0, ry: 0, fov: 45 }
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: root.current.querySelector('.ep-story'), start: 'top top', end: 'bottom bottom',
        scrub: reducedMotion ? false : 0.6,
        onUpdate: (self) => setProgress(self.progress),
      },
      onUpdate: () => {
        model.position.set(motion.x, motion.y, 0)
        model.rotation.set(motion.rx, motion.ry, 0)
        model.scale.setScalar(motion.s)
        const camera = controls.current?.object as PerspectiveCamera | undefined
        if (camera) { camera.fov = motion.fov; camera.updateProjectionMatrix() }
      },
    })
    if (!reducedMotion) {
      timeline.to(motion, { ry: 0.38, rx: -0.08, x: 3, s: 1.06, fov: 42, duration: 1, ease: 'none' })
        .to(motion, { ry: -0.32, rx: 0.1, x: -3, y: 1.3, s: 0.9, fov: 49, duration: 1, ease: 'none' })
        .to(motion, { ry: 0.12, rx: 0, x: 0, y: 0, s: 1, fov: 45, duration: 1, ease: 'none' })
    }
    return () => { timeline.kill(); model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.scale.setScalar(1) }
  }, { scope: root, dependencies: [loaded, mode, reducedMotion], revertOnUpdate: true })

  const reset = () => {
    setRotationX(0); setRotationY(0); setScale(1); setOffsetX(0); setOffsetY(0)
    setFov(45); setAutoOrbit(false); setPartOffset(0); setAmbient(2.3); setKeyLight(4)
    setCameraStudy('full'); setLightStudy('current')
    setNeutralEnvironment(false)
    setEnvironmentIntensity(0.25)
    setGlassView('both')
    setResetKey((value) => value + 1)
    if (mode === 'scroll') window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return <div className="ep" ref={root}>
    <header className="ep-header"><span className="ep-kicker">SINHGAD / EXPERIMENTAL ASSET LAB</span>
      <span className="ep-header-right">ENERGY — 01 <i /> DEV PREVIEW</span></header>
    <main>
      <section className="ep-intro"><p className="ep-eyebrow">PHASE 12.7.0.1 · ISOLATED PREVIEW</p>
        <h1>Energy, in motion<span>.</span></h1>
        <p>Inspect the original model, test its moving parts, then scroll through a short cinematic study.</p></section>
      <div className="ep-workspace">
        <div className="ep-view" aria-label="Interactive Energy 3D viewport">
          <div className="ep-view-label"><span className="ep-live" /> {modes.find((item) => item.id === mode)?.label.toUpperCase()}</div>
          <Canvas dpr={[1, 1.5]} camera={{ position: [25, 5, 58], fov: 45, near: 0.1, far: 500 }}
            gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => { gl.setClearColor('#080b12') }}
            onError={() => setError(true)}>
            <color attach="background" args={[lightStudy === 'glass' || lightStudy === 'combined' ? '#101827' : '#080b12']} />
            <NeutralEnvironment enabled={neutralEnvironment} intensity={environmentIntensity} />
            <ambientLight intensity={ambient} />
            <hemisphereLight args={['#e0e9ff', '#45405b', 1.8]} />
            <directionalLight position={[18, 22, 24]} intensity={keyLight} color="#dbe7ff" />
            <directionalLight position={[-20, 5, -15]} intensity={2.1} color="#a6a0ed" />
            {(lightStudy === 'key' || lightStudy === 'fill' || lightStudy === 'rim' || lightStudy === 'glass') &&
              <directionalLight position={[0, 16, 28]} intensity={2.5} color="#e9efff" />}
            {(lightStudy === 'fill' || lightStudy === 'rim' || lightStudy === 'glass') &&
              <directionalLight position={[-22, 4, 18]} intensity={1.6} color="#c5d3f0" />}
            {lightStudy === 'rim' &&
              <directionalLight position={[-6, 16, -22]} intensity={2.2} color="#819de5" />}
            {(lightStudy === 'hand' || lightStudy === 'combined') && <>
              <directionalLight position={[16, 10, 20]} intensity={3.2} color="#dce6f7" />
              <directionalLight position={[-16, -2, 14]} intensity={2.2} color="#b9c8e5" />
            </>}
            {(lightStudy === 'glass' || lightStudy === 'combined') &&
              <directionalLight position={[9, 17, 12]} intensity={1.2} color="#ffffff" />}
            <Suspense fallback={null}><Model rootRef={modelRoot} onReady={onReady} /></Suspense>
            <CameraRig controlsRef={controls} bounds={bounds} autoOrbit={mode === 'camera' && autoOrbit && !reducedMotion}
              fov={fov} resetKey={resetKey} study={cameraStudy} />
          </Canvas>
          {!loaded && !error && <div className="ep-loading" role="status">Loading original Energy GLB…</div>}
          {error && <div className="ep-loading" role="alert">The model could not be loaded.</div>}
          <div className="ep-view-footer"><span>ORIGINAL GLB · 43 MESHES · 235K TRIANGLES</span><span>DRAG TO ORBIT / SCROLL TO ZOOM</span></div>
        </div>
        <aside className="ep-controls" aria-label="Energy preview controls">
          <div className="ep-panel-heading"><div><span>CONTROL DESK</span><h2>Experiments</h2></div><button onClick={reset}>Reset all ↺</button></div>
          <nav className="ep-modes" aria-label="Preview experiments">{modes.map((item) =>
            <button key={item.id} className={mode === item.id ? 'active' : ''} onClick={() => { if (!(['camera', 'lighting'].includes(mode) && ['camera', 'lighting'].includes(item.id))) reset(); setMode(item.id) }}>
              {item.label}</button>)}</nav>
          <p className="ep-note">{modes.find((item) => item.id === mode)?.note}</p>
          {mode === 'object' && <div className="ep-fields">
            <Slider label="Vertical rotation" value={rotationX} min={-30} max={30} step={1} suffix="°" onChange={setRotationX} />
            <Slider label="Horizontal rotation" value={rotationY} min={-45} max={45} step={1} suffix="°" onChange={setRotationY} />
            <Slider label="Scale" value={scale} min={0.7} max={1.2} step={0.01} onChange={setScale} />
            <Slider label="Horizontal position" value={offsetX} min={-5} max={5} step={0.1} onChange={setOffsetX} />
            <Slider label="Vertical position" value={offsetY} min={-5} max={5} step={0.1} onChange={setOffsetY} />
          </div>}
          {mode === 'camera' && <div className="ep-fields"><label className="ep-select">Camera study<select value={cameraStudy} onChange={(event) => { const next = event.target.value as CameraStudy; setCameraStudy(next); setFov(next === 'focused' ? 36 : 45); setLightStudy(next === 'focused' ? 'fill' : 'current'); setNeutralEnvironment(next === 'focused') }}><option value="full">A · Complete model</option><option value="threeQuarter">B · Three-quarter full model</option><option value="focused">C · Focused, distant fragments may crop</option></select></label><Slider label="Field of view" value={fov} min={32} max={60} step={1} suffix="°" onChange={setFov} />
            <label className="ep-toggle"><input type="checkbox" checked={autoOrbit} onChange={(event) => setAutoOrbit(event.target.checked)} /> Slow camera orbit</label></div>}
          {mode === 'components' && <div className="ep-fields"><label className="ep-select">Target group<select value={part} onChange={(event) => { setPart(event.target.value as Part); setPartOffset(0) }}>
            {parts.map((name) => <option key={name} value={name}>{name === 'capsule' ? 'Capsule assembly' : name}</option>)}</select></label>
            <Slider label="Vertical offset" value={partOffset} min={-0.8} max={0.8} step={0.01} onChange={setPartOffset} />
            <p className="ep-caveat">Small offsets only. The exported pivots and overlapping glass make larger separations unreliable.</p></div>}
          {mode === 'lighting' && <div className="ep-fields"><label className="ep-select">Glass shell view<select value={glassView} onChange={(event) => setGlassView(event.target.value as typeof glassView)}><option value="both">Both original shells</option><option value="first">Glass_1_22 only</option><option value="second">Glass_2_23 only</option></select></label><label className="ep-select">Lighting study<select value={lightStudy} onChange={(event) => setLightStudy(event.target.value as LightStudy)}><option value="current">Current setup</option><option value="key">Broad front key</option><option value="fill">Approved key + fill baseline</option><option value="hand">Hand key + fill study</option><option value="glass">Glass contrast study</option><option value="combined">Hand + glass combined</option><option value="rim">Key + fill + cool rim</option></select></label><label className="ep-toggle"><input type="checkbox" checked={neutralEnvironment} onChange={(event) => setNeutralEnvironment(event.target.checked)} /> Neutral reflection environment</label>{neutralEnvironment && <label className="ep-select">Environment intensity<select value={environmentIntensity} onChange={(event) => setEnvironmentIntensity(Number(event.target.value))}><option value={0.15}>0.15</option><option value={0.25}>0.25</option><option value={0.35}>0.35</option></select></label>}<Slider label="Ambient intensity" value={ambient} min={0} max={4} step={0.1} onChange={setAmbient} />
            <Slider label="Key light intensity" value={keyLight} min={0} max={6} step={0.1} onChange={setKeyLight} />
            <p className="ep-caveat">Original orange emission and glass materials are untouched. No postprocessing or dynamic shadows.</p></div>}
          {mode === 'lighting' && <pre className="ep-caveat" style={{ whiteSpace: 'pre-wrap' }}>{glassFacts}</pre>}
          {mode === 'inspect' && <div className="ep-facts"><div><span>GEOMETRY</span><strong>235,394 triangles</strong></div><div><span>TEXTURES</span><strong>6 embedded PNGs</strong></div><div><span>ANIMATION</span><strong>Static keyframes only</strong></div></div>}
          {mode === 'scroll' && <div className="ep-scroll-readout"><span>SCROLL PROGRESS</span><strong>{Math.round(progress * 100).toString().padStart(2, '0')}%</strong><div><i style={{ width: `${progress * 100}%` }} /></div></div>}
          <div className="ep-panel-bottom">MODEL SOURCE <strong>/models/energy.glb</strong><br />MATERIALS + GEOMETRY PRESERVED</div>
        </aside>
      </div>
      <div className="ep-story" aria-label="Scroll driven Energy experiment">
        <section><p>01 / THE OBJECT</p><h2>A form held<br />in tension.</h2><span>Scroll to change its angle and presence.</span></section>
        <section><p>02 / THE CORE</p><h2>Energy at<br />the centre.</h2><span>The orange capsule remains the visual anchor.</span></section>
        <section><p>03 / THE REVEAL</p><h2>Every angle<br />changes the story.</h2><span>An isolated study of movement and perspective.</span></section>
      </div>
    </main>
  </div>
}
