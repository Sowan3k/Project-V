'use client'

/**
 * Phosphor Garden: polar-rose flowers that open and close on a curved screen, seen through red,
 * green and blue phosphor stripes. The flower under the pointer opens wider, and a click on open
 * ground gives the screen a short wobble. WebGL, with no dependencies.
 *
 * The flowers, their motion and their colours are as supplied. The supplied shader lights them on
 * a black screen; this one draws only the flowers, so the page keeps its own colours behind them.
 * The code around it is adapted for a ground that sits behind every page: it listens to the window, because content covers it; it draws at most
 * 30 frames a second; and on a device that cannot keep up it stops on a still frame. It is also
 * still for a reader who asked for reduced motion, and stops while the tab is hidden.
 */
import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react'

type Colours = readonly [string, string]

export type PhosphorGardenProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  children?: ReactNode
  /** Animation rate multiplier. */
  speed?: number
  /** Effect strength, 0 to 2. */
  intensity?: number
  /** Two hex colours: petal and heart. */
  colors?: Colours
  /** Pointer and click reactivity. */
  interactive?: boolean
  /** Hold the current frame. */
  paused?: boolean
}

const DEFAULT_COLORS: Colours = ['#d0457a', '#ffe08a']

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

const FRAG = `precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_pulse;
uniform float u_intensity;
uniform vec3 u_c0;
uniform vec3 u_c1;
#define T u_time
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float W(){return .5*u_res.x/min(u_res.x,u_res.y);}
// One flower laid over the others. Colour is multiplied by cover, as the page expects it.
vec4 rose(vec4 under,vec2 p,vec2 c,float s,float k,float sp,float open){
  vec2 q=(p-c)/s;
  q*=rot(T*sp);
  float r=length(q);
  float a=atan(q.y,q.x);
  float pr=abs(cos(k*a*.5))*open;
  float pet=smoothstep(.03,-.02,r-pr);
  float inner=smoothstep(.03,-.02,r-pr*.55);
  float core=smoothstep(.16,.1,r);
  vec3 col=mix(mix(u_c0,u_c1,inner*.6),u_c1,core);
  float cover=max(pet,core);
  float glow=.1*exp(-r*2.)*(1.-cover);
  vec4 flower=vec4(col*cover+u_c0*glow,cover+glow)*min(u_intensity,1.);
  return flower+under*(1.-flower.a);
}
vec4 scene(vec2 p){
  vec4 c=vec4(0.);
  float w=W();
  for(int i=0;i<4;i++){
    float fi=float(i);
    vec2 pos=vec2((fi-1.5)*min(w*.5,.42),.05*sin(fi*2.1+T*.3)+(mod(fi,2.)-.5)*.2+.06);
    float k=4.+floor(mod(fi*1.7+floor(T*.12+fi*.37)*2.,5.));
    float open=.55+.45*sin(T*.6+fi*1.3);
    open*=1.+.35*exp(-length(pos-u_mouse)*5.);
    float s=.2+.03*sin(fi*3.);
    c=rose(c,p,pos,s,k,(mod(fi,2.)*2.-1.)*.15,open);
  }
  return c;
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  float px=1./min(u_res.x,u_res.y);
  vec2 uv=(fc-.5*u_res)*px;
  // barrel curvature
  vec2 bu=uv*(1.+.06*dot(uv,uv));
  float cw=6.;
  vec2 cell=floor(fc/vec2(cw,3.));
  vec2 cc=(cell+.5)*vec2(cw,3.);
  vec2 sp=(cc-.5*u_res)*px;
  sp*=1.+.06*dot(sp,sp);
  float wob=u_pulse*.02*sin(fc.y*.05+T*20.);
  vec4 red=scene(sp+vec2(wob,0.));
  vec4 green=scene(sp);
  vec4 blue=scene(sp-vec2(wob,0.));
  vec4 soft=scene(bu);
  vec3 img=vec3(red.r,green.g,blue.b);
  vec3 cover=mix(soft.aaa,vec3(red.a,green.a,blue.a),.55);
  float lx=mod(fc.x,cw);
  vec3 mask=vec3(step(lx,2.),step(2.,lx)*step(lx,4.),step(4.,lx));
  float ly=mod(fc.y,3.);
  float scan=smoothstep(0.,1.,ly)*smoothstep(3.,2.,ly);
  float roll=exp(-pow(fract(uv.y*.5-T*.12)-.5,2.)*90.);
  vec3 col=mix(soft.rgb,img,.55);
  // Stripes only as strong as each channel has room for, so the mean stays the petal's colour.
  vec3 room=min(vec3(.95),(1./max(col,vec3(.05))-1.)*1.5);
  vec3 screen=(1.+room*(mask-.3333))*(.95+.07*scan)*(1.+.06*roll);
  float a=max(cover.r,max(cover.g,cover.b));
  gl_FragColor=vec4(min(col*screen,vec3(a)),a);
}`

type Point = [number, number]

/** The most pixels drawn per frame. The browser scales the rest. */
const PIXELS = 1.3e6
const FRAME = 1000 / 30
/** A mean gap this long, over this many frames, means the device cannot keep up. */
const TOO_SLOW = 90
const SAMPLE = 14
const CONTROLS = 'a, button, input, select, textarea, label, summary'

