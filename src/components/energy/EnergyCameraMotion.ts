export type CameraMode = 'desktop' | 'tablet' | 'mobile' | 'reduced'

export function createEnergyCameraMotion() {
  let progress = 0
  let mode: CameraMode = 'desktop'
  let apply: (() => void) | null = null

  return {
    getProgress: () => progress,
    getMode: () => mode,
    setProgress(next: number) {
      progress = next
      apply?.()
    },
    setMode(next: CameraMode) {
      mode = next
      apply?.()
    },
    attach(callback: () => void) {
      apply = callback
      callback()
      return () => { if (apply === callback) apply = null }
    },
  }
}

export type EnergyCameraMotion = ReturnType<typeof createEnergyCameraMotion>
