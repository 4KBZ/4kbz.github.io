#!/usr/bin/env node
/**
 * Build-time SEO & GEO Static Pre-renderer for 4KBZ (https://4kbz.com)
 *
 * Runs automatically right after `vite build`:
 * 1. Injects Chinese static SEO HTML + JSON-LD (@graph: Organization, WebSite, SoftwareApplication, FAQPage, ItemList) into dist/index.html
 * 2. Generates English canonical homepage dist/en/index.html with rewritten relative asset paths, English JSON-LD, and hreflang parity
 * 3. Generates 2 high-intent Chinese SEO pillar pages:
 *    - dist/mac-dynamic-wallpaper.html (targets: mac 壁纸, mac 动态壁纸, macbook 壁纸, .heic 太阳轨迹动态壁纸)
 *    - dist/4k-mac-wallpapers.html     (targets: 4k壁纸, 4k超清壁纸, 电脑4k桌面壁纸, mac 4k壁纸)
 * 4. Generates 2N individual wallpaper detail pages:
 *    - dist/wallpapers/<id>.html       (zh-CN)
 *    - dist/en/wallpapers/<id>.html    (en)
 * 5. Generates dist/sitemap.xml (with Google Image Sitemap <image:image> + xhtml:link hreflang), dist/robots.txt, dist/llms.txt, and IndexNow key file.
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const DIST_DIR = path.join(ROOT_DIR, 'dist')
const PUBLIC_DIR = path.join(ROOT_DIR, 'public')

const SITE_ORIGIN = 'https://4kbz.com'
const CNAME_DOMAIN = '4kbz.com'
const UMAMI_DOMAINS = '4kbz.com,www.4kbz.com,4kbz.github.io'
const INDEXNOW_KEY = '4kbz8f6d2e9a1c4b7e3f5a0d9c8b2e1f'
const XHS_URL = 'https://www.xiaohongshu.com/user/profile/64e3f408000000000100f834'
const X_URL = 'https://x.com/4kbzapp'
const GITHUB_ORG_URL = 'https://github.com/4KBZ'
const GITHUB_REPO_URL = 'https://github.com/4KBZ/4kbz.github.io'
const GITHUB_STUDIO_URL = 'https://github.com/4KBZ/wallpaper-studio'
const RELEASES_URL = 'https://github.com/4KBZ/4kbz.github.io/releases/latest'
const MAS_URL_CN = 'https://apps.apple.com/cn/app/4kbz/id6840560862?mt=12'
const MAS_URL_US = 'https://apps.apple.com/us/app/4kbz/id6840560862?mt=12'
const UMAMI_WEBSITE_ID = 'dcc2b58e-9444-4478-8a66-c0c48493c877'

function getMasUrl(isEn) {
  return isEn ? MAS_URL_US : MAS_URL_CN
}

const APPLE_LOGO_SVG =
  '<svg viewBox="0 0 384 512" fill="currentColor" aria-hidden="true" style="height:15px;width:auto;flex-shrink:0;margin-top:-1.5px"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>'

const FAQS = [
  {
    qZh: '设置完壁纸后，需要一直开着 4KBZ 吗？',
    aZh: '不需要。4KBZ 默认将完整的 .heic 原生动态壁纸直接交给 macOS 系统墙纸引擎，设置完成后按 ⌘Q 退出应用，桌面仍会随每天的日升月落自动切换，零后台占用。',
    qEn: 'Do I need to keep 4KBZ running in the background?',
    aEn: 'No. By default, 4KBZ hands the native solar .heic wallpaper directly to macOS. You can quit with ⌘Q right after applying — your desktop keeps shifting from dawn to midnight with zero background CPU or memory usage.'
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

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function formatMB(bytes = 0) {
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function titleFromSlug(id = '') {
  const cleaned = id.replace(/^vol\d+[_-]?/i, '')
  if (!cleaned) return id
  return cleaned
    .split(/[_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function getEnTitle(wp) {
  return wp.titleEn || titleFromSlug(wp.id)
}

function getEnLocation(wp) {
  return wp.locationEn || wp.location || ''
}

function getEnSubtitle(wp) {
  return (
    wp.subtitleEn ||
    `${wp.stageCount} solar-dynamic lighting stages · Shifts naturally from dawn to midnight on macOS`
  )
}

function getStageLabelEn(stage) {
  if (stage.labelEn) return stage.labelEn
  const lbl = stage.label || ''
  if (lbl.includes('极光')) return 'Midnight Aurora'
  if (lbl.includes('银河')) return 'Milky Way'
  const h = stage.hour ?? parseInt((stage.time || '12:00').split(':')[0], 10)
  if (h >= 4 && h < 8) return 'Soft Dawn'
  if (h >= 8 && h < 11) return 'Soft Daylight'
  if (h >= 11 && h < 16) return 'Crisp Midday'
  if (h >= 16 && h < 19.5) return 'Golden Sunset'
  if (h >= 19.5 && h < 22) return 'Blue Hour'
  return 'Quiet Midnight'
}

function getStageDescEn(stage) {
  if (stage.descEn) return stage.descEn
  return 'Low-glare eye-comfort 4K grading tailored for MacBook Retina & 5K displays'
}

function classifyWallpaperTheme(wp) {
  const hay = `${wp.id} ${wp.title} ${wp.location} ${wp.subtitle}`.toLowerCase()
  if (/中国|新疆|四川|云南|西藏|安徽|吉林|广西|湖南|呼伦贝尔|秦皇岛|九寨沟|赛里木|黄山|长白|贡嘎|禾木|纳木错|张家界|漓江|洱海|元阳|莫日格勒/.test(hay)) {
    return 'china'
  }
  if (/城堡|合掌|教堂|球场|科莫|贝拉焦|白川乡|新天鹅堡|特卡波|劳特布龙嫩|neuschwanstein|shirakawago|como|tekapo|stadion/.test(hay)) {
    return 'heritage'
  }
  if (/峡湾|海岸|海滩|黑沙滩|灯塔|圣托里尼|大瑟尔|夏威夷|圣灵群岛|米尔福德|吕瑟|布道石|lofoten|coast|fjord|beach|faroe|santorini|freycinet|big_sur/.test(hay)) {
    return 'coast'
  }
  if (/雪山|冰|峰|阿尔卑斯|富士山|马特洪|多洛米蒂|梦莲湖|格林德瓦|百内|贝加尔|乞力马扎罗|fuji|matterhorn|snow|baikal|moraine|seceda|funes|kilimanjaro|grindelwald|paine/.test(hay)) {
    return 'alpine'
  }
  return 'wilderness'
}

const THEME_GROUPS = [
  {
    key: 'china',
    titleZh: '大美中国山河 4K 壁纸',
    descZh: '从川西贡嘎雪山、九寨沟五花海、新疆赛里木湖与禾木雪村，到黄山冬雪云海与纳木错星空。',
    titleEn: 'Iconic Landscapes of China'
  },
  {
    key: 'alpine',
    titleZh: '世界雪山冰川与高山湖泊 4K 壁纸',
    descZh: '马特洪峰、河口湖富士山倒影、加拿大梦莲湖十峰谷、多洛米蒂与贝加尔湖蓝冰。',
    titleEn: 'Alpine Peaks & Glacial Lakes'
  },
  {
    key: 'coast',
    titleZh: '极地峡湾与海岸奇观 4K 壁纸',
    descZh: '挪威罗弗敦极光峡湾、冰岛黑沙滩与教堂山瀑布、加州一号公路大瑟尔、夏威夷纳帕利海岸。',
    titleEn: 'Fjords, Islands & Dramatic Coasts'
  },
  {
    key: 'heritage',
    titleZh: '童话古堡与人文秘境 4K 壁纸',
    descZh: '德国新天鹅堡秋林、白川乡合掌村冬雪点灯、意大利科莫湖、新西兰特卡波湖星空教堂。',
    titleEn: 'Fairytale Castles & Cultural Havens'
  },
  {
    key: 'wilderness',
    titleZh: '旷野大漠与暗夜护眼 4K 壁纸',
    descZh: '乌尤尼天空之镜、优胜美地酋长岩、纪念碑谷、亚利桑那马蹄湾、北海道美瑛雪原孤树。',
    titleEn: 'Deserts, Canyons & Dark-Mode Minimalism'
  }
]

function loadCatalog() {
  const candidates = [
    path.join(DIST_DIR, 'catalog.json'),
    path.join(PUBLIC_DIR, 'catalog.json'),
    path.join(ROOT_DIR, '..', 'dist', 'site', 'catalog.json')
  ]
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const raw = JSON.parse(fs.readFileSync(p, 'utf8'))
      const base = raw.baseURL
        ? raw.baseURL.endsWith('/')
          ? raw.baseURL
          : raw.baseURL + '/'
        : `${SITE_ORIGIN}/`
      const resolveUrl = (u) => (/^https?:\/\//i.test(u) ? u : base + String(u).replace(/^\.?\//, ''))
      const wallpapers = (raw.wallpapers || []).map((wp) => ({
        ...wp,
        absThumbURL: resolveUrl(wp.thumbURL),
        stages: (wp.stages || []).map((s) => ({
          ...s,
          absPreviewURL: resolveUrl(s.previewURL)
        }))
      }))
      return {
        ...raw,
        baseURL: base,
        wallpapers
      }
    }
  }
  throw new Error('catalog.json not found in dist/ or public/')
}

function renderJsonLdScript(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
}

function buildHomeJsonLd({ catalog, showcaseWallpapers, lang, appVersion, dmgUrl }) {
  const isEn = lang === 'en'
  const pageUrl = isEn ? `${SITE_ORIGIN}/en/` : `${SITE_ORIGIN}/`
  const count = catalog.wallpapers.length
  const showcaseList = showcaseWallpapers || selectHomepageShowcase(catalog.wallpapers)

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_ORIGIN}/#organization`,
        name: isEn ? '4KBZ Wallpaper Lab' : '4KBZ 壁纸研究所',
        alternateName: ['4KBZ', '4KBZ壁纸', '4KBZ 壁纸研究所', '4KBZ Wallpaper Lab', '4KBZ Mac Wallpaper'],
        url: `${SITE_ORIGIN}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_ORIGIN}/apple-touch-icon.png`
        },
        description: isEn
          ? 'Independent macOS studio crafting native SwiftUI 4K solar-dynamic .heic wallpapers for MacBook Retina and 5K displays.'
          : '专注 Mac 原生 4K 随时间变幻动态壁纸（.heic 太阳轨迹）与极简护眼桌面美学的独立工作室。',
        sameAs: [GITHUB_ORG_URL, GITHUB_REPO_URL, GITHUB_STUDIO_URL, XHS_URL, X_URL, MAS_URL_CN, MAS_URL_US]
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_ORIGIN}/#website`,
        url: `${SITE_ORIGIN}/`,
        name: isEn ? '4KBZ — 4K Dynamic Wallpapers for Mac' : '4KBZ 壁纸研究所 — Mac 4K 动态壁纸与超清桌面壁纸',
        alternateName: ['4KBZ', '4KBZ壁纸', '4KBZ Wallpaper Lab'],
        inLanguage: ['zh-CN', 'en'],
        publisher: { '@id': `${SITE_ORIGIN}/#organization` }
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_ORIGIN}/#software`,
        name: '4KBZ',
        alternateName: isEn
          ? '4KBZ — 4K Solar Dynamic Wallpapers for Mac'
          : '4KBZ 壁纸研究所 — Mac 原生 4K 动态壁纸软件',
        applicationCategory: 'DesktopEnhancementApplication',
        applicationSubCategory: isEn ? 'Mac Wallpaper App' : 'Mac 动态壁纸软件',
        operatingSystem: 'macOS 13.0+',
        softwareVersion: appVersion,
        downloadUrl: dmgUrl,
        installUrl: getMasUrl(isEn),
        fileSize: '6.1 MB',
        isAccessibleForFree: true,
        inLanguage: ['zh-CN', 'en'],
        author: { '@id': `${SITE_ORIGIN}/#organization` },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: isEn ? 'USD' : 'CNY',
          availability: 'https://schema.org/InStock'
        },
        description: isEn
          ? `Free native SwiftUI macOS wallpaper app with ${count}+ original 4K solar-dynamic .heic wallpapers that shift naturally from dawn to midnight with zero background CPU.`
          : `免费纯原生 SwiftUI 打造的 macOS 4K 动态壁纸客户端，内置 ${count}+ 套随日升月落自动变幻的苹果原生 .heic 昼夜动态壁纸与 4K 超清桌面壁纸，退出 App 零后台耗电。`,
        featureList: isEn
          ? [
              `${count}+ original 4K solar-dynamic .heic wallpapers (5 lighting stages from dawn to midnight)`,
              'Zero background CPU/RAM drain — powered natively by macOS solar wallpaper engine',
              '6.1 MB pure SwiftUI universal binary, Apple Developer ID notarized',
              '7-day weekly wallpaper schedule, multi-monitor support & local .heic import'
            ]
          : [
              `内置 ${count}+ 套原创 4K 超清昼夜动态壁纸（清晨/正午/日落/蓝调/午夜 5 时段）`,
              '基于苹果 macOS 原生 .heic 太阳轨迹引擎，退出 App 零后台 CPU 与内存占用',
              '纯原生 SwiftUI 构建仅 6.1 MB，通过 Apple 公证签名，支持每周 7 天排班与多屏独立壁纸',
              '人工低饱和护眼柔光调校，完美适配 MacBook Air/Pro Retina 与 Studio Display 5K 屏幕'
            ],
        screenshot: catalog.wallpapers[0]?.stages?.[4]?.absPreviewURL || catalog.wallpapers[0]?.absThumbURL
      },
      {
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faqpage`,
        url: pageUrl,
        inLanguage: isEn ? 'en' : 'zh-CN',
        mainEntity: FAQS.map((f) => ({
          '@type': 'Question',
          name: isEn ? f.qEn : f.qZh,
          acceptedAnswer: {
            '@type': 'Answer',
            text: isEn ? f.aEn : f.aZh
          }
        }))
      },
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#catalog`,
        name: isEn
          ? `Curated Highlights from ${count} Original 4K Solar-Dynamic Mac Wallpapers`
          : `${count} 套原创 Mac 4K 昼夜动态壁纸精选代表作`,
        numberOfItems: showcaseList.length,
        itemListElement: showcaseList.map((wp, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: isEn ? `${wp.vol} ${getEnTitle(wp)}` : `${wp.vol} ${wp.title}`,
          url: isEn ? `${SITE_ORIGIN}/en/wallpapers/${wp.id}.html` : `${SITE_ORIGIN}/wallpapers/${wp.id}.html`,
          image: wp.stages?.[wp.heroIndex]?.absPreviewURL || wp.absThumbURL
        }))
      }
    ]
  }
}

function selectHomepageShowcase(wallpapers = []) {
  if (wallpapers.length <= 24) return wallpapers
  const picked = []
  const seen = new Set()
  const add = (wp) => {
    if (wp && !seen.has(wp.id)) {
      seen.add(wp.id)
      picked.push(wp)
    }
  }

  // 1. Always preserve first 6 sets for Hero featured pills & DayNightCurtain parity
  wallpapers.slice(0, 6).forEach(add)

  // 2. Include signature iconic sets by ID substring if present
  const signatureTokens = [
    'shanghai_lujiazui',
    'forbidden_city',
    'apple_park',
    'jiuzhaigou',
    'sayram',
    'dolomites_funes',
    'shirakawago',
    'lenggacuo',
    'hemu',
    'huangshan'
  ]
  for (const tok of signatureTokens) {
    if (picked.length >= 12) break
    const hit = wallpapers.find((w) => w.id.includes(tok))
    if (hit) add(hit)
  }

  // 3. Include 6 Classic Light & Dark appearance sets so the tab has a rich curated grid
  wallpapers
    .filter((w) => w.mode === 'appearance')
    .slice(0, 6)
    .forEach(add)

  // 4. Include 6 3-stage sets so the 3-stage tab has a rich curated grid
  wallpapers
    .filter((w) => w.mode !== 'appearance' && (w.stageCount || 5) <= 4)
    .slice(0, 6)
    .forEach(add)

  // 5. Top up to 24 with remaining 5-stage solar sets
  for (const wp of wallpapers) {
    if (picked.length >= 24) break
    add(wp)
  }
  return picked
}

function buildHomeStaticRootHtml({ catalog, showcaseWallpapers, lang, appVersion, dmgUrl }) {
  const isEn = lang === 'en'
  const count = catalog.wallpapers.length
  const list = showcaseWallpapers || selectHomepageShowcase(catalog.wallpapers)
  const prefix = isEn ? '../' : './'
  const wpPrefix = './wallpapers/'

  const heroThumbUrl = list[0]?.absThumbURL || list[0]?.stages?.[0]?.absPreviewURL || ''

  if (isEn) {
    return `
      <div id="instant-hero-shell" aria-hidden="true">
        ${heroThumbUrl ? `<img class="ih-bg" src="${escapeHtml(heroThumbUrl)}" alt="" fetchpriority="high" decoding="sync" />` : ''}
        <div class="ih-scrim"></div>
        <div class="ih-inner">
          <div class="ih-pill">4KBZ Wallpaper Lab · Native 4K Dynamic Wallpapers for Mac</div>
          <div class="ih-title">Your Mac Desktop,<br />Alive with Time.</div>
          <p class="ih-sub">Free 4K solar-dynamic wallpapers crafted for MacBook Retina &amp; 5K displays.<br />Just 6.1 MB — keeps shifting from dawn to midnight even after you quit.</p>
          <a class="ih-cta" href="${escapeHtml(dmgUrl)}">Download for macOS (.dmg)</a>
        </div>
      </div>
      <div id="seo-fallback" class="mx-auto max-w-[1200px] px-6 py-16 text-[#f5f5f7]">
        <header class="mb-12">
          <p class="text-sm font-medium text-sky-400">4KBZ Wallpaper Lab · Native macOS App v${escapeHtml(appVersion)}</p>
          <h1 class="mt-2 text-4xl font-bold tracking-tight">4KBZ — Free 4K Solar Dynamic Wallpapers for Mac</h1>
          <p class="mt-4 max-w-2xl text-base text-[#a1a1a6]">
            Free native SwiftUI macOS client featuring ${count} original 4K solar-dynamic <code>.heic</code> desktop wallpapers crafted for MacBook Pro, MacBook Air Retina, and 5K Studio Display. Just 6.1 MB — shifts naturally from dawn to midnight with zero background CPU drain after quitting.
          </p>
          <p class="mt-5 flex flex-wrap gap-4 text-sm">
            <a href="${escapeHtml(dmgUrl)}">Download 4KBZ for macOS (.dmg)</a>
            <a href="${escapeHtml(MAS_URL_US)}" target="_blank" rel="noopener noreferrer">Download on Mac App Store</a>
            <a href="../">中文版官网 (4KBZ 壁纸研究所)</a>
            <a href="../mac-dynamic-wallpaper.html">Mac Dynamic Wallpaper Guide</a>
            <a href="../4k-mac-wallpapers.html">Browse Full 4K Wallpaper Catalog (${count} Sets)</a>
          </p>
        </header>
        <section aria-label="Curated 4K Solar-Dynamic Wallpaper Highlights">
          <h2 class="mb-6 text-2xl font-semibold">Curated Highlights from ${count} Original 4K Solar-Dynamic Mac Wallpapers</h2>
          <ul>
            ${list
              .map((wp) => {
                const title = getEnTitle(wp)
                const loc = getEnLocation(wp)
                return `<li><a href="${wpPrefix}${escapeHtml(wp.id)}.html">${escapeHtml(wp.vol)} · ${escapeHtml(title)}</a> — ${escapeHtml(loc)} (${wp.stageCount} solar stages)</li>`
              })
              .join('\n')}
          </ul>
          <p><a href="../4k-mac-wallpapers.html">View all ${count} 4K Mac dynamic wallpapers →</a></p>
        </section>
        <section aria-label="Frequently Asked Questions" class="mt-14">
          <h2 class="mb-4 text-2xl font-semibold">Frequently Asked Questions</h2>
          ${FAQS.map((f) => `<article class="mb-4"><h3>${escapeHtml(f.qEn)}</h3><p>${escapeHtml(f.aEn)}</p></article>`).join('\n')}
        </section>
      </div>`
  }

  return `
    <div id="instant-hero-shell" aria-hidden="true">
      ${heroThumbUrl ? `<img class="ih-bg" src="${escapeHtml(heroThumbUrl)}" alt="" fetchpriority="high" decoding="sync" />` : ''}
      <div class="ih-scrim"></div>
      <div class="ih-inner">
        <div class="ih-pill">4KBZ 壁纸研究所 · Mac 原生 4K 动态壁纸软件</div>
        <div class="ih-title">你的桌面，<br />从此有昼夜。</div>
        <p class="ih-sub">专为 Mac Retina 与 5K 屏幕打造的免费 4K 超清昼夜动态壁纸。<br />轻至 6.1 MB，退出 App 依然随日升月落自然流转。</p>
        <a class="ih-cta" href="${escapeHtml(dmgUrl)}">免费下载 macOS 版 (.dmg)</a>
      </div>
    </div>
    <div id="seo-fallback" class="mx-auto max-w-[1200px] px-6 py-16 text-[#f5f5f7]">
      <header class="mb-12">
        <p class="text-sm font-medium text-sky-400">4KBZ 壁纸研究所 · 纯原生 macOS 客户端 v${escapeHtml(appVersion)}</p>
        <h1 class="mt-2 text-4xl font-bold tracking-tight">4KBZ 壁纸研究所 — 免费 Mac 4K 动态壁纸软件与超清电脑桌面壁纸</h1>
        <p class="mt-4 max-w-2xl text-base text-[#a1a1a6]">
          专为 MacBook Air、MacBook Pro Retina 与 5K Studio Display 打造的免费原生 macOS 4K 昼夜动态壁纸客户端。精选 ${count} 套苹果原生 <code>.heic</code> 太阳轨迹动态壁纸与 4K 超清风景壁纸，轻至 6.1 MB，设置后退出 App 依然随当地日出日落自然切换，零后台 CPU 与内存占用。
        </p>
        <nav class="mt-5 flex flex-wrap gap-4 text-sm" aria-label="核心栏目导航">
          <a href="${escapeHtml(dmgUrl)}">免费下载 4KBZ macOS 客户端 (.dmg)</a>
          <a href="${escapeHtml(MAS_URL_CN)}" target="_blank" rel="noopener noreferrer">Mac App Store 下载</a>
          <a href="${prefix}mac-dynamic-wallpaper.html">Mac 原生动态壁纸指南</a>
          <a href="${prefix}4k-mac-wallpapers.html">4K 超清桌面壁纸全集（${count} 套）</a>
          <a href="./en/">English Version</a>
          <a href="${prefix}privacy.html">隐私政策</a>
          <a href="${prefix}support.html">技术支持</a>
        </nav>
      </header>
      <section aria-label="精选 Mac 4K 昼夜动态壁纸代表作">
        <h2 class="mb-6 text-2xl font-semibold">精选 ${count} 套原创 Mac 4K 昼夜动态壁纸与超清桌面壁纸</h2>
        <ul>
          ${list
            .map(
              (wp) =>
                `<li><a href="${wpPrefix}${escapeHtml(wp.id)}.html">${escapeHtml(wp.vol)} · ${escapeHtml(wp.title)} 4K Mac 动态壁纸</a> — ${escapeHtml(wp.location)} · ${escapeHtml(wp.subtitle)}</li>`
            )
            .join('\n')}
        </ul>
        <p><a href="${prefix}4k-mac-wallpapers.html">浏览全部 ${count} 套 4K 超清壁纸完整图鉴 →</a></p>
      </section>
      <section aria-label="常见问题" class="mt-14">
        <h2 class="mb-4 text-2xl font-semibold">关于 4KBZ 与 Mac 动态壁纸的常见问题</h2>
        ${FAQS.map((f) => `<article class="mb-4"><h3>${escapeHtml(f.qZh)}</h3><p>${escapeHtml(f.aZh)}</p></article>`).join('\n')}
      </section>
    </div>`
}

function sharedEditorialCss() {
  return `
    :root {
      color-scheme: dark;
      --bg: #05070b;
      --surface: rgba(255, 255, 255, 0.04);
      --surface-hover: rgba(255, 255, 255, 0.075);
      --border: rgba(255, 255, 255, 0.1);
      --text: #f5f5f7;
      --muted: #a1a1a6;
      --subtle: #6e6e73;
      --blue: #0071e3;
      --blue-hover: #0077ed;
      --accent: #38bdf8;
    }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      background: radial-gradient(ellipse 90% 45% at 50% -8%, rgba(0, 113, 227, 0.18), rgba(139, 126, 248, 0.07) 48%, transparent 75%), var(--bg);
      color: var(--text);
      line-height: 1.68;
      -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; text-decoration: none; }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 50;
      height: 50px;
      background: rgba(5, 7, 11, 0.74);
      backdrop-filter: saturate(180%) blur(20px);
      -webkit-backdrop-filter: saturate(180%) blur(20px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .topbar-inner {
      max-width: 1280px;
      height: 100%;
      margin: 0 auto;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      font-weight: 650;
      font-size: 15.5px;
      letter-spacing: -0.02em;
    }
    .brand img { border-radius: 6px; }
    .topnav {
      display: flex;
      align-items: center;
      gap: 18px;
      font-size: 12.5px;
      color: var(--muted);
    }
    .topnav a:hover { color: #fff; }
    .pill-cta {
      background: var(--blue);
      color: #fff !important;
      padding: 5px 14px;
      border-radius: 999px;
      font-weight: 500;
      font-size: 12px;
      transition: background 0.2s ease;
    }
    .pill-cta:hover { background: var(--blue-hover); }
    .lang-pill {
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.05);
      padding: 4px 11px;
      border-radius: 999px;
      font-size: 11.5px;
      color: rgba(255, 255, 255, 0.88);
    }
    .lang-pill:hover { border-color: rgba(255, 255, 255, 0.35); color: #fff; }
    .container {
      max-width: 1240px;
      margin: 0 auto;
      padding: 40px 24px 96px;
    }
    .breadcrumb {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      color: var(--subtle);
      margin-bottom: 24px;
    }
    .breadcrumb a { color: var(--muted); }
    .breadcrumb a:hover { color: #fff; }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 13px;
      border-radius: 999px;
      border: 1px solid rgba(56, 189, 248, 0.28);
      background: rgba(56, 189, 248, 0.09);
      color: #7dd3fc;
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 14px;
    }
    h1 {
      font-size: clamp(28px, 4.4vw, 48px);
      line-height: 1.12;
      letter-spacing: -0.03em;
      margin: 0 0 14px;
      font-weight: 750;
    }
    .lead {
      font-size: clamp(15px, 1.6vw, 18px);
      color: var(--muted);
      max-width: 780px;
      margin: 0 0 26px;
    }
    .cta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      margin-bottom: 36px;
    }
    .btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--blue);
      color: #fff;
      padding: 12px 24px;
      border-radius: 999px;
      font-size: 14.5px;
      font-weight: 550;
      box-shadow: 0 12px 32px rgba(0, 113, 227, 0.38);
      border: none;
      cursor: pointer;
      transition: transform 0.2s ease, background 0.2s ease;
    }
    .btn-primary:hover { background: var(--blue-hover); transform: translateY(-1px); }
    .btn-mas {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #f5f5f7;
      color: #111113;
      padding: 12px 22px;
      border-radius: 999px;
      font-size: 14.5px;
      font-weight: 600;
      box-shadow: 0 12px 32px rgba(255, 255, 255, 0.14);
      border: none;
      cursor: pointer;
      transition: transform 0.2s ease, background 0.2s ease;
    }
    .btn-mas:hover { background: #ffffff; transform: translateY(-1px); }
    .btn-secondary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.18);
      color: #fff;
      padding: 11px 20px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: border-color 0.2s ease, background 0.2s ease;
    }
    .btn-secondary:hover { border-color: rgba(255, 255, 255, 0.38); background: rgba(255, 255, 255, 0.1); }
    .hero-viewer {
      position: relative;
      border-radius: 22px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: #0b0d13;
      box-shadow: 0 32px 90px rgba(0, 0, 0, 0.72);
      margin-bottom: 18px;
    }
    .hero-viewer img {
      display: block;
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
    }
    .stage-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 44px;
    }
    .stage-tab {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: var(--muted);
      padding: 8px 15px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .stage-tab:hover { color: #fff; border-color: rgba(255, 255, 255, 0.25); }
    .stage-tab.active {
      background: #f5f5f7;
      color: #000;
      border-color: #f5f5f7;
      font-weight: 600;
    }
    .specs-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
      gap: 14px;
      margin: 32px 0 48px;
    }
    .spec-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 16px 18px;
    }
    .spec-label { font-size: 12px; color: var(--subtle); margin-bottom: 4px; }
    .spec-val { font-size: 15.5px; font-weight: 650; color: var(--text); }
    h2 {
      font-size: clamp(22px, 2.8vw, 32px);
      letter-spacing: -0.025em;
      line-height: 1.2;
      margin: 52px 0 16px;
    }
    .section-sub {
      color: var(--muted);
      font-size: 15px;
      margin: -6px 0 24px;
      max-width: 760px;
    }
    .stages-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
      gap: 20px;
    }
    .stage-card {
      margin: 0;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      overflow: hidden;
    }
    .stage-card img {
      display: block;
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
    }
    .stage-card figcaption { padding: 14px 16px; }
    .stage-time {
      display: inline-block;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--accent);
      margin-bottom: 4px;
      font-variant-numeric: tabular-nums;
    }
    .stage-desc { font-size: 13.5px; color: var(--muted); margin: 2px 0 0; }
    .wp-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
      gap: 22px;
    }
    .wp-card {
      display: block;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      overflow: hidden;
      transition: transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
    }
    .wp-card:hover {
      transform: translateY(-4px);
      border-color: rgba(255, 255, 255, 0.26);
      box-shadow: 0 20px 44px rgba(0, 0, 0, 0.55);
    }
    .wp-card img {
      display: block;
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      background: #111113;
    }
    .wp-card-body { padding: 13px 15px 15px; }
    .wp-card-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }
    .wp-card-title { font-size: 15px; font-weight: 620; margin: 0; color: var(--text); }
    .wp-card-vol { font-size: 11.5px; color: var(--subtle); white-space: nowrap; }
    .wp-card-loc { font-size: 12.5px; color: var(--muted); margin: 4px 0 0; }
    .compare-wrap {
      overflow-x: auto;
      border: 1px solid var(--border);
      border-radius: 18px;
      background: var(--surface);
      margin: 24px 0 36px;
    }
    table.compare {
      width: 100%;
      border-collapse: collapse;
      font-size: 14px;
      min-width: 620px;
    }
    table.compare th, table.compare td {
      padding: 14px 18px;
      text-align: left;
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
    }
    table.compare th {
      color: var(--muted);
      font-weight: 600;
      background: rgba(255, 255, 255, 0.03);
    }
    table.compare tr:last-child td { border-bottom: none; }
    .highlight-col { color: #7dd3fc; font-weight: 600; }
    .prose-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 26px 28px;
      margin: 28px 0;
    }
    .prose-box h3 { margin: 0 0 10px; font-size: 18px; }
    .prose-box p { margin: 0 0 12px; color: var(--muted); font-size: 14.5px; }
    .prose-box p:last-child { margin-bottom: 0; }
    .pager {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 14px;
      margin-top: 44px;
      padding-top: 28px;
      border-top: 1px solid var(--border);
    }
    .pager a {
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 12px 18px;
      border-radius: 14px;
      font-size: 13.5px;
      color: var(--muted);
      transition: border-color 0.2s ease, color 0.2s ease;
    }
    .pager a:hover { border-color: rgba(255, 255, 255, 0.28); color: #fff; }
    footer.site-footer {
      border-top: 1px solid rgba(255, 255, 255, 0.09);
      padding: 30px 24px;
      font-size: 12.5px;
      color: var(--subtle);
    }
    .footer-inner {
      max-width: 1240px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .footer-links { display: flex; flex-wrap: wrap; gap: 18px; color: var(--muted); }
    .footer-links a:hover { color: #fff; }
    .hide-mobile { display: inline; }
    @media (max-width: 680px) {
      .hide-mobile { display: none; }
      .container { padding: 28px 18px 72px; }
    }
  `
}

function renderWallpaperDetailPage({ wp, index, allWallpapers, lang, appVersion, dmgUrl, dmgFilename }) {
  const isEn = lang === 'en'
  const rootRel = isEn ? '../../' : '../'
  const homeHref = isEn ? '../' : '../'
  const enHomeHref = isEn ? '../' : '../en/'
  const altLangHref = isEn ? `../../wallpapers/${wp.id}.html` : `../en/wallpapers/${wp.id}.html`
  const zhCanonical = `${SITE_ORIGIN}/wallpapers/${wp.id}.html`
  const enCanonical = `${SITE_ORIGIN}/en/wallpapers/${wp.id}.html`
  const canonical = isEn ? enCanonical : zhCanonical

  const titleLocal = isEn ? getEnTitle(wp) : wp.title
  const locLocal = isEn ? getEnLocation(wp) : wp.location
  const subLocal = isEn ? getEnSubtitle(wp) : wp.subtitle
  const heroStage = wp.stages[Math.min(wp.heroIndex || 0, wp.stages.length - 1)] || wp.stages[0]
  const heroImg = heroStage?.absPreviewURL || wp.absThumbURL

  const pageTitle = isEn
    ? `${titleLocal} 4K Mac Dynamic Wallpaper (${wp.vol} · ${wp.stageCount} Solar Stages) — 4KBZ`
    : `${wp.title} 4K壁纸 · Mac ${wp.stageCount}时段昼夜动态壁纸下载 (${wp.vol}) — 4KBZ 壁纸研究所`

  const metaDesc = isEn
    ? `Free download ${titleLocal} (${locLocal}) 4K solar-dynamic .heic wallpaper for macOS. ${subLocal}. Shifts automatically from dawn to midnight in 4KBZ with zero background CPU.`
    : `免费获取「${wp.title}」（${wp.location}）原创 4K 超清 Mac 昼夜动态壁纸与电脑桌面壁纸。${wp.subtitle}。支持苹果 macOS 原生 .heic 太阳轨迹随时间自动变幻，零后台耗电。`

  const prevWp = allWallpapers[(index - 1 + allWallpapers.length) % allWallpapers.length]
  const nextWp = allWallpapers[(index + 1) % allWallpapers.length]
  const theme = classifyWallpaperTheme(wp)
  const related = [
    ...allWallpapers.filter((item) => item.id !== wp.id && classifyWallpaperTheme(item) === theme),
    ...allWallpapers.filter((item) => item.id !== wp.id && classifyWallpaperTheme(item) !== theme)
  ].slice(0, 6)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: isEn ? '4KBZ Home' : '4KBZ 壁纸研究所',
            item: isEn ? `${SITE_ORIGIN}/en/` : `${SITE_ORIGIN}/`
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: isEn ? '4K Mac Wallpapers' : '4K Mac 壁纸全集',
            item: `${SITE_ORIGIN}/4k-mac-wallpapers.html`
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: `${wp.vol} · ${titleLocal}`,
            item: canonical
          }
        ]
      },
      {
        '@type': 'ImageGallery',
        '@id': `${canonical}#gallery`,
        url: canonical,
        name: pageTitle,
        description: metaDesc,
        inLanguage: isEn ? 'en' : 'zh-CN',
        creator: {
          '@type': 'Organization',
          name: isEn ? '4KBZ Wallpaper Lab' : '4KBZ 壁纸研究所',
          url: `${SITE_ORIGIN}/`
        },
        about: {
          '@type': 'Place',
          name: locLocal
        },
        associatedMedia: wp.stages.map((st, sIdx) => {
          const stLabel = isEn ? getStageLabelEn(st) : st.label
          const stDesc = isEn ? getStageDescEn(st) : st.desc
          return {
            '@type': 'ImageObject',
            position: sIdx + 1,
            name: isEn
              ? `${titleLocal} (${st.time} ${stLabel}) — 4K Mac Dynamic Wallpaper`
              : `${wp.title}（${st.time} ${stLabel}）— 4K 超清 Mac 动态壁纸`,
            caption: `${locLocal} · ${st.time} ${stLabel} · ${stDesc}`,
            contentUrl: st.absPreviewURL,
            thumbnailUrl: wp.absThumbURL,
            encodingFormat: 'image/jpeg',
            representativeOfPage: sIdx === (wp.heroIndex || 0),
            acquireLicensePage: canonical,
            creditText: isEn ? '4KBZ Wallpaper Lab' : '4KBZ 壁纸研究所'
          }
        })
      }
    ]
  }

  return `<!doctype html>
<html lang="${isEn ? 'en' : 'zh-CN'}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(pageTitle)}</title>
    <meta name="description" content="${escapeHtml(metaDesc)}" />
    <meta name="keywords" content="${escapeHtml(
      isEn
        ? `${titleLocal} wallpaper, ${locLocal} 4K wallpaper, 4KBZ, Mac dynamic wallpaper, macOS heic solar wallpaper, 4K desktop background`
        : `${wp.title}壁纸,${wp.title}4K壁纸,${wp.location.replace(/\s*·\s*/g, ',')}壁纸,4KBZ,Mac壁纸,Mac动态壁纸,4K超清桌面壁纸,heic动态壁纸`
    )}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <link rel="alternate" hreflang="zh-CN" href="${escapeHtml(zhCanonical)}" />
    <link rel="alternate" hreflang="zh" href="${escapeHtml(zhCanonical)}" />
    <link rel="alternate" hreflang="en" href="${escapeHtml(enCanonical)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(zhCanonical)}" />
    <meta property="og:type" content="article" />
    <meta property="og:locale" content="${isEn ? 'en_US' : 'zh_CN'}" />
    <meta property="og:site_name" content="${isEn ? '4KBZ Wallpaper Lab' : '4KBZ 壁纸研究所'}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(pageTitle)}" />
    <meta property="og:description" content="${escapeHtml(metaDesc)}" />
    <meta property="og:image" content="${escapeHtml(heroImg)}" />
    <meta property="og:image:alt" content="${escapeHtml(`${titleLocal} — 4KBZ 4K Mac Wallpaper`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@4kbzapp" />
    <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
    <meta name="twitter:image" content="${escapeHtml(heroImg)}" />
    <link rel="icon" type="image/svg+xml" href="${rootRel}favicon.svg?v=4" />
    <link rel="icon" type="image/png" sizes="32x32" href="${rootRel}favicon-32.png?v=4" />
    <link rel="apple-touch-icon" sizes="180x180" href="${rootRel}apple-touch-icon.png?v=4" />
    <style>${sharedEditorialCss()}</style>
    ${renderJsonLdScript(jsonLd)}
    <script defer src="/track.js?v=3" data-app="4kbz"></script>
  </head>
  <body>
    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" href="${isEn ? enHomeHref : homeHref}">
          <img src="${rootRel}favicon.svg?v=4" alt="4KBZ" width="20" height="20" />
          <span>4KBZ ${isEn ? '' : '壁纸研究所'}</span>
        </a>
        <nav class="topnav" aria-label="Primary">
          <a class="hide-mobile" href="${rootRel}mac-dynamic-wallpaper.html">${isEn ? 'Mac Dynamic Guide' : 'Mac 动态壁纸'}</a>
          <a class="hide-mobile" href="${rootRel}4k-mac-wallpapers.html">${isEn ? 'All 4K Wallpapers' : '4K 壁纸全集'}</a>
          <a class="lang-pill" href="${escapeHtml(altLangHref)}">${isEn ? '中文' : 'EN'}</a>
          <a class="pill-cta" href="${escapeHtml(dmgUrl)}" download="${escapeHtml(dmgFilename)}" onclick="window.umami&&window.umami.track('web_download_dmg',{section:'seo_detail_nav',wallpaper_id:'${escapeHtml(wp.id)}'})">${isEn ? 'Download App' : '免费下载'}</a>
        </nav>
      </div>
    </header>

    <main class="container">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="${isEn ? enHomeHref : homeHref}">${isEn ? '4KBZ Home' : '4KBZ 首页'}</a>
        <span>/</span>
        <a href="${rootRel}4k-mac-wallpapers.html">${isEn ? '4K Mac Wallpapers' : '4K Mac 壁纸全集'}</a>
        <span>/</span>
        <span>${escapeHtml(wp.vol)} · ${escapeHtml(titleLocal)}</span>
      </nav>

      <div class="eyebrow">${escapeHtml(wp.vol)} · ${escapeHtml(locLocal)} · ${isEn ? `${wp.stageCount}-Stage Native .heic` : `${wp.stageCount} 时段原生 .heic 太阳轨迹`}</div>
      <h1>${escapeHtml(isEn ? `${titleLocal} — 4K Solar-Dynamic Wallpaper for Mac` : `${wp.title} — 4K 超清 Mac 昼夜动态壁纸`)}</h1>
      <p class="lead">${escapeHtml(
        isEn
          ? `${subLocal}. Color-graded with a low-glare eye-comfort palette for MacBook Retina & 5K displays. Apply in one click inside the free 4KBZ macOS app — shifts automatically with local sunrise and sunset even after you quit.`
          : `${wp.subtitle}。取景自${wp.location}，经人工多时段像素级锁机位光影对齐与低饱和护眼柔光调校。在免费的 4KBZ macOS 客户端中即可一键设为系统原生动态桌面，退出软件依然随日升月落自然流转。`
      )}</p>

      <div class="cta-row">
        <a
          id="primary-dmg-btn"
          class="btn-primary"
          href="${escapeHtml(dmgUrl)}"
          download="${escapeHtml(dmgFilename)}"
          onclick="window.umami&&window.umami.track('web_download_dmg',{section:'seo_detail_hero',wallpaper_id:'${escapeHtml(wp.id)}'})"
        >
          <span>${isEn ? `Apply Free in 4KBZ for macOS (v${appVersion})` : `下载 4KBZ 客户端免费一键应用 (v${appVersion})`}</span>
        </a>
        <a
          class="btn-mas"
          href="${escapeHtml(getMasUrl(isEn))}"
          target="_blank"
          rel="noopener noreferrer"
          onclick="window.umami&&window.umami.track('web_download_mas',{section:'seo_detail_hero',wallpaper_id:'${escapeHtml(wp.id)}'})"
        >
          ${APPLE_LOGO_SVG}
          <span>${isEn ? 'Mac App Store' : 'Mac App Store 下载'}</span>
        </a>
        <a class="btn-secondary" href="${isEn ? enHomeHref : homeHref}#gallery">
          <span>${isEn ? 'Interactive MacBook Preview' : '回首页体验 24h 昼夜交互预览'}</span>
        </a>
      </div>

      <div class="hero-viewer">
        <img
          id="hero-stage-img"
          src="${escapeHtml(heroImg)}"
          alt="${escapeHtml(
            isEn
              ? `${titleLocal} (${heroStage?.time || ''} ${heroStage ? getStageLabelEn(heroStage) : ''}) — 4K Mac Solar Dynamic Wallpaper | 4KBZ`
              : `${wp.title}（${heroStage?.time || ''} ${heroStage?.label || ''}）— 4K 超清 Mac 昼夜动态壁纸 | 4KBZ`
          )}"
        />
      </div>

      <div class="stage-tabs" role="tablist" aria-label="${isEn ? 'Lighting stages' : '切换昼夜时段预览'}">
        ${wp.stages
          .map((st, idx) => {
            const stLabel = isEn ? getStageLabelEn(st) : st.label
            const isHero = idx === Math.min(wp.heroIndex || 0, wp.stages.length - 1)
            return `<button
              type="button"
              class="stage-tab${isHero ? ' active' : ''}"
              data-src="${escapeHtml(st.absPreviewURL)}"
              data-alt="${escapeHtml(
                isEn
                  ? `${titleLocal} (${st.time} ${stLabel}) — 4K Mac Dynamic Wallpaper | 4KBZ`
                  : `${wp.title}（${st.time} ${stLabel}）— 4K 超清 Mac 动态壁纸 | 4KBZ`
              )}"
            >${escapeHtml(st.time)} · ${escapeHtml(stLabel)}</button>`
          })
          .join('\n')}
      </div>

      <div class="specs-grid">
        <div class="spec-card">
          <div class="spec-label">${isEn ? 'Resolution & Display' : '画质与屏幕适配'}</div>
          <div class="spec-val">${isEn ? 'Original 4K UHD · Retina & 5K' : '原创 4K 超清 · 适配 Retina/5K'}</div>
        </div>
        <div class="spec-card">
          <div class="spec-label">${isEn ? 'Dynamic Format' : '动态壁纸引擎'}</div>
          <div class="spec-val">${isEn ? `Apple Solar .heic (${wp.stageCount} Stages)` : `苹果原生太阳轨迹 .heic（${wp.stageCount} 时段）`}</div>
        </div>
        <div class="spec-card">
          <div class="spec-label">${isEn ? 'Package Size' : '单套壁纸体积'}</div>
          <div class="spec-val">${escapeHtml(formatMB(wp.fileSizeBytes))}</div>
        </div>
        <div class="spec-card">
          <div class="spec-label">${isEn ? 'Background Drain' : '后台 CPU / 内存占用'}</div>
          <div class="spec-val">${isEn ? '0% (Runs after ⌘Q Quit)' : '0%（退出 App 仍自动切换）'}</div>
        </div>
      </div>

      <section aria-labelledby="all-stages-heading">
        <h2 id="all-stages-heading">${escapeHtml(
          isEn
            ? `All ${wp.stageCount} Solar Lighting Stages — From Dawn to Midnight`
            : `全天 ${wp.stageCount} 个昼夜光影时段完整预览`
        )}</h2>
        <p class="section-sub">${escapeHtml(
          isEn
            ? `Every frame of ${titleLocal} is locked to the exact same camera perspective and individually painted across natural daylight transitions.`
            : `「${wp.title}」全套 ${wp.stageCount} 帧严格锁定同一机位与地平线轮廓，按真实太阳高度角重绘云雾、霞光与夜空星辉。`
        )}</p>
        <div class="stages-grid">
          ${wp.stages
            .map((st) => {
              const stLabel = isEn ? getStageLabelEn(st) : st.label
              const stDesc = isEn ? getStageDescEn(st) : st.desc
              return `<figure class="stage-card">
                <img
                  src="${escapeHtml(st.absPreviewURL)}"
                  alt="${escapeHtml(
                    isEn
                      ? `${titleLocal} ${st.time} ${stLabel} — ${locLocal} 4K Mac Wallpaper (4KBZ)`
                      : `${wp.title} ${st.time} ${stLabel} — ${wp.location} 4K 超清 Mac 桌面壁纸 (4KBZ)`
                  )}"
                  loading="lazy"
                />
                <figcaption>
                  <span class="stage-time">${escapeHtml(st.time)} · ${escapeHtml(stLabel)}</span>
                  <p class="stage-desc">${escapeHtml(stDesc)}</p>
                </figcaption>
              </figure>`
            })
            .join('\n')}
        </div>
      </section>

      <div class="prose-box">
        <h3>${isEn ? 'How to Use This 4K Dynamic Wallpaper on Your Mac' : `如何在 Mac 上设置「${escapeHtml(wp.title)}」4K 动态壁纸？`}</h3>
        <p>${
          isEn
            ? `1. Install <strong>4KBZ for macOS</strong> free from the <a href="${escapeHtml(getMasUrl(true))}" target="_blank" rel="noopener noreferrer" onclick="window.umami&&window.umami.track('web_download_mas',{section:'seo_detail_howto',wallpaper_id:'${escapeHtml(wp.id)}'})" style="color:#7dd3fc;text-decoration:underline;text-underline-offset:3px">Mac App Store</a> or download the direct Apple-notarized installer (${escapeHtml(dmgFilename)}, 6.1 MB universal SwiftUI app for macOS 13 Ventura and later).`
            : `1. 前往 <a href="${escapeHtml(getMasUrl(false))}" target="_blank" rel="noopener noreferrer" onclick="window.umami&&window.umami.track('web_download_mas',{section:'seo_detail_howto',wallpaper_id:'${escapeHtml(wp.id)}'})" style="color:#7dd3fc;text-decoration:underline;text-underline-offset:3px">Mac App Store</a> 免费安装 <strong>4KBZ</strong>，或直接下载官网 Apple 公证安装包（${escapeHtml(dmgFilename)}，纯原生 SwiftUI 构建仅 6.1 MB，支持 macOS 13.0 Ventura 及以上系统）。`
        }</p>
        <p>${
          isEn
            ? `2. Select <strong>${escapeHtml(wp.vol)} · ${escapeHtml(titleLocal)}</strong> from the cloud gallery and click <em>Apply Dynamic Wallpaper</em>. You can also assign it to a specific weekday schedule or secondary monitor.`
            : `2. 在壁纸库中找到 <strong>${escapeHtml(wp.vol)} · ${escapeHtml(wp.title)}</strong>，点击「一键应用动态壁纸」（也支持排入周一至周日 7 天自动轮换排班，或为外接显示器单独指定壁纸）。`
        }</p>
        <p>${
          isEn
            ? '3. Press ⌘Q to quit 4KBZ anytime — macOS natively drives the .heic solar transitions all day with zero battery drain.'
            : '3. 设置完成后可随时按 ⌘Q 退出 4KBZ，macOS 原生桌面引擎会根据日升月落自动平滑切换全天光影，零后台驻留耗电。'
        }</p>
      </div>

      <section aria-labelledby="related-heading">
        <h2 id="related-heading">${isEn ? 'More 4K Solar-Dynamic Mac Wallpapers' : '更多同系列 4K 超清 Mac 动态壁纸推荐'}</h2>
        <div class="wp-grid">
          ${related
            .map((item) => {
              const rTitle = isEn ? getEnTitle(item) : item.title
              const rLoc = isEn ? getEnLocation(item) : item.location
              return `<a class="wp-card" href="./${escapeHtml(item.id)}.html">
                <img
                  src="${escapeHtml(item.absThumbURL)}"
                  alt="${escapeHtml(
                    isEn
                      ? `${rTitle} (${rLoc}) — 4K Mac Dynamic Wallpaper | 4KBZ`
                      : `${rTitle}（${rLoc}）— 4K 超清 Mac 动态壁纸 | 4KBZ`
                  )}"
                  loading="lazy"
                />
                <div class="wp-card-body">
                  <div class="wp-card-head">
                    <h3 class="wp-card-title">${escapeHtml(rTitle)}</h3>
                    <span class="wp-card-vol">${escapeHtml(item.vol)} · ${isEn ? `${item.stageCount} stages` : `${item.stageCount} 时段`}</span>
                  </div>
                  <p class="wp-card-loc">${escapeHtml(rLoc)}</p>
                </div>
              </a>`
            })
            .join('\n')}
        </div>
      </section>

      <nav class="pager" aria-label="Pagination">
        <a href="./${escapeHtml(prevWp.id)}.html">← ${escapeHtml(prevWp.vol)} · ${escapeHtml(isEn ? getEnTitle(prevWp) : prevWp.title)}</a>
        <a href="./${escapeHtml(nextWp.id)}.html">${escapeHtml(nextWp.vol)} · ${escapeHtml(isEn ? getEnTitle(nextWp) : nextWp.title)} →</a>
      </nav>
    </main>

    <footer class="site-footer">
      <div class="footer-inner">
        <div>${isEn ? 'Copyright © 2026 4KBZ Wallpaper Lab. All rights reserved.' : 'Copyright © 2026 4KBZ 壁纸研究所. 保留所有权利。'}</div>
        <div class="footer-links">
          <a href="${isEn ? enHomeHref : homeHref}">${isEn ? 'Home' : '4KBZ 首页'}</a>
          <a href="${rootRel}mac-dynamic-wallpaper.html">${isEn ? 'Mac Dynamic Wallpapers' : 'Mac 动态壁纸指南'}</a>
          <a href="${rootRel}4k-mac-wallpapers.html">${isEn ? '4K Wallpaper Index' : '4K 壁纸全集'}</a>
          <a href="${rootRel}privacy.html">${isEn ? 'Privacy' : '隐私政策'}</a>
          <a href="${rootRel}support.html">${isEn ? 'Support' : '技术支持'}</a>
          <a href="${escapeHtml(getMasUrl(isEn))}" target="_blank" rel="noopener noreferrer" onclick="window.umami&&window.umami.track('web_download_mas',{section:'seo_detail_footer',wallpaper_id:'${escapeHtml(wp.id)}'})">${isEn ? 'Mac App Store' : 'Mac App Store 下载'}</a>
          <a href="${RELEASES_URL}" target="_blank" rel="noopener noreferrer">GitHub Releases</a>
        </div>
      </div>
    </footer>

    <script>
      (function () {
        var img = document.getElementById('hero-stage-img');
        var tabs = document.querySelectorAll('.stage-tab');
        tabs.forEach(function (btn) {
          btn.addEventListener('click', function () {
            var src = btn.getAttribute('data-src');
            var alt = btn.getAttribute('data-alt');
            if (img && src) {
              img.src = src;
              if (alt) img.alt = alt;
            }
            tabs.forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
          });
        });
      })();
    </script>
  </body>
</html>`
}

