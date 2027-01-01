import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowUpRight, Copy, Download, Globe, Plus } from 'lucide-react'
import {
  APP_VERSION,
  DMG_FILENAME,
  DMG_URL,
  RELEASES_URL,
  SITE_ORIGIN,
  XHS_URL,
  X_URL,
  detectVisitorDevice,
  getMasUrl,
  getSolarPalette,
  isEnSubpath,
  publicAsset,
  type CatalogData,
  type SolarPalette,
  type WallpaperItem
} from './types'
import { useI18n } from './i18n'
import { trackEvent } from './analytics'
import { AppleLogoIcon } from './components/AppleLogoIcon'
import { AuroraShaderCanvas } from './components/AuroraShaderCanvas'
import { PinnedCinemaHero } from './components/PinnedCinemaHero'

const DayNightCurtain = lazy(() =>
  import('./components/DayNightCurtain').then((m) => ({ default: m.DayNightCurtain }))
)
const BentoShowcase = lazy(() =>
  import('./components/BentoShowcase').then((m) => ({ default: m.BentoShowcase }))
)
const WallpaperGallery = lazy(() =>
  import('./components/WallpaperGallery').then((m) => ({ default: m.WallpaperGallery }))
)

gsap.registerPlugin(ScrollTrigger)

interface BootCatalogPayload {
  totalCount: number
  wallpapers: WallpaperItem[]
}

function readBootCatalog(): { wallpapers: WallpaperItem[]; totalCount: number; hasBoot: boolean } {
  if (typeof document === 'undefined') return { wallpapers: [], totalCount: 200, hasBoot: false }
  try {
    const el = document.getElementById('4kbz-boot')
    if (!el || !el.textContent) return { wallpapers: [], totalCount: 200, hasBoot: false }
    const parsed = JSON.parse(el.textContent) as BootCatalogPayload
    if (Array.isArray(parsed.wallpapers) && parsed.wallpapers.length > 0) {
      return {
        wallpapers: parsed.wallpapers,
        totalCount: parsed.totalCount || parsed.wallpapers.length,
        hasBoot: true
      }
    }
  } catch {
    // fall back to runtime catalog.json fetch
  }
  return { wallpapers: [], totalCount: 200, hasBoot: false }
}

