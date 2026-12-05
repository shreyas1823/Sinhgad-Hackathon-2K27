import { useEffect, useRef, useState } from 'react'
import type { ComponentType, PointerEvent } from 'react'
import { ArrowUpRight, BrainCircuit, Cpu, Layers, Leaf, ShieldCheck, X } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { domains, event, registration, tracks } from '../config/event'
import type { HackathonDomain } from '../config/event'
import TracksSculpture from './TracksSculpture'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const DOMAIN_ICONS: Record<string, ComponentType<{ size?: number; 'aria-hidden'?: boolean }>> = {
  '01': BrainCircuit,
  '02': ShieldCheck,
  '03': Layers,
  '04': Leaf,
  '05': Cpu,
}

const DOMAIN_FILTER_LABELS: Record<string, string> = {
  '01': '01 · AI & Intelligent Tech',
  '02': '02 · Digital & Security',
  '03': '03 · Smart Applications',
  '04': '04 · Sustainability',
  '05': '05 · IoT & Hardware',
}

function SpotlightCard({
  domain,
  featured,
  onExplore,
}: {
  domain: HackathonDomain
  featured: boolean
  onExplore: (domain: HackathonDomain, trigger: HTMLButtonElement | null) => void
}) {
  const card = useRef<HTMLElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const boundsRef = useRef<DOMRect | null>(null)
  const canTrackRef = useRef(false)
  const Icon = DOMAIN_ICONS[domain.id] ?? Layers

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

  return (
    <article
      ref={card}
      className={`track-card track-card--domain${featured ? ' track-card--featured' : ''}`}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div className="track-card-surface">
        <div className="track-card-meta">
          <span className="track-card-index">{domain.id} / DOMAIN</span>
          <span className="track-card-icon" aria-hidden="true">
            <Icon size={18} aria-hidden />
          </span>
        </div>
        <div className="track-card-content">
          <h3>{domain.name}</h3>
          <p>Participants may choose any problem statement within this domain for Round 1 PPT/PPTX submission.</p>
        </div>
        {featured && (
          <div className="tracks-sculpture-slot" aria-hidden="true">
            <TracksSculpture />
          </div>
        )}
        <div className="track-card-footer">
          <ul aria-label="Domain participation details">
            <li>{registration.round1.teamSize}</li>
            <li>Round 1 · {registration.round1.fee}</li>
          </ul>
          <button
            ref={triggerRef}
            type="button"
            className="track-explore-btn"
            onClick={() => onExplore(domain, triggerRef.current)}
          >
            Explore Scope <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  )
}

