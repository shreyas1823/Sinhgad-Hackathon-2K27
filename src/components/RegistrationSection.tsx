import { useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { registration } from '../config/event'

gsap.registerPlugin(ScrollTrigger, useGSAP)

export default function RegistrationSection() {
  const section = useRef<HTMLElement>(null)
  const hasRound1Link = Boolean(registration.round1Url.trim())

  useGSAP(() => {
    const scope = section.current
    if (!scope) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const elements = gsap.utils.toArray<HTMLElement>('.closing-reveal', scope)
      if (!elements.length) return

      const reveal = gsap.from(elements, {
        opacity: 0,
        y: 22,
        duration: .7,
        stagger: .09,
        ease: 'power2.out',
        paused: true,
        immediateRender: false,
        onComplete: () => {
          gsap.set(elements, { clearProps: 'opacity,transform' })
        },
      })

      ScrollTrigger.create({
        trigger: scope,
        start: 'top 78%',
        once: true,
        invalidateOnRefresh: true,
        refreshPriority: -1,
        onEnter: () => reveal.play(),
      })

      const refreshId = requestAnimationFrame(() => ScrollTrigger.refresh())
      return () => cancelAnimationFrame(refreshId)
    })

    return () => mm.revert()
  }, { scope: section })

  return <section ref={section} className="closing" id="register" aria-labelledby="closing-title">
    <div className="closing-atmosphere" aria-hidden="true"><span className="closing-orbit closing-orbit-one" /><span className="closing-orbit closing-orbit-two" /><span className="closing-core" /></div>
    <div className="closing-content">
      <p className="section-label closing-label closing-reveal"><span className="closing-label-line" aria-hidden="true" /> The next step / Register</p>
      <h2 id="closing-title" className="closing-reveal">Your Next Big Idea <em>Starts Here.</em></h2>
      <p className="closing-copy closing-reveal">Two-round national hackathon for teams of {registration.round1.teamSize}. Round 1 registration and PPT/PPTX submission open in one form.</p>
      <div className="closing-action closing-reveal">
        {hasRound1Link ? (
          <a className="button-primary magnetic-button" href={registration.round1Url} target="_blank" rel="noopener noreferrer">
            Register for Round 1 <ArrowUpRight size={20} aria-hidden="true" />
          </a>
        ) : (
          <button type="button" className="button-primary closing-cta-disabled" disabled aria-disabled="true">
            Round 1 Registration — Coming Soon
          </button>
        )}
        <span>{hasRound1Link ? 'Opens the official Round 1 registration and PPT/PPTX submission form' : 'Official Round 1 registration link is being finalized'}</span>
      </div>
      <div className="closing-rounds closing-reveal">
        <article className="closing-round-card">
          <div className="closing-round-top"><span>01 / ROUND 1 · ONLINE</span><span>{registration.round1.fee}</span></div>
          <h3>{registration.round1.dates}</h3>
          <p className="closing-round-meta">Team size: {registration.round1.teamSize}</p>
          <p>{registration.round1.summary}</p>
        </article>
        <article className="closing-round-card">
          <div className="closing-round-top"><span>02 / ROUND 2 · ON CAMPUS</span><span>{registration.round2.fee}</span></div>
          <h3>{registration.round2.dates}</h3>
          <p className="closing-round-meta">{registration.round2.format} · Qualified teams only</p>
          <p>{registration.round2.summary}</p>
        </article>
      </div>
      <p className="closing-note closing-reveal">Results: {registration.results.window}. {registration.results.detail}</p>
    </div>
  </section>
}
