const TRACK_ENDPOINT =
  'https://cloudbase-sh-d1gv5ic4p909e0a3c.service.tcloudbase.com/analytics/track'

declare global {
  interface Window {
    kbzTrack?: (eventName: string, data?: Record<string, string | number | boolean>) => void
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
    const clean: Record<string, string | number | boolean> = {}
    if (data) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== undefined) clean[k] = v
      }
    }

    // Prefer unified CloudBase analytics snippet loaded via /track.js
    if (typeof window.kbzTrack === 'function') {
      window.kbzTrack(name, clean)
      return
    }

    // Fallback if track.js hasn't executed yet
    const host = (window.location.hostname || '').toLowerCase()
    if (host === 'localhost' || host === '127.0.0.1' || !host) return

    const sp = new URLSearchParams(window.location.search || '')
    const payload = JSON.stringify({
      app: '4kbz',
      source: 'web',
      event: name.toLowerCase(),
      path: window.location.pathname || '/',
      label:
        (typeof clean.section === 'string' && clean.section) ||
        (typeof clean.target === 'string' && clean.target) ||
        (typeof clean.wallpaper_id === 'string' && clean.wallpaper_id) ||
        '',
      props: clean,
      referrer: document.referrer || '',
      utm_source: sp.get('utm_source') || '',
      utm_medium: sp.get('utm_medium') || '',
      utm_campaign: sp.get('utm_campaign') || '',
      lang: window.location.pathname.startsWith('/en') ? 'en' : 'zh'
    })

    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' })
      if (navigator.sendBeacon(TRACK_ENDPOINT, blob)) return
    }
    fetch(TRACK_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: payload,
      keepalive: true,
      mode: 'cors'
    }).catch(() => {})
  } catch {
    // Analytics must never interrupt UX
  }
}
