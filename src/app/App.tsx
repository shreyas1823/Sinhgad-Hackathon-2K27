import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { ArrowDownRight, ArrowUpRight, ArrowUp, Mail, Menu, X, Volume2, VolumeX } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import HeroGlobe from '../components/HeroGlobe'
import MagneticCursor from '../components/MagneticCursor'
import HeroDotGrid from '../components/HeroDotGrid'
import TracksSection from '../components/TracksSection'
import EnergySection from '../components/energy/EnergySection'
import ScheduleSection from '../components/ScheduleSection'
import PrizesSection from '../components/PrizesSection'
import SponsorsSection from '../components/SponsorsSection'
import FaqSection from '../components/FaqSection'
import RegistrationSection from '../components/RegistrationSection'
import { event, navigation, registration } from '../config/event'
import { useNavigationSound } from '../components/useNavigationSound'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// Vite removes this import and panel from production builds.
const SoundPreview = import.meta.env.DEV ? lazy(() => import('../components/SoundPreview')) : null

const story = [
  { number: '01', word: 'Domains.', detail: 'Choose any problem statement across five hackathon domains and pitch your solution.' },
  { number: '02', word: 'Qualify.', detail: 'Teams of 4–6 compete in the free online Round 1 with one unified PPT/PPTX submission.' },
  { number: '03', word: 'Build.', detail: 'Shortlisted teams advance to a 24-hour physical campus hackathon in Pandharpur.' },
]

function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true, syncTouch: false, anchors: true })
    const update = () => ScrollTrigger.update()
    const tick = (time: number) => lenis.raf(time * 1000)
    lenis.on('scroll', update)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      lenis.off('scroll', update)
      lenis.destroy()
    }
  }, [])
  return null
}

