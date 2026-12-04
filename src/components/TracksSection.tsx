import { useRef } from 'react'
import type { PointerEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { domains } from '../config/event'
import type { HackathonDomain } from '../config/event'
import TracksSculpture from './TracksSculpture'

gsap.registerPlugin(ScrollTrigger, useGSAP)

function SpotlightCard({ domain }: { domain: HackathonDomain }) {
  const card = useRef<HTMLElement>(null)
  const boundsRef = useRef<DOMRect | null>(null)
  const canTrackRef = useRef(false)

  const onPointerEnter = (event: PointerEvent<HTMLElement>) => {
    const canTrack = event.pointerType === 'mouse'
      && window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches
    canTrackRef.current = canTrack
    boundsRef.current = canTrack ? event.currentTarget.getBoundingClientRect() : null
  }

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse' || !canTrackRef.current) return
    const bounds = boundsRef.current ?? event.currentTarget.getBoundingClientRect()
    boundsRef.current = bounds
    if (!bounds.width || !bounds.height) return
    const x = event.clientX - bounds.left
    const y = event.clientY - bounds.top
    const element = card.current
    if (!element) return
    element.style.setProperty('--spot-x', `${x}px`)
    element.style.setProperty('--spot-y', `${y}px`)
    element.style.setProperty('--tilt-x', `${((y / bounds.height) - .5) * -3}deg`)
    element.style.setProperty('--tilt-y', `${((x / bounds.width) - .5) * 3}deg`)
  }

  const onPointerLeave = () => {
    boundsRef.current = null
    canTrackRef.current = false
    card.current?.style.setProperty('--tilt-x', '0deg')
    card.current?.style.setProperty('--tilt-y', '0deg')
  }

  return <article
    ref={card}
    className="track-card track-card--domain"
    onPointerEnter={onPointerEnter}
    onPointerMove={onPointerMove}
    onPointerLeave={onPointerLeave}
  >
    <div className="track-card-surface">
      <div className="track-card-meta">
        <span>{domain.id}</span>
        <span>DOMAIN</span>
      </div>
      <div className="track-card-content">
        <h3>{domain.name}</h3>
      </div>
    </div>
  </article>
}

export default function TracksSection() {
  const section = useRef<HTMLElement>(null)

  useGSAP(() => {
    const root = section.current
    if (!root) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const heading = root.querySelector<HTMLElement>('.announcement-heading')
      const cards = gsap.utils.toArray<HTMLElement>('.track-card', root)
      const targets = [heading, ...cards].filter((el): el is HTMLElement => el !== null)
      if (!targets.length) return

      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: 'power2.out', duration: .65 },
        onComplete: () => {
          gsap.set(targets, { clearProps: 'opacity,transform' })
        },
      })

      if (heading) {
        tl.from(heading, { opacity: 0, y: 18, immediateRender: false }, 0)
      }
      if (cards.length) {
        tl.from(cards, { opacity: 0, y: 22, stagger: .08, immediateRender: false }, .1)
      }

      ScrollTrigger.create({
        trigger: root,
        start: 'top 78%',
        once: true,
        invalidateOnRefresh: true,
        refreshPriority: -1,
        onEnter: () => tl.play(),
      })

      const refreshId = requestAnimationFrame(() => ScrollTrigger.refresh())
      return () => cancelAnimationFrame(refreshId)
    })

    return () => mm.revert()
  }, { scope: section })

  return <section ref={section} className="announcement-section section-wrap" id="tracks" aria-labelledby="tracks-title">
    <div className="announcement-heading">
      <p className="section-label">Innovation tracks / 03</p>
      <h2 id="tracks-title">The next challenge is <em>taking shape.</em></h2>
      <p className="announcement-subtitle">Participants may choose any problem statement within their selected domain.</p>
    </div>
    <div className="tracks-grid">
      {domains.map((domain) => <SpotlightCard key={domain.id} domain={domain} />)}
      <div className="tracks-sculpture-slot" aria-hidden="true">
        <TracksSculpture />
      </div>
    </div>
  </section>
}
