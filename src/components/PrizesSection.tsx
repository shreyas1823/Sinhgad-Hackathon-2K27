import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { prizes } from '../config/event'

gsap.registerPlugin(ScrollTrigger, useGSAP)

export default function PrizesSection() {
  const section = useRef<HTMLElement>(null)
  const published = prizes.published && prizes.awards.length > 0

  useGSAP(() => {
    const scope = section.current
    if (!scope) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const heading = scope.querySelector<HTMLElement>('.prizes-heading')
      const cards = gsap.utils.toArray<HTMLElement>('.prize-reveal', scope)
      const allTargets = [heading, ...cards].filter((el): el is HTMLElement => el !== null)
      if (!allTargets.length) return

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
        animation.from(cards.slice(1), { opacity: 0, y: 16, duration: 0.55, stagger: 0.1, immediateRender: false }, 0.18)
      }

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

  return <section ref={section} className="prizes-section section-wrap" id="prizes" aria-labelledby="prizes-title">
    <div className="prizes-heading">
      <p className="section-label">Prizes & rewards / 05</p>
      <h2 id="prizes-title">Make room for <em>the reveal.</em></h2>
      <p>A {prizes.totalPool} total prize pool, led by a confirmed {prizes.firstPrize} First Prize. Domain-wise distribution will be announced soon.</p>
    </div>
    <div className="prizes-layout">
      <article className="prize-feature prize-reveal">
        <div className="prize-feature-top">
          <span>TOTAL PRIZE POOL</span>
          <span className="prize-status">
            <span className="prize-status-dot" aria-hidden="true" />
            {published ? 'CONFIRMED' : 'DISTRIBUTION PENDING'}
          </span>
        </div>
        <div className="prize-feature-content">
          <span className="prize-feature-orbit" aria-hidden="true" />
          <p className="prize-overline">TOTAL HACKATHON PRIZE POOL</p>
          <h3>{prizes.totalPool}</h3>
          <p>
            {published
              ? 'Explore the confirmed awards.'
              : `Led by a confirmed ${prizes.firstPrize} First Prize. Domain-wise prize distribution is currently being finalized by the organizers.`}
          </p>
        </div>
        <div className="prize-feature-bottom">
          <span>SINHGAD HACKATHON 2K27</span>
          <span>{published ? 'OFFICIAL AWARDS' : 'DOMAIN BREAKDOWN TO BE ANNOUNCED'}</span>
        </div>
      </article>
      <div className="prize-support">
        {published ? prizes.awards.map((award, index) => (
          <article className="prize-support-card prize-reveal" key={`${award.title}-${index}`}>
            <span className="prize-card-index">{String(index + 1).padStart(2, '0')} / CONFIRMED</span>
            <h3>{award.title}</h3>
            <p>{award.detail}</p>
          </article>
        )) : <>
          <article className="prize-support-card prize-reveal">
            <span className="prize-card-index">01 / FIRST PRIZE</span>
            <h3>{prizes.firstPrize}</h3>
            <p>Confirmed First Prize award for the hackathon.</p>
          </article>
          <article className="prize-support-card prize-reveal">
            <span className="prize-card-index">02 / MORE AWARDS</span>
            <h3>To be announced</h3>
            <p>Second Prize and domain-wise prize distribution will be announced once finalized by the organizers.</p>
          </article>
        </>}
      </div>
    </div>
  </section>
}
