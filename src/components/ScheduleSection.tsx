import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { schedule } from '../config/event'

gsap.registerPlugin(ScrollTrigger, useGSAP)

export default function ScheduleSection() {
  const section = useRef<HTMLElement>(null)

  useGSAP(() => {
    const root = section.current
    if (!root) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const introItems = gsap.utils.toArray<HTMLElement>('.schedule-intro > *', root)
      const timeline = root.querySelector<HTMLElement>('.schedule-timeline')
      const progressLine = root.querySelector<HTMLElement>('.schedule-line-progress')
      const roundOne = root.querySelector<HTMLElement>('.schedule-round-one')
      const results = root.querySelector<HTMLElement>('.schedule-results')
      const roundTwoItems = schedule.round2Published
        ? gsap.utils.toArray<HTMLElement>('.schedule-round-two > *', root)
        : []

      if (introItems.length) {
        gsap.from(introItems, {
          y: 20,
          opacity: 0,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power2.out',
          immediateRender: false,
          onComplete: () => {
            gsap.set(introItems, { clearProps: 'opacity,transform' })
          },
          scrollTrigger: {
            trigger: root,
            start: 'top 80%',
            once: true,
            invalidateOnRefresh: true,
            refreshPriority: -1,
          },
        })
      }

      if (roundOne) {
        gsap.from(roundOne, {
          y: 22,
          opacity: 0,
          duration: 0.7,
          ease: 'power2.out',
          immediateRender: false,
          onComplete: () => {
            gsap.set(roundOne, { clearProps: 'opacity,transform' })
          },
          scrollTrigger: {
            trigger: roundOne,
            start: 'top 86%',
            once: true,
            invalidateOnRefresh: true,
            refreshPriority: -1,
          },
        })
      }

      if (results) {
        gsap.from(results, {
          y: 22,
          opacity: 0,
          duration: 0.7,
          ease: 'power2.out',
          immediateRender: false,
          onComplete: () => {
            gsap.set(results, { clearProps: 'opacity,transform' })
          },
          scrollTrigger: {
            trigger: results,
            start: 'top 88%',
            once: true,
            invalidateOnRefresh: true,
            refreshPriority: -1,
          },
        })
      }

      if (timeline && progressLine) {
        gsap.fromTo(
          progressLine,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: timeline,
              start: 'top 75%',
              end: 'bottom 65%',
              scrub: 0.5,
              invalidateOnRefresh: true,
              refreshPriority: -1,
            },
          },
        )
      }

      if (roundTwoItems.length) {
        gsap.from(roundTwoItems, {
          y: 20,
          opacity: 0,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power2.out',
          immediateRender: false,
          onComplete: () => {
            gsap.set(roundTwoItems, { clearProps: 'opacity,transform' })
          },
          scrollTrigger: {
            trigger: '.schedule-round-two',
            start: 'top 86%',
            once: true,
            invalidateOnRefresh: true,
            refreshPriority: -1,
          },
        })
      }

      const refreshId = requestAnimationFrame(() => ScrollTrigger.refresh())
      return () => cancelAnimationFrame(refreshId)
    })

    return () => mm.revert()
  }, { scope: section })

  return <section ref={section} className="schedule-section section-wrap" id="schedule" aria-labelledby="schedule-title">
    <div className="section-intro schedule-intro">
      <p className="section-label">Event schedule / 04</p>
      <h2 id="schedule-title">A timeline for <em>what’s next.</em></h2>
      <p>Follow the journey from the online round to the 24-hour on-site hackathon. Round 1 and Round 2 dates are confirmed; results remain approximate and the detailed on-site programme will be shared later.</p>
    </div>
    <div className="schedule-timeline">
      <span className="schedule-line" aria-hidden="true"><span className="schedule-line-progress" /></span>
      <ol className="schedule-stage-list" aria-label="Hackathon stages">
      <li className="schedule-stage schedule-round-one">
        <span className="schedule-marker" aria-hidden="true">01</span>
        <article className="schedule-card">
          <div className="schedule-card-top">
            <span>01 / ONLINE ROUND</span>
            <span className="schedule-status schedule-status-published">
              <span className="schedule-status-dot" aria-hidden="true" />
              CONFIRMED
            </span>
          </div>
          <h3>{schedule.round1.title}</h3>
          <p className="schedule-date">{schedule.round1.date} <span>·</span> {schedule.round1.location}</p>
          <ol className="schedule-steps">{schedule.round1.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        </article>
      </li>
      <li className="schedule-stage schedule-results">
        <span className="schedule-marker" aria-hidden="true">02</span>
        <div className="schedule-milestone">
          <span className="schedule-eyebrow">UPCOMING MILESTONE · APPROXIMATE WINDOW</span>
          <h3>{schedule.results.title}</h3>
          <p>{schedule.results.window}. The exact date has not been announced.</p>
        </div>
      </li>
      {schedule.round2Published && <li className="schedule-stage schedule-round-two">
        <span className="schedule-marker" aria-hidden="true">03</span>
        <article className="schedule-card schedule-card-secondary">
          <div className="schedule-card-top">
            <span>03 / ON-SITE HACKATHON</span>
            <span className="schedule-status schedule-status-published">
              <span className="schedule-status-dot" aria-hidden="true" />
              CONFIRMED
            </span>
          </div>
          <h3>{schedule.round2.title}</h3>
          <p className="schedule-date">{schedule.round2.date} <span>·</span> {schedule.round2.location}</p>
          <p className="schedule-description">{schedule.round2.description}</p>
        </article>
      </li>}
      </ol>
    </div>
  </section>
}