function renderMacDynamicPillarPage({ catalog, appVersion, dmgUrl, dmgFilename }) {
  const count = catalog.wallpapers.length
  const fiveStageList = catalog.wallpapers.filter((w) => w.stageCount >= 5)
  const canonical = `${SITE_ORIGIN}/mac-dynamic-wallpaper.html`
  const pageTitle = 'Mac 壁纸与原生 .heic 昼夜动态壁纸推荐（免费零后台耗电）— 4KBZ 壁纸研究所'
  const metaDesc = `寻找不耗电的高清 Mac 壁纸与 Mac 动态壁纸软件？4KBZ 壁纸研究所提供 ${count}+ 套基于苹果 macOS 原生 .heic 太阳轨迹引擎的 4K 昼夜动态壁纸，纯 SwiftUI 打造仅 6.1 MB，退出 App 依然随日升月落自动变幻。`
  const heroImg = catalog.wallpapers[0]?.stages?.[4]?.absPreviewURL || catalog.wallpapers[0]?.absThumbURL

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '4KBZ 壁纸研究所', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Mac 原生 4K 动态壁纸指南', item: canonical }
        ]
      },
      {
        '@type': 'Article',
        headline: pageTitle,
        description: metaDesc,
        image: heroImg,
        inLanguage: 'zh-CN',
        author: { '@type': 'Organization', name: '4KBZ 壁纸研究所', url: `${SITE_ORIGIN}/` },
        publisher: { '@type': 'Organization', name: '4KBZ 壁纸研究所', url: `${SITE_ORIGIN}/` },
        mainEntityOfPage: canonical
      }
    ]
  }

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(pageTitle)}</title>
    <meta name="description" content="${escapeHtml(metaDesc)}" />
    <meta name="keywords" content="Mac壁纸,Mac动态壁纸,macOS动态壁纸,MacBook壁纸,MacBook Pro 4K壁纸,苹果电脑壁纸,heic动态壁纸,Mac壁纸软件推荐,4KBZ" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta property="og:type" content="article" />
    <meta property="og:locale" content="zh_CN" />
    <meta property="og:site_name" content="4KBZ 壁纸研究所" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(pageTitle)}" />
    <meta property="og:description" content="${escapeHtml(metaDesc)}" />
    <meta property="og:image" content="${escapeHtml(heroImg)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@4kbzapp" />
    <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
    <meta name="twitter:image" content="${escapeHtml(heroImg)}" />
    <link rel="icon" type="image/svg+xml" href="./favicon.svg?v=4" />
    <link rel="icon" type="image/png" sizes="32x32" href="./favicon-32.png?v=4" />
    <link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png?v=4" />
    <style>${sharedEditorialCss()}</style>
    ${renderJsonLdScript(jsonLd)}
    <script defer src="/track.js?v=3" data-app="4kbz"></script>
  </head>
  <body>
    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" href="./">
          <img src="./favicon.svg?v=4" alt="4KBZ" width="20" height="20" />
          <span>4KBZ 壁纸研究所</span>
        </a>
        <nav class="topnav" aria-label="Primary">
          <a href="./">首页交互体验</a>
          <a href="./4k-mac-wallpapers.html">4K 壁纸全集</a>
          <a class="lang-pill" href="./en/">EN</a>
          <a class="pill-cta" href="${escapeHtml(dmgUrl)}" download="${escapeHtml(dmgFilename)}" onclick="window.umami&&window.umami.track('web_download_dmg',{section:'seo_mac_guide_nav'})">免费下载</a>
        </nav>
      </div>
    </header>

    <main class="container">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="./">4KBZ 首页</a>
        <span>/</span>
        <span>Mac 原生 4K 动态壁纸指南</span>
      </nav>

      <div class="eyebrow">macOS 原生 .heic 太阳轨迹技术 · 零后台常驻耗电</div>
      <h1>Mac 动态壁纸为什么首选原生 <code>.heic</code>？告别后台发热与续航焦虑</h1>
      <p class="lead">
        很多 Mac 用户想换上随时间变化的桌面壁纸，却担心传统视频动态壁纸软件常驻后台吃内存、导致 MacBook 发热掉电。<strong>4KBZ 壁纸研究所</strong>采用与苹果官方系统壁纸完全一致的 <code>apple_desktop:solar</code> 原生 <code>.heic</code> 太阳高度角引擎——设置完成后退出软件，桌面依然全天自动流转。
      </p>

      <div class="cta-row">
        <a class="btn-primary" href="${escapeHtml(dmgUrl)}" download="${escapeHtml(dmgFilename)}" onclick="window.umami&&window.umami.track('web_download_dmg',{section:'seo_mac_guide_hero'})">
          <span>免费下载 4KBZ for macOS (v${escapeHtml(appVersion)} · 6.1 MB)</span>
        </a>
        <a class="btn-mas" href="${escapeHtml(MAS_URL_CN)}" target="_blank" rel="noopener noreferrer" onclick="window.umami&&window.umami.track('web_download_mas',{section:'seo_mac_guide_hero'})">
          ${APPLE_LOGO_SVG}
          <span>Mac App Store 下载</span>
        </a>
        <a class="btn-secondary" href="./4k-mac-wallpapers.html">
          <span>浏览全部 ${count} 套 4K 超清壁纸 →</span>
        </a>
      </div>

      <h2>三大 Mac 壁纸方案硬核对比</h2>
      <p class="section-sub">为什么同样叫「动态壁纸」，系统资源占用与 Retina 屏幕观感差距巨大：</p>
      <div class="compare-wrap">
        <table class="compare">
          <thead>
            <tr>
              <th>对比维度</th>
              <th class="highlight-col">4KBZ（苹果原生 .heic 太阳轨迹）</th>
              <th>传统视频循环类动态壁纸软件</th>
              <th>普通单张 4K 静态壁纸</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>后台 CPU / 内存占用</td>
              <td class="highlight-col">0%（设置后按 ⌘Q 退出仍生效）</td>
              <td>需常驻后台持续硬件解码，外接多屏易发热耗电</td>
              <td>0%</td>
            </tr>
            <tr>
              <td>昼夜护眼色温协同</td>
              <td class="highlight-col">清晨→正午→晚霞→入夜蓝调→午夜 5 时段自然过渡</td>
              <td>夜晚依旧播放刺眼高亮画面，缺乏时段感知</td>
              <td>深夜办公白底/高光画面刺眼</td>
            </tr>
            <tr>
              <td>锁屏与睡眠唤醒体验</td>
              <td class="highlight-col">macOS 系统级原生秒醒，无黑屏闪烁</td>
              <td>盒盖唤醒偶发黑屏、卡顿或窗口层级错位</td>
              <td>系统原生秒醒</td>
            </tr>
            <tr>
              <td>Retina / 5K 锐度与体积</td>
              <td class="highlight-col">原生 4K 超清多帧 HEIF 封装（单套约 12–20 MB）</td>
              <td>高码率 4K 视频动辄数百 MB 且易有压缩色带</td>
              <td>清晰但全天一成不变</td>
            </tr>
            <tr>
              <td>客户端体积与费用</td>
              <td class="highlight-col">纯原生 SwiftUI 轻量客户端 · 160+ 套永久免费 + Pro 首发早鸟买断（零订阅）</td>
              <td>Electron / 跨端框架包体较大，多为买断或订阅制</td>
              <td>需手动到处搜图筛选裁切</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="prose-box">
        <h3>4KBZ 客户端专为 Mac 打造的实用细节</h3>
        <p>• <strong>双引擎自由切换</strong>：默认开启「系统原生太阳轨迹（零后台）」，由 macOS 根据当地日出日落自动切换；若你关闭了系统定位服务，也可一键切为「App 时钟定时切换」。</p>
        <p>• <strong>每周 7 天桌面排班 & 多屏独立壁纸</strong>：支持为周一至周日预设不同风景（例如周一雪山提神、周五海岸度假），支持 MacBook 内屏与外接 4K/5K 显示器分别应用不同动态壁纸，并支持导入本地自制 <code>.heic</code> 壁纸。</p>
        <p>• <strong>Mac App Store 上架 & Apple 官方公证</strong>：已正式上架 Mac App Store，官网直装版同样通过 Apple Developer ID 签名与公证（Notarized），无广告、无账号登录、不收集任何个人身份数据。</p>
      </div>

      <section aria-labelledby="five-stage-list">
        <h2 id="five-stage-list">精选 ${fiveStageList.length} 套 5 时段 Mac 原生昼夜动态壁纸</h2>
        <p class="section-sub">点击任意壁纸可查看「清晨 · 正午 · 日落 · 蓝调 · 午夜」全部 5 个时段的 4K 画面细节：</p>
        <div class="wp-grid">
          ${fiveStageList
            .map(
              (wp) => `<a class="wp-card" href="./wallpapers/${escapeHtml(wp.id)}.html">
                <img
                  src="${escapeHtml(wp.absThumbURL)}"
                  alt="${escapeHtml(`${wp.title}（${wp.location}）— Mac 5时段 4K 昼夜动态壁纸 | 4KBZ`)}"
                  loading="lazy"
                />
                <div class="wp-card-body">
                  <div class="wp-card-head">
                    <h3 class="wp-card-title">${escapeHtml(wp.title)}</h3>
                    <span class="wp-card-vol">${escapeHtml(wp.vol)} · ${wp.stageCount} 时段</span>
                  </div>
                  <p class="wp-card-loc">${escapeHtml(wp.location)}</p>
                </div>
              </a>`
            )
            .join('\n')}
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="footer-inner">
        <div>Copyright © 2026 4KBZ 壁纸研究所. 保留所有权利。</div>
        <div class="footer-links">
          <a href="./">4KBZ 首页</a>
          <a href="./4k-mac-wallpapers.html">4K 超清壁纸全集</a>
          <a href="./en/">English</a>
          <a href="./privacy.html">隐私政策</a>
          <a href="./support.html">技术支持</a>
          <a href="${escapeHtml(MAS_URL_CN)}" target="_blank" rel="noopener noreferrer" onclick="window.umami&&window.umami.track('web_download_mas',{section:'seo_mac_guide_footer'})">Mac App Store 下载</a>
          <a href="${XHS_URL}" target="_blank" rel="noopener noreferrer">小红书 @4KBZ壁纸研究所</a>
        </div>
      </div>
    </footer>
  </body>