function DomainScopeModal({
  domain,
  onClose,
}: {
  domain: HackathonDomain
  onClose: () => void
}) {
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const hasRound1Url = Boolean(registration.round1Url.trim())
  const domainProblems = tracks.round1.filter((item) => item.category === domain.name)

  useEffect(() => {
    closeBtnRef.current?.focus({ preventScroll: true })
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  return (
    <div
      className="track-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="track-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="track-modal-title"
      >
        <div className="track-modal-header">
          <span className="track-card-index">{domain.id} / HACKATHON DOMAIN</span>
          <button
            ref={closeBtnRef}
            type="button"
            className="track-modal-icon-close"
            aria-label="Close domain scope dialog"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <h3 id="track-modal-title">{domain.name}</h3>
        <p className="track-modal-lead">
          Participants may choose any problem statement within their selected domain during Round 1 registration.
        </p>
        <div className="track-modal-grid">
          <div className="track-modal-block">
            <span className="track-modal-eyebrow">01 / ROUND 1 · ONLINE</span>
            <strong>{registration.round1.dates}</strong>
            <p>{registration.round1.fee} · Team size: {registration.round1.teamSize}</p>
            <p>{registration.round1.summary}</p>
          </div>
          <div className="track-modal-block">
            <span className="track-modal-eyebrow">02 / ROUND 2 · ON CAMPUS</span>
            <strong>{registration.round2.dates}</strong>
            <p>{registration.round2.format} · {event.venue} · {registration.round2.fee}</p>
            <p>{registration.round2.summary}</p>
          </div>
        </div>
        <div className="track-modal-note">
          {domainProblems.length > 0 ? (
            <ul className="track-modal-problems">
              {domainProblems.map((problem) => (
                <li key={problem.id}>
                  <strong>{problem.title}</strong>
                  <span>{problem.description}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Problem statements for {domain.name} are selected directly through the official Round 1 registration and PPT/PPTX submission form.
            </p>
          )}
        </div>
        <div className="track-modal-actions">
          {hasRound1Url && (
            <a
              className="button-primary"
              href={registration.round1Url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Register for Round 1 <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          )}
          <button type="button" className="track-modal-close-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default function TracksSection() {
  const section = useRef<HTMLElement>(null)
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null)
  const [selectedFilter, setSelectedFilter] = useState<string>('all')
  const [activeDomain, setActiveDomain] = useState<HackathonDomain | null>(null)

  const visibleDomains = selectedFilter === 'all'
    ? domains
    : domains.filter((domain) => domain.id === selectedFilter)

  const handleExplore = (domain: HackathonDomain, trigger: HTMLButtonElement | null) => {
    lastTriggerRef.current = trigger
    setActiveDomain(domain)
  }

  const handleClose = () => {
    setActiveDomain(null)
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus({ preventScroll: true })
    })
  }

  useGSAP(() => {
    const root = section.current
    if (!root) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const heading = root.querySelector<HTMLElement>('.announcement-heading')
      const toolbar = root.querySelector<HTMLElement>('.tracks-toolbar')
      const cards = gsap.utils.toArray<HTMLElement>('.track-card', root)
      const targets = [heading, toolbar, ...cards].filter((el): el is HTMLElement => el !== null)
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
      if (toolbar) {
        tl.from(toolbar, { opacity: 0, y: 14, immediateRender: false }, .06)
      }
      if (cards.length) {
        tl.from(cards, { opacity: 0, y: 22, stagger: .08, immediateRender: false }, .12)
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

  return (
    <section ref={section} className="announcement-section section-wrap" id="tracks" aria-labelledby="tracks-title">
      <div className="tracks-grid-bg" aria-hidden="true" />
      <div className="tracks-shell">
        <div className="announcement-heading">
          <p className="section-label">Innovation tracks / 03</p>
          <h2 id="tracks-title">The next challenge is <em>taking shape.</em></h2>
          <p className="announcement-subtitle">Participants may choose any problem statement within their selected domain.</p>
        </div>

        <div className="tracks-toolbar">
          <p className="tracks-count" aria-live="polite">
            <span className="tracks-count-dot" aria-hidden="true" />
            {String(visibleDomains.length).padStart(2, '0')} / {String(domains.length).padStart(2, '0')} {visibleDomains.length === 1 ? 'DOMAIN' : 'DOMAINS'}
          </p>
          <div className="tracks-filters" role="group" aria-label="Filter hackathon domains">
            <button
              type="button"
              className={`tracks-filter-pill${selectedFilter === 'all' ? ' is-active' : ''}`}
              aria-pressed={selectedFilter === 'all'}
              onClick={() => setSelectedFilter('all')}
            >
              All Domains
            </button>
            {domains.map((domain) => (
              <button
                key={domain.id}
                type="button"
                className={`tracks-filter-pill${selectedFilter === domain.id ? ' is-active' : ''}`}
                aria-pressed={selectedFilter === domain.id}
                aria-label={`Filter to ${domain.name}`}
                onClick={() => setSelectedFilter(domain.id)}
              >
                {DOMAIN_FILTER_LABELS[domain.id] ?? domain.name}
              </button>
            ))}
          </div>
        </div>

        <div className={`tracks-grid${visibleDomains.length === 1 ? ' tracks-grid--single' : ''}`}>
          {visibleDomains.map((domain, index) => (
            <SpotlightCard
              key={domain.id}
              domain={domain}
              featured={visibleDomains.length === 1 || (visibleDomains.length === 5 && index === 4)}
              onExplore={handleExplore}
            />
          ))}
        </div>
      </div>

      {activeDomain && <DomainScopeModal domain={activeDomain} onClose={handleClose} />}
    </section>
  )
}
