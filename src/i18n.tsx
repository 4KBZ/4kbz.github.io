import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { WallpaperItem, WallpaperStage } from './types'

export type Lang = 'zh' | 'en'

const STORAGE_KEY = '4kbz_lang'

interface WallpaperEnMeta {
  title: string
  location: string
}

export const WALLPAPER_EN_MAP: Record<string, WallpaperEnMeta> = {
  vol01_lofoten: { title: 'Lofoten Fjord', location: 'Norway · Lofoten Islands' },
  vol02_tekapo: { title: 'Lake Tekapo Church', location: 'New Zealand · South Island' },
  vol03_uyuni: { title: 'Salar de Uyuni Mirror', location: 'Bolivia · Uyuni Salt Flats' },
  vol04_iceland: { title: 'Iceland Sea Island', location: 'Iceland · North Atlantic' },
  vol04_hawaii_napali_coast: { title: 'Nā Pali Coast', location: 'USA · Kauaʻi, Hawaii' },
  vol05_fuji: { title: 'Mount Fuji Reflection', location: 'Japan · Lake Kawaguchi' },
  vol06_matterhorn: { title: 'Matterhorn Peak', location: 'Switzerland · Zermatt' },
  vol07_monument: { title: 'Monument Valley', location: 'USA · Colorado Plateau' },
  vol08_faroe: { title: 'Faroe Islands Lighthouse', location: 'Denmark · Faroe Islands' },
  vol09_snowlake: { title: 'Alpine Glacial Lake', location: 'Alps · High Mountain Lake' },
  vol10_changbai: { title: 'Changbai Heaven Lake', location: 'China · Jilin' },
  vol11_guilin: { title: 'Misty Li River', location: 'China · Guilin, Guangxi' },
  vol12_yosemite: { title: 'Yosemite Valley', location: 'USA · California' },
  vol13_funes: { title: 'Val di Funes', location: 'Italy · South Tyrol' },
  vol14_seceda: { title: 'Seceda Ridgeline', location: 'Italy · Dolomites' },
  vol15_baikal: { title: 'Lake Baikal Blue Ice', location: 'Russia · Siberia' },
  vol16_freycinet: { title: 'Freycinet Coast', location: 'Australia · Tasmania' },
  vol17_bromo: { title: 'Mount Bromo', location: 'Indonesia · East Java' },
  vol18_tongma: { title: 'Tongma River Dike', location: 'China · Anqing, Anhui' },
  vol18_zhangjiajie_cloud_peaks: { title: 'Zhangjiajie Cloud Peaks', location: 'China · Zhangjiajie, Hunan' },
  vol19_blacksand: { title: 'Reynisfjara Black Sand', location: 'Iceland · Vík' },
  vol20_aranya: { title: 'Aranya Seashore Chapel', location: 'China · Qinhuangdao' },
  vol20_whitsundays_hill_inlet: { title: 'Whitsundays Hill Inlet', location: 'Australia · Whitsunday Islands' },
  vol21_henningsvaer_stadion: { title: 'Henningsvær Stadion', location: 'Norway · Lofoten Islands' },
  vol22_el_capitan: { title: 'El Capitan', location: 'USA · Yosemite National Park' },
  vol23_omuro_fuji: { title: 'Mount Omuro & Fuji', location: 'Japan · Ito, Shizuoka' },
  vol24_mont_saint_michel: { title: 'Mont-Saint-Michel', location: 'France · Normandy' },
  vol24_serengeti_kilimanjaro: { title: 'Mount Kilimanjaro Reflection', location: 'East Africa · Amboseli & Kilimanjaro' },
  vol25_sayram_lake_overlook: { title: 'Sayram Lake Overlook', location: 'China · Xinjiang' },
  vol26_hakone_ashi_fuji: { title: 'Lake Ashi & Fuji', location: 'Japan · Hakone, Kanagawa' },
  vol27_jiuzhaigou_five_flower_lake: { title: 'Five Flower Lake', location: 'China · Jiuzhaigou, Sichuan' },
  vol28_oia_santorini_caldera: { title: 'Oia Santorini Caldera', location: 'Greece · Santorini' },
  vol29_morigele_river_steppe: { title: 'Morigele River Steppe', location: 'China · Hulunbuir' },
  vol30_reine_lofoten_bay: { title: 'Reine Fishing Village', location: 'Norway · Reine, Lofoten' },
  vol30_neuschwanstein_castle: { title: 'Neuschwanstein Castle', location: 'Germany · Bavaria, Neuschwanstein' },
  vol31_dali_erhai_pastoral: { title: 'Erhai Pastoral', location: 'China · Dali, Yunnan' },
  vol32_grindelwald_alpine_pasture: { title: 'Grindelwald Alpine Pasture', location: 'Switzerland · Bernese Oberland' },
  vol33_torres_del_paine_pehoe: { title: 'Torres del Paine & Pehoé', location: 'Chile · Patagonia' },
  vol34_kirkjufell_kirkjufellsfoss: { title: 'Kirkjufell & Falls', location: 'Iceland · Snæfellsnes' },
  vol35_shirakawago_winter_valley: { title: 'Shirakawa-go Winter', location: 'Japan · Gifu' },
  vol36_old_man_of_storr_skye: { title: 'Old Man of Storr', location: 'UK · Isle of Skye, Scotland' },
  vol37_yuanyang_hani_terraces: { title: 'Yuanyang Hani Terraces', location: 'China · Honghe, Yunnan' },
  vol38_deadvlei_namib_desert: { title: 'Deadvlei Namib Desert', location: 'Namibia · Sossusvlei' },
  vol39_moraine_lake_ten_peaks: { title: 'Moraine Lake & Ten Peaks', location: 'Canada · Banff National Park' },
  vol40_lenggacuo_mount_gongga: { title: 'Lenggacuo & Mount Gongga', location: 'China · Ganzi, Sichuan' },
  vol41_como_bellagio: { title: 'Lake Como Bellagio', location: 'Italy · Lombardy' },
  vol42_hemu_snow_village: { title: 'Hemu Snow Village', location: 'China · Altay, Xinjiang' },
  vol43_lauterbrunnen_valley: { title: 'Lauterbrunnen Valley', location: 'Switzerland · Bernese Oberland' },
  vol44_milford_sound_mitre_peak: { title: 'Milford Sound', location: 'New Zealand · Fiordland' },
  vol45_huangshan_winter_clouds: { title: 'Huangshan Sea of Clouds', location: 'China · Anhui' },
  vol46_namtso_nyenchen_tanglha: { title: 'Namtso & Nyenchen Tanglha', location: 'China · Tibet' },
  vol47_biei_solitary_spruce: { title: 'Biei Solitary Spruce', location: 'Japan · Hokkaido' },
  vol48_preikestolen_lysefjord: { title: 'Preikestolen & Lysefjord', location: 'Norway · Rogaland' },
  vol49_horseshoe_bend_arizona: { title: 'Horseshoe Bend', location: 'USA · Page, Arizona' },
  vol50_big_sur_bixby_bridge: { title: 'Bixby Creek Bridge', location: 'USA · Big Sur, California' }
}

