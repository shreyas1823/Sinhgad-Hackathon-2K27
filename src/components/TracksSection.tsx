import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ComponentType, KeyboardEvent as ReactKeyboardEvent, PointerEvent } from 'react'
import { ArrowUpRight, BrainCircuit, ChevronLeft, ChevronRight, Cpu, Layers, Leaf, ShieldCheck, X } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { domains, event, registration, tracks } from '../config/event'
import type { HackathonDomain } from '../config/event'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const DOMAIN_ICONS: Record<string, ComponentType<{ size?: number; 'aria-hidden'?: boolean }>> = {
  '01': BrainCircuit,
  '02': ShieldCheck,
  '03': Layers,
  '04': Leaf,
  '05': Cpu,
}

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  if (total <= 1) return 0
  let offset = index - activeIndex
  const half = total / 2
  if (offset > half) offset -= total
  if (offset < -half) offset += total
  return offset
}

function DeckDomainCard({
  domain,
  offset,
  total,
  onSelect,
  onExplore,
}: {
  domain: HackathonDomain
  offset: number
  total: number
  onSelect: () => void
  onExplore: (domain: HackathonDomain, trigger: HTMLButtonElement | null) => void
}) {
  const card = useRef<HTMLElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const boundsRef = useRef<DOMRect | null>(null)
  const canTrackRef = useRef(false)
  const [imageFailed, setImageFailed] = useState(false)
  const Icon = DOMAIN_ICONS[domain.id] ?? Layers
  const isActive = offset === 0
  const isNearActive = Math.abs(offset) <= 1

  const onPointerEnter = (e: PointerEvent<HTMLElement>) => {
    if (!isActive) return
    const canTrack = e.pointerType === 'mouse'
      && window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches
    canTrackRef.current = canTrack
    boundsRef.current = canTrack ? e.currentTarget.getBoundingClientRect() : null
  }

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!isActive || e.pointerType !== 'mouse' || !canTrackRef.current) return
    const bounds = boundsRef.current ?? e.currentTarget.getBoundingClientRect()
    boundsRef.current = bounds
    if (!bounds.width || !bounds.height) return
    const x = e.clientX - bounds.left
    const y = e.clientY - bounds.top
    const el = card.current
    if (!el) return
    el.style.setProperty('--spot-x', `${x}px`)
    el.style.setProperty('--spot-y', `${y}px`)
  }

  const onPointerLeave = () => {
    boundsRef.current = null
    canTrackRef.current = false
  }

  return (
    <article
      ref={card}
      className={`track-deck-card${isActive ? ' is-active' : ''}`}
      data-offset={offset}
      data-domain={domain.id}
      aria-hidden={!isNearActive && total > 3 ? true : undefined}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div className="track-deck-media" aria-hidden="true">
        {!imageFailed ? (
          <img
            src={domain.image}
            alt=""
            style={{ objectPosition: domain.imagePosition }}
            loading={isNearActive ? 'eager' : 'lazy'}
            fetchPriority={isActive ? 'high' : 'auto'}
            decoding="async"
            draggable={false}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="track-deck-fallback">
            <Icon size={64} aria-hidden />
          </div>
        )}
        <div className="track-deck-scrim" />
      </div>

      <div className="track-deck-surface">
        <div className="track-deck-top">
          <div className="track-deck-badges">
            <span className="track-card-index">{domain.id} / {String(domains.length).padStart(2, '0')}</span>
            {isActive && (
              <span className="track-card-status">
                <span className="track-card-status-dot" aria-hidden="true" />
                SELECTED
              </span>
            )}
          </div>
          <span className="track-card-icon" aria-hidden="true">
            <Icon size={18} aria-hidden />
          </span>
        </div>

        <div className="track-deck-body">
          <h3>{domain.name}</h3>
          <p>Participants may choose any problem statement within this domain for Round 1 PPT/PPTX submission.</p>

          <div className="track-deck-footer">
            <ul aria-label="Domain participation details">
              <li>{registration.round1.teamSize}</li>
              <li>Round 1 · {registration.round1.fee}</li>
            </ul>
            {isActive && (
              <button
                ref={triggerRef}
                type="button"
                className="track-explore-btn"
                onClick={() => onExplore(domain, triggerRef.current)}
              >
                Explore Scope <ArrowUpRight size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {!isActive && (
        <button
          type="button"
          className="track-deck-select-overlay"
          aria-label={`Select domain ${domain.id}: ${domain.name}`}
          tabIndex={isNearActive ? 0 : -1}
          onClick={onSelect}
        />
      )}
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
  const modalRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const hasRound1Url = Boolean(registration.round1Url.trim())
  const domainProblems = tracks.round1.filter((item) => item.category === domain.name)

  useEffect(() => {
    closeBtnRef.current?.focus({ preventScroll: true })
    const previousBodyOverflow = document.body.style.overflow
    const previousHtmlOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }

      const modal = modalRef.current
      if (!modal) return

      if (e.key === 'Tab') {
        const focusable = Array.from(
          modal.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true')

        if (!focusable.length) {
          e.preventDefault()
          modal.focus({ preventScroll: true })
          return
        }

        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement as HTMLElement | null

        if (e.shiftKey) {
          if (!active || active === first || !modal.contains(active)) {
            e.preventDefault()
            last.focus({ preventScroll: true })
          }
        } else if (!active || active === last || !modal.contains(active)) {
          e.preventDefault()
          first.focus({ preventScroll: true })
        }
        return
      }

      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return

      const active = document.activeElement as HTMLElement | null
      const isTextControl = active instanceof HTMLInputElement
        || active instanceof HTMLTextAreaElement
        || active instanceof HTMLSelectElement
        || Boolean(active?.isContentEditable)
      if (isTextControl) return

      const isButtonLike = active instanceof HTMLButtonElement || active?.getAttribute('role') === 'button'
      if (e.key === ' ' && isButtonLike) return

      const scrollKeys = ['PageDown', 'PageUp', 'Home', 'End', ' ']
      if (!scrollKeys.includes(e.key)) return

      e.preventDefault()
      if (modal.scrollHeight <= modal.clientHeight) return

      const step = Math.max(120, Math.round(modal.clientHeight * 0.85))
      if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
        modal.scrollBy({ top: step, behavior: 'auto' })
      } else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
        modal.scrollBy({ top: -step, behavior: 'auto' })
      } else if (e.key === 'Home') {
        modal.scrollTo({ top: 0, behavior: 'auto' })
      } else if (e.key === 'End') {
        modal.scrollTo({ top: modal.scrollHeight, behavior: 'auto' })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousHtmlOverflow
    }
  }, [onClose])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className="track-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={modalRef}
        className="track-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="track-modal-title"
        tabIndex={-1}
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
    </div>,
    document.body,
  )
}

