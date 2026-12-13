import { useEffect, useRef } from 'react'
import type { SolarPalette } from '../types'

interface Props {
  palette: SolarPalette
}

const VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res.xy) / min(u_res.x, u_res.y);

  // Interactive cursor gravity warp
  vec2 m = (u_mouse - 0.5) * vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  float mDist = length(p - m);
  p += (p - m) * exp(-mDist * 2.8) * 0.12;

  float t = u_time * 0.16;

  // Flowing Aurora ribbons
  float q = fbm(p * 1.45 + vec2(t, -t * 0.5));
  float r = fbm(p * 1.85 + vec2(q * 2.2 - t * 0.6, q * 1.7 + t * 0.4));
  float ribbon = smoothstep(0.28, 0.92, r);

  // Soft vertical atmospheric falloff
  float horizon = exp(-pow((uv.y - 0.62) * 2.2, 2.0));
  vec3 col = mix(u_c1, u_c2, smoothstep(0.15, 0.85, q));
  col = mix(col, u_c3, smoothstep(0.3, 0.9, uv.x * 0.6 + r * 0.5));

  // Subtle ambient energy (Apple dark-mode restrained glow)
  vec3 aurora = col * ribbon * (0.26 + 0.34 * horizon);

  // Delicate circular pinpoint stars (calibrated for low-power 640px shader buffer)
  vec2 starScale = vec2(u_res.x / 16.0, u_res.y / 16.0);
  vec2 starGrid = floor(uv * starScale);
  vec2 starLocal = fract(uv * starScale) - 0.5;
  float s = hash(starGrid);
  float jitterX = (hash(starGrid + 13.7) - 0.5) * 0.55;
  float jitterY = (hash(starGrid + 47.3) - 0.5) * 0.55;
  float starDist = length(starLocal - vec2(jitterX, jitterY));
  float twinkle = 0.45 + 0.55 * sin(u_time * (1.2 + s * 2.4) + s * 31.4);
  float starMask = step(0.968, s) * smoothstep(0.085, 0.0, starDist) * twinkle * 0.52;

  // Cursor spotlight halo
  float cursorHalo = exp(-mDist * 3.4) * 0.14;
  vec3 finalCol = aurora + col * cursorHalo + vec3(starMask);

  // Deep obsidian vignette
  float vig = smoothstep(1.35, 0.25, length(p));
  finalCol *= (0.45 + 0.55 * vig);

  gl_FragColor = vec4(finalCol, 1.0);
}
`

export function AuroraShaderCanvas({ palette }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const targetRef = useRef<SolarPalette>(palette)
  const currentRef = useRef<{ c1: number[]; c2: number[]; c3: number[] }>({
    c1: [...palette.c1],
    c2: [...palette.c2],
    c3: [...palette.c3]
  })
  const mouseRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 })

  useEffect(() => {
    targetRef.current = palette
  }, [palette])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' })
    if (!gl) return

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)
      if (!sh) return null
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh)
        return null
      }
      return sh
    }

    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) return

    const prog = gl.createProgram()
    if (!prog) return
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)

    const locPos = gl.getAttribLocation(prog, 'a_pos')
    gl.enableVertexAttribArray(locPos)
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(prog, 'u_res')
    const uTime = gl.getUniformLocation(prog, 'u_time')
    const uMouse = gl.getUniformLocation(prog, 'u_mouse')
    const uC1 = gl.getUniformLocation(prog, 'u_c1')
    const uC2 = gl.getUniformLocation(prog, 'u_c2')
    const uC3 = gl.getUniformLocation(prog, 'u_c3')

    const resize = () => {
      // Cap shader buffer to 640px max width — soft aurora looks identical while cutting GPU pixel load ~4x
      const vw = Math.max(1, window.innerWidth)
      const vh = Math.max(1, window.innerHeight)
      const scale = Math.min(1, 640 / vw)
      canvas.width = Math.max(1, Math.floor(vw * scale))
      canvas.height = Math.max(1, Math.floor(vh * scale))
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    resize()
    window.addEventListener('resize', resize)

    const onMove = (e: MouseEvent) => {
      mouseRef.current.tx = e.clientX / Math.max(1, window.innerWidth)
      mouseRef.current.ty = 1.0 - e.clientY / Math.max(1, window.innerHeight)
    }
    window.addEventListener('mousemove', onMove, { passive: true })

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const FRAME_INTERVAL_MS = 50 // 20fps cap — indistinguishable for slow aurora, ~6x lower GPU draw load on 120Hz displays
    let raf = 0
    let lastDraw = 0
    const start = performance.now()
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t

    const drawFrame = (now: number) => {
      const elapsed = (now - start) * 0.001
      const tgt = targetRef.current
      const cur = currentRef.current
      for (let i = 0; i < 3; i++) {
        cur.c1[i] = lerp(cur.c1[i], tgt.c1[i], 0.14)
        cur.c2[i] = lerp(cur.c2[i], tgt.c2[i], 0.14)
        cur.c3[i] = lerp(cur.c3[i], tgt.c3[i], 0.14)
      }
      mouseRef.current.x = lerp(mouseRef.current.x, mouseRef.current.tx, 0.18)
      mouseRef.current.y = lerp(mouseRef.current.y, mouseRef.current.ty, 0.18)

      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, elapsed)
      gl.uniform2f(uMouse, mouseRef.current.x, mouseRef.current.y)
      gl.uniform3f(uC1, cur.c1[0], cur.c1[1], cur.c1[2])
      gl.uniform3f(uC2, cur.c2[0], cur.c2[1], cur.c2[2])
      gl.uniform3f(uC3, cur.c3[0], cur.c3[1], cur.c3[2])

      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }

    const tick = (now: number) => {
      if (document.hidden) {
        raf = 0
        return
      }
      if (now - lastDraw >= FRAME_INTERVAL_MS) {
        lastDraw = now
        drawFrame(now)
      }
      raf = requestAnimationFrame(tick)
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf)
          raf = 0
        }
      } else if (!reducedMotion && !raf) {
        lastDraw = 0
        raf = requestAnimationFrame(tick)
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    if (reducedMotion) {
      drawFrame(performance.now())
    } else if (!document.hidden) {
      raf = requestAnimationFrame(tick)
    }

    return () => {
      if (raf) cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMove)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-90"
    />
  )
}
