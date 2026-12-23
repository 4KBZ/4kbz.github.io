import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, ChevronDown, Copy, Download, X } from 'lucide-react'
import {
  APP_VERSION,
  DMG_FILENAME,
  DMG_URL,
  XHS_URL,
  X_URL,
  formatMB,
  getMasUrl,
  publicAsset,
  wallpaperDetailHref,
  type NonMacDesktopOS,
  type WallpaperItem
} from '../types'
import { AppleLogoIcon } from './AppleLogoIcon'
import {
  getLocalizedLocation,
  getLocalizedStageDesc,
  getLocalizedStageLabel,
  getLocalizedTitle,
  useI18n
} from '../i18n'
import { trackEvent } from '../analytics'

interface Props {
  wallpapers: WallpaperItem[]
  totalCount: number
  fullLoaded: boolean
  loadingFull: boolean
  onLoadFullCatalog: () => Promise<void> | void
  onSelectForStage: (wp: WallpaperItem) => void
  isMobile: boolean
  nonMacDesktopOs: NonMacDesktopOS | null
  onCopyLink: () => void
  onNonMacDmgAnyway: (wallpaperId: string) => void
  onCopyXhsId: () => void
}

const INITIAL_VISIBLE = 12
const LOAD_MORE_STEP = 16

function WallpaperCard({
  wp,
  index,
  onOpen
}: {
  wp: WallpaperItem
  index: number
  onOpen: (wp: WallpaperItem) => void
}) {
  const { lang, t } = useI18n()
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  useEffect(() => {
    if (hoverIdx === null || wp.stages.length < 2) return
    wp.stages.forEach((s) => {
      const im = new Image()
      im.src = s.previewURL
    })
    const timer = window.setInterval(() => {
      setHoverIdx((prev) => (prev === null ? null : (prev + 1) % wp.stages.length))
    }, 1350)
    return () => window.clearInterval(timer)
  }, [hoverIdx !== null, wp.id])

  const activeStage = hoverIdx !== null ? wp.stages[hoverIdx] : null
  const isEn = lang === 'en'
  const localTitle = getLocalizedTitle(wp, lang)
  const localLoc = getLocalizedLocation(wp, lang)
  const detailHref = wallpaperDetailHref(wp.id, isEn)
  const seoImgAlt = isEn
    ? `${localTitle}${localLoc ? ` (${localLoc})` : ''} — 4K Mac ${wp.stageCount}-Stage Solar Dynamic Wallpaper | 4KBZ`
    : `${localTitle}${localLoc ? `（${localLoc}）` : ''} — 4K超清 Mac ${wp.stageCount}时段昼夜动态壁纸 | 4KBZ`

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.7, delay: (index % 3) * 0.06, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setHoverIdx(0)}
      onMouseLeave={() => setHoverIdx(null)}
      onClick={() => onOpen(wp)}
      className="group cursor-pointer"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] border border-white/[0.09] bg-[#111113] transition-all duration-500 ease-out group-hover:-translate-y-1.5 group-hover:border-white/25 group-hover:shadow-[0_26px_54px_rgba(0,0,0,0.65)]">
        <img
          src={activeStage ? activeStage.previewURL : wp.thumbURL}
          alt={seoImgAlt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        {/* Pure-white 4-point Gemini-style AI star */}
        <svg
          className="pointer-events-none absolute left-3 top-3 h-3.5 w-3.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]"
          viewBox="0 0 24 24"
          fill="rgba(255,255,255,0.92)"
          aria-label={t('AI 原创', 'AI Original')}
        >
          <path d="M12 0 Q12 12 24 12 Q12 12 12 24 Q12 12 0 12 Q12 12 12 0Z" />
        </svg>

        {/* Live hover daylight indicator */}
        <div
          className={`pointer-events-none absolute bottom-2.5 right-2.5 rounded-full border border-white/20 bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white tabular-nums backdrop-blur-md transition-all duration-300 ${
            activeStage ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
          }`}
        >
          {activeStage ? `${activeStage.time} ${getLocalizedStageLabel(activeStage, lang)}` : ''}
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2 px-1">
        <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-[#f5f5f7]">
          <a
            href={detailHref}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault()
                e.stopPropagation()
                onOpen(wp)
              } else {
                e.stopPropagation()
              }
            }}
            className="transition hover:text-white"
          >
            {localTitle}
          </a>
        </h3>
        <span className="shrink-0 text-[11.5px] tabular-nums text-[#6e6e73]">
          {wp.vol} · {wp.mode === 'appearance' ? t('浅/深双色', 'Light & Dark') : t(`${wp.stageCount} 时段`, `${wp.stageCount} stages`)}
        </span>
      </div>
      <p className="mt-0.5 px-1 text-[12.5px] text-[#6e6e73]">{localLoc}</p>
    </motion.article>
  )
}

