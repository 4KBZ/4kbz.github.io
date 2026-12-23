import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { MoveHorizontal } from 'lucide-react'
import type { WallpaperItem } from '../types'
import { getLocalizedLocation, getLocalizedStageLabel, getLocalizedTitle, useI18n } from '../i18n'

interface Props {
  wallpapers: WallpaperItem[]
}

export function DayNightCurtain({ wallpapers }: Props) {
  const { lang, isEn, t } = useI18n()
  const featured = wallpapers.slice(0, 5)
  const [idx, setIdx] = useState(0)
  const [split, setSplit] = useState(50)
  const [isDragging, setIsDragging] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)
  const [isInView, setIsInView] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const item = featured[idx] ?? wallpapers[0]
  const dayIdx = (item?.stages.length ?? 0) >= 4 ? 1 : 0
  const dayStage = item?.stages[dayIdx] ?? item?.stages[0]
  const nightStage = item?.stages[(item?.stages.length ?? 1) - 1]

  // Only animate auto-sway when the curtain section is actually in the viewport
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([entry]) => setIsInView(Boolean(entry?.isIntersecting)),
      { rootMargin: '120px 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [item?.id])

  // Gentle demo sway before user interacts (paused whenever offscreen)
  useEffect(() => {
    if (hasInteracted || !isInView) return
    let raf = 0
    const t0 = performance.now()
    const sway = (now: number) => {
      const s = (now - t0) * 0.001
      setSplit(50 + Math.sin(s * 0.9) * 20)
      raf = requestAnimationFrame(sway)
    }
    raf = requestAnimationFrame(sway)
    return () => cancelAnimationFrame(raf)
  }, [hasInteracted, isInView])

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = Math.max(4, Math.min(96, ((clientX - rect.left) / rect.width) * 100))
    setSplit(pct)
  }

  if (!item || !dayStage || !nightStage) return null

  return (
    <section id="curtain" className="relative z-10 border-t border-white/[0.06] py-24 sm:py-32">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <div>
            <p className="mb-2.5 text-[14px] font-semibold text-[#2997ff]">
              {t('同一片风景 · 两种时空', 'Same Landscape · Two Worlds')}
            </p>
            <h2 className="text-[32px] font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-[48px]">
              {isEn ? (
                <>
                  Slide across the screen.
                  <br />
                  Watch day turn to night.
                </>
              ) : (
                <>
                  划开屏幕，
                  <br />
                  一眼看懂白昼与极夜。
                </>
              )}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {featured.map((wp, i) => (
              <button
                key={wp.id}
                type="button"
                onClick={() => setIdx(i)}
                className={`rounded-full px-4 py-2 text-[12.5px] font-medium transition ${
                  i === idx
                    ? 'bg-[#f5f5f7] text-black shadow-[0_2px_14px_rgba(255,255,255,0.22)]'
                    : 'border border-white/10 bg-[#141418] text-[#a1a1a6] hover:border-white/25 hover:text-white'
                }`}
              >
                {getLocalizedTitle(wp, lang)}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Interactive Split-Curtain Stage */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          ref={containerRef}
          onMouseEnter={() => setHasInteracted(true)}
          onMouseMove={(e) => {
            setHasInteracted(true)
            updateFromClientX(e.clientX)
          }}
          onPointerDown={(e) => {
            setHasInteracted(true)
            setIsDragging(true)
            updateFromClientX(e.clientX)
          }}
          onPointerMove={(e) => {
            if (isDragging) updateFromClientX(e.clientX)
          }}
          onPointerUp={() => setIsDragging(false)}
          className="group relative aspect-[16/9] w-full cursor-ew-resize select-none overflow-hidden rounded-[26px] border border-white/15 bg-[#0a0c10] shadow-[0_40px_110px_rgba(0,0,0,0.88)]"
        >
          {/* Right Base Layer: Midnight / Night */}
          <img
            src={nightStage.previewURL}
            alt={`${item.title} ${nightStage.label}`}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />

          {/* Left Clipped Layer: Day */}
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
          >
            <img
              src={dayStage.previewURL}
              alt={`${item.title} ${dayStage.label}`}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Left / Right Floating Time Tags */}
          <div className="pointer-events-none absolute left-5 top-5 z-20 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3.5 py-1.5 text-[12px] font-medium text-white backdrop-blur-xl">
            <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_#fcd34d]" />
            <span className="tabular-nums">{dayStage.time}</span>
            <span>{getLocalizedStageLabel(dayStage, lang)}</span>
          </div>

          <div className="pointer-events-none absolute right-5 top-5 z-20 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3.5 py-1.5 text-[12px] font-medium text-white backdrop-blur-xl">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span className="tabular-nums">{nightStage.time}</span>
            <span>{getLocalizedStageLabel(nightStage, lang)}</span>
          </div>

          {/* Glowing Laser Divider + Handle */}
          <div
            className="pointer-events-none absolute inset-y-0 z-30 w-[2px] -translate-x-1/2 bg-gradient-to-b from-white/30 via-white to-white/30 shadow-[0_0_24px_rgba(255,255,255,0.85)]"
            style={{ left: `${split}%` }}
          >
            <div className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/65 text-white shadow-[0_8px_30px_rgba(0,0,0,0.75)] backdrop-blur-xl transition-transform duration-200 group-hover:scale-110">
              <MoveHorizontal className="h-4 w-4" />
            </div>
          </div>

          {/* Bottom Caption Bar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between bg-gradient-to-t from-black/75 via-black/30 to-transparent px-6 pb-5 pt-14 text-[13px] text-white/85">
            <div>
              <span className="mr-2 font-semibold text-white">
                {item.vol} · {getLocalizedTitle(item, lang)}
              </span>
              <span className="hidden text-white/65 sm:inline">{getLocalizedLocation(item, lang)}</span>
            </div>
            <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11.5px] text-white/75 backdrop-blur-md">
              {t('移动鼠标或左右拖动光幕', 'Move cursor or drag to reveal')}
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