function titleFromSlug(id: string): string {
  const cleaned = id.replace(/^vol\d+[_-]?/i, '')
  if (!cleaned) return id
  return cleaned
    .split(/[_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export function getLocalizedTitle(wp: WallpaperItem, lang: Lang): string {
  if (lang === 'zh') return wp.title
  return wp.titleEn || WALLPAPER_EN_MAP[wp.id]?.title || titleFromSlug(wp.id)
}

export function getLocalizedLocation(wp: WallpaperItem, lang: Lang): string {
  if (lang === 'zh') return wp.location
  return wp.locationEn || WALLPAPER_EN_MAP[wp.id]?.location || ''
}

export function getLocalizedStageLabel(stage: WallpaperStage, lang: Lang): string {
  if (lang === 'zh') return stage.label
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
  if (h >= 22 && h < 23.5) return 'Starry Night'
  return 'Midnight Stars'
}

export function getLocalizedStageDesc(stage: WallpaperStage, lang: Lang): string {
  if (lang === 'zh') return stage.desc
  if (stage.descEn) return stage.descEn

  const lbl = stage.label || ''
  if (lbl.includes('极光')) return 'Aurora glow over tranquil night skies · Easy on the eyes'
  if (lbl.includes('银河')) return 'Milky Way brilliance in calm midnight darkness'

  const h = stage.hour ?? parseInt((stage.time || '12:00').split(':')[0], 10)
  if (h >= 4 && h < 8) return 'Muted morning glow · Gentle eye-comfort palette'
  if (h >= 8 && h < 11) return 'Soft low-glare daylight · Comfortable for long sessions'
  if (h >= 11 && h < 16) return 'Clear balanced daylight · Crisp & understated'
  if (h >= 16 && h < 19.5) return 'Warm golden-hour clouds · Calm evening glow'
  if (h >= 19.5 && h < 22) return 'Deep indigo twilight · Refined & serene'
  return 'Quiet starry night · Dark-mode friendly'
}

export const ZH_SEO_TITLE = '4KBZ 壁纸研究所 — 免费 Mac 4K 动态壁纸软件 & 超清电脑桌面壁纸下载'
export const EN_SEO_TITLE = '4KBZ — Free 4K Solar Dynamic Wallpaper App for Mac (macOS .heic)'
export const ZH_SEO_DESC =
  '4KBZ 壁纸研究所是专为 macOS 打造的免费原生 4K 动态壁纸软件，精选 100+ 套随日升月落与浅深外观自动变幻的苹果原生 .heic 动态壁纸与 4K 超清桌面壁纸。纯 SwiftUI 构建，苹果公证签名，退出 App 零后台耗电，适配 MacBook Retina 与 5K 显示器。'
export const EN_SEO_DESC =
  'Free native SwiftUI macOS wallpaper app featuring 100+ original 4K solar-dynamic & Light/Dark .heic wallpapers crafted for MacBook Retina & 5K displays. Shifts naturally from dawn to midnight with zero background CPU.'

function detectInitialLang(): Lang {
  if (typeof window === 'undefined') return 'zh'
  try {
    const params = new URLSearchParams(window.location.search)
    const q = params.get('lang')?.toLowerCase()
    if (q === 'en' || q === 'zh') return q

    if (/\/en(\/|$)/.test(window.location.pathname)) return 'en'

    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'zh') return saved

    const docLang = (document.documentElement.lang || '').toLowerCase()
    if (docLang.startsWith('en')) return 'en'
    return 'zh'
  } catch {
    return 'zh'
  }
}

interface I18nContextValue {
  lang: Lang
  isEn: boolean
  setLang: (lang: Lang) => void
  toggleLang: () => void
  t: (zh: string, en: string) => string
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectInitialLang)

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }, [])

  const toggleLang = useCallback(() => {
    setLang(lang === 'zh' ? 'en' : 'zh')
  }, [lang, setLang])

  const t = useCallback((zh: string, en: string) => (lang === 'en' ? en : zh), [lang])

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN'
    document.title = lang === 'en' ? EN_SEO_TITLE : ZH_SEO_TITLE
    const metaDesc = document.querySelector('meta[name="description"]')
    if (metaDesc) {
      metaDesc.setAttribute('content', lang === 'en' ? EN_SEO_DESC : ZH_SEO_DESC)
    }
  }, [lang])

  const value = useMemo(
    () => ({ lang, isEn: lang === 'en', setLang, toggleLang, t }),
    [lang, setLang, toggleLang, t]
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
