import { instruments } from './labels'
import './style.css'
import gsap from 'gsap'
import { studio } from './studio'
import { MathUtils } from 'three'
import { Score } from './score'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const page = document.documentElement
const canvas = get<HTMLCanvasElement>('scene')
const modal = get<HTMLDialogElement>('info')
const score = new Score()
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const bars = [0.23, 0.46, 0.74, 0.38, 0.9, 0.57, 0.31, 0.62, 0.27].map((value) => {
  const bar = document.createElement('i')
  document.querySelector('.bars')!.append(bar)
  bar.style.transform = 'scaleY(' + value + ')'
  return { bar, value }
})
let messageTimer: number
function notice(text: string) {
  get('notice').textContent = text
  clearTimeout(messageTimer)
  messageTimer = window.setTimeout(() => (get('notice').textContent = ''), 3200)
}
get('about').onclick = () => modal.showModal()
get('close').onclick = () => modal.close()
modal.onclick = (e) => {
  if (e.target !== modal) return
  const b = modal.getBoundingClientRect()
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close()
}
let soundWanted = true
async function syncSound() {
  get('sound').setAttribute('aria-pressed', String(soundWanted))
  get('state').textContent = soundWanted ? 'Звук вкл' : 'Звук выкл'
  if (score.busy) return
  try {
    while (score.on !== soundWanted) await score.toggle()
    if (!score.on) bars.forEach(({ bar, value }) => (bar.style.transform = 'scaleY(' + value + ')'))
  } catch {
    soundWanted = false
    get('sound').setAttribute('aria-pressed', 'false')
    get('state').textContent = 'Звук выкл'
    notice('Не удалось включить звук')
  }
}
get('sound').onclick = () => {
  soundWanted = !soundWanted
  void syncSound()
}
for (const event of ['pointerdown', 'touchend', 'keydown', 'click']) {
  window.addEventListener(event, (e) => {
    if (soundWanted && score.on && !get('sound').contains(e.target as Node)) score.unlock()
  }, true)
}
const entry = get('entry')
const enter = get<HTMLButtonElement>('entry-start')
const main = document.querySelector('main')!
main.inert = true
void Promise.allSettled([
  document.fonts.load('500 13px entry-mono', enter.textContent ?? ''),
  score.preload(),
]).then(() => {
  get('entry-loading').hidden = true
  enter.hidden = false
  enter.focus({ preventScroll: true })
})
enter.addEventListener('click', () => {
  void syncSound()
  main.inert = false
  if (enter.matches(':focus-visible')) get('home').focus({ preventScroll: true })
  entry.classList.add('is-leaving')
  window.setTimeout(() => entry.remove(), reduced.matches ? 0 : 340)
}, { once: true })
if (!document.fullscreenEnabled) get('full').style.visibility = 'hidden'
get('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await page.requestFullscreen()
  } catch {
    notice('Полноэкранный режим недоступен')
  }
}
document.addEventListener('fullscreenchange', () => {
  const text = document.fullscreenElement ? 'Выйти из полноэкранного режима' : 'На весь экран'
  get('full').title = text
  get('full').setAttribute('aria-label', text)
})

const motion = { phase: 0, intro: reduced.matches ? 0 : 1 }
const scrub = get<HTMLInputElement>('scrub')
let destination = 0,
  timeline: gsap.core.Timeline | undefined