const FAQS = [
  {
    qZh: '设置完壁纸后，需要一直开着 4KBZ 吗？',
    aZh: '不需要。4KBZ 默认将完整的 .heic 原生动态壁纸直接交给 macOS 系统墙纸引擎，设置完成后按 ⌘Q 退出应用，桌面仍会随每天的日升月落自动切换，零后台占用。',
    qEn: 'Do I need to keep 4KBZ running in the background?',
    aEn: 'No. By default, 4KBZ hands the native solar .heic wallpaper directly to macOS. You can quit with ⌘Q right after applying — your desktop keeps shifting from dawn to midnight with zero background CPU or memory usage.'
  },
  {
    qZh: '官网 .dmg 直装版和 Mac App Store 版有什么区别？推荐哪一个？',
    aZh: '两个版本均可免费下载使用（含 160+ 套经典动态壁纸永久免费），云端壁纸库实时同步完全一致。官网 .dmg 直装版已通过 Apple 官方公证，内置自动更新可第一时间升级，4KBZ Pro 一次买断授权支持最多 3 台 Mac 离线永久有效并可一键换机；Mac App Store 版由苹果商店托管安装，Pro 买断绑定 Apple ID 在个人多台 Mac 间自动同步。',
    qEn: 'What is the difference between the direct .dmg and Mac App Store editions?',
    aEn: 'Both editions are free to download (with 160+ classic dynamic sets free forever) and share the exact same live cloud library. The direct .dmg edition is Apple-notarized with instant in-app updates, and its one-time 4KBZ Pro license works offline on up to 3 Macs with seat transfers; the Mac App Store edition syncs your one-time Pro purchase automatically across your Macs via Apple ID.'
  },
  {
    qZh: '4KBZ 收费吗？有广告或订阅吗？安全吗？',
    aZh: '4KBZ 免费下载、零广告、零月度订阅。客户端内置 160+ 套经典太阳轨迹与浅深双态壁纸永久免费；若想永久收藏 3D 物理光追、雨雪窗景 5K 光斑、新年烟花、深空航天等旗舰专题及未来持续上新，可选首发早鸟价一次性买断 4KBZ Pro（¥28 / $3.99），且所有 Pro 壁纸均支持免费高清预览与 30 秒桌面试看。软件已上架 Mac App Store 并通过 Apple 官方公证，免登录、不收集个人隐私。',
    qEn: 'Is 4KBZ free? Are there ads or subscriptions? Is it safe?',
    aEn: '4KBZ is free to download with zero ads and zero subscriptions. 160+ classic solar-dynamic and Light/Dark sets are free forever; an optional Launch Early-Bird one-time 4KBZ Pro purchase ($3.99) permanently unlocks all flagship 5K collections (3D Ray-Traced, Rain & Snow Bokeh, Deep Space, etc.) and every future release—and all Pro wallpapers support free full-res preview and 30-second live desktop trials. Listed on the Mac App Store and Apple-notarized, with no account required and zero personal data collection.'
  },
  {
    qZh: '如果发现壁纸没有按时间自动变化怎么办？',
    aZh: 'macOS 原生动态壁纸依据定位计算当地日出日落时刻，请确认「系统设置 → 隐私与安全性 → 定位服务」处于开启状态；如果你不希望开启定位，也可在 4KBZ 设置中切换为「App 时钟切换」模式。',
    qEn: "What if my wallpaper isn't shifting automatically?",
    aEn: 'Native macOS dynamic wallpapers calculate local sunrise and sunset via System Settings → Privacy & Security → Location Services. If you prefer keeping Location Services off, switch to "App Clock Mode" inside 4KBZ Preferences.'
  },
  {
    qZh: '后续会更新更多壁纸吗？需要重新下载软件吗？',
    aZh: '会持续在云端更新。新壁纸直接通过云端目录同步，你无需重新下载安装客户端，打开 4KBZ 即可自动看到最新一期（4KBZ Pro 买断用户永久自动解锁后续全部上新）。',
    qEn: 'Will more wallpapers be added? Do I need to reinstall?',
    aEn: 'Yes — new 4K/5K dynamic wallpapers sync automatically over the cloud with no reinstall required, and 4KBZ Pro lifetime members unlock every future release forever.'
  },
  {
    qZh: '壁纸左上角的白色四角星标志代表什么？',
    aZh: '表示该套壁纸由 AI 原创渲染生成，并经过人工多时段光影一致性重绘与低饱和护眼柔光调校。',
    qEn: 'What does the four-point star badge in the top-left corner mean?',
    aEn: 'It marks original AI-rendered 4K artwork that has been manually aligned across every lighting stage and color-graded with a low-glare, eye-comfort palette.'
  },
  {
    qZh: '可以商用或用于公司、门店展示吗？',
    aZh: '4KBZ 壁纸仅授权用于个人计算机桌面显示（免费壁纸及已买断解锁的 4KBZ Pro 壁纸均支持在个人日常办公电脑上自用）。如涉及企业/门店大屏展陈、软件或网站商业素材、品牌定制动态壁纸及商业分发，请查看《商务授权说明》获取书面授权与联系方式。',
    qEn: 'Can I use 4KBZ wallpapers for commercial projects or store displays?',
    aEn: '4KBZ wallpapers (both free sets and unlocked 4KBZ Pro sets) are licensed for personal computer desktop display only (personal use on your own work Mac is totally fine). For retail or office displays, commercial assets, custom brand wallpapers, or enterprise deployment, please see our Commercial Licensing page.'
  }
]

