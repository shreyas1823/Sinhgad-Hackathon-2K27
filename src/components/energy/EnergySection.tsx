import { lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import ErrorBoundary from '../ErrorBoundary'
import { createEnergyCameraMotion } from './EnergyCameraMotion'
import type { CameraMode, EnergyCameraMotion } from './EnergyCameraMotion'
import './energy.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const EnergyScene = lazy(() => import('./EnergyScene'))

const chapters = [
  {
    title: 'Awakening',
    line: 'A spark finds its place.',
    detail: 'In the quiet before an idea takes shape, a single point of energy begins to glow.',
    side: 'left',
  },
  {
    title: 'Formation',
    line: 'Fragments find a direction.',
    detail: 'Separate pieces gather around a shared centre. What felt distant begins to connect.',
    side: 'right',
  },
  {
    title: 'Energy',
    line: 'Possibility becomes power.',
    detail: 'The centre grows brighter. Momentum builds as each new perspective adds to the whole.',
    side: 'left',
  },
  {
    title: 'Connection',
    line: 'Ideas move together.',
    detail: 'One current reaches another. A network of thought takes shape through collaboration.',
    side: 'right',
  },
  {
    title: 'Release',
    line: 'What comes next is ours to make.',
    detail: 'Energy moves beyond its source, carrying a new idea into the world.',
    side: 'left',
  },
] as const

function supportsWebGL() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'))
  } catch {
    return false
  }
}

const EnergyPresentation = memo(function EnergyPresentation({ motion }: { motion: EnergyCameraMotion }) {
  const container = useRef<HTMLDivElement>(null)
  const [canRender] = useState(supportsWebGL)
  const [shouldLoad, setShouldLoad] = useState(false)
  const [ready, setReady] = useState(false)
  const handleReady = useCallback(() => setReady(true), [])

  useEffect(() => {
    const element = container.current
    if (!element || !canRender) return

    const lifecycle = new AbortController()
    const triggerLoad = () => {
      if (!lifecycle.signal.aborted) setShouldLoad(true)
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        triggerLoad()
        observer.disconnect()
      }
    }, { rootMargin: '1400px 0px' })
    observer.observe(element.closest('.energy-section') ?? element)

    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
    const allowIdlePreload = !device.connection?.saveData && (device.deviceMemory === undefined || device.deviceMemory > 2)
    let idleId = 0
    let timerId = 0
    if (allowIdlePreload) {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(triggerLoad, { timeout: 2400 })
      } else {
        timerId = globalThis.setTimeout(triggerLoad, 1600)
      }
    }

    return () => {
      lifecycle.abort()
      observer.disconnect()
      if (idleId && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleId)
      if (timerId) globalThis.clearTimeout(timerId)
    }
  }, [canRender])

  return (
    <div ref={container} className="energy-presentation" aria-label="Energy 3D presentation">
      <div className="energy-presentation-inner">
        {!canRender ? <p>3D view unavailable in this browser. Explore the five chapters alongside this space.</p> : shouldLoad ? (
          <ErrorBoundary fallback={<p role="alert">3D view unavailable. Explore the five chapters alongside this space.</p>}>
            <Suspense fallback={null}>
              <div className="energy-scene" aria-hidden="true"><EnergyScene onReady={handleReady} motion={motion} /></div>
            </Suspense>
            {!ready && <p className="energy-loading" role="status">Loading the Energy presentation…</p>}
          </ErrorBoundary>
        ) : <p className="energy-loading" role="status">Energy presentation will load as you approach.</p>}
      </div>
    </div>
  )
})