function indicate(to: number) {
  destination = to
  page.classList.toggle('second', !!to)
  get('prompt').textContent = to ? 'Вернуться' : 'Прокрутите вниз'
  get(to ? 'first' : 'last').removeAttribute('aria-current')
  get(to ? 'last' : 'first').setAttribute('aria-current', 'step')
}
function go(to: number) {
  if (to === destination && (motion.phase === to || timeline?.isActive())) return
  indicate(to)
  score.shift()
  timeline?.kill()
  timeline = gsap.timeline()
  const delta = Math.abs(motion.phase - to)
  if (delta > 0.78 && !reduced.matches) {
    timeline
      .to(motion, { phase: 0.435, duration: to ? 1.52 : 1.75, ease: 'power1.inOut' })
      .to(motion, { phase: to, duration: to ? 1.83 : 1.41, ease: 'power1.inOut' })
  } else
    timeline.to(motion, {
      phase: to,
      duration: reduced.matches ? 0.12 : 0.29 + delta * 2.35,
      ease: 'power1.inOut',
    })
}
scrub.oninput = () => {
  timeline?.kill()
  motion.phase = scrub.valueAsNumber / 1000
  indicate(Math.round(motion.phase))
}
get('scroll').onclick = () => go(1 - destination)
get('home').onclick = get('first').onclick = () => go(0)
get('last').onclick = () => go(1)
let distance = 0,
  lastWheel = -500
window.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || modal.open) return
    e.preventDefault()
    const now = performance.now()
    if (now - lastWheel > 160 || Math.sign(distance) !== Math.sign(e.deltaY)) distance = 0
    lastWheel = now
    distance += e.deltaY * (e.deltaMode === 1 ? 20 : 1)
    if (Math.abs(distance) < 24) return
    go(Number(distance > 0))
    distance = 0
  },
  { passive: false },
)
let px = 0,
  py = 0,
  x = 0,
  y = 0,
  hover = 0,
  hold = 0,
  pressed = false,
  t = 0,
  clock = 0,
  uiTime = 0
let active = -1,
  startY = 0,
  inside = false
function freeze(state: boolean) {
  if (pressed === state) return
  pressed = state
  if (state) score.shift()
  else if (hold > 0.7) score.release()
}
window.addEventListener('keydown', (e) => {
  if (modal.open || e.altKey || e.ctrlKey || e.metaKey) return
  if (
    e.code === 'Space' &&
    (!(e.target instanceof HTMLButtonElement) || !e.target.matches(':focus-visible'))
  ) {
    e.preventDefault()
    freeze(true)
  }
  if (e.target === scrub && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    e.preventDefault()
    scrub.valueAsNumber += e.key === 'ArrowRight' ? 25 : -25
    scrub.dispatchEvent(new Event('input'))
    return
  }
  if (['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) e.preventDefault()
  if (['ArrowUp', 'Home', 'PageUp'].includes(e.key)) go(0)
  if (['ArrowDown', 'End', 'PageDown'].includes(e.key)) go(1)
})
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') freeze(false)
})
function track(e: PointerEvent) {
  px = (e.clientX / innerWidth) * 2 - 1
  py = 1 - (e.clientY / innerHeight) * 2
  inside = e.target === canvas
}
window.addEventListener('pointermove', (e) => {
  track(e)
  if (e.pointerId === active && Math.abs(e.clientY - startY) > 48) {
    freeze(false)
    go(Number(e.clientY < startY))
  }
})
canvas.onpointerdown = (e) => {
  if (active !== -1 || e.button !== 0) return
  active = e.pointerId
  startY = e.clientY
  canvas.setPointerCapture(active)
  track(e)
  freeze(true)
}
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    (e) => {
      if (e.pointerId !== active) return
      freeze(false)
      active = -1
      if (e.pointerType === 'touch') leave()
    }
function leave() {
  px = py = 0
  inside = false
}
document.addEventListener('pointerleave', leave)
window.addEventListener('blur', () => {
  active = -1
  freeze(false)
  leave()
})

