import { MathUtils, Vector3 } from 'three'
const { smoothstep: s } = MathUtils
const shapes = [
  'M0 24L39 0H63V110H35V32L0 52Z',
  'M0 0H103V21L51 110H18L70 26H0Z',
  'M0 23H22V45H0ZM0 69H22V91H0Z',
  'M31 0H75Q104 0 104 27Q104 45 90 53Q107 60 107 81Q107 110 75 110H31Q0 110 0 81Q0 60 17 53Q3 45 3 27Q3 0 31 0M41 21Q30 21 30 32Q30 43 41 43H66Q77 43 77 32Q77 21 66 21ZM41 64Q28 64 28 76Q28 88 41 88H66Q79 88 79 76Q79 64 66 64Z',
  'M0 34Q0 0 37 0H70Q104 0 104 28Q104 46 89 53Q106 59 106 79Q106 110 70 110H34Q0 110 0 75H28Q29 88 44 88H64Q78 88 78 76Q78 64 63 64H38V43H63Q76 43 76 32Q76 22 63 22H42Q29 22 28 34Z',
].map((d) => new Path2D(d))
const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
export function instruments(canvas: HTMLCanvasElement, type: () => void) {
  const g = canvas.getContext('2d')!
  let font = 12,
    previous = ''
  const title = document.createElement('canvas')
  const c = title.getContext('2d')!
  title.width = 1368
  title.height = 354
  function resize() {
    const ratio = Math.min(2.5, Math.max(1.7, devicePixelRatio))
    canvas.width = innerWidth * ratio
    canvas.height = innerHeight * ratio
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    font = Math.max(11, Math.min(17, innerWidth * 0.00935))
  }
  resize()
  window.addEventListener('resize', resize)
  let painted = false
  function wordmark(x: number, y: number, width: number, amount: number, t: number, hold: number) {
    if (amount !== 1 || !painted) {
      c.clearRect(0, 0, title.width, title.height)
      c.fillStyle = '#f9fbff'
      for (let i = 0; i < 5; i++) {
        const progress = s(amount, i * 0.062, 0.752 + i * 0.062)
        const dy = (1 - progress) * (i % 2 ? -1 : 1) * 107
        c.setTransform(3, 0, 0, 3, 3 * [6, 79, 190, 225, 341][i], 12 + dy * 3)
        c.globalAlpha = progress
        c.fill(shapes[i], 'evenodd')
      }
      c.resetTransform()
      painted = amount === 1
    }
    g.save()
    const h = (width * 354) / 1368
    const slice = (1 - amount) * 0.26 + hold * 0.029
    g.shadowBlur = 15
    g.shadowColor = '#dfefff58'
    if (slice < 0.001) g.drawImage(title, x, y, width, h)
    else {
      g.shadowBlur = 0
      for (let i = 0; i < 59; i++) {
        const dx = slice * width * Math.sin(i * 81.3 + t * 4) * (0.16 + 0.84 * (i % 9 === 1 ? 1 : 0.13))
        g.drawImage(title, 0, i * 6, 1368, 6, x + dx, y + (i * h) / 59, width, h / 59 + 0.29)
      }
    }
    g.restore()
  }
  function print(text: string, x: number, y: number, k: number) {
    const n = Math.floor(k * (text.length + 3))
    const result = text.slice(0, n)
    if (previous !== result && result.length > previous.length) type()
    previous = result
    const trail = Array.from(
      text.slice(n, n + 3),
      (_, i) => '×0*+·/01'[Math.floor(i * 4 + performance.now() / 51) % 8],
    ).join('')
    g.fillText(result + trail, x, y)
  }
  return (
    points: Vector3[],
    p: number,
    time: number,
    clock: number,
    hover: number,
    hold: number,
    x: number,
    y: number,
    reduced: boolean,
    marker: number,
    wind: number,
  ) => {
    const w = innerWidth,
      h = innerHeight,
      portrait = w / h < 1.09
    g.clearRect(0, 0, w, h)
    const start = reduced ? 1 : s(time, 0.04, 1.44)
    const intro = start * (1 - s(p, 0, 0.33))
    const end = s(p, 0.68, 1)
    const left = portrait ? w * 0.072 : w * 0.078
    const titleWidth = portrait ? Math.min(0.62 * w, 0.399 * h) : Math.min(0.3 * w, 0.68 * h)
    const baseline = portrait ? Math.max(100, h * 0.187) : h * 0.338
    g.fillStyle = '#fbfdff'
    g.strokeStyle = '#fbfdff'
    g.shadowColor = 'rgba(20,33,51,.59)'
    g.shadowBlur = 5
    g.font = font + 'px "IBM Plex Mono",monospace'
    g.textBaseline = 'middle'
    const progress = Math.max(intro, end)
    if (progress === 0) previous = ''
    if (progress > 0) {
      const u = left + x * 3,
        v = baseline - y * 3
      if (intro > 0) wordmark(u, v, titleWidth, intro, time, hold)
      g.globalAlpha = progress
      const line = end > 0 ? (portrait ? h * 0.198 : h * 0.394) : v
      const chapter = hold > 0.77 ? 'ПАУЗА' : end > 0 ? 'МЕЖДУ УДАРАМИ' : 'БЕЛАЯ МГЛА'
      g.fillStyle = '#ff5a29'
      g.fillRect(u + 4, line - font * 1.79, 6, 6)
      g.fillStyle = '#fbfdff'
      print(chapter, u + 21, line - font * 1.79 + 3, s(progress, 0.15, 0.98))
      if (end > 0) {
        g.save()
        const sec = (clock + 12) % 83
        const scale = Math.min(0.113 * w, 0.112 * h)
        g.font = '550 ' + scale + 'px "Manrope Variable", sans-serif'
        g.textBaseline = 'alphabetic'
        g.fillText(pad(sec), u, line + scale * 0.85)
        const anchor = u + scale * 1.49
        g.font = '460 ' + scale * 0.52 + 'px "Manrope Variable", sans-serif'
        g.fillText('/ 83', anchor, line + scale * 0.848)
        const span = scale * 2.35
        const tickY = line + scale * 0.998 + 10
        g.lineWidth = Math.min(1.7, span / 136)
        for (let i = 0; i < 83; i++) {
          const a = u + 4 + (span * i) / 82
          g.strokeStyle = i === Math.floor(sec) ? '#ff5524' : i < sec ? '#f7faff' : '#f7faff66'
          g.beginPath()
          g.moveTo(a, tickY)
          g.lineTo(a, tickY + (i === Math.floor(sec) ? 17 : i % 10 === 0 ? 11 : 6))
          g.stroke()
        }
        g.restore()
      }
      if (intro > 0) {
        const yy = v + titleWidth * 0.259 + font * 1.89
        const label = hold > 0.66 ? 'ОТПУСТИТЕ, ЧТОБЫ ПРОДОЛЖИТЬ' : 'УДЕРЖИВАЙТЕ, ЧТОБЫ ОСТАНОВИТЬ ВРЕМЯ'
        g.globalAlpha = s(intro, 0.6, 1)
        g.beginPath()
        g.arc(u + 11, yy, 7, 0, Math.PI * 2)
        g.stroke()
        g.beginPath()
        g.arc(u + 11, yy, 2 + 4 * hold, 0, Math.PI * 2)
        g.fill()
        g.font = font * 0.92 + 'px "IBM Plex Mono",monospace'
        g.fillText(label, u + 29, yy)
      }
    }
    // The projected survey points follow the moving stones and the two trail markers.
    g.font = Math.max(10, font * 0.87) + 'px "IBM Plex Mono",monospace'
    const fade = start * (1 - s(p, 0.11, 0.44))
    function tag(i: number, dx: number, dy: number, text: string, k: number) {
      if (k < 0.01) return
      const { x: a, y: b } = points[i]
      if (a < 8 || a > w - 8 || b < 0 || b > h * 0.9) return
      const ex = a + dx * k,
        ey = b + dy * k,
        sign = Math.sign(dx)
      g.globalAlpha = k
      g.lineWidth = 0.85
      g.beginPath()
      g.moveTo(a - 3, b)
      g.lineTo(a + 3, b)
      g.moveTo(a, b - 3)
      g.lineTo(a, b + 3)
      g.moveTo(a, b)
      g.lineTo(ex, ey)
      g.lineTo(ex + sign * 10, ey)
      g.stroke()
      g.textAlign = dx < 0 ? 'right' : 'left'
      g.fillText(text.slice(0, Math.ceil(k * text.length)), ex + sign * 15, ey)
      g.textAlign = 'left'
    }
    const small = portrait ? 0.53 : 1
    const focus = Math.max(hover, hold)
    tag(
      6,
      53 * small,
      -32 * small,
      '+' + pad((clock + 12) % 83) + '.' + (Math.floor(clock * 10) % 10),
      fade * (0.96 + 0.04 * focus),
    )
    if (!portrait && w / h < 2.34) tag(10, 41, 37, '−17.8°', fade * (1 - wind))
    if (marker >= 0 && wind > 0.03) {
      const velocity = (5.4 + 1.5 * Math.sin(clock * 0.61) + wind * 8.6) * (1 - hold)
      const dir = points[10 + marker].x > w * 0.84 ? -1 : 1
      tag(10 + marker, dir * 37, 42, velocity.toFixed(1) + ' М/С', fade * wind)
    }
    tag(7, -32, -32, '17', fade * focus)
    tag(9, 27, -27, '83', fade * focus)
    tag(3, 32, -28, '+' + pad((clock + 12) % 83), end)
    if (hold > 0.04) {
      const u = points[2].x,
        v = points[2].y
      const r = (0.042 + 0.086 * hold) * Math.min(w, h)
      g.globalAlpha = hold * (fade + end) * 0.82
      g.strokeStyle = '#fff'
      g.lineWidth = 0.85
      g.beginPath()
      for (let i = 0; i < 83; i++) {
        const angle = (2 * Math.PI * i) / 83
        const dx = Math.cos(angle),
          dy = Math.sin(angle)
        const offset = i % 5 ? 2.5 : 6
        g.moveTo(u + r * dx, v + r * dy)
        g.lineTo(u + (r + offset) * dx, v + (r + offset) * dy)
      }
      g.stroke()
      g.beginPath()
      g.arc(u, v, r - 4, -Math.PI / 2, hold * 2 * Math.PI - Math.PI / 2)
      g.stroke()
    }
    if (focus > 0.04) {
      const track = p > 0.52 ? [4, 2, 3] : [7, 0, 2, 6, 9]
      g.globalAlpha = focus * (fade + end) * 0.71
      g.beginPath()
      for (const i of track) {
        const q = points[i]
        g.lineTo(q.x, q.y)
      }
      g.stroke()
    }
    g.globalAlpha = 1
    g.shadowBlur = 0
  }
}