export default function EnergySection() {
  const section = useRef<HTMLElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const progressLabelRef = useRef<HTMLSpanElement>(null)
  const railFillRef = useRef<HTMLSpanElement>(null)
  const [cameraMotion] = useState(createEnergyCameraMotion)
  const activeRef = useRef(0)

  useGSAP(() => {
    const root = section.current
    const sequence = root?.querySelector<HTMLElement>('.energy-sequence')
    const track = root?.querySelector<HTMLElement>('.energy-chapters')
    const panels = root?.querySelectorAll<HTMLElement>('.energy-chapter')
    const copies = root?.querySelectorAll<HTMLElement>('.energy-chapter-copy')
    if (!root || !sequence || !track || !panels?.length || !copies?.length) return

    const selectChapter = (index: number) => {
      const next = Math.max(0, Math.min(chapters.length - 1, index))
      if (next === activeRef.current) return
      activeRef.current = next
      if (progressLabelRef.current) {
        progressLabelRef.current.textContent = `${String(next + 1).padStart(2, '0')} / 05`
      }
      if (progressRef.current) {
        progressRef.current.setAttribute('aria-label', `Chapter ${next + 1} of ${chapters.length}: ${chapters[next].title}`)
      }
    }
    const setCameraProgress = (progress: number) => {
      cameraMotion.setProgress(progress)
    }
    const setCameraMode = (mode: CameraMode) => {
      cameraMotion.setMode(mode)
    }
    const updateRail = (progress: number) => {
      if (railFillRef.current) {
        railFillRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`
      }
    }
    const media = gsap.matchMedia()
    media.add({ desktop: '(min-width: 900px)', tablet: '(min-width: 601px) and (max-width: 899px)', motion: '(prefers-reduced-motion: no-preference)' }, (context) => {
      if (context.conditions?.motion && (context.conditions.desktop || context.conditions.tablet)) {
        setCameraMode(context.conditions.desktop ? 'desktop' : 'tablet')
        root.classList.add('energy-section--cinematic')
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: sequence,
            start: 'top top',
            end: () => `+=${window.innerHeight * (context.conditions?.desktop ? 4 : 2.4)}`,
            pin: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            refreshPriority: -1,
            onUpdate: (self) => {
              setCameraProgress(self.progress)
              updateRail(self.progress)
              selectChapter(Math.round(self.progress * (chapters.length - 1)))
            },
          },
        })
        timeline.to(track, { yPercent: -80, ease: 'none', duration: 1 }, 0)

        // Synchronized per-chapter fade & subtle vertical settle across local 0..1 progress
        const isDesktop = Boolean(context.conditions.desktop)
        const inLead = isDesktop ? 0.055 : 0.065
        const inOffsetY = isDesktop ? 12 : 10
        const outStart = isDesktop ? 0.08 : 0.045
        const outDuration = isDesktop ? 0.1 : 0.065
        const outOffsetY = isDesktop ? -18 : -8
        const step = 1 / (chapters.length - 1)
        copies.forEach((copy, index) => {
          const center = index * step
          if (index > 0) {
            gsap.set(copy, { opacity: 0, y: inOffsetY })
            timeline.to(
              copy,
              { opacity: 1, y: 0, ease: 'power2.out', duration: inLead },
              Math.max(0, center - inLead),
            )
          }
          if (index < copies.length - 1) {
            timeline.to(
              copy,
              { opacity: 0, y: outOffsetY, ease: 'power2.in', duration: outDuration },
              center + outStart,
            )
          }
        })

        const refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh())
        return () => {
          cancelAnimationFrame(refreshFrame)
          root.classList.remove('energy-section--cinematic')
          updateRail(0)
        }
      }

      // Natural scrolling retains every chapter when pinning is unavailable or reduced.
      const reduced = !context.conditions?.motion
      setCameraMode(reduced ? 'reduced' : 'mobile')
      if (reduced) return

      let frame = 0
      let firstCenterY = 0
      let rangeY = 1
      const measure = () => {
        const first = panels[0].getBoundingClientRect()
        const last = panels[panels.length - 1].getBoundingClientRect()
        const scrollY = window.scrollY
        firstCenterY = scrollY + (first.top + first.bottom) * 0.5
        const lastCenterY = scrollY + (last.top + last.bottom) * 0.5
        rangeY = Math.max(1, lastCenterY - firstCenterY)
      }
      const update = () => {
        frame = 0
        const midpointY = window.scrollY + window.innerHeight * 0.5
        setCameraProgress(Math.max(0, Math.min(1, (midpointY - firstCenterY) / rangeY)))
      }
      const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
      const onResize = () => {
        measure()
        schedule()
      }
      measure()
      update()
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', onResize, { passive: true })
      return () => {
        window.removeEventListener('scroll', schedule)
        window.removeEventListener('resize', onResize)
        if (frame) cancelAnimationFrame(frame)
      }
    })
    return () => media.revert()
  }, { scope: section })

  return (
    <section ref={section} className="energy-section" id="energy" aria-labelledby="energy-title">
      <div className="energy-intro">
        <p className="section-label">Energy / A story in five movements</p>
        <h2 id="energy-title">Where ideas <em>take form.</em></h2>
        <p>From the first spark to a shared force, follow the movement of an idea becoming something more.</p>
      </div>

      <div className="energy-sequence">
        <EnergyPresentation motion={cameraMotion} />
        <div ref={progressRef} className="energy-progress" aria-label={`Chapter 1 of ${chapters.length}: ${chapters[0].title}`}>
          <span ref={progressLabelRef} aria-hidden="true">01 / 05</span>
          <span className="energy-progress-rail" aria-hidden="true">
            <span ref={railFillRef} className="energy-progress-fill" />
          </span>
        </div>
        <div className="energy-chapters">
          {chapters.map((chapter, index) => (
            <article className={`energy-chapter energy-chapter--${chapter.side}`} key={chapter.title} aria-labelledby={`energy-chapter-${index + 1}`}>
              <div className="energy-chapter-copy">
                <p className="energy-chapter-index">{String(index + 1).padStart(2, '0')} <span>/ 05</span></p>
                <h3 id={`energy-chapter-${index + 1}`}>{chapter.title}</h3>
                <p className="energy-chapter-line">{chapter.line}</p>
                <p className="energy-chapter-detail">{chapter.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