function rgb(hex: string): number[] {
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.replace(/./g, '$&$&')
  const n = parseInt(h.slice(0, 6), 16) || 0
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export function PhosphorGarden({
  speed = 1,
  intensity = 1,
  colors = DEFAULT_COLORS,
  interactive = true,
  paused = false,
  className,
  style,
  children,
  ...rest
}: PhosphorGardenProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const props = useRef({ speed, intensity, colors, interactive, paused })
  const wake = useRef<() => void>(() => {})

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      preserveDrawingBuffer: true,
    })
    if (!gl) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const listeners = new AbortController()
    const on = { signal: listeners.signal, passive: true }
    let time = 4
    let last = performance.now()
    let raf = 0
    let hover = false
    let visible = true
    let slow = false
    let gaps: number[] = []
    let mouse: Point = [0, 0]
    let target: Point = [0, 0]
    let pulse = 0
    let colours = props.current.colors.map(rgb)
    let program: WebGLProgram | null = null

    const start = () => {
      const made = gl.createProgram()
      for (const [type, source] of [
        [gl.VERTEX_SHADER, VERT],
        [gl.FRAGMENT_SHADER, FRAG],
      ] as const) {
        const shader = gl.createShader(type)
        if (!shader) return
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        gl.attachShader(made, shader)
      }
      gl.bindAttribLocation(made, 0, 'p')
      gl.linkProgram(made)
      if (!gl.getProgramParameter(made, gl.LINK_STATUS)) return
      gl.useProgram(made)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
      program = made
    }

    const resize = () => {
      const { width, height } = wrap.getBoundingClientRect()
      const scale = Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(PIXELS / Math.max(1, width * height)),
      )
      canvas.width = Math.max(1, Math.round(width * scale))
      canvas.height = Math.max(1, Math.round(height * scale))
    }

    const still = () => reduced.matches || props.current.paused || slow
    const step = (dt: number) => {
      const p = props.current
      const held = still()
      if (!held) time += dt * p.speed
      if (!hover || !p.interactive)
        target = [0.32 * Math.cos(time * 0.37), 0.22 * Math.sin(time * 0.53)]
      const ease = held ? 1 : 1 - Math.exp(-dt * 5)
      mouse = [mouse[0] + (target[0] - mouse[0]) * ease, mouse[1] + (target[1] - mouse[1]) * ease]
      const want = p.colors.map(rgb)
      const blend = held ? 1 : 1 - Math.exp(-dt * 3.5)
      colours = colours.map((colour, i) =>
        colour.map((value, j) => value + ((want[i]?.[j] ?? value) - value) * blend),
      )
      pulse *= held ? 0 : Math.exp(-dt * 1.4)
    }

    const draw = () => {
      if (!program || gl.isContextLost()) return
      const at = (name: string) => gl.getUniformLocation(program as WebGLProgram, name)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(at('u_res'), canvas.width, canvas.height)
      gl.uniform1f(at('u_time'), time)
      gl.uniform2f(at('u_mouse'), ...mouse)
      gl.uniform1f(at('u_pulse'), pulse)
      gl.uniform1f(at('u_intensity'), props.current.intensity)
      colours.forEach((colour, i) => gl.uniform3fv(at(`u_c${i}`), colour))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const running = () => visible && !document.hidden && !still()
    const frame = (now: number) => {
      raf = 0
      if (now - last < FRAME - 2) {
        raf = requestAnimationFrame(frame)
        return
      }
      gaps.push(now - last)
      if (gaps.length === SAMPLE) {
        // The first frames include the page's own start-up, so they do not count.
        const counted = gaps.slice(4)
        slow = counted.reduce((sum, gap) => sum + gap, 0) / counted.length > TOO_SLOW
        gaps = []
      }
      step(Math.min((now - last) / 1000, 0.05))
      last = now
      draw()
      if (running()) raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (raf) return
      last = performance.now()
      gaps = []
      if (running()) raf = requestAnimationFrame(frame)
      else if (!document.hidden) {
        step(0)
        draw()
      }
    }
    wake.current = kick

    const point = (event: PointerEvent): Point => {
      const box = wrap.getBoundingClientRect()
      const unit = Math.min(box.width, box.height)
      return [
        (event.clientX - box.left - box.width / 2) / unit,
        (box.height / 2 - (event.clientY - box.top)) / unit,
      ]
    }
    window.addEventListener(
      'pointermove',
      (event) => {
        hover = true
        target = point(event)
      },
      on,
    )
    document.documentElement.addEventListener('pointerleave', () => (hover = false), on)
    window.addEventListener(
      'pointerdown',
      (event) => {
        if (!props.current.interactive || still()) return
        if (event.target instanceof Element && event.target.closest(CONTROLS)) return
        pulse = 1
      },
      on,
    )
    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault()
        cancelAnimationFrame(raf)
        raf = 0
        program = null
      },
      { signal: listeners.signal },
    )
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        start()
        kick()
      },
      on,
    )
    document.addEventListener('visibilitychange', kick, on)
    reduced.addEventListener('change', kick, on)

    start()
    resize()
    step(0)
    draw()
    kick()
    const resizer = new ResizeObserver(() => {
      resize()
      draw()
    })
    resizer.observe(wrap)
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
      kick()
    })
    watcher.observe(wrap)
    return () => {
      cancelAnimationFrame(raf)
      listeners.abort()
      resizer.disconnect()
      watcher.disconnect()
    }
  }, [])

  useEffect(() => {
    props.current = { speed, intensity, colors, interactive, paused }
    wake.current()
  }, [speed, intensity, colors, interactive, paused])

  return (
    <div
      ref={wrapRef}
      className={['relative isolate overflow-hidden', className].filter(Boolean).join(' ')}
      style={style}
      {...rest}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block size-full" />
      {children == null ? null : <div className="relative z-10 size-full">{children}</div>}
    </div>
  )
}