export default function TracksSection() {
  const section = useRef<HTMLElement>(null)
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null)
  const swipeStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [activeDomain, setActiveDomain] = useState<HackathonDomain | null>(null)

  const totalDomains = domains.length
  const safeIndex = totalDomains > 0 ? activeIndex % totalDomains : 0
  const currentDomain = domains[safeIndex] ?? domains[0]

  const goPrev = () => {
    if (totalDomains <= 1) return
    setActiveIndex((prev) => (prev - 1 + totalDomains) % totalDomains)
  }

  const goNext = () => {
    if (totalDomains <= 1) return
    setActiveIndex((prev) => (prev + 1) % totalDomains)
  }

  const handleDeckKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (totalDomains <= 1) return
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goPrev()
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      goNext()
    }
  }

  const handleStagePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (totalDomains <= 1) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    swipeStartRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId }
  }

  const handleStagePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current
    swipeStartRef.current = null
    if (!start || start.pointerId !== e.pointerId || totalDomains <= 1) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goNext()
      else goPrev()
    }
  }

  const handleStagePointerCancel = () => {
    swipeStartRef.current = null
  }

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
      const count = root.querySelector<HTMLElement>('.tracks-count')
      const deck = root.querySelector<HTMLElement>('.tracks-deck-region')
      const targets = [heading, count, deck].filter((el): el is HTMLElement => el !== null)
      if (!targets.length) return

      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: 'power2.out', duration: .65 },
        onComplete: () => {
          gsap.set(targets, { clearProps: 'opacity,transform' })
        },
      })

      if (heading) tl.from(heading, { opacity: 0, y: 18, immediateRender: false }, 0)
      if (count) tl.from(count, { opacity: 0, y: 12, immediateRender: false }, .06)
      if (deck) tl.from(deck, { opacity: 0, y: 24, immediateRender: false }, .1)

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

        <p className="tracks-count" aria-live="polite">
          <span className="tracks-count-dot" aria-hidden="true" />
          {currentDomain.id} / {String(totalDomains).padStart(2, '0')} · DOMAINS
        </p>

        <div
          className="tracks-deck-region"
          role="region"
          aria-roledescription="carousel"
          aria-label="Hackathon innovation domains"
          onKeyDown={handleDeckKeyDown}
        >
          <p className="sr-only" aria-live="polite">
            Showing domain {currentDomain.id} of {String(totalDomains).padStart(2, '0')}: {currentDomain.name}
          </p>

          <div
            className="tracks-deck-stage"
            onPointerDown={handleStagePointerDown}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerCancel}
          >
            {domains.map((domain, index) => (
              <DeckDomainCard
                key={domain.id}
                domain={domain}
                offset={getCircularOffset(index, safeIndex, totalDomains)}
                total={totalDomains}
                onSelect={() => setActiveIndex(index)}
                onExplore={handleExplore}
              />
            ))}
          </div>

          {totalDomains > 1 && (
            <div className="tracks-deck-controls">
              <button
                type="button"
                className="tracks-deck-arrow"
                aria-label="Previous domain"
                onClick={goPrev}
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>

              <div className="tracks-deck-dots" role="group" aria-label="Choose a hackathon domain">
                {domains.map((domain, index) => (
                  <button
                    key={domain.id}
                    type="button"
                    className={`tracks-deck-dot${index === safeIndex ? ' is-active' : ''}`}
                    aria-label={`Domain ${domain.id}: ${domain.name}`}
                    aria-pressed={index === safeIndex}
                    onClick={() => setActiveIndex(index)}
                  />
                ))}
              </div>

              <button
                type="button"
                className="tracks-deck-arrow"
                aria-label="Next domain"
                onClick={goNext}
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {activeDomain && <DomainScopeModal domain={activeDomain} onClose={handleClose} />}
    </section>
  )
}