</html>`
}

function render4KCollectionPillarPage({ catalog, appVersion, dmgUrl, dmgFilename }) {
  const count = catalog.wallpapers.length
  const totalFrames = catalog.wallpapers.reduce((sum, w) => sum + (w.stages?.length || w.stageCount || 0), 0)
  const canonical = `${SITE_ORIGIN}/4k-mac-wallpapers.html`
  const pageTitle = `免费 4K 壁纸大全 · ${count} 套超清电脑桌面壁纸与 Mac 风景壁纸图鉴 — 4KBZ 壁纸研究所`
  const metaDesc = `4KBZ 壁纸研究所精选 ${count} 套（共 ${totalFrames} 张全时段画面）免费原创 4K 超清电脑桌面壁纸与 Mac 昼夜动态壁纸，涵盖大美中国山河、雪山冰川、极地峡湾、童话古堡与暗夜护眼系列，专为 Retina 与 4K/5K 显示器低饱和护眼调校。`
  const heroImg = catalog.wallpapers[4]?.stages?.[1]?.absPreviewURL || catalog.wallpapers[0]?.absThumbURL

  const grouped = THEME_GROUPS.map((g) => ({
    ...g,
    items: catalog.wallpapers.filter((wp) => classifyWallpaperTheme(wp) === g.key)
  })).filter((g) => g.items.length > 0)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '4KBZ 壁纸研究所', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: '免费 4K 超清桌面壁纸图鉴', item: canonical }
        ]
      },
      {
        '@type': 'CollectionPage',
        '@id': canonical,
        url: canonical,
        name: pageTitle,
        description: metaDesc,
        inLanguage: 'zh-CN',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: count,
          itemListElement: catalog.wallpapers.map((wp, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: `${wp.vol} · ${wp.title}（${wp.location}）4K 壁纸`,
            url: `${SITE_ORIGIN}/wallpapers/${wp.id}.html`,
            image: wp.absThumbURL
          }))
        }
      }
    ]
  }

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(pageTitle)}</title>
    <meta name="description" content="${escapeHtml(metaDesc)}" />
    <meta name="keywords" content="4K壁纸,4K超清壁纸,免费4K壁纸,电脑桌面壁纸,Mac 4K壁纸,风景4K壁纸,护眼桌面壁纸,5K显示器壁纸,4KBZ,4KBZ壁纸研究所" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="zh_CN" />
    <meta property="og:site_name" content="4KBZ 壁纸研究所" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(pageTitle)}" />
    <meta property="og:description" content="${escapeHtml(metaDesc)}" />
    <meta property="og:image" content="${escapeHtml(heroImg)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@4kbzapp" />
    <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
    <meta name="twitter:image" content="${escapeHtml(heroImg)}" />
    <link rel="icon" type="image/svg+xml" href="./favicon.svg?v=4" />
    <link rel="icon" type="image/png" sizes="32x32" href="./favicon-32.png?v=4" />
    <link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png?v=4" />
    <style>${sharedEditorialCss()}</style>
    ${renderJsonLdScript(jsonLd)}
    <script defer src="/track.js?v=3" data-app="4kbz"></script>
  </head>
  <body>
    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" href="./">
          <img src="./favicon.svg?v=4" alt="4KBZ" width="20" height="20" />
          <span>4KBZ 壁纸研究所</span>
        </a>
        <nav class="topnav" aria-label="Primary">
          <a href="./">首页交互体验</a>
          <a href="./mac-dynamic-wallpaper.html">Mac 动态壁纸指南</a>
          <a class="lang-pill" href="./en/">EN</a>
          <a class="pill-cta" href="${escapeHtml(dmgUrl)}" download="${escapeHtml(dmgFilename)}" onclick="window.umami&&window.umami.track('web_download_dmg',{section:'seo_4k_catalog_nav'})">免费下载</a>
        </nav>
      </div>
    </header>

    <main class="container">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="./">4KBZ 首页</a>
        <span>/</span>
        <span>4K 超清桌面壁纸全集（${count} 套）</span>
      </nav>

      <div class="eyebrow">共收录 ${count} 套主题 · ${totalFrames} 张全时段 4K 画面 · 160+ 套永久免费 + Pro 首发早鸟买断</div>
      <h1>4KBZ 4K 超清电脑桌面壁纸 &amp; Mac 昼夜风景图鉴</h1>
      <p class="lead">
        不同于海量良莠不齐的搬运图站，<strong>4KBZ</strong>坚持每套壁纸均按 16:9 宽屏桌面黄金构图与低眩光护眼色温精修，且每一处风景均包含从清晨、正午、日落到午夜星空的完整多时段光影。Mac 客户端免费下载（含 160+ 套经典永久免费），全库支持免费高清预览，首发早鸟价一次买断 4KBZ Pro 永久收藏全部旗舰专题与未来上新。
      </p>

      <div class="cta-row">
        <a class="btn-primary" href="${escapeHtml(dmgUrl)}" download="${escapeHtml(dmgFilename)}" onclick="window.umami&&window.umami.track('web_download_dmg',{section:'seo_4k_catalog_hero'})">
          <span>下载 4KBZ macOS 客户端一键获取全部壁纸</span>
        </a>
        <a class="btn-mas" href="${escapeHtml(MAS_URL_CN)}" target="_blank" rel="noopener noreferrer" onclick="window.umami&&window.umami.track('web_download_mas',{section:'seo_4k_catalog_hero'})">
          ${APPLE_LOGO_SVG}
          <span>Mac App Store 下载</span>
        </a>
        <a class="btn-secondary" href="./mac-dynamic-wallpaper.html">
          <span>了解 .heic 零耗电动态壁纸原理</span>
        </a>
      </div>

      <div class="stage-tabs" aria-label="按风光主题快速跳转">
        ${grouped.map((g) => `<a class="stage-tab" href="#theme-${escapeHtml(g.key)}">${escapeHtml(g.titleZh)}（${g.items.length}）</a>`).join('\n')}
      </div>

      ${grouped
        .map(
          (g) => `<section id="theme-${escapeHtml(g.key)}">
            <h2>${escapeHtml(g.titleZh)}</h2>
            <p class="section-sub">${escapeHtml(g.descZh)}</p>
            <div class="wp-grid">
              ${g.items
                .map(
                  (wp) => `<a class="wp-card" href="./wallpapers/${escapeHtml(wp.id)}.html">
                    <img
                      src="${escapeHtml(wp.absThumbURL)}"
                      alt="${escapeHtml(`${wp.title}（${wp.location}）— 免费 4K 超清电脑桌面壁纸 & Mac 动态壁纸 | 4KBZ`)}"
                      loading="lazy"
                    />
                    <div class="wp-card-body">
                      <div class="wp-card-head">
                        <h3 class="wp-card-title">${escapeHtml(wp.title)}</h3>
                        <span class="wp-card-vol">${escapeHtml(wp.vol)} · ${wp.stageCount} 时段</span>
                      </div>
                      <p class="wp-card-loc">${escapeHtml(wp.location)} · ${escapeHtml(formatMB(wp.fileSizeBytes))}</p>
                    </div>
                  </a>`
                )
                .join('\n')}
            </div>
          </section>`
        )
        .join('\n')}
    </main>

    <footer class="site-footer">
      <div class="footer-inner">
        <div>Copyright © 2026 4KBZ 壁纸研究所. 保留所有权利。</div>
        <div class="footer-links">
          <a href="./">4KBZ 首页</a>
          <a href="./mac-dynamic-wallpaper.html">Mac 动态壁纸指南</a>
          <a href="./en/">English</a>
          <a href="./privacy.html">隐私政策</a>
          <a href="./support.html">技术支持</a>
          <a href="${escapeHtml(MAS_URL_CN)}" target="_blank" rel="noopener noreferrer" onclick="window.umami&&window.umami.track('web_download_mas',{section:'seo_4k_catalog_footer'})">Mac App Store 下载</a>
          <a href="${XHS_URL}" target="_blank" rel="noopener noreferrer">小红书 @4KBZ壁纸研究所</a>
        </div>
      </div>
    </footer>
  </body>
</html>`
}

