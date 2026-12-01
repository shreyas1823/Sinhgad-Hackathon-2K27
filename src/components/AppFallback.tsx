import { useEffect, useRef } from 'react'

export default function AppFallback() {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <main className="flex min-h-screen flex-col items-start justify-center gap-5 bg-background px-6 text-foreground">
      <h1 ref={heading} tabIndex={-1} className="font-display text-3xl font-bold">This page could not load.</h1>
      <p>Please reload the page to try again.</p>
      <button className="rounded border border-accent px-5 py-3 focus-visible:outline" type="button" onClick={() => window.location.reload()}>Reload page</button>
    </main>
  )
}
