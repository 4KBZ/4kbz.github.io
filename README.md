# 4KBZ Official Website

Official landing page for **[4KBZ 壁纸研究所](https://4kbz.github.io)** — a native SwiftUI macOS 4K dynamic wallpaper client.

## Tech Stack

- **React 18 + TypeScript + Vite 6 + Tailwind CSS**
- **WebGL GLSL Fragment Shader** (`AuroraShaderCanvas.tsx`) — real-time GPU aurora & starfield synced with solar daylight phases
- **GSAP + ScrollTrigger + Lenis** (`PinnedCinemaHero.tsx`) — inertial smooth scroll & pinned 24-hour solar scrubbing hardware stage
- **Framer Motion** — interactive day-to-night spatial curtain, 3D tilt spotlight Bento grid, and fullscreen 2.5K gallery lightbox

## Development

```bash
npm install
npm run dev
npm run build
```

Pushing to `main` automatically builds and deploys to https://4kbz.github.io via GitHub Actions.