function generateSitemapXml(catalog) {
  const lastmod = (catalog.updatedAt || new Date().toISOString()).slice(0, 10)
  const urls = []

  const heroImages = catalog.wallpapers.slice(0, 10).map((wp) => ({
    loc: wp.stages?.[wp.heroIndex]?.absPreviewURL || wp.absThumbURL,
    title: `${wp.title}（${wp.location}）— 4KBZ Mac 4K 昼夜动态壁纸`,
    caption: `${wp.vol} ${wp.title} · ${wp.subtitle}`
  }))

  // 1. Root Chinese Homepage + English Homepage
  urls.push({
    loc: `${SITE_ORIGIN}/`,
    lastmod,
    changefreq: 'weekly',
    priority: '1.0',
    alternates: [
      { hreflang: 'zh-CN', href: `${SITE_ORIGIN}/` },
      { hreflang: 'zh', href: `${SITE_ORIGIN}/` },
      { hreflang: 'en', href: `${SITE_ORIGIN}/en/` },
      { hreflang: 'x-default', href: `${SITE_ORIGIN}/` }
    ],
    images: heroImages
  })

  urls.push({
    loc: `${SITE_ORIGIN}/en/`,
    lastmod,
    changefreq: 'weekly',
    priority: '0.9',
    alternates: [
      { hreflang: 'zh-CN', href: `${SITE_ORIGIN}/` },
      { hreflang: 'zh', href: `${SITE_ORIGIN}/` },
      { hreflang: 'en', href: `${SITE_ORIGIN}/en/` },
      { hreflang: 'x-default', href: `${SITE_ORIGIN}/` }
    ],
    images: catalog.wallpapers.slice(0, 10).map((wp) => ({
      loc: wp.stages?.[wp.heroIndex]?.absPreviewURL || wp.absThumbURL,
      title: `${getEnTitle(wp)} (${getEnLocation(wp)}) — 4KBZ 4K Solar-Dynamic Mac Wallpaper`,
      caption: `${wp.vol} ${getEnTitle(wp)} · ${getEnSubtitle(wp)}`
    }))
  })

  // 2. Pillar SEO Topic Pages
  urls.push({
    loc: `${SITE_ORIGIN}/mac-dynamic-wallpaper.html`,
    lastmod,
    changefreq: 'weekly',
    priority: '0.9',
    images: heroImages.slice(0, 5)
  })

  urls.push({
    loc: `${SITE_ORIGIN}/4k-mac-wallpapers.html`,
    lastmod,
    changefreq: 'weekly',
    priority: '0.9',
    images: catalog.wallpapers.map((wp) => ({
      loc: wp.absThumbURL,
      title: `${wp.title} — 免费 4K 超清桌面壁纸 & Mac 动态壁纸 (4KBZ)`,
      caption: `${wp.vol} · ${wp.location} · ${wp.subtitle}`
    }))
  })

  // 3. Individual Wallpaper Detail Pages (zh-CN & en) with full stage <image:image> entries
  for (const wp of catalog.wallpapers) {
    const zhUrl = `${SITE_ORIGIN}/wallpapers/${wp.id}.html`
    const enUrl = `${SITE_ORIGIN}/en/wallpapers/${wp.id}.html`
    const alts = [
      { hreflang: 'zh-CN', href: zhUrl },
      { hreflang: 'zh', href: zhUrl },
      { hreflang: 'en', href: enUrl },
      { hreflang: 'x-default', href: zhUrl }
    ]

    urls.push({
      loc: zhUrl,
      lastmod,
      changefreq: 'monthly',
      priority: '0.8',
      alternates: alts,
      images: wp.stages.map((st) => ({
        loc: st.absPreviewURL,
        title: `${wp.title}（${st.time} ${st.label}）— 4K 超清 Mac 昼夜动态壁纸 | 4KBZ`,
        caption: `${wp.location} · ${st.time} ${st.label} · ${st.desc}`
      }))
    })

    const enTitle = getEnTitle(wp)
    const enLoc = getEnLocation(wp)
    urls.push({
      loc: enUrl,
      lastmod,
      changefreq: 'monthly',
      priority: '0.7',
      alternates: alts,
      images: wp.stages.map((st) => {
        const stLbl = getStageLabelEn(st)
        return {
          loc: st.absPreviewURL,
          title: `${enTitle} (${st.time} ${stLbl}) — 4K Solar-Dynamic Mac Wallpaper | 4KBZ`,
          caption: `${enLoc} · ${st.time} ${stLbl} · ${getStageDescEn(st)}`
        }
      })
    })
  }

  // 4. Support & Privacy
  urls.push({ loc: `${SITE_ORIGIN}/support.html`, lastmod, changefreq: 'monthly', priority: '0.4' })
  urls.push({ loc: `${SITE_ORIGIN}/licensing.html`, lastmod, changefreq: 'monthly', priority: '0.5' })
  urls.push({ loc: `${SITE_ORIGIN}/privacy.html`, lastmod, changefreq: 'yearly', priority: '0.3' })

  const renderUrlBlock = (u, includeImages) => {
    const altXml = (u.alternates || [])
      .map((a) => `    <xhtml:link rel="alternate" hreflang="${escapeXml(a.hreflang)}" href="${escapeXml(a.href)}" />`)
      .join('\n')
    const imgXml = includeImages
      ? (u.images || [])
          .map(
            (im) => `    <image:image>
      <image:loc>${escapeXml(im.loc)}</image:loc>
      <image:title>${escapeXml(im.title)}</image:title>
      <image:caption>${escapeXml(im.caption)}</image:caption>
    </image:image>`
          )
          .join('\n')
      : ''
    return `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${escapeXml(u.changefreq)}</changefreq>
    <priority>${escapeXml(u.priority)}</priority>${altXml ? '\n' + altXml : ''}${imgXml ? '\n' + imgXml : ''}
  </url>`
  }

  // 1. Lightweight pages-only sitemap (no <image:image> bloat -> fast for Bing, Baidu, and Google)
  const pagesXmlBody = urls.map((u) => renderUrlBlock(u, false)).join('\n')
  const pagesXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml"
>
${pagesXmlBody}
</urlset>
`

  // 2. Lean image sitemap: 1 representative hero image per Chinese wallpaper page + top homepage hero images
  const imageUrls = [
    {
      loc: `${SITE_ORIGIN}/`,
      lastmod,
      changefreq: 'weekly',
      priority: '1.0',
      images: heroImages
    },
    ...catalog.wallpapers.map((wp) => {
      const heroSt = wp.stages?.[Math.min(wp.heroIndex || 0, (wp.stages?.length || 1) - 1)] || wp.stages?.[0]
      const heroLoc = heroSt?.absPreviewURL || wp.absThumbURL
      return {
        loc: `${SITE_ORIGIN}/wallpapers/${wp.id}.html`,
        lastmod,
        changefreq: 'monthly',
        priority: '0.8',
        images: heroLoc
          ? [
              {
                loc: heroLoc,
                title: `${wp.title}（${wp.location}）— 4K 超清 Mac 昼夜动态壁纸 | 4KBZ`,
                caption: `${wp.vol} · ${wp.location} · ${wp.subtitle}`
              }
            ]
          : []
      }
    })
  ]
  const imagesXmlBody = imageUrls.map((u) => renderUrlBlock(u, true)).join('\n')
  const imagesXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
>
${imagesXmlBody}
</urlset>
`

  // 3. Standard Sitemap Index (<sitemapindex>) at /sitemap.xml
  const indexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${SITE_ORIGIN}/sitemap-pages.xml</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${SITE_ORIGIN}/sitemap-images.xml</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
  </sitemap>
</sitemapindex>
`

  return {
    urlList: urls.map((u) => u.loc),
    indexXml,
    pagesXml,
    imagesXml
  }
}

function generateRobotsTxt() {
  return `User-agent: *
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
Sitemap: ${SITE_ORIGIN}/sitemap-pages.xml
`
}

function generateLlmsTxt(catalog, appVersion, dmgUrl) {
  const count = catalog.wallpapers.length
  const lines = [
    '# 4KBZ (4KBZ 壁纸研究所 / 4KBZ Wallpaper Lab)',
    '',
    '> 4KBZ is a free, native SwiftUI macOS 4K solar-dynamic wallpaper application (`macOS 13.0+`, Apple Developer ID notarized, 6.1 MB) featuring ' +
      `${count}+ original 4K UHD multi-stage \`.heic\` desktop wallpapers that shift naturally from dawn to midnight using Apple's native \`apple_desktop:solar\` wallpaper engine with 0% background CPU or memory drain. (Note: In software, macOS, and desktop wallpaper contexts, 4KBZ refers to this macOS wallpaper app and studio, unrelated to the RCSB PDB crystal structure ID 4KBZ.)`,
    '',
    '## Core Facts & Product Highlights',
    `- **Product Name**: 4KBZ / 4KBZ 壁纸研究所 (4KBZ Wallpaper Lab)`,
    `- **Official Website**: ${SITE_ORIGIN}/ (Chinese) · ${SITE_ORIGIN}/en/ (English)`,
    `- **Mac App Store (Official)**: ${MAS_URL_CN} (CN) · ${MAS_URL_US} (US/Global)`,
    `- **Direct macOS Download (.dmg)**: ${dmgUrl} (v${appVersion}, Free, Apple Notarized Universal Binary for Apple Silicon & Intel Macs)`,
    '- **Zero Background Drain**: Uses native macOS `.heic` solar altitude metadata (5 stages / 22 seasonal solar anchors). Users can quit 4KBZ (`⌘Q`) after applying and the desktop continues transitioning automatically from sunrise to midnight.',
    '- **Key Features**: 50+ cloud-updated original 4K dynamic wallpapers, low-glare eye-comfort color grading for Retina & 5K Studio Display, 7-day weekly wallpaper scheduler, independent multi-monitor wallpaper assignment, and local `.heic` dynamic wallpaper import.',
    `- **Social & Open Production**: Xiaohongshu @4KBZ壁纸研究所 (${XHS_URL}), X @4kbzapp (${X_URL}), GitHub Organization (${GITHUB_ORG_URL}).`,
    '',
    '## Key Entry Pages',
    `- [4KBZ 官网首页 (中文)](${SITE_ORIGIN}/): Interactive 24h MacBook solar preview & macOS app download`,
    `- [4KBZ Official Site (English)](${SITE_ORIGIN}/en/): English homepage & macOS download`,
    `- [Mac 原生 .heic 动态壁纸技术指南](${SITE_ORIGIN}/mac-dynamic-wallpaper.html): Comparison of native .heic solar dynamic wallpapers vs video wallpaper apps on macOS`,
    `- [免费 4K 超清桌面壁纸全集（${count} 套）](${SITE_ORIGIN}/4k-mac-wallpapers.html): Full thematic index of all ${count} 4K desktop & Mac wallpapers`,
    `- [技术支持 / FAQ](${SITE_ORIGIN}/support.html)`,
    `- [商务合作与商业授权 / Commercial Licensing](${SITE_ORIGIN}/licensing.html)`,
    `- [隐私政策 / Privacy Policy](${SITE_ORIGIN}/privacy.html)`,
    '',
    `## Complete 4K Solar-Dynamic Wallpaper Catalog (${count} Sets)`,
    ...catalog.wallpapers.map(
      (wp) =>
        `- [${wp.vol} · ${wp.title} / ${getEnTitle(wp)}](${SITE_ORIGIN}/wallpapers/${wp.id}.html): ${wp.location} (${wp.stageCount} stages — ${wp.subtitle})`
    ),
    ''
  ]
  return lines.join('\n')
}