export function App() {
  const { isEn, toggleLang, t } = useI18n()
  const initialBoot = useMemo(() => readBootCatalog(), [])
  const [wallpapers, setWallpapers] = useState<WallpaperItem[]>(() => initialBoot.wallpapers)
  const [totalCount, setTotalCount] = useState<number>(() => initialBoot.totalCount)
  const [activeWp, setActiveWp] = useState<WallpaperItem | null>(() => initialBoot.wallpapers[0] ?? null)
  const [palette, setPalette] = useState<SolarPalette>(() => {
    const firstStage = initialBoot.wallpapers[0]?.stages?.[0]
    return firstStage ? getSolarPalette(firstStage.time, firstStage.label) : getSolarPalette('00:00', '午夜极光')
  })
  const [scrollPct, setScrollPct] = useState(0)
  const [openFaq, setOpenFaq] = useState<number>(0)
  const [toast, setToast] = useState<string | null>(null)
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() => window.innerWidth < 900)
  const lenisRef = useRef<Lenis | null>(null)

  const { isMobile, nonMacDesktopOs } = useMemo(() => detectVisitorDevice(), [])
  const isNonMacDesktop = nonMacDesktopOs !== null
  const nonMacTrackedRef = useRef(false)

  useEffect(() => {
    if (!nonMacDesktopOs || nonMacTrackedRef.current) return
    nonMacTrackedRef.current = true
    trackEvent('web_nonmac_visit', { os: nonMacDesktopOs })
  }, [nonMacDesktopOs, isEn])

  useEffect(() => {
    const onResize = () => setIsCompactViewport(isMobile || window.innerWidth < 900)
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [isMobile])

  // Wire Lenis Inertial Smooth Scroll directly into GSAP ScrollTrigger
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    })
    lenisRef.current = lenis

    lenis.on('scroll', (e: { progress: number }) => {
      ScrollTrigger.update()
      setScrollPct(Math.max(0, Math.min(100, (e.progress || 0) * 100)))
    })

    const update = (time: number) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)

    // Smoothly handle internal #anchor links through Lenis so pinned ScrollTrigger offsets stay accurate
    const onAnchorClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest('a[href^="#"]') as HTMLAnchorElement | null
      if (!a) return
      const hash = a.getAttribute('href')
      if (!hash || hash === '#') return
      const target = document.querySelector(hash) as HTMLElement | null
      if (!target) return
      e.preventDefault()
      lenis.scrollTo(target, { offset: -56, duration: 1.1 })
    }
    document.addEventListener('click', onAnchorClick)

    return () => {
      document.removeEventListener('click', onAnchorClick)
      gsap.ticker.remove(update)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  // Only fetch catalog.json in local dev (when build-time #4kbz-boot is absent)
  useEffect(() => {
    if (initialBoot.hasBoot) return
    fetch(publicAsset('catalog.json'))
      .then((r) => r.json())
      .then((data: CatalogData) => {
        const base = data.baseURL ? (data.baseURL.endsWith('/') ? data.baseURL : data.baseURL + '/') : './'
        const resolveUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : base + u.replace(/^\.?\//, ''))
        const items = data.wallpapers.map((wp) => ({
          ...wp,
          thumbURL: resolveUrl(wp.thumbURL),
          stages: wp.stages.map((s) => ({ ...s, previewURL: resolveUrl(s.previewURL) }))
        }))
        setTotalCount(items.length)
        setWallpapers(items.slice(0, 24))
        setActiveWp((prev) => prev ?? items[0] ?? null)
        requestAnimationFrame(() => ScrollTrigger.refresh())
      })
      .catch(() => {})
  }, [initialBoot.hasBoot])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.clearTimeout((window as unknown as { __t?: number }).__t)
    ;(window as unknown as { __t?: number }).__t = window.setTimeout(() => setToast(null), 2800)
  }, [])

  const copyText = useCallback(
    (text: string, msg: string) => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(msg)).catch(() => showToast(msg))
      } else {
        const ta = document.createElement('textarea')
        ta.value = text
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
        showToast(msg)
      }
    },
    [showToast]
  )

  const copyPageLink = useCallback(
    (section = 'unknown') => {
      trackEvent('web_copy_link', { section })
      copyText(
        isEn ? `${SITE_ORIGIN}/en/` : SITE_ORIGIN,
        t(
          '已复制 https://4kbz.com — 发到 Mac 浏览器打开即可下载',
          'Copied https://4kbz.com/en/ — open on your Mac to download'
        )
      )
    },
    [copyText, isEn, t]
  )

  const trackNonMacSocial = useCallback(
    (section: string) => {
      const target = isEn ? 'x' : 'rednote'
      trackEvent('web_social_click', { target, section })
    },
    [isEn]
  )

  const trackNonMacDmgAnyway = useCallback(
    (section: string, wallpaperId?: string) => {
      trackEvent('web_download_dmg', {
        section: `${section}_nonmac`,
        wallpaper_id: wallpaperId
      })
    },
    []
  )

  const copyXhsId = useCallback(
    (section = 'unknown') => {
      trackEvent('web_social_click', { target: 'rednote_id', section })
      copyText(
        '6472745886',
        t('已复制小红书号 6472745886，去小红书搜索即可关注', 'Copied RedNote ID 6472745886 — search in app to follow')
      )
    },
    [copyText, t]
  )

  const handleStageChange = useCallback((time: string, label: string) => {
    setPalette(getSolarPalette(time, label))
  }, [])

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-black text-[#f5f5f7]">
      {/* Real-time WebGL GLSL Aurora & Starlight Shader */}
      <AuroraShaderCanvas palette={palette} />

      {/* Apple Frosted 48px Sticky Nav */}
      <header className="fixed inset-x-0 top-0 z-50 h-12 border-b border-white/[0.08] bg-black/65 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-6 sm:px-10">
          <a href="#cinema" className="group inline-flex items-center gap-2.5 text-[15.5px] font-semibold tracking-[-0.02em] text-white">
            <img
              src={publicAsset('favicon.svg?v=4')}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 shrink-0 rounded-[6px] transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110"
            />
            <span>4KBZ</span>
          </a>

          <nav className="flex items-center gap-4 text-[12px] text-[#a1a1a6] sm:gap-6">
            <a href="#curtain" className="hidden transition hover:text-white sm:inline">
              {t('昼夜对比', 'Day & Night')}
            </a>
            <a href="#overview" className="hidden transition hover:text-white sm:inline">
              {t('原生设计', 'Native Design')}
            </a>
            <a href="#gallery" className="hidden transition hover:text-white sm:inline">
              {t('壁纸库', 'Gallery')}
            </a>
            <a href="#faq" className="hidden transition hover:text-white sm:inline">
              {t('常见问题', 'FAQ')}
            </a>
            <a
              href={isEn ? X_URL : XHS_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent('web_social_click', {
                  target: isEn ? 'x' : 'rednote',
                  section: 'nav'
                })
              }
              className="hidden transition hover:text-white sm:inline"
            >
              {t('小红书', 'X @4kbzapp')}
            </a>
            <a
              href={isEn ? (isEnSubpath() ? '../' : './') : isEnSubpath() ? './' : './en/'}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault()
                  trackEvent('web_lang_switch', { to: isEn ? 'zh' : 'en' })
                  toggleLang()
                }
              }}
              aria-label={t('Switch to English', '切换为中文')}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-medium text-white/85 transition hover:border-white/30 hover:bg-white/12 hover:text-white"
            >
              <Globe className="h-3 w-3 opacity-80" />
              <span>{isEn ? '中文' : 'EN'}</span>
            </a>
            {isMobile || isNonMacDesktop ? (
              <button
                type="button"
                onClick={() => copyPageLink('nav')}
                className="rounded-full bg-[#0071e3] px-3.5 py-1 text-[12px] font-medium text-white transition hover:bg-[#0077ed]"
              >
                {isNonMacDesktop ? t('复制给 Mac', 'Copy for Mac') : t('复制网址', 'Copy Link')}
              </button>
            ) : (
              <a
                href={DMG_URL}
                download={DMG_FILENAME}
                onClick={() => trackEvent('web_download_dmg', { section: 'nav' })}
                className="rounded-full bg-[#0071e3] px-3.5 py-1 text-[12px] font-medium text-white transition hover:bg-[#0077ed]"
              >
                {t('免费下载', 'Download')}
              </a>
            )}
          </nav>
        </div>

        {/* Hairline Solar Reading Progress Bar */}
        <div
          className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] bg-gradient-to-r from-[#ff9e6d] via-[#8b7ef8] to-[#3cd4ff]"
          style={{ width: `${scrollPct}%` }}
        />
      </header>

      <main className="relative z-10">
        {/* 1. Pinned Full-Bleed -> Space Black MacBook Pro -> 24h Solar Scrubbing Cinema */}
        <PinnedCinemaHero
          wallpapers={wallpapers}
          activeWallpaper={activeWp}
          onSelectWallpaper={setActiveWp}
          onStageChange={handleStageChange}
          isMobile={isMobile}
          nonMacDesktopOs={nonMacDesktopOs}
          isCompactViewport={isCompactViewport}
          onCopyLink={() => copyPageLink('hero')}
          onNonMacSocial={() => trackNonMacSocial('hero')}
          onNonMacDmgAnyway={() => trackNonMacDmgAnyway('hero')}
        />

        {/* 2. Interactive Day-to-Night Spatial Curtain Compare */}
        <Suspense fallback={<div id="curtain" className="min-h-[60vh] bg-black" />}>
          <DayNightCurtain wallpapers={wallpapers} />
        </Suspense>

        {/* 3. Apple 3D Tilt Spotlight Bento Grid */}
        <Suspense fallback={<div id="overview" className="min-h-[60vh] bg-black" />}>
          <BentoShowcase />
        </Suspense>

        {/* 4. Dual-Track Parallax Marquee + Curated Hover-Daylight Gallery + Cinema Lightbox */}
        <Suspense fallback={<div id="gallery" className="min-h-[80vh] bg-black" />}>
          <WallpaperGallery
            wallpapers={wallpapers}
            totalCount={totalCount}
            onSelectForStage={setActiveWp}
            isMobile={isMobile}
            nonMacDesktopOs={nonMacDesktopOs}
            onCopyLink={() => copyPageLink('lightbox')}
            onNonMacDmgAnyway={(wallpaperId) => trackNonMacDmgAnyway('lightbox', wallpaperId)}
            onCopyXhsId={() => copyXhsId('gallery')}
          />
        </Suspense>

        {/* 5. Minimalist FAQ */}
        <section id="faq" className="relative z-10 border-t border-white/[0.06] py-24 sm:py-28">
          <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
            <p className="mb-2.5 text-[14px] font-semibold text-[#2997ff]">{t('常见问题', 'FAQ')}</p>
            <h2 className="mb-10 text-[32px] font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-[48px]">
              {t('你可能想了解的细节。', 'Questions, answered.')}
            </h2>

            <div className="border-t border-white/[0.09]">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx
                const q = isEn ? item.qEn : item.qZh
                const a = isEn ? item.aEn : item.aZh
                return (
                  <div key={item.qZh} className="border-b border-white/[0.09] py-5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className="flex w-full items-center justify-between gap-4 rounded-md text-left text-[17px] font-semibold tracking-[-0.015em] text-[#f5f5f7] transition hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2997ff]/70"
                      >
                        <span>{q}</span>
                        <Plus
                          className={`h-5 w-5 shrink-0 text-[#a1a1a6] transition-transform duration-300 ${
                            isOpen ? 'rotate-45 text-white' : ''
                          }`}
                        />
                      </button>
                      <p
                        hidden={!isOpen}
                        className="mt-3.5 pr-10 text-[15px] leading-[1.68] text-[#a1a1a6]"
                      >
                        {(() => {
                          const links: Array<{ token: string; href: string; external?: boolean }> = [
                            { token: isEn ? '@4kbzapp' : '@4KBZ', href: isEn ? X_URL : XHS_URL, external: true },
                            {
                              token: isEn ? 'Commercial Licensing' : '《商务授权说明》',
                              href: publicAsset('licensing.html')
                            }
                          ]
                          const matched = links.find((l) => a.includes(l.token))
                          if (!matched) return a
                          const [before, after] = a.split(matched.token)
                          return (
                            <>
                              {before}
                              <a
                                href={matched.href}
                                target={matched.external ? '_blank' : undefined}
                                rel={matched.external ? 'noopener noreferrer' : undefined}
                                className="font-medium text-[#2997ff] underline-offset-4 transition hover:underline"
                              >
                                {matched.token}
                              </a>
                              {after}
                            </>
                          )
                        })()}
                      </p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 6. Closing CTA */}
        <section className="relative z-10 overflow-hidden border-t border-white/[0.06] py-28 text-center sm:py-36">
          <div className="pointer-events-none absolute -bottom-32 left-1/2 h-[340px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(0,113,227,0.28),rgba(139,126,248,0.14)_45%,transparent_72%)] blur-3xl" />
          <div className="relative mx-auto max-w-[820px] px-5">
            <h2 className="text-aurora mb-4 text-[34px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[54px]">
              {isEn ? (
                <>
                  Give your Mac a view
                  <br />
                  that moves with time.
                </>
              ) : (
                <>
                  给你的 Mac，
                  <br />
                  换上一套有时间的风景。
                </>
              )}
            </h2>
            <p className="mb-8 text-[17px] text-[#a1a1a6]">
              {t(
                '免费下载，160+ 套经典动态壁纸永久免费 · 首发早鸟价 ¥28 一次买断 4KBZ Pro 永久解锁全部旗舰专题与未来上新。',
                'Free to download with 160+ classic sets free forever · Launch Early-Bird $3.99 one-time 4KBZ Pro unlocks all flagship sets & future drops.'
              )}
            </p>
            {isNonMacDesktop && (
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-1.5 text-[12.5px] font-medium text-white/80">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400/90" />
                <span>
                  {nonMacDesktopOs === 'windows'
                    ? t('仅支持 macOS 13+ · 暂不支持 Windows', 'Built for macOS 13+ · Windows not supported')
                    : t('仅支持 macOS 13+ · 暂不支持当前桌面系统', 'Built for macOS 13+ · macOS required')}
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3.5">
              {isMobile ? (
                <button
                  type="button"
                  onClick={() => copyPageLink('cta')}
                  className="btn-shine inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-7 py-3.5 text-[15px] font-medium text-white shadow-[0_12px_34px_rgba(0,113,227,0.45)]"
                >
                  <Copy className="h-4 w-4" />
                  {t('复制 4kbz.com 去 Mac 下载', 'Copy 4kbz.com for your Mac')}
                </button>
              ) : isNonMacDesktop ? (
                <>
                  <button
                    type="button"
                    onClick={() => copyPageLink('cta')}
                    className="btn-shine inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-7 py-3.5 text-[15px] font-medium text-white shadow-[0_12px_34px_rgba(0,113,227,0.45)] transition hover:-translate-y-0.5 hover:bg-[#0077ed]"
                  >
                    <Copy className="h-4 w-4" />
                    {t('复制官网链接，留到 Mac 打开', 'Copy Link for Your Mac')}
                  </button>
                  <a
                    href={isEn ? X_URL : XHS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackNonMacSocial('cta')}
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.04] px-6 py-3.5 text-[15px] font-medium text-white transition hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/10"
                  >
                    <span>{t('去小红书看 4K 预览图', 'Follow @4kbzapp on X')}</span>
                    <ArrowUpRight className="h-4 w-4 opacity-80" />
                  </a>
                </>
              ) : (
                <>
                  <a
                    href={DMG_URL}
                    download={DMG_FILENAME}
                    onClick={() => trackEvent('web_download_dmg', { section: 'cta' })}
                    className="btn-shine inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#0071e3] px-7 py-3.5 text-[15px] font-medium text-white shadow-[0_12px_34px_rgba(0,113,227,0.45)] transition hover:-translate-y-0.5 hover:bg-[#0077ed]"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    <span>{t('免费下载 macOS 版 (.dmg)', 'Download for macOS (.dmg)')}</span>
                    <span className="shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold text-white">
                      {t('推荐', 'Recommended')}
                    </span>
                  </a>
                  <a
                    href={isEn ? X_URL : XHS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackEvent('web_social_click', {
                        target: isEn ? 'x' : 'rednote',
                        section: 'cta'
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.04] px-6 py-3.5 text-[15px] font-medium text-white transition hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/10"
                  >
                    {t('前往小红书许愿新壁纸', 'Follow @4kbzapp on X')}
                  </a>
                </>
              )}
            </div>
            {!isMobile && !isNonMacDesktop && (
              <p className="mt-4 text-[12px] leading-relaxed text-white/55">
                {t(
                  '推荐官网 .dmg（Apple 公证 · 应用内秒更、无沙盒限制） ｜ 也提供 ',
                  'Direct .dmg recommended (Apple-notarized · fastest updates) ｜ Also on '
                )}
                <a
                  href={getMasUrl(isEn)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('web_download_mas', { section: 'cta' })}
                  className="text-white/70 underline decoration-white/30 underline-offset-4 transition hover:text-white hover:decoration-white/70"
                >
                  {t('Mac App Store 沙盒版', 'Mac App Store')}
                </a>
                {t('（需等待苹果审核排期）', ' (review queue applies)')}
              </p>
            )}
            {isNonMacDesktop && (
              <p className="mt-4 text-[12.5px] text-white/50">
                {t('需要帮 Mac 先下载安装包？', 'Downloading for a Mac nearby?')}{' '}
                <a
                  href={DMG_URL}
                  download={DMG_FILENAME}
                  onClick={() => trackNonMacDmgAnyway('cta')}
                  className="text-white/70 underline decoration-white/30 underline-offset-4 transition hover:text-white hover:decoration-white/70"
                >
                  {t('仍要下载 Mac 版 .dmg', 'Download macOS .dmg anyway')}
                </a>
                <span className="mx-1.5 text-white/35">·</span>
                <a
                  href={getMasUrl(isEn)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('web_download_mas', { section: 'cta_nonmac' })}
                  className="text-white/70 underline decoration-white/30 underline-offset-4 transition hover:text-white hover:decoration-white/70"
                >
                  {t('Mac App Store 页面', 'View on Mac App Store')}
                </a>
              </p>
            )}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.09] py-8 text-[12px] text-[#6e6e73]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 sm:px-10">
          <div>
            {t(
              'Copyright © 2026–2027 4KBZ. 保留所有权利。',
              'Copyright © 2026 4KBZ Wallpaper Lab. All rights reserved.'
            )}
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[#a1a1a6]">
            {isEn ? (
              <a
                href={X_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('web_social_click', { target: 'x', section: 'footer' })}
                className="transition hover:text-white"
              >
                X @4kbzapp
              </a>
            ) : (
              <>
                <a
                  href={XHS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('web_social_click', { target: 'rednote', section: 'footer' })}
                  className="transition hover:text-white"
                >
                  小红书 @4KBZ
                </a>
                <button type="button" onClick={() => copyXhsId('footer')} className="transition hover:text-white">
                  复制小红书号 6472745886
                </button>
              </>
            )}
            <a href={publicAsset('mac-dynamic-wallpaper.html')} className="transition hover:text-white">
              {t('Mac 动态壁纸指南', 'Mac Dynamic Wallpapers')}
            </a>
            <a href={publicAsset('4k-mac-wallpapers.html')} className="transition hover:text-white">
              {t('4K 超清壁纸图鉴', '4K Wallpaper Catalog')}
            </a>
            <a href={publicAsset('terms.html')} className="transition hover:text-white">
              {t('使用条款', 'Terms')}
            </a>
            <a href={publicAsset('privacy.html')} className="transition hover:text-white">
              {t('隐私政策', 'Privacy')}
            </a>
            <a href={publicAsset('support.html')} className="transition hover:text-white">
              {t('技术支持', 'Support')}
            </a>
            <a href={publicAsset('licensing.html')} className="transition hover:text-white">
              {t('商务授权', 'Licensing')}
            </a>
            <a
              href={getMasUrl(isEn)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('web_download_mas', { section: 'footer' })}
              className="inline-flex items-center gap-1.5 transition hover:text-white"
            >
              <AppleLogoIcon className="-mt-[1px] h-[12px] w-auto shrink-0" />
              <span>{t('Mac App Store 下载', 'Mac App Store')}</span>
            </a>
            <a
              href={RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('web_social_click', { target: 'github_releases', section: 'footer' })}
              className="transition hover:text-white"
            >
              {t('GitHub Releases 备用下载', 'GitHub Releases')}
            </a>
          </div>
        </div>
      </footer>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-7 left-1/2 z-[120] -translate-x-1/2 rounded-full border border-white/15 bg-[#1d1d1f]/95 px-5 py-2.5 text-[13px] font-medium text-white shadow-2xl backdrop-blur-xl">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
