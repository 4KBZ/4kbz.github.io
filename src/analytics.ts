declare global {
  interface Window {
    umami?: {
      track: (eventName?: string, data?: Record<string, string | number | boolean>) => void
    }
  }
}

export function trackEvent(
  name: string,
  data?: Record<string, string | number | boolean | undefined>
): void {
  try {
    if (!window.umami || typeof window.umami.track !== 'function') return
    if (!data) {
      window.umami.track(name)
      return
    }
    const clean: Record<string, string | number | boolean> = {}
    for (const [k, v] of Object.entries(data)) {
      if (v !== undefined) clean[k] = v
    }
    window.umami.track(name, clean)
  } catch {
    // Analytics must never interrupt UX
  }
}
