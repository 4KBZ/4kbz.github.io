import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown, ArrowUpRight, Copy, Download, Sparkles } from 'lucide-react'
import {
  APP_VERSION,
  DMG_FILENAME,
  DMG_URL,
  XHS_URL,
  X_URL,
  getMasUrl,
  type NonMacDesktopOS,
  type WallpaperItem
} from '../types'
import {
  getLocalizedStageDesc,
  getLocalizedStageLabel,
  getLocalizedTitle,
  useI18n
} from '../i18n'
import { trackEvent } from '../analytics'

gsap.registerPlugin(ScrollTrigger)

interface Props {
  wallpapers: WallpaperItem[]
  activeWallpaper: WallpaperItem | null
  onSelectWallpaper: (wp: WallpaperItem) => void
  onStageChange: (time: string, label: string) => void
  isMobile: boolean
  nonMacDesktopOs: NonMacDesktopOS | null
  isCompactViewport: boolean
  onCopyLink: () => void
  onNonMacSocial: () => void
  onNonMacDmgAnyway: () => void
}

export function PinnedCinemaHero({
  wallpapers,
  activeWallpaper,
  onSelectWallpaper,
  onStageChange,
  isMobile,
  nonMacDesktopOs,
  isCompactViewport,
  onCopyLink,
  onNonMacSocial,
  onNonMacDmgAnyway
}: Props) {
  const isNonMacDesktop = nonMacDesktopOs !== null
  const { lang, isEn, t } = useI18n()
  const sectionRef = useRef<HTMLDivElement | null>(null)
  const heroOverlayRef = useRef<HTMLDivElement | null>(null)
  const hardwareFrameRef = useRef<HTMLDivElement | null>(null)
  const bezelRef = useRef<HTMLDivElement | null>(null)
  const baseRef = useRef<HTMLDivElement | null>(null)
  const hudRef = useRef<HTMLDivElement | null>(null)

  const [scrollProgress, setScrollProgress] = useState(0)
  const [manualStage, setManualStage] = useState<number | null>(null)
  const [autoStage, setAutoStage] = useState(0)
  const [firstFrameLoaded, setFirstFrameLoaded] = useState(false)
  const [allStagesReady, setAllStagesReady] = useState(false)

  const stages = activeWallpaper?.stages ?? []
  const featured = wallpapers.slice(0, 5)

  // Reset stage readiness when switching active wallpaper so primary stage gets 100% bandwidth first
  useEffect(() => {
    setFirstFrameLoaded(false)
    setAllStagesReady(false)
    setAutoStage(0)
  }, [activeWallpaper?.id])

  // Once the first visible hero frame finishes loading, sequentially warm remaining stages in background
  useEffect(() => {
    if (!firstFrameLoaded || allStagesReady || stages.length <= 1) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      const rest = stages.slice(1)
      let i = 0
      const loadNext = () => {
        if (cancelled) return
        if (i >= rest.length) {
          setAllStagesReady(true)
          return
        }
        const img = new Image()
        img.decoding = 'async'
        img.onload = img.onerror = () => {
          i += 1
          loadNext()
        }
        img.src = rest[i].previewURL
      }
      loadNext()
    }, 350)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [firstFrameLoaded, allStagesReady, activeWallpaper?.id, stages])

  // If user actively scrolls into scrub phase or clicks a stage pill early, mount all stages immediately
  useEffect(() => {
    if (!allStagesReady && (scrollProgress > 0.06 || manualStage !== null)) {
      setAllStagesReady(true)
    }
  }, [allStagesReady, scrollProgress, manualStage])

  // Gentle idle auto-cycle only AFTER background stages have warmed up
  useEffect(() => {
    if (!stages.length || !allStagesReady) return
    const timer = window.setInterval(() => {
      if (scrollProgress < 0.2 && manualStage === null) {
        setAutoStage((prev) => (prev + 1) % stages.length)
      }
    }, 4200)
    return () => window.clearInterval(timer)
  }, [stages.length, allStagesReady, scrollProgress, manualStage])

  // Compute continuous solar float index [0, stages.length - 1]
  const solarPhase = scrollProgress >= 0.22 ? Math.min(1, (scrollProgress - 0.22) / 0.76) : null
  const activeFloatIdx =
    manualStage !== null
      ? manualStage
      : solarPhase !== null && stages.length > 1
        ? solarPhase * (stages.length - 1)
        : autoStage

  const activeIntIdx = Math.min(Math.max(0, Math.round(activeFloatIdx)), Math.max(0, stages.length - 1))
  const currentStage = stages[activeIntIdx]

  useEffect(() => {
    if (currentStage) {
      onStageChange(currentStage.time, currentStage.label)
    }
  }, [currentStage?.time, currentStage?.label])

  // GSAP Apple Keynote Pinned Scroll-Scrubbing Timeline (desktop >= 900px only; compact/mobile uses clean vertical stack)
  useLayoutEffect(() => {
    const el = sectionRef.current
    if (!el || isCompactViewport) {
      setScrollProgress(0)
      return
    }

    const ctx = gsap.context(() => {
      const getOpeningTransform = () => {
        const frame = hardwareFrameRef.current
        if (!frame) return { scale: 1.46, y: 26 }
        const rectW = frame.offsetWidth || 800
        const rectH = frame.offsetHeight || 520
        const screenW = Math.max(320, rectW - 28)
        const screenH = Math.max(200, rectH - 48)
        const scale = Math.min(
          2.6,
          Math.max(1.38, (window.innerWidth + 16) / screenW, (window.innerHeight + 16) / screenH)
        )
        const frameCenterY = frame.offsetTop + rectH / 2
        const y = window.innerHeight / 2 - frameCenterY + 7.5 * scale
        return { scale, y }
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: '+=240%',
          pin: true,
          scrub: 0.75,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            setScrollProgress(self.progress)
            if (self.progress > 0.24) {
              setManualStage(null)
            }
          }
        }
      })

      // Phase 1 (0 -> 0.26): Full-bleed 100vh wallpaper pulls back into Space Black MacBook Pro
      // Note: Do NOT animate discrete `pointerEvents` in GSAP — GSAP applies non-numeric
      // properties as inline styles immediately at progress 0, breaking initial hero CTA clicks.
      tl.to(
        heroOverlayRef.current,
        {
          opacity: 0,
          y: -70,
          scale: 0.94,
          duration: 0.2,
          ease: 'power2.inOut'
        },
        0
      )
      tl.fromTo(
        hardwareFrameRef.current,
        {
          scale: () => getOpeningTransform().scale,
          y: () => getOpeningTransform().y,
          rotateX: 0
        },
        {
          scale: 1,
          y: 0,
          rotateX: 0,
          duration: 0.26,
          ease: 'power2.inOut'
        },
        0
      )
      tl.fromTo(
        bezelRef.current,
        { borderColor: 'rgba(255,255,255,0)', boxShadow: '0 0 0 rgba(0,0,0,0)' },
        {
          borderColor: 'rgba(130,136,155,0.42)',
          boxShadow: '0 45px 120px rgba(0,0,0,0.92), inset 0 1px 0 rgba(255,255,255,0.22)',
          duration: 0.24,
          ease: 'power2.out'
        },
        0.04
      )
      tl.fromTo(
        baseRef.current,
        { opacity: 0, y: 18, scaleX: 0.92 },
        { opacity: 1, y: 0, scaleX: 1, duration: 0.2, ease: 'power2.out' },
        0.12
      )
      tl.fromTo(
        hudRef.current,
        { opacity: 0, y: 26 },
        { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' },
        0.18
      )
      // Hold timeline to 1.0 so remaining 74% scroll scrubs the 24-hour Solar Arc seamlessly
      tl.to({}, { duration: 0.74 }, 0.26)
    }, sectionRef)

    return () => ctx.revert()
  }, [isCompactViewport])

  // Compute Sun/Moon position along celestial arc
  const arcRatio = stages.length > 1 ? activeFloatIdx / (stages.length - 1) : 0.5
  const arcAngle = Math.PI * (1 - arcRatio) // PI (left dawn) -> 0 (right midnight)
  const orbX = 160 + Math.cos(arcAngle) * 136
  const orbY = 58 - Math.sin(arcAngle) * 44

  const isHeroInteractive = isCompactViewport || scrollProgress < 0.14

  return (
    <section
      ref={sectionRef}
      id="cinema"
      className={`relative z-10 flex w-full flex-col items-center overflow-hidden ${
        isCompactViewport ? 'justify-start pb-14 pt-24' : 'h-screen min-h-[600px] justify-center pb-4 pt-[64px]'
      }`}
    >
      {/* Opening Full-Bleed Hero Overlay: on compact/mobile renders cleanly ABOVE hardware; on desktop floats over full-bleed 100vh canvas */}
      <div
        ref={heroOverlayRef}
        aria-hidden={!isHeroInteractive}
        className={`${
          isCompactViewport
            ? 'relative z-20 mb-8 w-full max-w-[680px] px-5'
            : `${isHeroInteractive ? 'pointer-events-auto' : 'pointer-events-none'} absolute inset-0 z-30 flex flex-col items-center justify-center px-6`
        } text-center`}
      >
        <h1 className="flex flex-col items-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-3.5 py-1.5 text-[12px] font-medium tracking-normal text-white/90 backdrop-blur-xl sm:mb-5 sm:px-4 sm:text-[13px]">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span>
              {t('4KBZ 壁纸研究所 · Mac 原生 4K 动态壁纸软件', '4KBZ Wallpaper Lab · Native 4K Dynamic Wallpapers for Mac')}
            </span>
          </span>

          <span className="text-aurora mb-4 block text-[38px] font-bold leading-[1.06] tracking-[-0.036em] drop-shadow-[0_12px_36px_rgba(0,0,0,0.65)] sm:mb-5 sm:text-[58px] md:text-[76px]">
            {isEn ? (
              <>
                Your Mac Desktop,
                <br />
                Alive with Time.
              </>
            ) : (
              <>
                你的桌面，
                <br />
                从此有昼夜。
              </>
            )}
          </span>
        </h1>

        <p className="mx-auto mb-7 max-w-[600px] text-[15px] leading-[1.55] text-white/85 drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] sm:mb-8 sm:text-[19px]">
          {isEn ? (
            <>
              Free 4K solar-dynamic wallpapers crafted for MacBook Retina &amp; 5K displays.
              <br className="hidden sm:inline" />
              Just 6.1&nbsp;MB — keeps shifting from dawn to midnight even after you quit.
            </>
          ) : (
            <>
              专为 Mac Retina 与 5K 屏幕打造的免费 4K 超清昼夜动态壁纸。
              <br className="hidden sm:inline" />
              轻至 6.1&nbsp;MB，退出 App 依然随日升月落自然流转。
            </>
          )}
        </p>

        <div className="flex flex-col flex-wrap items-center justify-center gap-3 sm:flex-row sm:gap-3.5">
          {isMobile ? (
            <button
              type="button"
              onClick={onCopyLink}
              className="btn-shine inline-flex w-full max-w-[340px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0071e3] px-6 py-3.5 text-[14.5px] font-medium text-white shadow-[0_12px_34px_rgba(0,113,227,0.48)] transition hover:bg-[#0077ed] sm:w-auto sm:max-w-none"
            >
              <Copy className="h-4 w-4 shrink-0" />
              {t('复制官网链接，去 Mac 下载', 'Copy Link to Download on Mac')}
            </button>
          ) : isNonMacDesktop ? (
            <>
              <button
                type="button"
                onClick={onCopyLink}
                className="btn-shine inline-flex w-full max-w-[340px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0071e3] px-7 py-3.5 text-[15px] font-medium text-white shadow-[0_12px_34px_rgba(0,113,227,0.48)] transition hover:-translate-y-0.5 hover:bg-[#0077ed] sm:w-auto sm:max-w-none"
              >
                <Copy className="h-4 w-4 shrink-0" />
                {t('复制网址，留给 Mac 打开', 'Copy Link for Your Mac')}
              </button>
              <a
                href={isEn ? X_URL : XHS_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onNonMacSocial}
                className="inline-flex w-full max-w-[340px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-black/35 px-6 py-3.5 text-[14.5px] font-medium text-white backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/10 sm:w-auto sm:max-w-none sm:text-[15px]"
              >
                <span>{t('去小红书看 4K 预览图', 'Follow @4kbzapp on X')}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0 opacity-80" />
              </a>
            </>
          ) : (
            <a
              href={DMG_URL}
              download={DMG_FILENAME}
              onClick={() => trackEvent('web_download_dmg', { section: 'hero' })}
              className="btn-shine inline-flex w-full max-w-[380px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0071e3] px-6 py-3.5 text-[14.5px] font-medium text-white shadow-[0_12px_34px_rgba(0,113,227,0.48)] transition hover:-translate-y-0.5 hover:bg-[#0077ed] sm:w-auto sm:max-w-none sm:px-7 sm:text-[15px]"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>{t('免费下载 macOS 版 (.dmg)', 'Download for macOS (.dmg)')}</span>
              <span className="shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold tracking-normal text-white">
                {t('推荐', 'Recommended')}
              </span>
            </a>
          )}
          {!isNonMacDesktop && (
            <a
              href="#curtain"
              className="inline-flex w-full max-w-[340px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-black/35 px-6 py-3.5 text-[14.5px] font-medium text-white backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/10 sm:w-auto sm:max-w-none sm:text-[15px]"
            >
              {t('拉帘对比昼夜光影', 'Compare Day & Night')}
            </a>
          )}
        </div>

        {isNonMacDesktop ? (
          <div className="mt-4 flex flex-col items-center gap-1.5 text-[12px] leading-relaxed">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-3.5 py-1 text-white/85 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400/90" />
              <span>
                {nonMacDesktopOs === 'windows'
                  ? t('仅支持 macOS 13+ · 暂不支持 Windows', 'Built for macOS 13+ · Windows not supported')
                  : t('仅支持 macOS 13+ · 暂不支持当前桌面系统', 'Built for macOS 13+ · macOS required')}
              </span>
            </div>
            <p className="text-[11.5px] text-white/55 sm:text-[12px]">
              {t('也可以先替 Mac 存好安装包：', 'Downloading for a Mac nearby?')}{' '}
              <a
                href={DMG_URL}
                download={DMG_FILENAME}
                onClick={onNonMacDmgAnyway}
                className="text-white/75 underline decoration-white/30 underline-offset-4 transition hover:text-white hover:decoration-white/75"
              >
                {t(`仍要下载 Mac 版 .dmg (v${APP_VERSION})`, `Download macOS .dmg anyway (v${APP_VERSION})`)}
              </a>
              <span className="mx-1.5 text-white/35">·</span>
              <a
                href={getMasUrl(isEn)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('web_download_mas', { section: 'hero_nonmac' })}
                className="text-white/75 underline decoration-white/30 underline-offset-4 transition hover:text-white hover:decoration-white/75"
              >
                {t('Mac App Store 页面', 'View on Mac App Store')}
              </a>
            </p>
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-1 text-[11.5px] leading-relaxed sm:text-[12px]">
            <p className="text-white/75 drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
              {t(
                `v${APP_VERSION} · Apple 官方公证 · 应用内秒更、抢先体验新功能 · 兼容 Apple Silicon 与 Intel（macOS 13+）`,
                `v${APP_VERSION} · Apple-notarized · Fastest in-app updates · Apple Silicon & Intel (macOS 13+)`
              )}
            </p>
            <p className="text-white/50">
              {t('也提供 ', 'Also on ')}{' '}
              <a
                href={getMasUrl(isEn)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('web_download_mas', { section: 'hero' })}
                className="text-white/68 underline decoration-white/30 underline-offset-4 transition hover:text-white hover:decoration-white/70"
              >
                {t('Mac App Store 沙盒版', 'Mac App Store')}
              </a>
              {t('（更新需等待苹果审核，版本略滞后于官网直装版）', ' (updates wait for App Store review)')}
            </p>
          </div>
        )}

        {!isCompactViewport && (
          <div
            className={`${
              isNonMacDesktop ? 'mt-7' : 'mt-10'
            } flex flex-col items-center gap-1.5 text-[12px] font-medium text-white/70`}
          >
            <span>{t('向下滚动 · 亲手驱动 24 小时昼夜流转', 'Scroll down · Scrub through 24 hours of light')}</span>
            <ArrowDown className="h-4 w-4 animate-bounce text-sky-400" />
          </div>
        )}
      </div>

      {/* Space Black MacBook Pro Morphing Hardware Stage */}
      <div
        ref={hardwareFrameRef}
        className={`relative mx-auto px-1 will-change-transform sm:px-0 ${
          isCompactViewport ? 'w-[92vw] max-w-[1160px]' : ''
        }`}
        style={
          isCompactViewport
            ? { perspective: '1600px' }
            : {
                perspective: '1600px',
                width: 'min(92vw, 1140px, max(480px, calc((100dvh - 360px) * 1.6 + 26px)))'
              }
        }
      >
        <div
          ref={bezelRef}
          className="relative overflow-hidden rounded-[18px] rounded-b-[8px] border-[1.5px] border-white/15 bg-gradient-to-b from-[#1a1a20] to-[#0a0a0d] p-[7px] pb-[12px] sm:rounded-[26px] sm:rounded-b-[10px] sm:p-[13px] sm:pb-[19px]"
        >
          {/* MacBook 16:10 Screen — explicit clipPath + isolation prevents Chrome backdrop-filter corner bleed under scale/3D transform */}
          <div
            className="relative aspect-[16/10] w-full overflow-hidden rounded-[11px] rounded-b-[4px] bg-[#040507] sm:rounded-[13px]"
            style={{
              clipPath: 'inset(0 round 12px 12px 4px 4px)',
              WebkitMaskImage: '-webkit-radial-gradient(white, black)',
              isolation: 'isolate'
            }}
          >
            {/* Instant lightweight thumbnail backdrop (~145KB, preloaded in <head>) so zero black screen while 2560px preview loads */}
            {activeWallpaper?.thumbURL && !firstFrameLoaded && (
              <img
                src={activeWallpaper.thumbURL}
                alt=""
                aria-hidden="true"
                fetchPriority="high"
                decoding="sync"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
            )}
            {/* Primary hero stage loads first with high priority; remaining 4 stages mount once warmed */}
            {stages.map((st, idx) => {
              if (!allStagesReady && idx !== activeIntIdx) return null
              const dist = Math.abs(activeFloatIdx - idx)
              const opacity = Math.max(0, Math.min(1, 1 - dist))
              const isPrimary = idx === 0
              return (
                <img
                  key={`${activeWallpaper?.id}-${idx}`}
                  src={st.previewURL}
                  alt={`${activeWallpaper?.title} ${st.label}`}
                  fetchPriority={isPrimary ? 'high' : 'low'}
                  decoding="async"
                  onLoad={idx === activeIntIdx ? () => setFirstFrameLoaded(true) : undefined}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover will-change-[opacity,transform]"
                  style={{
                    opacity: idx === activeIntIdx && !firstFrameLoaded ? 0 : opacity,
                    transform: `scale(${1.0 + (1 - opacity) * 0.025})`,
                    transition: manualStage !== null || solarPhase === null ? 'opacity 0.55s ease' : 'none'
                  }}
                />
              )
            })}

            {/* Minimalist 4KBZ ambient status bar (zero third-party OS icons or trademarks) */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-5 items-center justify-between rounded-t-[11px] bg-black/28 px-2.5 text-[9px] font-medium text-white/95 backdrop-blur-md transition-opacity duration-300 sm:h-6 sm:rounded-t-[13px] sm:px-3.5 sm:text-[10.5px]"
              style={{ opacity: isCompactViewport ? 1 : Math.min(1, scrollProgress * 6) }}
            >
              <div className="flex items-center gap-2 sm:gap-2.5">
                <span className="inline-block h-2 w-2 rounded-full bg-gradient-to-tr from-sky-400 to-emerald-300" />
                <span className="font-semibold">4KBZ</span>
                <span className="hidden text-white/75 sm:inline">{t('画廊', 'Gallery')}</span>
                <span className="hidden text-white/75 sm:inline">{t('排班', 'Schedule')}</span>
                <span className="hidden text-white/75 sm:inline">{t('显示', 'Display')}</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums sm:gap-2.5">
                <span className="text-white/70">{currentStage ? getLocalizedStageLabel(currentStage, lang) : ''}</span>
                <span className="font-semibold">{currentStage?.time ?? '00:00'}</span>
              </div>
            </div>

            {/* Opening Cinema Vignette (fades away as camera zooms out) */}
            {!isCompactViewport && (
              <div
                className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-black/55 via-black/30 to-black/75 transition-opacity duration-300"
                style={{ opacity: Math.max(0, 1 - scrollProgress * 4.5) }}
              />
            )}
          </div>
        </div>

        {/* Space Black Aluminum Base (contained cleanly inside stage width on mobile) */}
        <div
          ref={baseRef}
          className="relative mx-auto h-[10px] w-[100%] rounded-b-[12px] rounded-t-[2px] bg-gradient-to-b from-[#45454d] via-[#232328] to-[#0f0f12] shadow-[0_20px_48px_rgba(0,0,0,0.92)] sm:-ml-[3%] sm:h-[15px] sm:w-[106%] sm:rounded-b-[14px]"
        >
          <div className="absolute left-1/2 top-0 h-[4px] w-[72px] -translate-x-1/2 rounded-b-[6px] bg-[#141418] sm:h-[5px] sm:w-[108px]" />
        </div>
      </div>

      {/* Pinned Solar Arc HUD (appears once hardware zooms into frame) */}
      <div
        ref={hudRef}
        className="relative z-20 mt-3.5 flex w-full max-w-[820px] flex-col items-center gap-2.5 px-4 sm:mt-4"
      >
        {/* Celestial 24-Hour Solar Arc SVG */}
        <div className="relative flex w-full max-w-[340px] flex-col items-center">
          <svg viewBox="0 0 320 68" className="h-[46px] w-full overflow-visible sm:h-[52px]">
            <defs>
              <linearGradient id="solarArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ff9e6d" />
                <stop offset="35%" stopColor="#60c8ff" />
                <stop offset="68%" stopColor="#a78bfa" />
                <stop offset="100%" stopColor="#34d399" />
              </linearGradient>
              <filter id="orbGlow" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="4" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path
              d="M 24 58 A 136 44 0 0 1 296 58"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.5"
              strokeDasharray="3 4"
            />
            <path
              d="M 24 58 A 136 44 0 0 1 296 58"
              fill="none"
              stroke="url(#solarArcGrad)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="320"
              strokeDashoffset={Math.max(0, 320 * (1 - arcRatio))}
            />
            <circle cx={orbX} cy={orbY} r="7" fill="#ffffff" filter="url(#orbGlow)" />
            <circle cx={orbX} cy={orbY} r="3.5" fill="#0071e3" />
          </svg>
          <div className="mt-1.5 text-center text-[13px] text-[#a1a1a6] sm:text-[13.5px]">
            <strong className="mr-1.5 font-semibold text-white">
              {activeWallpaper ? getLocalizedTitle(activeWallpaper, lang) : ''}
            </strong>
            <span className="tabular-nums text-white/90">{currentStage?.time}</span>
            <span className="mx-1.5 text-white/40">·</span>
            <span>{currentStage ? getLocalizedStageLabel(currentStage, lang) : ''}</span>
            <span className="hidden text-white/50 sm:inline">
              {currentStage ? ` — ${getLocalizedStageDesc(currentStage, lang)}` : ''}
            </span>
          </div>
        </div>

        {/* Interactive Stage Switcher Pills */}
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl border border-white/10 bg-[#141418]/85 p-1 backdrop-blur-xl sm:gap-1.5 sm:rounded-full">
          {stages.map((st, idx) => {
            const isAct = idx === activeIntIdx
            return (
              <button
                key={st.time + st.label}
                type="button"
                onClick={() => setManualStage(idx)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-medium transition-all duration-300 sm:gap-1.5 sm:px-3.5 sm:text-[12.5px] ${
                  isAct
                    ? 'bg-[#f5f5f7] text-black shadow-[0_2px_12px_rgba(255,255,255,0.28)]'
                    : 'text-[#a1a1a6] hover:text-white'
                }`}
              >
                <span className="tabular-nums opacity-70">{st.time}</span>
                <span>{getLocalizedStageLabel(st, lang)}</span>
              </button>
            )
          })}
        </div>

        {/* Quick Featured Theme Selector */}
        {featured.length > 1 && (
          <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5 pt-0.5 text-[11.5px] sm:gap-2">
            {featured.map((wp) => {
              const selected = wp.id === activeWallpaper?.id
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => {
                    onSelectWallpaper(wp)
                    setManualStage(null)
                  }}
                  className={`rounded-full px-2.5 py-1 transition sm:px-3 ${
                    selected
                      ? 'border border-white/30 bg-white/12 text-white'
                      : 'border border-transparent text-white/45 hover:text-white/85'
                  }`}
                >
                  {wp.vol} {getLocalizedTitle(wp, lang)}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
