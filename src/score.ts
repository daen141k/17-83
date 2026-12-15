const samples = ['wind', 'clock', 'key', 'pianoG3', 'pianoC3', 'celloA2', 'celloD2', 'bassD1'] as const
type Sample = (typeof samples)[number]
export class Score {
  private ctx?: AudioContext
  private master!: GainNode
  private gears!: GainNode
  private breeze!: GainNode
  private air!: BiquadFilterNode
  private stereo!: StereoPannerNode
  private analyser!: AnalyserNode
  private data = new Float32Array(1024)
  private buffers = new Map<Sample, AudioBuffer>()
  private current = 0
  private typing = -1
  on = false
  busy = false

  private play(
    name: Sample,
    when: number,
    volume: number,
    semitones = 0,
    pan = 0,
    duration = 100,
    offset = 0,
  ) {
    const c = this.ctx!,
      s = c.createBufferSource(),
      g = c.createGain(),
      p = c.createStereoPanner()
    s.buffer = this.buffers.get(name)!
    s.playbackRate.value = 2 ** (semitones / 12)
    p.pan.value = pan
    const length = Math.min(duration, (s.buffer.duration - offset) / s.playbackRate.value)
    const end = when + length
    const wind = name === 'wind',
      clock = name === 'clock',
      bowed = name.startsWith('cello') || name.startsWith('bass')
    const fade = Math.min(length * 0.4, wind ? 4 : bowed ? 3.5 : clock ? 0.53 : 1.55)
    g.gain
      .setValueAtTime(0, when)
      .linearRampToValueAtTime(volume, when + (wind || bowed ? fade : clock ? 0.093 : 0.003))
      .setValueAtTime(volume, end - fade)
      .linearRampToValueAtTime(0, end)
    s.connect(g)
      .connect(p)
      .connect(wind ? this.breeze : clock && duration > 10 ? this.gears : this.master)
    s.start(when, offset)
    s.stop(end)
    return end
  }
  private loading?: Promise<void>
  preload() {
    return this.loading ??= this.init()
  }
  private async init() {
    const c = (this.ctx = new AudioContext())
    this.master = c.createGain()
    this.master.gain.value = 0
    this.gears = c.createGain()
    this.gears.gain.value = 0.032
    this.gears.connect(this.master)
    this.breeze = c.createGain()
    this.stereo = c.createStereoPanner()
    this.breeze.connect(this.stereo).connect(this.master)
    this.analyser = c.createAnalyser()
    this.analyser.fftSize = 1024
    this.master.connect(this.analyser).connect(c.destination)
    // A diffuse bed of airborne snow behind the recorded gusts.
    const snd = c.createBuffer(2, 5 * c.sampleRate, c.sampleRate)
    for (let i = 0; i < 2; i++) {
      const channel = snd.getChannelData(i)
      for (let j = 0; j < channel.length; j++) channel[j] = (Math.random() - 0.5) * 0.177
    }
    const source = c.createBufferSource()
    source.buffer = snd
    source.loop = true
    this.air = c.createBiquadFilter()
    this.air.frequency.value = 1320
    this.air.Q.value = -4
    source.connect(this.air).connect(this.breeze)
    source.start()
    await Promise.all(
      samples.map(async (name) => {
        const response = await fetch(import.meta.env.BASE_URL + 'audio/' + name + '.mp3')
        if (!response.ok) throw Error(name)
        this.buffers.set(name, await c.decodeAudioData(await response.arrayBuffer()))
      }),
    )
    let storm = c.currentTime + 0.01,
      gears = storm,
      cycle = storm
    const schedule = () => {
      const next = c.currentTime + 5
      if (storm < next) storm = this.play('wind', Math.max(storm, c.currentTime), 0.68) - 4
      if (gears < next) gears = this.play('clock', Math.max(gears, c.currentTime), 1, 0, 0.24) - 0.53
      if (cycle < next) {
        this.play('celloD2', cycle, 0.114, 0, -0.18)
        this.play('pianoG3', cycle + 4, 0.22, 2, 0.19)
        this.play('bassD1', cycle + 16, 0.13, 0, 0.1)
        this.play('celloA2', cycle + 21, 0.11, 0, -0.32)
        this.play('pianoC3', cycle + 29, 0.21, 2, -0.12)
        this.play('pianoG3', cycle + 32.6, 0.14, 0, 0.32)
        this.play('celloD2', cycle + 43, 0.14, 0, 0.22)
        this.play('celloA2', cycle + 48, 0.08, 0, -0.26)
        this.play('pianoG3', cycle + 59, 0.18, 2, 0.1)
        this.play('bassD1', cycle + 65, 0.17, 0, 0.21)
        this.play('pianoC3', cycle + 69, 0.14, 2, -0.3)
        cycle += 83
      }
    }
    schedule()
    window.setInterval(schedule, 930)
  }
  unlock() {
    if (this.ctx?.state === 'suspended') void this.ctx.resume().catch(() => {})
  }
  async toggle() {
    if (this.busy) return
    this.busy = true
    try {
      const ready = this.preload()
      if (!this.on) this.unlock()
      await ready
      const c = this.ctx!
      this.on = !this.on
      this.master.gain.setTargetAtTime(this.on ? 0.81 : 0, c.currentTime, this.on ? 0.27 : 0.079)
      if (!this.on)
        window.setTimeout(() => {
          if (!this.on) void c.suspend()
        }, 720)
      else this.type()
    } catch (e) {
      void this.ctx?.close()
      this.ctx = undefined
      this.loading = undefined
      this.on = false
      throw e
    } finally {
      this.busy = false
    }
  }
  type() {
    if (!this.on) return
    const now = this.ctx!.currentTime
    if (now - this.typing < 0.084) return
    this.typing = now
    this.play('key', now, 0.124, Math.random() * 5 + 1, -0.28, 0.136)
  }
  shift() {
    if (this.on) this.play('clock', this.ctx!.currentTime, 0.23, -9, 0.25, 0.82, 1.3)
  }
  release() {
    if (this.on) this.play('pianoG3', this.ctx!.currentTime, 0.19, 2, -0.14)
  }
  update(p: number, hold: number, x: number, wind: number) {
    if (!this.on) return 0
    const now = this.ctx!.currentTime
    this.stereo.pan.setTargetAtTime(0.31 * Math.sin(now * 0.33) - x * 0.22 + x * wind * 0.72, now, 0.18)
    this.air.frequency.setTargetAtTime(
      1110 + wind * 965 + Math.sin(now * 0.61) * 310 + 1060 * Math.sin(Math.PI * p),
      now,
      0.25,
    )
    this.breeze.gain.setTargetAtTime((1 - 0.49 * p + 0.26 * wind) * (1 - 0.91 * hold), now, 0.12)
    this.gears.gain.setTargetAtTime((0.029 + 0.087 * p) * (1 - hold), now, 0.061)
    this.analyser.getFloatTimeDomainData(this.data)
    let sum = 0
    for (const n of this.data) sum += n * n
    this.current += 0.09 * (Math.min(1, Math.sqrt(sum / this.data.length) * 31) - this.current)
    return this.current
  }
}
