import { useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { Award, Sparkles, Trophy } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { prizes } from '../config/event'

gsap.registerPlugin(ScrollTrigger, useGSAP)

type DistributionTier = 'first' | 'second'

const INR_FORMATTER = new Intl.NumberFormat('en-IN')

function formatInr(amount: number): string {
  return `₹${INR_FORMATTER.format(Math.round(amount))}`
}

function PrizeSpotlightCard({
  className,
  children,
}: {
  className: string
  children: ReactNode
}) {
  const card = useRef<HTMLElement>(null)
  const boundsRef = useRef<DOMRect | null>(null)
  const canTrackRef = useRef(false)

  const onPointerEnter = (e: PointerEvent<HTMLElement>) => {
    const canTrack = e.pointerType === 'mouse'
      && window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches
    canTrackRef.current = canTrack
    boundsRef.current = canTrack ? e.currentTarget.getBoundingClientRect() : null
  }

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || !canTrackRef.current) return
    const bounds = boundsRef.current ?? e.currentTarget.getBoundingClientRect()
    boundsRef.current = bounds
    if (!bounds.width || !bounds.height) return
    const x = e.clientX - bounds.left
    const y = e.clientY - bounds.top
    const el = card.current
    if (!el) return
    el.style.setProperty('--spot-x', `${x}px`)
    el.style.setProperty('--spot-y', `${y}px`)
    el.style.setProperty('--tilt-x', `${((y / bounds.height) - .5) * -2.2}deg`)
    el.style.setProperty('--tilt-y', `${((x / bounds.width) - .5) * 2.2}deg`)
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
      className={className}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {children}
    </article>
  )
}