function App() {
  const root = useRef<HTMLDivElement>(null)
  const nav = useRef<HTMLElement>(null)
  const navHover = useRef<HTMLElement | null>(null)
  const previousSection = useRef('home')
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('home')
  const { enabled: soundEnabled, toggle: toggleSound, play: playSound, playEffect, preset, setPreset, preview } = useNavigationSound()
  useEffect(() => {
    const hash = window.location.hash
    const initialTargets = ['#home', '#about', '#tracks', '#schedule', '#prizes', '#sponsors', '#faq', '#register']
    if (!initialTargets.includes(hash)) return
    const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (navigationEntry?.type === 'back_forward') return

    const frame = requestAnimationFrame(() => {
      if (window.location.hash !== hash || window.scrollY > 0) return
      const target = document.getElementById(hash.slice(1))
      if (target && target.getBoundingClientRect().top >= window.innerHeight) {
        target.scrollIntoView({ behavior: 'instant' })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  useGSAP(() => {
    const screen = document.getElementById('boot-screen')
    if (!screen) return
    const content = root.current?.querySelector<HTMLElement>('.hero-content')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let entrance: gsap.core.Tween | undefined
    let fallback: number | undefined

    const removeLoader = () => {
      screen.removeEventListener('transitionend', onTransitionEnd)
      window.clearTimeout(fallback)
      screen.remove()
    }
    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target === screen && event.propertyName === 'opacity') removeLoader()
    }
    const stopListening = () => {
      content?.removeEventListener('focusin', finish)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('hashchange', finish)
      window.removeEventListener('pageshow', onPageShow)
      motion.removeEventListener('change', onMotionChange)
    }
    const revealContent = () => {
      content?.style.removeProperty('opacity')
      content?.style.removeProperty('transform')
      content?.classList.remove('is-entering')
      stopListening()
    }
    const finish = () => {
      entrance?.kill()
      revealContent()
      removeLoader()
    }
    const onScroll = () => { if (window.scrollY > 0) finish() }
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) finish() }
    const onMotionChange = () => { if (motion.matches) finish() }
    const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const belowHero = Boolean(window.location.hash && !['#home', '#main', '#hero-title'].includes(window.location.hash))

    try {
      if (!content || motion.matches || window.scrollY > 0 || belowHero || navigationEntry?.type === 'back_forward' || content.contains(document.activeElement)) {
        finish()
      } else {
        // useGSAP establishes this state in the layout phase, before the hero paints.
        content.classList.add('is-entering')
        entrance = gsap.fromTo(content, { opacity: 0, y: 12 }, {
          opacity: 1, y: 0, force3D: false, duration: 0.5, ease: 'power1.out', onComplete: revealContent,
        })
        content.addEventListener('focusin', finish)
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('hashchange', finish)
        window.addEventListener('pageshow', onPageShow)
        motion.addEventListener('change', onMotionChange)
        screen.addEventListener('transitionend', onTransitionEnd)
        screen.classList.add('is-ready')
        // Cleanup only: interrupted CSS transitions must not leave an overlay behind.
        fallback = window.setTimeout(removeLoader, 500)
      }
    } catch {
      // Content is visible by default if entrance setup is unavailable.
      finish()
    }
    return () => {
      stopListening()
      screen.removeEventListener('transitionend', onTransitionEnd)
      window.clearTimeout(fallback)
      content?.classList.remove('is-entering')
      // useGSAP reverts its tweens; retain the overlay for Strict Mode's setup replay.
    }
  }, { scope: root })
  useEffect(() => {
    const trackedIds = [...navigation.map(({ href }) => href.slice(1)), 'register']
    let rafId = 0

    const updateScrollState = () => {
      rafId = 0
      setScrolled(window.scrollY > 24)

      const nearBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 48
      if (nearBottom) {
        setActive((prev) => (prev === 'register' ? prev : 'register'))
        return
      }

      const anchor = window.innerHeight * 0.35
      let current = trackedIds[0] ?? 'home'
      for (const id of trackedIds) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= anchor) {
          current = id
        }
      }
      setActive((prev) => (prev === current ? prev : current))
    }

    const scheduleUpdate = () => {
      if (!rafId) rafId = requestAnimationFrame(updateScrollState)
    }

    updateScrollState()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate, { passive: true })
    return () => {
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [])
  useEffect(() => {
    if (previousSection.current === active) return
    previousSection.current = active
    playEffect('section')
  }, [active, playEffect])
  const round1Url = registration.round1Url.trim()
  const hasRound1Url = Boolean(round1Url)
  const registerHref = hasRound1Url ? round1Url : '#register'
  const externalRegisterProps = hasRound1Url ? { target: '_blank' as const, rel: 'noopener noreferrer' } : {}

  const onSiteClick = (clickEvent: MouseEvent<HTMLDivElement>) => {
    const target = clickEvent.target
    if (!(target instanceof Element) || target.closest('.sound-preview, .sound-toggle')) return
    const link = target.closest<HTMLAnchorElement>('a')
    if (link?.getAttribute('href') === '#register' || (hasRound1Url && link?.href === round1Url)) { playEffect('register'); return }
    if (target.closest('.site-nav > a[href^="#"]') || target.closest('button, summary, .button-text')) playEffect('button')
  }
  useEffect(() => {
    if (!menuOpen) return
    const trigger = document.querySelector<HTMLButtonElement>('.menu-toggle')
    nav.current?.querySelector<HTMLAnchorElement>('a[href]')?.focus({ preventScroll: true })
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        trigger?.focus({ preventScroll: true })
      } else if (event.key === 'Tab' && event.shiftKey && document.activeElement === nav.current?.querySelector('a[href]')) {
        event.preventDefault()
        setMenuOpen(false)
        trigger?.focus({ preventScroll: true })
      }
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !nav.current?.contains(event.target) && !trigger?.contains(event.target)) {
        if (nav.current?.contains(document.activeElement) && !(event.target instanceof Element && event.target.closest('a, button, input, select, textarea, [tabindex]'))) {
          requestAnimationFrame(() => trigger?.focus({ preventScroll: true }))
        }
        setMenuOpen(false)
      }
    }
    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof Node && !nav.current?.contains(event.target) && !trigger?.contains(event.target)) setMenuOpen(false)
    }
    const onResize = () => { if (window.innerWidth > 1100) setMenuOpen(false) }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('focusin', onFocusIn)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('focusin', onFocusIn)
      document.body.style.overflow = previousOverflow
    }
  }, [menuOpen])
  const closeMenu = () => {
    setMenuOpen(false)
    if (window.innerWidth <= 1100) document.querySelector<HTMLButtonElement>('.menu-toggle')?.focus({ preventScroll: true })
  }
  useEffect(() => {
    const container = nav.current
    if (!container) return
    const indicator = container.querySelector<HTMLElement>('.nav-indicator')
    const position = () => {
      const target = navHover.current ?? container.querySelector<HTMLElement>('a:not(.nav-register)[aria-current]')
      if (!target || !indicator || window.innerWidth <= 1100) {
        indicator?.classList.remove('is-visible')
        return
      }
      indicator.style.width = `${target.offsetWidth + 18}px`
      indicator.style.transform = `translateX(${target.offsetLeft - 9}px)`
      indicator.classList.add('is-visible')
    }
    position()
    void document.fonts?.ready.then(position)
    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(position) : null
    resizeObserver?.observe(container)
    window.addEventListener('resize', position, { passive: true })
    return () => {
      window.removeEventListener('resize', position)
      resizeObserver?.disconnect()
    }
  }, [active])
  const setNavHover = (target: HTMLElement | null) => {
    navHover.current = target
    const container = nav.current
    const indicator = container?.querySelector<HTMLElement>('.nav-indicator')
    const selected = target ?? container?.querySelector<HTMLElement>('a:not(.nav-register)[aria-current]')
    if (!indicator || !selected || window.innerWidth <= 1100) { indicator?.classList.remove('is-visible'); return }
    indicator.style.width = `${selected.offsetWidth + 18}px`
    indicator.style.transform = `translateX(${selected.offsetLeft - 9}px)`
    indicator.classList.add('is-visible')
  }
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add({ desktop: '(min-width: 900px)', motion: '(prefers-reduced-motion: no-preference)' }, (context) => {
      if (!context.conditions?.motion) return
      gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.7 } })
        .to('.hero-title', { y: -45, scale: 0.94, transformOrigin: 'left center', ease: 'none' }, 0)
        .to('.hero-copy', { y: -75, autoAlpha: 0.15, ease: 'none' }, 0)
        .to('.hero-kicker', { y: -35, autoAlpha: 0, ease: 'none' }, 0)
        .to('.hero-globe', { y: 95, x: 35, scale: 0.86, ease: 'none' }, 0)
        .to('.hero-halo', { y: -110, scale: 1.25, autoAlpha: 0.25, ease: 'none' }, 0)
        .to('.hero-orbit', { rotation: 25, y: -65, autoAlpha: 0.1, ease: 'none' }, 0)
      gsap.to('.terrain-back', { y: -115, ease: 'none', scrollTrigger: { trigger: '.passage', start: 'top bottom', end: 'bottom top', scrub: 0.7 } })
      gsap.to('.terrain-front', { y: -55, ease: 'none', scrollTrigger: { trigger: '.passage', start: 'top bottom', end: 'bottom top', scrub: 0.7 } })
      gsap.from('.passage-content', { y: 70, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '.passage', start: 'top 80%', end: 'top 35%', scrub: 0.5 } })
      if (context.conditions?.desktop) {
        const panels = gsap.utils.toArray<HTMLElement>('.story-panel')
        const progressBars = gsap.utils.toArray<HTMLElement>('.story-progress span')
        let activeStoryIndex = 0
        const setActiveStoryBar = (nextIndex: number) => {
          if (nextIndex === activeStoryIndex) return
          activeStoryIndex = nextIndex
          progressBars.forEach((bar, idx) => bar.classList.toggle('is-active', idx === nextIndex))
        }
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: '.story',
            start: 'top top',
            end: '+=145%',
            pin: true,
            scrub: 0.7,
            anticipatePin: 1,
            onUpdate: (self) => {
              const t = self.progress * (timeline.duration() || 1)
              const nextIndex = t < 0.92 ? 0 : t < 1.92 ? 1 : 2
              setActiveStoryBar(nextIndex)
            },
          },
        })
        panels.forEach((panel, index) => {
          if (index === 0) return
          timeline.to(panels[index - 1], { autoAlpha: 0, y: -36, duration: 0.35, ease: 'power2.in' }, index - 0.45)
            .fromTo(panel, { autoAlpha: 0, y: 48 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, index - 0.05)
            .to('.story-core', { rotation: index * 32, scale: 1 + index * 0.12, duration: 0.8, ease: 'none' }, index - 0.35)
        })
      } else {
        const panels = gsap.utils.toArray<HTMLElement>('.story-panel')
        const lastPanel = panels[panels.length - 1]
        gsap.to('.story-core', {
          rotation: 96,
          scale: 1.18,
          ease: 'none',
          scrollTrigger: {
            trigger: '.story',
            start: 'top 65%',
            endTrigger: lastPanel ?? '.story',
            end: lastPanel ? 'bottom 45%' : 'bottom 20%',
            scrub: 0.7,
            invalidateOnRefresh: true,
          },
        })
        panels.forEach((panel) => {
          gsap.from(panel, {
            opacity: 0,
            y: 22,
            duration: 0.6,
            ease: 'power2.out',
            immediateRender: false,
            onComplete: () => gsap.set(panel, { clearProps: 'opacity,transform' }),
            scrollTrigger: { trigger: panel, start: 'top 85%', once: true, invalidateOnRefresh: true },
          })
        })
      }
    })
    return () => mm.revert()
  }, { scope: root })

  return <div ref={root} className="site-shell bg-background text-foreground" onClickCapture={onSiteClick}>
    <SmoothScroll />
    <MagneticCursor />
    {SoundPreview && new URLSearchParams(window.location.search).has('sound-preview') && <Suspense fallback={null}><SoundPreview enabled={soundEnabled} preset={preset} onSelect={setPreset} onPreview={preview} /></Suspense>}
    <a className="skip-link" href="#main">Skip to content</a>
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <a href="#home" className="brand" onClick={() => setMenuOpen(false)}>Sinhgad <span>Hackathon</span> 2K27<small>{event.college}</small></a>
      <nav ref={nav} className={`site-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Primary navigation" id="primary-nav" onPointerLeave={() => setNavHover(null)} onFocusCapture={(event) => { if (event.target instanceof HTMLAnchorElement && !event.target.classList.contains('nav-register')) setNavHover(event.target) }} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setNavHover(null) }}>
        <span className="nav-indicator" aria-hidden="true" />
        {navigation.flatMap(({ label, href }) => {
          const link = <a key={href} href={href} aria-current={active === href.slice(1) ? 'location' : undefined} onPointerEnter={(event) => { if (event.pointerType === 'mouse') { playSound(); setNavHover(event.currentTarget) } }} onClick={closeMenu}>{label}</a>
          return href === '#about' ? [link, <a key="event" className="compact-event-link" href="#event" onClick={closeMenu}>Event</a>] : [link]
        })}
        <a className="nav-register magnetic-button" href={registerHref} aria-current={active === 'register' ? 'location' : undefined} {...externalRegisterProps} onPointerEnter={(event) => { if (event.pointerType === 'mouse') playSound() }} onClick={closeMenu}>Register Now <ArrowUpRight size={16} aria-hidden="true" /></a>
      </nav>
      <button className={`sound-toggle ${soundEnabled ? 'is-on' : ''}`} type="button" aria-label={`Turn navigation sound ${soundEnabled ? 'off' : 'on'}`} aria-pressed={soundEnabled} onClick={() => { void toggleSound() }}>{soundEnabled ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}<span className="sound-label">Sound {soundEnabled ? 'on' : 'off'}</span></button>
      <button className="menu-toggle" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-controls="primary-nav" aria-expanded={menuOpen} aria-haspopup="true" onClick={() => { if (menuOpen) closeMenu(); else setMenuOpen(true) }}>{menuOpen ? <X size={24} /> : <Menu size={24} />}</button>
    </header>
    <main id="main">
      <section className="hero" id="home" aria-labelledby="hero-title">
        <HeroDotGrid />
        <div className="hero-halo" aria-hidden="true" /><div className="hero-orbit" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-content">
            <p className="eyebrow hero-kicker"><span className="eyebrow-dot" /> {event.name}</p>
            <h1 id="hero-title" className="hero-title">Build What <span>Comes Next.</span></h1>
            <div className="hero-copy"><p>Bring your ideas to life at the {event.name}. Connect, create and build solutions that make a difference.</p><div className="hero-actions"><a className="button-primary magnetic-button" href={registerHref} {...externalRegisterProps}>Register Now <ArrowUpRight size={18} aria-hidden="true" /></a><a className="button-text" href="#about">Explore Event <ArrowDownRight size={18} aria-hidden="true" /></a></div><p className="hero-meta">{event.date} <span>·</span> {event.venue}</p></div>
          </div>
          <div className="hero-globe"><HeroGlobe /></div>
        </div>
        <div className="scroll-cue" aria-hidden="true"><span>Scroll to explore</span><ArrowDownRight size={17} /></div>
      </section>
      <section className="passage" id="about" aria-labelledby="passage-title">
        <div className="passage-ambient" aria-hidden="true" /><div className="terrain terrain-back" aria-hidden="true" /><div className="terrain terrain-front" aria-hidden="true" />
        <div className="passage-content"><p className="section-label">About the hackathon <span> / 01</span></p><h2 id="passage-title">Where bold ideas <em>take form.</em></h2><p>Hosted by {event.college}, {event.venue} (NAAC A+), {event.name} brings student innovators together to collaborate, solve real-world problems across five domains, and transform ideas into practical solutions.</p></div>
        <span className="passage-coordinate" aria-hidden="true">POSSIBILITY / IN MOTION</span>
      </section>
      <section className="event-info section-wrap" id="event" aria-labelledby="event-title"><div className="section-intro"><p className="section-label">At a glance / 02</p><h2 id="event-title">The details, <em>in focus.</em></h2><p>Key participation details across Round 1 and Round 2 of the hackathon.</p></div><div className="info-layout"><div className="info-feature"><span className="info-index">01 / ROUND 2 · ON CAMPUS</span><strong>{event.date}</strong><span>24-hour hackathon · {event.venue}</span></div><dl className="info-list"><div><dt>Registration fee</dt><dd>{event.fee}</dd></div><div><dt>Team size</dt><dd>{event.teamSize}</dd></div><div><dt>Round 1 (online)</dt><dd>{registration.round1.dates}</dd></div></dl></div><p className="provisional">Round 1 registration and PPT/PPTX submission happen through one form. Certificates are awarded to qualified teams who physically attend Round 2.</p></section>
      <section className="story" aria-labelledby="story-title">
        <div className="story-grid" aria-hidden="true" />
        <div className="story-heading"><p className="section-label">The creative process <span> / 02</span></p><h2 id="story-title">From thought to form.</h2></div>
        <div className="story-core" aria-hidden="true"><div className="core-inner" /><div className="core-ring core-ring-one" /><div className="core-ring core-ring-two" /></div>
        <div className="story-panels">{story.map((item) => <article className="story-panel" key={item.number}><span className="story-number">{item.number} / 03</span><h3>{item.word}</h3><p>{item.detail}</p></article>)}</div>
        <div className="story-progress" aria-hidden="true"><span className="is-active" /><span /><span /></div>
      </section>
      <EnergySection />
      <TracksSection />
      <ScheduleSection />
      <PrizesSection />
      <SponsorsSection />
      <FaqSection />
      <RegistrationSection />
    </main>
    <footer className="site-footer">
      <div><a href="#home" className="brand">Sinhgad <span>Hackathon</span> 2K27<small>{event.college}</small></a><p>{event.name}</p></div>
      <div className="footer-links">
        <a href={event.websiteUrl} target="_blank" rel="noopener noreferrer">Official Website <ArrowUpRight className="footer-icon" size={13} aria-hidden="true" /></a>
      </div>
      <div className="footer-connect" role="region" aria-label="Connect With Us">
        <span className="footer-connect-label">Connect With Us</span>
        <div className="footer-social-links">
          <a
            className="footer-social-link footer-social-link--icon"
            href="https://www.instagram.com/skn_cse?dmpr=MXdwOHhjdWRqdGpwOA=="
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram (opens in a new tab)"
            title="Instagram"
          >
            <svg className="footer-social-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
          </a>
          <a
            className="footer-social-link footer-social-link--icon"
            href="https://www.linkedin.com/company/association-of-computer-science-and-engineering-students/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn (opens in a new tab)"
            title="LinkedIn"
          >
            <svg className="footer-social-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
              <rect width="4" height="12" x="2" y="9" />
              <circle cx="4" cy="4" r="2" />
            </svg>
          </a>
          <a
            className="footer-social-link footer-social-link--icon"
            href="mailto:Sinhgadhackathon@gmail.com"
            aria-label="Email Sinhgadhackathon@gmail.com"
            title="Sinhgadhackathon@gmail.com"
          >
            <Mail className="footer-social-icon" size={18} aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className="footer-bottom"><span>© 2027 {event.college}</span><a href="#home">Back to top <ArrowUp className="footer-icon" size={12} aria-hidden="true" /></a></div>
      <div className="footer-meta-row">
        <p className="footer-signature">Made with passion by Shrey.</p>
        <details className="footer-credits">
          <summary>3D Asset Credits</summary>
          <p className="footer-attribution">3D model <a href="https://sketchfab.com/3d-models/energy-3d999ee4743744fcb5feea9f8c8893ad" target="_blank" rel="noopener noreferrer">&ldquo;Energy&rdquo;</a> by re1monsen (Gerardo Justel), sourced from Sketchfab, licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC Attribution (CC BY)</a>, adapted for this website&rsquo;s runtime presentation.</p>
        </details>
      </div>
    </footer>
  </div>
}

export default App
