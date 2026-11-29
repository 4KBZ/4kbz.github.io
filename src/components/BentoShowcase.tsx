import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'

function AnimatedNumber({
  target,
  decimals = 0,
  suffix = '',
  countDownFrom
}: {
  target: number
  decimals?: number
  suffix?: string
  countDownFrom?: number
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const [val, setVal] = useState(countDownFrom ?? 0)

  useEffect(() => {
    if (!inView) return
    const startVal = countDownFrom ?? 0
    const dur = 1000
    const t0 = performance.now()
    let raf = 0
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur)
      const ease = 1 - Math.pow(1 - p, 4)
      setVal(startVal + (target - startVal) * ease)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [inView, target, countDownFrom])

  return (
    <div
      ref={ref}
      className="mb-3.5 bg-gradient-to-b from-white via-[#e6e7ec] to-[#7c7d85] bg-clip-text text-[46px] font-bold leading-none tracking-[-0.04em] text-transparent tabular-nums sm:text-[68px]"
    >
      {val.toFixed(decimals)}
      {suffix}
    </div>
  )
}

function TiltSpotlightCard({
  className = '',
  delay = 0,
  children
}: {
  className?: string
  delay?: number
  children: React.ReactNode
}) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [pos, setPos] = useState({ x: 50, y: 0, rx: 0, ry: 0, hover: false })

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const rx = ((y / r.height) - 0.5) * -5.5
    const ry = ((x / r.width) - 0.5) * 5.5
    setPos({ x, y, rx, ry, hover: true })
  }

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, rx: 0, ry: 0, hover: false }))}
      style={{
        transform: `perspective(1200px) rotateX(${pos.rx}deg) rotateY(${pos.ry}deg)`,
        transition: pos.hover ? 'transform 0.12s ease-out' : 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)'
      }}
      className={`relative flex flex-col justify-between overflow-hidden rounded-[30px] border border-white/[0.09] bg-gradient-to-b from-[#17171c]/95 to-[#0e0e11]/98 p-8 shadow-[0_24px_60px_rgba(0,0,0,0.45)] transition-colors duration-300 hover:border-white/20 sm:p-11 ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.hover ? 1 : 0,
          background: `radial-gradient(520px circle at ${pos.x}px ${pos.y}px, rgba(84, 168, 255, 0.14), transparent 55%)`
        }}
      />
      <div className="relative z-10 flex h-full flex-col justify-between">{children}</div>
    </motion.div>
  )
}

export function BentoShowcase() {
  return (
    <section id="overview" className="relative z-10 border-t border-white/[0.06] py-24 sm:py-32">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="mb-2.5 text-[14px] font-semibold text-[#2997ff]">原生架构</p>
          <h2 className="mb-4 text-[32px] font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-[48px]">
            小巧到几乎察觉不到。
            <br />
            清晰到每一帧都像实景。
          </h2>
          <p className="max-w-[620px] text-[16px] leading-[1.52] text-[#a1a1a6] sm:text-[19px]">
            拒绝 Electron 网页壳与常驻耗电进程，用纯粹的 SwiftUI 把 macOS 原生动态壁纸体验做到极致。
          </p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-12">
          <TiltSpotlightCard className="md:col-span-7">
            <div>
              <p className="mb-3.5 text-[13px] font-semibold text-[#a1a1a6]">原生 SwiftUI · 双架构通用</p>
              <AnimatedNumber target={3.6} decimals={1} suffix=" MB" />
              <h3 className="mb-2.5 text-[22px] font-semibold tracking-[-0.025em] text-white sm:text-[24px]">
                为 Retina 屏幕量身打造，轻若无物。
              </h3>
              <p className="text-[15px] leading-[1.6] text-[#a1a1a6]">
                100% 原生 SwiftUI 编写，原生支持 Apple Silicon 与 Intel Mac。内嵌轻量缩略图，打开 0ms 秒出图，不卡顿、不占内存。
              </p>
            </div>
          </TiltSpotlightCard>

          <TiltSpotlightCard className="md:col-span-5" delay={0.08}>
            <div>
              <p className="mb-3.5 text-[13px] font-semibold text-[#a1a1a6]">系统级原生动态</p>
              <AnimatedNumber target={0} decimals={0} suffix="%" countDownFrom={18} />
              <h3 className="mb-2.5 text-[22px] font-semibold tracking-[-0.025em] text-white sm:text-[24px]">
                退出 App，光影依然流转。
              </h3>
              <p className="text-[15px] leading-[1.6] text-[#a1a1a6]">
                直接写入 macOS 原生 .heic 太阳轨迹壁纸。设置完成后按 ⌘Q 彻底退出，桌面仍随当地日升月落自动切换。
              </p>
            </div>
          </TiltSpotlightCard>

          <TiltSpotlightCard className="md:col-span-5">
            <div>
              <p className="mb-3.5 text-[13px] font-semibold text-[#a1a1a6]">超清母片护眼调校</p>
              <AnimatedNumber target={5.5} decimals={1} suffix="K" />
              <h3 className="mb-2.5 text-[22px] font-semibold tracking-[-0.025em] text-white sm:text-[24px]">
                低饱和柔光，久看依然舒适。
              </h3>
              <p className="text-[15px] leading-[1.6] text-[#a1a1a6]">
                5504 × 3072 超清母片，针对 MacBook Pro 与 5K Studio Display 专门压低刺眼高光，写代码与设计全天护眼。
              </p>
            </div>
          </TiltSpotlightCard>

          <TiltSpotlightCard className="md:col-span-7" delay={0.08}>
            <div>
              <p className="mb-3.5 text-[13px] font-semibold text-[#a1a1a6]">无遮挡桌面预览</p>
              <h3 className="mb-2.5 text-[22px] font-semibold tracking-[-0.025em] text-white sm:text-[24px]">
                先上真桌面试看，不满意一键无损还原。
              </h3>
              <p className="text-[15px] leading-[1.6] text-[#a1a1a6]">
                点击「桌面预览」后主窗口自动隐藏，呈现完整桌面与菜单栏搭配效果；按 ESC 瞬间无损恢复你原本的壁纸。
              </p>
            </div>

            <div className="mt-7 grid min-h-[116px] place-items-center overflow-hidden rounded-[18px] border border-white/10 bg-[radial-gradient(circle_at_30%_30%,#1d4368,#0b1526_72%)] px-3 py-4">
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
                className="flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/20 bg-[#111319]/88 px-3.5 py-2 text-[11.5px] text-white shadow-[0_18px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:flex-nowrap sm:gap-3 sm:rounded-full sm:text-[12px]"
              >
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-amber-400 shadow-[0_0_10px_#fbbf24]" />
                  <span>
                    <span className="hidden sm:inline">桌面预览：</span>Vol.02 · 特卡波湖教堂
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/85">结束预览</span>
                  <span className="rounded-full bg-[#0071e3] px-3 py-1 text-[11px] font-semibold text-white shadow-[0_4px_14px_rgba(0,113,227,0.5)]">
                    确认设为壁纸
                  </span>
                </span>
              </motion.div>
            </div>
          </TiltSpotlightCard>
        </div>
      </div>
    </section>
  )
}
