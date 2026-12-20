export interface WallpaperStage {
  index: number
  time: string
  hour: number
  label: string
  desc: string
  labelEn?: string
  descEn?: string
  previewURL: string
}

export interface WallpaperItem {
  id: string
  vol: string
  title: string
  subtitle: string
  location: string
  titleEn?: string
  subtitleEn?: string
  locationEn?: string
  mode?: 'solar' | 'appearance' | 'static'
  heroIndex: number
  stageCount: number
  fileSizeBytes: number
  thumbURL: string
  stages: WallpaperStage[]
}

export interface CatalogData {
  version: number
  updatedAt: string
  baseURL: string
  latestAppVersion: string
  downloadPageURL: string
  wallpapers: WallpaperItem[]
}

export interface SolarPalette {
  c1: [number, number, number]
  c2: [number, number, number]
  c3: [number, number, number]
  accentHex: string
}

export const SITE_ORIGIN = 'https://4kbz.com'
export const APP_VERSION = '1.6.3'
export const DMG_FILENAME = `4KBZ-v${APP_VERSION}.dmg`
export const DMG_URL = `${SITE_ORIGIN}/releases/${DMG_FILENAME}`
export const MAS_URL_CN = 'https://apps.apple.com/cn/app/4kbz/id6840560862?mt=12'
export const MAS_URL_US = 'https://apps.apple.com/us/app/4kbz/id6840560862?mt=12'
export const XHS_URL = 'https://www.xiaohongshu.com/user/profile/64e3f408000000000100f834'
export const X_URL = 'https://x.com/4kbzapp'
export const RELEASES_URL = 'https://github.com/4KBZ/4kbz.github.io/releases/latest'
export const GITHUB_ORG_URL = 'https://github.com/4KBZ'

export function getMasUrl(isEn: boolean): string {
  return isEn ? MAS_URL_US : MAS_URL_CN
}

export function isEnSubpath(): boolean {
  if (typeof window === 'undefined') return false
  return /\/en(\/|$)/.test(window.location.pathname)
}

export function publicAsset(relPath: string): string {
  const clean = relPath.replace(/^\.?\//, '')
  return isEnSubpath() ? `../${clean}` : `./${clean}`
}

export function wallpaperDetailHref(id: string, isEn: boolean): string {
  const onEnPath = isEnSubpath()
  if (isEn) {
    return onEnPath ? `./wallpapers/${id}.html` : `./en/wallpapers/${id}.html`
  }
  return onEnPath ? `../wallpapers/${id}.html` : `./wallpapers/${id}.html`
}

export type NonMacDesktopOS = 'windows' | 'linux'

export interface VisitorDevice {
  isMobile: boolean
  nonMacDesktopOs: NonMacDesktopOS | null
}

export function detectVisitorDevice(): VisitorDevice {
  if (typeof navigator === 'undefined') {
    return { isMobile: false, nonMacDesktopOs: null }
  }
  const ua = navigator.userAgent || ''
  const navWithUAData = navigator as Navigator & { userAgentData?: { platform?: string; mobile?: boolean } }
  const rawPlatform = navWithUAData.userAgentData?.platform || navigator.platform || ''
  const isIPadDesktopUA = /Macintosh|MacIntel/i.test(ua + ' ' + rawPlatform) && (navigator.maxTouchPoints ?? 0) > 1
  const isMobile = Boolean(navWithUAData.userAgentData?.mobile) || /iPhone|iPad|iPod|Android|Mobile/i.test(ua) || isIPadDesktopUA
  if (isMobile) {
    return { isMobile: true, nonMacDesktopOs: null }
  }
  if (/Win/i.test(rawPlatform) || /Windows/i.test(ua)) {
    return { isMobile: false, nonMacDesktopOs: 'windows' }
  }
  const isMac = /Mac/i.test(rawPlatform) || /Macintosh|Mac OS X/i.test(ua)
  if (!isMac) {
    return { isMobile: false, nonMacDesktopOs: 'linux' }
  }
  return { isMobile: false, nonMacDesktopOs: null }
}

export function getSolarPalette(timeStr: string, label: string): SolarPalette {
  const hour = parseInt((timeStr || '12:00').split(':')[0], 10)
  if ((label && (label.includes('极光') || label.toLowerCase().includes('aurora'))) || hour >= 22 || hour < 4) {
    return {
      c1: [0.14, 0.86, 0.66],
      c2: [0.22, 0.45, 0.98],
      c3: [0.52, 0.32, 0.96],
      accentHex: '#34d399'
    }
  }
  if (hour >= 4 && hour < 9) {
    return {
      c1: [1.0, 0.62, 0.42],
      c2: [0.95, 0.48, 0.68],
      c3: [0.46, 0.62, 0.98],
      accentHex: '#fb923c'
    }
  }
  if (hour >= 9 && hour < 16) {
    return {
      c1: [0.22, 0.68, 1.0],
      c2: [0.42, 0.85, 1.0],
      c3: [0.34, 0.52, 0.96],
      accentHex: '#38bdf8'
    }
  }
  if (hour >= 16 && hour < 20) {
    return {
      c1: [1.0, 0.46, 0.36],
      c2: [0.74, 0.36, 0.94],
      c3: [0.98, 0.7, 0.4],
      accentHex: '#f472b6'
    }
  }
  return {
    c1: [0.24, 0.44, 1.0],
    c2: [0.54, 0.36, 0.98],
    c3: [0.16, 0.72, 0.96],
    accentHex: '#60a5fa'
  }
}

export function formatMB(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}
