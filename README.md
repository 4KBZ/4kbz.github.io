# 4KBZ 壁纸研究所 — Mac 原生 4K 动态壁纸软件 & 超清电脑桌面壁纸官网

**[4KBZ 壁纸研究所 (4kbz.github.io)](https://4kbz.github.io/)** 是专为 macOS 打造的免费纯原生 SwiftUI **4K 昼夜动态壁纸客户端**（Apple 公证签名，仅 6.1 MB），收录 **50+ 套** 基于苹果原生 `apple_desktop:solar` `.heic` 太阳轨迹引擎的原创 4K 超清桌面壁纸——设置后退出 App 依然随日升月落自然切换，零后台 CPU 与内存耗电。

- **中文官网首页**：[https://4kbz.github.io/](https://4kbz.github.io/)
- **English Official Site**：[https://4kbz.github.io/en/](https://4kbz.github.io/en/)
- **Mac 原生 `.heic` 动态壁纸技术指南**：[https://4kbz.github.io/mac-dynamic-wallpaper.html](https://4kbz.github.io/mac-dynamic-wallpaper.html)
- **免费 4K 超清桌面壁纸全集（50+ 套图鉴）**：[https://4kbz.github.io/4k-mac-wallpapers.html](https://4kbz.github.io/4k-mac-wallpapers.html)
- **图片站点地图 / AI 索引**：[`sitemap.xml`](https://4kbz.github.io/sitemap.xml) · [`llms.txt`](https://4kbz.github.io/llms.txt)

## Tech Stack

- **React 18 + TypeScript + Vite 6 + Tailwind CSS**
- **Build-Time Static SEO Pre-renderer** (`scripts/prerender-seo.mjs`) — generates bilingual static HTML homepages, thematic SEO pillar pages, 100+ individual wallpaper detail pages, Schema.org JSON-LD (`SoftwareApplication`, `FAQPage`, `ImageGallery`), Google Image Sitemap, `llms.txt`, and IndexNow push notifications
- **WebGL GLSL Fragment Shader** (`AuroraShaderCanvas.tsx`) — real-time GPU aurora & starfield synced with solar daylight phases
- **GSAP + ScrollTrigger + Lenis** (`PinnedCinemaHero.tsx`) — inertial smooth scroll & pinned 24-hour solar scrubbing hardware stage
- **Framer Motion** — interactive day-to-night spatial curtain, 3D tilt spotlight Bento grid, and fullscreen 2.5K gallery lightbox

## Development

```bash
npm install
npm run dev
npm run build
```

Pushing to `main` (including automated `public/catalog.json` updates from [`4KBZ/wallpaper-studio`](https://github.com/4KBZ/wallpaper-studio)) automatically rebuilds all static SEO pages and deploys to https://4kbz.github.io via GitHub Actions.