function start() {
  const view = studio(canvas)
  view.resize()
  const readouts = instruments(get<HTMLCanvasElement>('labels'), () => score.type())
  let prev = performance.now(),
    previousPhase = -1,
    frames = 0,
    elapsed = 0,
    level = 1
  let dirty = true,
    over = false,
    wind = 0,
    marker = -1
  canvas.addEventListener('webglcontextrestored', () => {
    dirty = true
  })
  window.addEventListener('resize', () => {
    leave()
    view.resize()
    dirty = true
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      prev = performance.now()
      dirty = true
    }
  })
  document.fonts.ready.then(() => (dirty = true))
  function frame(now: number) {
    const interval = (now - prev) / 1000,
      dt = Math.min(interval, 0.1)
    prev = now
    const idle = reduced.matches ? 0 : 1
    if (
      reduced.matches &&
      !score.on &&
      !dirty &&
      Math.abs(hold - Number(pressed)) < 0.001 &&
      previousPhase === motion.phase
    ) {
      requestAnimationFrame(frame)
      return
    }
    dirty = false
    x = MathUtils.damp(x, px * idle, 3.8, dt)
    y = MathUtils.damp(y, py * idle, 3.8, dt)
    hover = MathUtils.damp(hover, Number(over) * idle, 5, dt)
    hold = MathUtils.damp(hold, Number(pressed), pressed ? 4.8 : 3.71, dt)
    uiTime += dt * (uiTime < 1.46 ? 1 : 1 - MathUtils.smoothstep(hold, 0.69, 0.97))
    t += dt * idle * (1 - MathUtils.smoothstep(hold, 0, 0.92))
    clock += dt * idle * (1 - MathUtils.smoothstep(hold, 0, 0.87))
    const { phase, intro } = motion
    const energy = score.update(phase, hold, x, wind)
    if (previousPhase !== phase) {
      page.style.setProperty('--step', String(phase))
      scrub.value = String(Math.round(1000 * phase))
      scrub.setAttribute('aria-valuetext', Math.round(100 * phase) + ' %')
      previousPhase = phase
    }
    if (score.on)
      bars.forEach(({ bar, value }, i) => {
        const s = 0.11 + energy * (value * 1.12 + 0.46 * Math.abs(Math.sin(now * 0.006 + i * 2)))
        bar.style.transform = 'scaleY(' + s + ')'
      })
    const frameData = view.draw(t, clock, phase, energy, x, y, hover, hold, intro)
    const dx = ((1 + px) * innerWidth) / 2 - frameData.cx,
      dy = ((1 - py) * innerHeight) / 2 - frameData.cy
    over = inside && Math.hypot(dx, dy) < frameData.radius * 1.13
    let nearest = -1,
      d = Math.min(80, innerWidth * 0.114)
    if (inside && phase < 0.2)
      for (let i = 0; i < view.gusts.length; i++) {
        if (innerWidth / innerHeight < 0.8 && (i === 1 || i === 2)) continue
        const pt = frameData.targets[10 + i]
        const radius = Math.hypot(
          ((1 + px) * innerWidth) / 2 - pt.x - 13,
          ((1 - py) * innerHeight) / 2 - pt.y - 9,
        )
        if (radius < d) {
          nearest = i
          d = radius
        }
      }
    if (nearest !== marker && nearest >= 0) score.type()
    if (nearest >= 0 || wind < 0.015) marker = nearest
    wind = 0
    view.gusts.forEach((g, i) => {
      g.value = MathUtils.damp(g.value, Number(i === nearest) * idle, 6.1, dt)
      wind = Math.max(wind, g.value)
    })
    readouts(frameData.targets, phase, uiTime, clock, hover, hold, x, y, reduced.matches, marker, wind)
    if (interval > 0 && interval < 0.5 && !document.hidden) {
      frames++
      elapsed += interval
      if (elapsed > 2.2) {
        const fps = frames / elapsed
        if (fps < 42 && level > 0.72) {
          level -= 0.15
          view.resize(level)
        } else if (fps > 84 && level < 0.99) {
          level += 0.15
          view.resize(level)
        }
        frames = 0
        elapsed = 0
      }
    }
    requestAnimationFrame(frame)
  }
  frame(prev)
  gsap.to(motion, { intro: 0, duration: 2.55, ease: 'power3.out' })
}
try {
  start()
} catch (error) {
  console.error(error)
  get('notice').textContent = 'Для просмотра нужен WebGL 2. Проверьте аппаратное ускорение браузера.'
}