export default function PrizesSection() {
  const section = useRef<HTMLElement>(null)
  const totalCounterRef = useRef<HTMLSpanElement>(null)
  const firstCounterRef = useRef<HTMLSpanElement>(null)
  const secondCounterRef = useRef<HTMLSpanElement>(null)
  const [hoveredTier, setHoveredTier] = useState<DistributionTier | null>(null)
  const [pinnedTier, setPinnedTier] = useState<DistributionTier | null>(null)
  const activeTier = hoveredTier ?? pinnedTier

  useGSAP(() => {
    const scope = section.current
    if (!scope) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const heading = scope.querySelector<HTMLElement>('.prizes-heading')
      const cards = gsap.utils.toArray<HTMLElement>('.prize-reveal', scope)
      const allTargets = [heading, ...cards].filter((el): el is HTMLElement => el !== null)
      if (!allTargets.length) return

      const counts = { total: 0, first: 0, second: 0 }
      const animation = gsap.timeline({
        paused: true,
        defaults: { ease: 'power2.out' },
        onComplete: () => {
          gsap.set(allTargets, { clearProps: 'opacity,transform' })
        },
      })

      if (heading) {
        animation.from(heading, { opacity: 0, y: 18, duration: 0.6, immediateRender: false }, 0)
      }
      if (cards[0]) {
        animation.from(cards[0], { opacity: 0, y: 22, duration: 0.65, immediateRender: false }, 0.08)
      }
      if (cards.length > 1) {
        animation.from(cards.slice(1), { opacity: 0, y: 16, duration: 0.55, stagger: 0.1, immediateRender: false }, 0.16)
      }

      animation.to(counts, {
        total: prizes.totalPoolAmount,
        first: prizes.firstPrizeAmount,
        second: prizes.secondPrizeAmount,
        duration: 1.15,
        ease: 'power3.out',
        onUpdate: () => {
          if (totalCounterRef.current) totalCounterRef.current.textContent = formatInr(counts.total)
          if (firstCounterRef.current) firstCounterRef.current.textContent = formatInr(counts.first)
          if (secondCounterRef.current) secondCounterRef.current.textContent = formatInr(counts.second)
        },
        onComplete: () => {
          if (totalCounterRef.current) totalCounterRef.current.textContent = prizes.totalPool
          if (firstCounterRef.current) firstCounterRef.current.textContent = prizes.firstPrize
          if (secondCounterRef.current) secondCounterRef.current.textContent = prizes.secondPrize
        },
      }, 0.12)

      ScrollTrigger.create({
        trigger: scope,
        start: 'top 78%',
        once: true,
        invalidateOnRefresh: true,
        refreshPriority: -1,
        onEnter: () => animation.play(),
      })

      const refreshId = requestAnimationFrame(() => ScrollTrigger.refresh())
      return () => cancelAnimationFrame(refreshId)
    })

    return () => mm.revert()
  }, { scope: section })

  const toggleTier = (tier: DistributionTier) => {
    setPinnedTier((prev) => (prev === tier ? null : tier))
  }

  return (
    <section ref={section} className="prizes-section section-wrap" id="prizes" aria-labelledby="prizes-title">
      <div className="prizes-grid-bg" aria-hidden="true" />
      <div className="prizes-shell">
        <div className="prizes-heading">
          <p className="section-label">Prize pool / 05</p>
          <h2 id="prizes-title">{prizes.headlinePool} <em>in prizes.</em></h2>
          <p>Compete for a combined {prizes.combinedTotalPool} prize allocation — {prizes.totalPool} in main finale prizes plus {prizes.domainTotalPool} in domain-wise rewards.</p>
        </div>

        <div className="prizes-bento">
          <PrizeSpotlightCard className="prize-feature prize-reveal">
            <div className="prize-feature-surface">
              <div className="prize-feature-top">
                <span>MAIN PRIZE POOL</span>
                <span className="prize-status">
                  <span className="prize-status-dot" aria-hidden="true" />
                  CONFIRMED
                </span>
              </div>

              <div className="prize-feature-content">
                <span className="prize-feature-orbit" aria-hidden="true" />
                <p className="prize-overline">CONFIRMED MAIN PRIZE ALLOCATION</p>
                <h3>
                  <span ref={totalCounterRef}>{prizes.totalPool}</span>
                </h3>
                <p>Distributed across First Prize and Second Prize in the national finale.</p>
              </div>

              <div className="prize-distribution" aria-label="Main prize pool distribution">
                <div className="prize-distribution-head">
                  <span>MAIN POOL DISTRIBUTION</span>
                  <span>100% ALLOCATED</span>
                </div>

                <div className="prize-distribution-bar" role="group" aria-label="Interactive main prize breakdown">
                  <button
                    type="button"
                    className={`prize-bar-segment prize-bar-segment--first${activeTier === 'first' ? ' is-active' : activeTier === 'second' ? ' is-dimmed' : ''}`}
                    style={{ width: `${prizes.firstPrizeShare}%` }}
                    aria-pressed={activeTier === 'first'}
                    aria-label={`First Prize: ${prizes.firstPrize} (${prizes.firstPrizeShare}% of main prize pool)`}
                    onMouseEnter={() => setHoveredTier('first')}
                    onMouseLeave={() => setHoveredTier(null)}
                    onFocus={() => setHoveredTier('first')}
                    onBlur={() => setHoveredTier(null)}
                    onClick={() => toggleTier('first')}
                  >
                    <span>{prizes.firstPrizeShare}%</span>
                  </button>
                  <button
                    type="button"
                    className={`prize-bar-segment prize-bar-segment--second${activeTier === 'second' ? ' is-active' : activeTier === 'first' ? ' is-dimmed' : ''}`}
                    style={{ width: `${prizes.secondPrizeShare}%` }}
                    aria-pressed={activeTier === 'second'}
                    aria-label={`Second Prize: ${prizes.secondPrize} (${prizes.secondPrizeShare}% of main prize pool)`}
                    onMouseEnter={() => setHoveredTier('second')}
                    onMouseLeave={() => setHoveredTier(null)}
                    onFocus={() => setHoveredTier('second')}
                    onBlur={() => setHoveredTier(null)}
                    onClick={() => toggleTier('second')}
                  >
                    <span>{prizes.secondPrizeShare}%</span>
                  </button>
                </div>

                <div className="prize-split-grid">
                  <button
                    type="button"
                    className={`prize-split-card prize-split-card--first${activeTier === 'first' ? ' is-active' : activeTier === 'second' ? ' is-dimmed' : ''}`}
                    aria-pressed={activeTier === 'first'}
                    onMouseEnter={() => setHoveredTier('first')}
                    onMouseLeave={() => setHoveredTier(null)}
                    onFocus={() => setHoveredTier('first')}
                    onBlur={() => setHoveredTier(null)}
                    onClick={() => toggleTier('first')}
                  >
                    <div className="prize-split-top">
                      <span className="prize-split-index">01 / FIRST PRIZE</span>
                      <span className="prize-split-share">{prizes.firstPrizeShare}%</span>
                    </div>
                    <strong className="prize-split-amount">
                      <span ref={firstCounterRef}>{prizes.firstPrize}</span>
                    </strong>
                    <span className="prize-split-caption">
                      <Trophy size={14} aria-hidden="true" />
                      Top winning team in Round 2
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`prize-split-card prize-split-card--second${activeTier === 'second' ? ' is-active' : activeTier === 'first' ? ' is-dimmed' : ''}`}
                    aria-pressed={activeTier === 'second'}
                    onMouseEnter={() => setHoveredTier('second')}
                    onMouseLeave={() => setHoveredTier(null)}
                    onFocus={() => setHoveredTier('second')}
                    onBlur={() => setHoveredTier(null)}
                    onClick={() => toggleTier('second')}
                  >
                    <div className="prize-split-top">
                      <span className="prize-split-index">02 / SECOND PRIZE</span>
                      <span className="prize-split-share">{prizes.secondPrizeShare}%</span>
                    </div>
                    <strong className="prize-split-amount">
                      <span ref={secondCounterRef}>{prizes.secondPrize}</span>
                    </strong>
                    <span className="prize-split-caption">
                      <Award size={14} aria-hidden="true" />
                      Runner-up team in Round 2
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </PrizeSpotlightCard>

          <PrizeSpotlightCard className="prize-bento-card prize-bento-card--domain prize-reveal">
            <div className="prize-bento-surface">
              <div className="prize-bento-top">
                <span className="prize-card-index">SEPARATE TRACK REWARDS</span>
                <span className="prize-bento-icon" aria-hidden="true">
                  <Sparkles size={17} aria-hidden="true" />
                </span>
              </div>
              <div className="prize-bento-body">
                <div className="prize-domain-copy">
                  <h3>Additional Domain-wise Prizes</h3>
                  <p>{prizes.domainPrizesNote}</p>
                </div>
                <dl className="prize-domain-meta" aria-label="Domain-wise prize details">
                  <div className="prize-domain-meta-row">
                    <dt>Per Domain</dt>
                    <dd>{prizes.domainPrizePerTrack} per domain</dd>
                  </div>
                  <div className="prize-domain-meta-row">
                    <dt>Tracks</dt>
                    <dd>{String(prizes.domainPrizeCount).padStart(2, '0')} Innovation Domains</dd>
                  </div>
                  <div className="prize-domain-meta-row">
                    <dt>Additional Pool</dt>
                    <dd>{prizes.domainTotalPool} (Outside {prizes.totalPool} Main Pool)</dd>
                  </div>
                  <div className="prize-domain-meta-row">
                    <dt>Combined Total</dt>
                    <dd className="prize-domain-status">
                      <span className="prize-domain-status-dot" aria-hidden="true" />
                      {prizes.combinedTotalPool} ({prizes.totalPool} + {prizes.domainTotalPool})
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </PrizeSpotlightCard>
        </div>
      </div>
    </section>
  )
}