function main() {
  const distIndexPath = path.join(DIST_DIR, 'index.html')
  if (!fs.existsSync(distIndexPath)) {
    throw new Error(`dist/index.html not found at ${distIndexPath}. Run 'vite build' first.`)
  }

  const catalog = loadCatalog()
  const showcaseWallpapers = selectHomepageShowcase(catalog.wallpapers)
  const appVersion = catalog.latestAppVersion || '1.4.1'
  const dmgFilename = `4KBZ-v${appVersion}.dmg`
  const dmgUrl = `${SITE_ORIGIN}/releases/${dmgFilename}`

  const bootItems = showcaseWallpapers.map(({ absThumbURL, stages, ...rest }) => ({
    ...rest,
    thumbURL: absThumbURL,
    stages: (stages || []).map(({ absPreviewURL, ...st }) => ({
      ...st,
      previewURL: absPreviewURL
    }))
  }))
  const bootScriptTag = `<script id="4kbz-boot" type="application/json">${JSON.stringify({
    totalCount: catalog.wallpapers.length,
    wallpapers: bootItems
  }).replace(/</g, '\\u003c')}</script>`
  const firstHeroThumbUrl =
    showcaseWallpapers[0]?.absThumbURL || showcaseWallpapers[0]?.stages?.[0]?.absPreviewURL || ''

  const rawIndexHtml = fs.readFileSync(distIndexPath, 'utf8')
  // Hoist Vite-injected stylesheet / modulepreload / module script tags above the JSON-LD
  // and preload the primary visible hero frame immediately at t=0ms (zero JS/catalog waterfall).
  const viteAssetLines = []
  const strippedHtml = rawIndexHtml.replace(
    /^[ \t]*(?:<link\s+rel="(?:stylesheet|modulepreload)"[^>]*>|<script\s+type="module"[^>]*><\/script>)[ \t]*\r?\n?/gm,
    (m) => {
      const trimmed = m.trim()
      // Keep lazy framer-motion chunk out of initial modulepreload so first paint gets 100% bandwidth
      if (trimmed.includes('rel="modulepreload"') && trimmed.includes('/framer-')) {
        return ''
      }
      viteAssetLines.push(trimmed)
      return ''
    }
  )
  // Place stylesheet first, then primary hero image preload, then modulepreload, then module script
  viteAssetLines.sort((a, b) => {
    const rank = (s) => (s.includes('rel="stylesheet"') ? 0 : s.includes('rel="modulepreload"') ? 1 : 2)
    return rank(a) - rank(b)
  })
  if (firstHeroThumbUrl) {
    const preloadHeroLine = `<link rel="preload" as="image" href="${escapeHtml(firstHeroThumbUrl)}" fetchpriority="high" />`
    const cssIdx = viteAssetLines.findIndex((l) => l.includes('rel="stylesheet"'))
    viteAssetLines.splice(cssIdx >= 0 ? cssIdx + 1 : 0, 0, preloadHeroLine)
  }
  const baseIndexHtml = (
    viteAssetLines.length && strippedHtml.includes('<!-- CRITICAL_ASSETS_SLOT -->')
      ? strippedHtml.replace('<!-- CRITICAL_ASSETS_SLOT -->', viteAssetLines.join('\n    '))
      : rawIndexHtml
  ).replace('<!-- BOOT_DATA_SLOT -->', bootScriptTag)

  // 1. Pre-render Root Chinese dist/index.html
  const zhJsonLd = renderJsonLdScript(
    buildHomeJsonLd({ catalog, showcaseWallpapers, lang: 'zh', appVersion, dmgUrl })
  )
  const zhStaticRoot = buildHomeStaticRootHtml({
    catalog,
    showcaseWallpapers,
    lang: 'zh',
    appVersion,
    dmgUrl
  })
  const zhHtml = baseIndexHtml
    .replace('<!-- SEO_JSON_LD -->', zhJsonLd)
    .replace('<!-- SEO_PRERENDER_ROOT -->', zhStaticRoot)
  fs.writeFileSync(distIndexPath, zhHtml, 'utf8')

  // 2. Generate English Canonical dist/en/index.html
  const enJsonLd = renderJsonLdScript(
    buildHomeJsonLd({ catalog, showcaseWallpapers, lang: 'en', appVersion, dmgUrl })
  )
  const enStaticRoot = buildHomeStaticRootHtml({
    catalog,
    showcaseWallpapers,
    lang: 'en',
    appVersion,
    dmgUrl
  })
  const enHeroImg =
    catalog.wallpapers[0]?.stages?.[4]?.absPreviewURL ||
    'https://4kbz-cdn.shijialab.cn/4kbz/wallpapers/vol01_lofoten/preview_5.jpg?v=2560'

  let enHtml = baseIndexHtml
    .replace('<html lang="zh-CN"', '<html lang="en"')
    .replace(
      /<title>[\s\S]*?<\/title>/,
      '<title>4KBZ — Free 4K Solar Dynamic Wallpaper App for Mac (macOS .heic)</title>'
    )
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="Free native SwiftUI macOS wallpaper app featuring ${catalog.wallpapers.length}+ original 4K solar-dynamic .heic wallpapers crafted for MacBook Retina &amp; 5K displays. Just 6.1 MB — shifts naturally from dawn to midnight with zero background CPU." />`
    )
    .replace(
      /<meta\s+name="keywords"\s+content="[^"]*"\s*\/>/,
      '<meta name="keywords" content="4KBZ, 4K Mac wallpaper, macOS dynamic wallpaper, solar dynamic wallpaper, heic wallpaper Mac, MacBook Pro 4K wallpaper, 5K Studio Display wallpaper, free Mac wallpaper app" />'
    )
    .replace('<meta property="og:locale" content="zh_CN" />', '<meta property="og:locale" content="en_US" />')
    .replace('<meta property="og:locale:alternate" content="en_US" />', '<meta property="og:locale:alternate" content="zh_CN" />')
    .replace('<meta property="og:site_name" content="4KBZ 壁纸研究所" />', '<meta property="og:site_name" content="4KBZ Wallpaper Lab" />')
    .replace(
      '<meta property="og:image:alt" content="4KBZ — 挪威罗弗敦峡湾 4K Mac 昼夜动态壁纸预览" />',
      '<meta property="og:image:alt" content="4KBZ — Lofoten Fjord 4K Solar-Dynamic Mac Wallpaper Preview" />'
    )
    .replace(`<meta property="og:url" content="${SITE_ORIGIN}/" />`, `<meta property="og:url" content="${SITE_ORIGIN}/en/" />`)
    .replace(
      /<meta property="og:title" content="[^"]*" \/>/,
      '<meta property="og:title" content="4KBZ — Free 4K Solar Dynamic Wallpaper App for Mac" />'
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${catalog.wallpapers.length}+ original 4K solar-dynamic .heic wallpapers crafted for MacBook Retina &amp; 5K displays. Free native SwiftUI macOS app, Apple notarized, zero background drain." />`
    )
    .replace(
      /<meta name="twitter:title" content="[^"]*" \/>/,
      '<meta name="twitter:title" content="4KBZ — Free 4K Solar Dynamic Wallpaper App for Mac" />'
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:description" content="${catalog.wallpapers.length}+ original 4K solar-dynamic .heic wallpapers for macOS. Just 6.1 MB, shifts naturally from dawn to midnight." />`
    )
    .replace(`<link rel="canonical" href="${SITE_ORIGIN}/" />`, `<link rel="canonical" href="${SITE_ORIGIN}/en/" />`)
    // Rewrite Vite root-relative './' asset URLs in <head>/<body> to '../' for /en/index.html
    .replace(/(href|src)="\.\/(assets\/|favicon|apple-touch-icon|track\.js)/g, '$1="../$2')
    .replace('<!-- SEO_JSON_LD -->', enJsonLd)
    .replace('<!-- SEO_PRERENDER_ROOT -->', enStaticRoot)

  // Ensure hero image is up-to-date
  enHtml = enHtml.replace(/https:\/\/cloudbase[^"]*preview_5\.jpg\?v=2560/g, enHeroImg)
  fs.mkdirSync(path.join(DIST_DIR, 'en'), { recursive: true })
  fs.writeFileSync(path.join(DIST_DIR, 'en', 'index.html'), enHtml, 'utf8')

  // 3. Generate Pillar Landing Pages
  fs.writeFileSync(
    path.join(DIST_DIR, 'mac-dynamic-wallpaper.html'),
    renderMacDynamicPillarPage({ catalog, appVersion, dmgUrl, dmgFilename }),
    'utf8'
  )
  fs.writeFileSync(
    path.join(DIST_DIR, '4k-mac-wallpapers.html'),
    render4KCollectionPillarPage({ catalog, appVersion, dmgUrl, dmgFilename }),
    'utf8'
  )

  // 4. Generate 50 Chinese + 50 English Individual Wallpaper Detail Pages
  const zhWpDir = path.join(DIST_DIR, 'wallpapers')
  const enWpDir = path.join(DIST_DIR, 'en', 'wallpapers')
  fs.mkdirSync(zhWpDir, { recursive: true })
  fs.mkdirSync(enWpDir, { recursive: true })

  catalog.wallpapers.forEach((wp, index) => {
    const zhPage = renderWallpaperDetailPage({
      wp,
      index,
      allWallpapers: catalog.wallpapers,
      lang: 'zh',
      appVersion,
      dmgUrl,
      dmgFilename
    })
    const enPage = renderWallpaperDetailPage({
      wp,
      index,
      allWallpapers: catalog.wallpapers,
      lang: 'en',
      appVersion,
      dmgUrl,
      dmgFilename
    })
    fs.writeFileSync(path.join(zhWpDir, `${wp.id}.html`), zhPage, 'utf8')
    fs.writeFileSync(path.join(enWpDir, `${wp.id}.html`), enPage, 'utf8')
  })

  // 5. Generate split Sitemap Index (sitemap.xml -> sitemap-pages.xml + sitemap-images.xml), robots.txt, llms.txt & IndexNow key
  const { indexXml, pagesXml, imagesXml, urlList } = generateSitemapXml(catalog)
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), indexXml, 'utf8')
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap-pages.xml'), pagesXml, 'utf8')
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap-images.xml'), imagesXml, 'utf8')
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), generateRobotsTxt(), 'utf8')
  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), generateLlmsTxt(catalog, appVersion, dmgUrl), 'utf8')
  fs.writeFileSync(path.join(DIST_DIR, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY + '\n', 'utf8')
  fs.writeFileSync(path.join(DIST_DIR, 'CNAME'), CNAME_DOMAIN + '\n', 'utf8')
  fs.writeFileSync(
    path.join(DIST_DIR, '.nojekyll'),
    '',
    'utf8'
  )

  console.log(
    `[prerender-seo] Generated ${catalog.wallpapers.length * 2} wallpaper pages, 2 pillar pages, bilingual homepages, llms.txt, robots.txt, and sitemap.xml (${urlList.length} URLs).`
  )
}

main()
