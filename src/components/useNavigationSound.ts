import { useCallback, useEffect, useRef, useState } from 'react'
import { synthesizeNavigationSound } from '../audio/navigationSounds'
import type { SoundPreset } from '../audio/navigationSounds'

type Effect = 'button' | 'section' | 'register' | 'toggle'

const SOUND_STORAGE_KEY = 'sinhgad-sound-enabled'
const CLICK_DEBOUNCE_MS = 80
const HOVER_COOLDOWN_MS = 160
const SECTION_COOLDOWN_MS = 1100

const assets: Record<Effect, { url: string; volume: number }> = {
  button: { url: '/audio/button-click.mp3', volume: 0.55 },
  section: { url: '/audio/section-whoosh.mp3', volume: 0.32 },
  register: { url: '/audio/register-click.mp3', volume: 0.5 },
  toggle: { url: '/audio/sound-toggle.mp3', volume: 0.42 },
}

function readStoredSoundPreference(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY)
    return saved === 'false' ? false : true
  } catch {
    return true
  }
}

function writeStoredSoundPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(enabled))
  } catch {
    /* Ignore unavailable storage so sound controls stay usable. */
  }
}

export function useNavigationSound() {
  const [enabled, setEnabled] = useState(readStoredSoundPreference)
  const [preset, setPreset] = useState<SoundPreset>('hybridGlass')
  const enabledRef = useRef(enabled)
  const context = useRef<AudioContext | null>(null)
  const media = useRef<Partial<Record<Effect, HTMLAudioElement>>>({})
  const unlockInFlight = useRef(false)
  const lastHover = useRef(-Infinity)
  const lastClick = useRef(-Infinity)
  const lastSection = useRef(-Infinity)

  useEffect(() => {
    enabledRef.current = enabled
  }, [enabled])

  useEffect(() => () => {
    Object.values(media.current).forEach((audio) => { audio.pause(); audio.removeAttribute('src'); audio.load() })
    void context.current?.close()
  }, [])

  const getContext = useCallback(() => {
    if (!context.current) {
      context.current = new AudioContext()
    }
    return context.current
  }, [])

  // Unlock the single AudioContext on the first permitted gesture when sound defaults ON.
  useEffect(() => {
    if (!enabled) return
    if (context.current?.state === 'running') return

    const controller = new AbortController()
    const { signal } = controller

    const handleUnlock = (event: Event) => {
      if (signal.aborted || !enabledRef.current || unlockInFlight.current) return
      if (event.target instanceof Element && event.target.closest('.sound-toggle')) return

      unlockInFlight.current = true
      try {
        const audio = getContext()
        if (audio.state === 'running') {
          controller.abort()
          unlockInFlight.current = false
          return
        }
        void audio.resume()
          .then(() => {
            if (!signal.aborted && audio.state === 'running') {
              controller.abort()
            }
          })
          .catch(() => { /* Preserve ON preference and retry on a later gesture. */ })
          .finally(() => {
            unlockInFlight.current = false
          })
      } catch {
        unlockInFlight.current = false
      }
    }

    window.addEventListener('pointerdown', handleUnlock, { capture: true, passive: true, signal })
    window.addEventListener('keydown', handleUnlock, { capture: true, passive: true, signal })
    return () => {
      controller.abort()
    }
  }, [enabled, getContext])

  const getMedia = useCallback((effect: Effect) => {
    if (!media.current[effect]) {
      const audio = new Audio(assets[effect].url)
      audio.preload = 'auto'
      audio.volume = assets[effect].volume
      media.current[effect] = audio
    }
    return media.current[effect]
  }, [])

  const playEffect = useCallback((effect: Exclude<Effect, 'toggle'>) => {
    if (!enabledRef.current) return
    const now = performance.now()
    if (effect === 'section') {
      if (now - lastSection.current < SECTION_COOLDOWN_MS) return
      lastSection.current = now
    } else {
      if (now - lastClick.current < CLICK_DEBOUNCE_MS) return
      lastClick.current = now
    }
    const audio = getMedia(effect)
    if (!audio) return
    if (effect === 'section' && !audio.paused) return
    audio.pause()
    audio.currentTime = 0
    void audio.play().catch(() => { /* Keep navigation usable if media is unavailable. */ })
  }, [getMedia])

  const toggle = useCallback(async () => {
    if (enabledRef.current) {
      enabledRef.current = false
      setEnabled(false)
      writeStoredSoundPreference(false)
      ;(['button', 'section', 'register', 'toggle'] as const).forEach((effect) => media.current[effect]?.pause())
      void context.current?.suspend().catch(() => {})
      return
    }
    try {
      const audio = getContext()
      await audio.resume()
      if (audio.state !== 'running') return
      enabledRef.current = true
      setEnabled(true)
      writeStoredSoundPreference(true)
      const toggleAudio = getMedia('toggle')
      if (toggleAudio) { toggleAudio.currentTime = 0; void toggleAudio.play().catch(() => {}) }
    } catch { enabledRef.current = false; setEnabled(false); writeStoredSoundPreference(false) }
  }, [getContext, getMedia])

  const play = useCallback(() => {
    const audio = context.current
    if (!enabledRef.current || !audio || audio.state !== 'running') return
    const now = performance.now()
    if (now - lastHover.current < HOVER_COOLDOWN_MS || now - lastClick.current < HOVER_COOLDOWN_MS) return
    lastHover.current = now
    synthesizeNavigationSound(audio, preset)
  }, [preset])

  // The development panel can still audition every original preset independently.
  const preview = useCallback(async (candidate: SoundPreset) => {
    if (!enabledRef.current) return
    try {
      const audio = getContext()
      await audio.resume()
      const now = performance.now()
      if (audio.state !== 'running' || now - lastHover.current < 260) return
      lastHover.current = now
      synthesizeNavigationSound(audio, candidate)
    } catch { /* A blocked audio device should leave navigation usable. */ }
  }, [getContext])

  return { enabled, toggle, play, playEffect, preset, setPreset, preview }
}