export function WallpaperGallery({
  wallpapers,
  totalCount,
  fullLoaded,
  loadingFull,
  onLoadFullCatalog,
  onSelectForStage,
  isMobile,
  nonMacDesktopOs,
  onCopyLink,
  onNonMacDmgAnyway,
  onCopyXhsId
}: Props) {
  const { lang, isEn, t } = useI18n()
  const [filter, setFilter] = useState<'all' | '5' | '3' | 'appearance'>('all')
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE)
  const [lightboxWp, setLightboxWp] = useState<WallpaperItem | null>(null)
  const [lbStage, setLbStage] = useState(0)

  const openLightbox = (wp: WallpaperItem, _source: 'marquee' | 'grid') => {
    trackEvent('web_wallpaper_preview', { wallpaper_id: wp.id })
    setLightboxWp(wp)
  }

  const marqueeItems = (() => {
    const maxItems = 12
    if (wallpapers.length <= maxItems) return wallpapers
    const step = wallpapers.length / maxItems
    return Array.from({ length: maxItems }, (_, i) => wallpapers[Math.floor(i * step)])
  })()
  const row1 = marqueeItems.filter((_, i) => i % 2 === 0)
  const row2 = marqueeItems.filter((_, i) => i % 2 === 1)
  const row1Duration = `${Math.max(36, Math.round(row1.length * 5.2))}s`
  const row2Duration = `${Math.max(40, Math.round(row2.length * 5.8))}s`
  const hasAppearance = wallpapers.some((wp) => wp.mode === 'appearance')

  const filtered = wallpapers.filter((wp) => {
    if (filter === 'appearance') return wp.mode === 'appearance'
    if (filter === '5') return wp.mode !== 'appearance' && wp.stageCount >= 5
    if (filter === '3') return wp.mode !== 'appearance' && wp.stageCount <= 4
    return true
  })
  const visibleItems = filtered.slice(0, visibleCount)
  const displayTotal = Math.max(totalCount || 0, wallpapers.length || 164)
  const canLoadMore = visibleCount < filtered.length || !fullLoaded

  useEffect(() => {
    if (!lightboxWp) return
    setLbStage(Math.min(lightboxWp.heroIndex || 0, lightboxWp.stages.length - 1))
    lightboxWp.stages.forEach((s) => {
      const im = new Image()
      im.src = s.previewURL
    })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxWp(null)
      if (e.key === 'ArrowRight') setLbStage((p) => (p + 1) % lightboxWp.stages.length)
      if (e.key === 'ArrowLeft') setLbStage((p) => (p - 1 + lightboxWp.stages.length) % lightboxWp.stages.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxWp])

  return (
    <section id="gallery" className="relative z-10 border-t border-white/[0.06] py-24 sm:py-32">
      {/* Dual-Track Cinema Marquee Ribbon */}
      {wallpapers.length > 0 && (
        <div className="marquee-wrap mb-20 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <div
            className="mb-3.5 flex w-max gap-3.5 animate-marquee-left"
            style={{ animationDuration: row1Duration }}
          >
            {[...row1, ...row1].map((wp, i) => (
              <button
                key={`r1-${wp.id}-${i}`}
                type="button"
                onClick={() => openLightbox(wp, 'marquee')}
                className="group relative h-[126px] w-[224px] shrink-0 overflow-hidden rounded-[14px] border border-white/10 bg-[#111] transition hover:border-white/35 sm:h-[152px] sm:w-[270px]"
              >
                <img
                  src={wp.thumbURL}
                  alt={
                    isEn
                      ? `${getLocalizedTitle(wp, lang)} — 4KBZ 4K Mac Dynamic Wallpaper`
                      : `${wp.title} — 4KBZ Mac 4K 动态壁纸`
                  }
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute bottom-2 left-2.5 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-white/95 backdrop-blur-md">
                  {wp.vol} · {getLocalizedTitle(wp, lang)}
                </span>
              </button>
            ))}
          </div>

          <div
            className="flex w-max gap-3.5 animate-marquee-right"
            style={{ animationDuration: row2Duration }}
          >
            {[...row2, ...row2].map((wp, i) => (
              <button
                key={`r2-${wp.id}-${i}`}
                type="button"
                onClick={() => openLightbox(wp, 'marquee')}
                className="group relative h-[126px] w-[224px] shrink-0 overflow-hidden rounded-[14px] border border-white/10 bg-[#111] transition hover:border-white/35 sm:h-[152px] sm:w-[270px]"
              >
                <img
                  src={wp.thumbURL}
                  alt={
                    isEn
                      ? `${getLocalizedTitle(wp, lang)} — 4KBZ 4K Mac Dynamic Wallpaper`
                      : `${wp.title} — 4KBZ Mac 4K 动态壁纸`
                  }
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute bottom-2 left-2.5 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-white/95 backdrop-blur-md">
                  {wp.vol} · {getLocalizedTitle(wp, lang)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Curated Filterable Grid */}
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2.5 text-[14px] font-semibold text-[#2997ff]">
              {t('云端持续免费上新', 'Free Cloud Updates')}
            </p>
            <h2 className="text-[32px] font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-[48px]">
              {t(`精选代表作 · 客户端收录全部 ${displayTotal} 套 4K 动态壁纸。`, `Curated Highlights · All ${displayTotal} 4K Dynamic Wallpapers in the App.`)}
            </h2>
            <p className="mt-3 text-[16px] text-[#a1a1a6]">
              {t(
                `官网仅精选展示部分代表作以保证秒开体验；下载 macOS 客户端即可免费解锁全部 ${displayTotal} 套原图与持续上新。`,
                `Showing a curated selection for instant browsing — download the free macOS app to unlock all ${displayTotal} native 4K wallpapers.`
              )}
            </p>
          </div>

          <div className="inline-flex flex-wrap gap-1 rounded-full border border-white/10 bg-[#161618] p-1">
            {(
              [
                ['all', t('全部精选', 'Featured')],
                ['5', t('5 时段昼夜', '5-Stage Solar')],
                ['3', t('3 时段精选', '3-Stage Curated')],
                ...(hasAppearance ? ([['appearance', t('经典浅深', 'Light & Dark')]] as const) : [])
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setFilter(val)
                  setVisibleCount(INITIAL_VISIBLE)
                  if (!fullLoaded) {
                    void onLoadFullCatalog()
                  }
                }}
                className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition ${
                  filter === val ? 'bg-[#f5f5f7] text-black' : 'text-[#a1a1a6] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleItems.map((wp, i) => (
            <WallpaperCard key={wp.id} wp={wp} index={i} onOpen={(item) => openLightbox(item, 'grid')} />
          ))}

          {/* Dynamic-span Xiaohongshu Wish Card — fills remaining row slots seamlessly on desktop & widescreen */}
          {(() => {
            const rem4 = visibleItems.length % 4
            const xlSpan =
              rem4 === 1
                ? 'xl:col-span-3'
                : rem4 === 2
                  ? 'xl:col-span-2'
                  : rem4 === 3
                    ? 'xl:col-span-1'
                    : 'xl:col-span-4'
            const rem3 = visibleItems.length % 3
            const lgSpan = rem3 === 1 ? 'lg:col-span-2' : rem3 === 2 ? 'lg:col-span-1' : 'lg:col-span-3'
            const smSpan = visibleItems.length % 2 === 1 ? 'sm:col-span-1' : 'sm:col-span-2'

            return (
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className={`wish-card-container group relative overflow-hidden rounded-[20px] border border-dashed border-white/15 p-5 transition-all duration-500 sm:p-6 ${
                  isEn
                    ? 'bg-gradient-to-br from-[#131722]/92 via-[#101218]/92 to-[#0d1016]/95 hover:border-white/35 hover:shadow-[0_26px_60px_rgba(56,189,248,0.12)]'
                    : 'bg-gradient-to-br from-[#1b1218]/90 via-[#121218]/92 to-[#0e1118]/95 hover:border-[#ff2442]/50 hover:shadow-[0_26px_60px_rgba(255,36,66,0.12)]'
                } ${smSpan} ${lgSpan} ${xlSpan}`}
              >
                <div
                  className={`pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full blur-2xl transition-opacity duration-500 group-hover:opacity-100 ${
                    isEn
                      ? 'bg-[radial-gradient(circle,rgba(56,189,248,0.16),transparent_68%)]'
                      : 'bg-[radial-gradient(circle,rgba(255,36,66,0.18),transparent_68%)]'
                  }`}
                />

                <div className="wish-card-inner relative z-10">
                  <div className="wish-card-head min-w-0">
                    {isEn ? (
                      <div
                        aria-label="X"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[11px] border border-white/15 bg-[#111317] shadow-[0_8px_24px_rgba(255,255,255,0.12)] transition-transform duration-300 group-hover:scale-105"
                      >
                        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden="true">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                      </div>
                    ) : (
                      <img
                        src={publicAsset('xiaohongshu.png')}
                        alt="小红书 4KBZ壁纸研究所"
                        width={44}
                        height={44}
                        className="h-11 w-11 shrink-0 rounded-[11px] shadow-[0_8px_24px_rgba(255,36,66,0.35)] transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`mb-1 text-[11.5px] font-medium ${
                          isEn ? 'text-[#38bdf8]' : 'text-[#ff4d63]'
                        }`}
                      >
                        {t('每周一 · 三 · 五 持续上新', 'New Releases Every Mon · Wed · Fri')}
                      </div>
                      <h3 className="text-[17px] font-semibold leading-snug tracking-[-0.02em] text-white sm:text-[19px]">
                        {t('下一期想看哪片风景？来小红书许愿', 'Want a specific place next? Request it on X')}
                      </h3>
                      <p className="mt-1.5 max-w-[460px] text-[13px] leading-[1.58] text-[#a1a1a6]">
                        {isEn ? (
                          <>
                            Follow <strong className="font-medium text-white/90">@4kbzapp</strong> on X and reply with your favorite landmark — top picks become our next 4K solar wallpaper.
                          </>
                        ) : (
                          <>
                            关注 <strong className="font-medium text-white/90">@4KBZ壁纸研究所</strong>（号：6472745886），评论区留言灵感，高赞风景直接做成下一期 4K 动态壁纸。
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <a
                      href={isEn ? X_URL : XHS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackEvent('web_social_click', { target: isEn ? 'x' : 'rednote', section: 'gallery' })
                      }
                      className={`btn-shine inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold text-white transition hover:-translate-y-0.5 ${
                        isEn
                          ? 'bg-white/15 shadow-[0_8px_24px_rgba(255,255,255,0.12)] hover:bg-white/25'
                          : 'bg-[#ff2442] shadow-[0_8px_24px_rgba(255,36,66,0.35)] hover:bg-[#ff3652]'
                      }`}
                    >
                      <span>{t('去小红书许愿', 'Follow @4kbzapp on X')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    {!isEn && (
                      <button
                        type="button"
                        onClick={onCopyXhsId}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-[12.5px] font-medium text-white/90 transition hover:border-white/30 hover:bg-white/12"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>复制账号</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })()}
        </div>

        {/* Progressive Expand & Full-Catalog Client CTA Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-[20px] border border-white/[0.08] bg-[#111216]/90 px-6 py-5 sm:flex-row">
          <div className="text-center sm:text-left">
            <p className="text-[14px] font-medium text-white/90">
              {t(
                `当前展示 ${visibleItems.length} 套精选壁纸 · 客户端内免费提供完整 ${displayTotal} 套 4K 动态壁纸库`,
                `Showing ${visibleItems.length} curated sets · All ${displayTotal} 4K dynamic wallpapers available free in the macOS app`
              )}
            </p>
            <p className="mt-0.5 text-[12.5px] text-[#86868b]">
              {t(
                '按需展开可大幅节省网页流量与首屏等待；客户端支持高速缓存、多屏独立壁纸与 7 天自动排班。',
                'On-demand loading keeps the web experience fast — get the macOS app for multi-display & 7-day auto-scheduling.'
              )}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2.5">
            {canLoadMore && (
              <button
                type="button"
                disabled={loadingFull}
                onClick={async () => {
                  trackEvent('web_gallery_expand', { from: visibleCount })
                  if (!fullLoaded) {
                    await onLoadFullCatalog()
                  }
                  setVisibleCount((prev) => prev + LOAD_MORE_STEP)
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-[12.5px] font-medium text-white transition hover:border-white/30 hover:bg-white/12 disabled:opacity-60"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                <span>
                  {loadingFull
                    ? t('正在加载壁纸目录…', 'Loading catalog…')
                    : t(`展开更多网页预览 (+${LOAD_MORE_STEP})`, `Show More Previews (+${LOAD_MORE_STEP})`)}
                </span>
              </button>
            )}
            <a
              href={publicAsset('4k-mac-wallpapers.html')}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3.5 py-2 text-[12.5px] font-medium text-[#a1a1a6] transition hover:border-white/25 hover:text-white"
            >
              <span>{t(`全套静态目录 (${displayTotal})`, `Full Index (${displayTotal})`)}</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
            </a>
          </div>
        </div>
      </div>

      {/* Fullscreen Interactive Cinema Lightbox */}
      <AnimatePresence>
        {lightboxWp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            onClick={() => setLightboxWp(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/88 p-4 backdrop-blur-2xl sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[92vh] w-full max-w-[1120px] flex-col overflow-y-auto rounded-[22px] border border-white/15 bg-[#0e1015] shadow-[0_40px_120px_rgba(0,0,0,0.95)] sm:rounded-[26px]"
            >
              <button
                type="button"
                onClick={() => setLightboxWp(null)}
                className="absolute right-4 top-4 z-30 grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition hover:bg-white/20"
                aria-label={t('关闭', 'Close')}
              >
                <X className="h-4 w-4" />
              </button>

              {/* Interactive scrubbable 2560px canvas */}
              <div
                onMouseMove={(e) => {
                  if (lightboxWp.stages.length < 2) return
                  const r = e.currentTarget.getBoundingClientRect()
                  const ratio = Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width))
                  const target = Math.floor(ratio * lightboxWp.stages.length)
                  if (target !== lbStage) setLbStage(target)
                }}
                className="relative aspect-[16/9] w-full cursor-ew-resize overflow-hidden bg-black"
              >
                {lightboxWp.stages.map((st, idx) => (
                  <img
                    key={st.previewURL}
                    src={st.previewURL}
                    alt={`${getLocalizedTitle(lightboxWp, lang)} ${getLocalizedStageLabel(st, lang)}`}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
                    style={{ opacity: idx === lbStage ? 1 : 0 }}
                  />
                ))}
                <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/15 bg-black/55 px-3.5 py-1 text-[12px] text-white/90 backdrop-blur-md">
                  {t(
                    `左右滑动画面 · 实时切换 ${lightboxWp.stageCount} 个时段`,
                    `Move cursor horizontally · Scrub ${lightboxWp.stageCount} lighting stages`
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-7 sm:py-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-400">
                      {lightboxWp.vol}
                    </span>
                    <h3 className="text-[19px] font-semibold text-white">
                      {getLocalizedTitle(lightboxWp, lang)}
                    </h3>
                    <span className="text-[12.5px] text-[#86868b]">
                      {getLocalizedLocation(lightboxWp, lang)} · {formatMB(lightboxWp.fileSizeBytes)}
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-[#a1a1a6]">
                    {lightboxWp.stages[lbStage]?.time}{' '}
                    {lightboxWp.stages[lbStage] ? getLocalizedStageLabel(lightboxWp.stages[lbStage], lang) : ''} ·{' '}
                    {lightboxWp.stages[lbStage] ? getLocalizedStageDesc(lightboxWp.stages[lbStage], lang) : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={wallpaperDetailHref(lightboxWp.id, isEn)}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3.5 py-2 text-[12.5px] font-medium text-[#d2d2d7] transition hover:border-white/30 hover:bg-white/10 hover:text-white"
                  >
                    <span>{t('独立图集页', 'Wallpaper Page')}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-80" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectForStage(lightboxWp)
                      setLightboxWp(null)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className="rounded-full border border-white/20 px-4 py-2 text-[12.5px] font-medium text-white transition hover:bg-white/10"
                  >
                    {t('放入首页 MacBook 体验', 'Preview on Hero MacBook')}
                  </button>
                  {isMobile ? (
                    <button
                      type="button"
                      onClick={onCopyLink}
                      className="rounded-full bg-[#0071e3] px-4 py-2 text-[12.5px] font-medium text-white"
                    >
                      {t('复制链接去 Mac 下载', 'Copy Link for Mac')}
                    </button>
                  ) : nonMacDesktopOs ? (
                    <>
                      <button
                        type="button"
                        onClick={onCopyLink}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-[12.5px] font-medium text-white transition hover:bg-[#0077ed]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {t('复制链接去 Mac 下载', 'Copy Link for Mac')}
                      </button>
                      <a
                        href={DMG_URL}
                        download={DMG_FILENAME}
                        onClick={() => onNonMacDmgAnyway(lightboxWp.id)}
                        className="px-1.5 text-[12px] text-white/55 underline decoration-white/25 underline-offset-4 transition hover:text-white/90 hover:decoration-white/70"
                      >
                        {t('仍要下载 .dmg', 'Download .dmg')}
                      </a>
                      <a
                        href={getMasUrl(isEn)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent('web_download_mas', {
                            section: 'lightbox_nonmac',
                            wallpaper_id: lightboxWp.id
                          })
                        }
                        className="px-1.5 text-[12px] text-white/55 underline decoration-white/25 underline-offset-4 transition hover:text-white/90 hover:decoration-white/70"
                      >
                        {t('Mac App Store', 'Mac App Store')}
                      </a>
                    </>
                  ) : (
                    <>
                      <a
                        href={DMG_URL}
                        download={DMG_FILENAME}
                        onClick={() =>
                          trackEvent('web_download_dmg', {
                            section: 'lightbox',
                            wallpaper_id: lightboxWp.id
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-[12.5px] font-medium text-white transition hover:bg-[#0077ed]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {t('在客户端免费一键设置', 'Apply Free in macOS App')}
                      </a>
                      <a
                        href={getMasUrl(isEn)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent('web_download_mas', {
                            section: 'lightbox',
                            wallpaper_id: lightboxWp.id
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-4 py-2 text-[12.5px] font-semibold text-[#111113] transition hover:bg-white"
                      >
                        <AppleLogoIcon className="-mt-[1px] h-[13.5px] w-auto shrink-0" />
                        <span>{t('Mac App Store 下载', 'Mac App Store')}</span>
                      </a>
                    </>
                  )}
                </div>
              </div>

              {/* Stage Pills Row */}
              <div className="flex flex-wrap gap-1.5 border-t border-white/[0.08] bg-black/30 px-5 py-3 sm:px-7">
                {lightboxWp.stages.map((st, idx) => (
                  <button
                    key={st.time + idx}
                    type="button"
                    onClick={() => setLbStage(idx)}
                    className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                      idx === lbStage
                        ? 'bg-[#f5f5f7] text-black'
                        : 'bg-white/[0.06] text-[#a1a1a6] hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    <span className="mr-1.5 tabular-nums opacity-70">{st.time}</span>
                    {getLocalizedStageLabel(st, lang)}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
