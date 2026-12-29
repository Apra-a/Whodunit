/**
 * All sound is synthesised in the browser with the Web Audio API: no audio files.
 *  - Ambience: rain, vinyl crackle and a slow, swung minor-key jazz loop (Rhodes, walking bass, brushes).
 *  - Effects: typewriter keys, match strike, stamp, pin, clock tick, paper, verdict stings.
 * Browsers only allow audio after a user gesture, so the context is created lazily on first use.
 */

const STORAGE_KEY = 'whodunit_sound'
const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12)

// ii-V-i-VI in C minor. Rootless Rhodes voicings and a walking bass line per bar.
const BARS = [
  { chord: [53, 56, 60, 62], bass: [38, 41, 44, 42] }, // Dm7b5
  { chord: [53, 56, 59, 62], bass: [43, 47, 50, 49] }, // G7b9
  { chord: [51, 55, 58, 62], bass: [36, 39, 43, 46] }, // Cm9
  { chord: [51, 55, 56, 60], bass: [44, 48, 51, 39] }  // Abmaj7
]
const BLUES = [60, 63, 65, 66, 67, 70, 72, 75] // C minor blues, for the occasional muted-trumpet phrase

function loadSettings() {
  try {
    return { music: false, sfx: true, volume: 0.6, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }
  } catch {
    return { music: false, sfx: true, volume: 0.6 }
  }
}

class SoundEngine {
  constructor() {
    this.settings = loadSettings()
    this.settings.music = false // never auto-start music on page load; it needs a click
    this.listeners = new Set()
    this.ctx = null
    this.ambience = null
  }

  // ---------- settings ----------
  subscribe(fn) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  update(patch) {
    this.settings = { ...this.settings, ...patch }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ sfx: this.settings.sfx, volume: this.settings.volume }))
    } catch { /* storage unavailable */ }
    if (this.master) this.master.gain.setTargetAtTime(this.settings.volume, this.ctx.currentTime, 0.05)
    if ('music' in patch) patch.music ? this.startAmbience() : this.stopAmbience()
    this.listeners.forEach((fn) => fn(this.settings))
  }

  // ---------- plumbing ----------
  ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (!Ctx) return null
      this.ctx = new Ctx()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.settings.volume
      this.master.connect(this.ctx.destination)

      this.musicBus = this.ctx.createGain()
      this.musicBus.gain.value = 0.55
      this.musicBus.connect(this.master)

      this.sfxBus = this.ctx.createGain()
      this.sfxBus.gain.value = 0.8
      this.sfxBus.connect(this.master)

      this.noise = this.makeNoiseBuffer(2)
    }
    if (this.ctx.state === 'suspended') this.ctx.resume()
    return this.ctx
  }

  makeNoiseBuffer(seconds) {
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * seconds, this.ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    return buf
  }

  noiseSource(loop = false) {
    const src = this.ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = loop
    return src
  }

  env(gainNode, t, attack, peak, decay, sustain = 0.0001) {
    const g = gainNode.gain
    g.cancelScheduledValues(t)
    g.setValueAtTime(0.0001, t)
    g.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack)
    g.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), t + attack + decay)
  }

  // ---------- ambience ----------
  startAmbience() {
    if (!this.ensure() || this.ambience) return
    const ctx = this.ctx
    const out = ctx.createGain()
    out.gain.setValueAtTime(0.0001, ctx.currentTime)
    out.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 2.5)
    out.connect(this.musicBus)

    // Rain: looped noise, band-limited, with a slow swell.
    const rain = this.noiseSource(true)
    const rainHp = ctx.createBiquadFilter(); rainHp.type = 'highpass'; rainHp.frequency.value = 500
    const rainLp = ctx.createBiquadFilter(); rainLp.type = 'lowpass'; rainLp.frequency.value = 2600
    const rainGain = ctx.createGain(); rainGain.gain.value = 0.11
    const swell = ctx.createOscillator(); swell.frequency.value = 0.07
    const swellDepth = ctx.createGain(); swellDepth.gain.value = 0.035
    swell.connect(swellDepth).connect(rainGain.gain)
    rain.connect(rainHp).connect(rainLp).connect(rainGain).connect(out)
    rain.start(); swell.start()

    // Vinyl crackle: sparse random impulses in a looping buffer.
    const crackleBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const cd = crackleBuf.getChannelData(0)
    for (let i = 0; i < cd.length; i++) {
      if (Math.random() < 0.0006) cd[i] = (Math.random() * 2 - 1) * (0.4 + Math.random() * 0.6)
    }
    const crackle = ctx.createBufferSource(); crackle.buffer = crackleBuf; crackle.loop = true
    const crackleHp = ctx.createBiquadFilter(); crackleHp.type = 'highpass'; crackleHp.frequency.value = 1200
    const crackleGain = ctx.createGain(); crackleGain.gain.value = 0.22
    crackle.connect(crackleHp).connect(crackleGain).connect(out)
    crackle.start()

    // Jazz: a lookahead scheduler, swung eighths at 68 bpm.
    const band = ctx.createGain(); band.gain.value = 0.9
    const warmth = ctx.createBiquadFilter(); warmth.type = 'lowpass'; warmth.frequency.value = 3200
    band.connect(warmth).connect(out)

    const state = { beat: 0, next: ctx.currentTime + 0.3, spb: 60 / 68 }
    const timer = setInterval(() => {
      while (state.next < ctx.currentTime + 0.35) {
        this.scheduleBeat(band, state.beat, state.next, state.spb)
        state.next += state.spb
        state.beat += 1
      }
    }, 90)

    this.ambience = { out, stop: () => { clearInterval(timer); [rain, swell, crackle].forEach((n) => { try { n.stop() } catch { /* already stopped */ } }) } }
  }

  stopAmbience() {
    if (!this.ambience) return
    const { out, stop } = this.ambience
    const t = this.ctx.currentTime
    out.gain.cancelScheduledValues(t)
    out.gain.setValueAtTime(out.gain.value, t)
    out.gain.exponentialRampToValueAtTime(0.0001, t + 1.2)
    setTimeout(() => { stop(); out.disconnect() }, 1400)
    this.ambience = null
  }

  scheduleBeat(dest, beat, t, spb) {
    const bar = BARS[Math.floor(beat / 4) % BARS.length]
    const pos = beat % 4
    const swing = spb * (2 / 3)

    // Walking bass on every beat.
    this.bass(dest, bar.bass[pos], t, spb * 0.9)

    // Rhodes: chord on 1, a soft comp on the "and" of 2 now and then.
    if (pos === 0) this.rhodes(dest, bar.chord, t, spb * 3.2, 0.06)
    if (pos === 1 && Math.random() < 0.45) this.rhodes(dest, bar.chord, t + swing, spb * 0.8, 0.035)

    // Ride: ding on each beat, skip-note on 2 and 4.
    this.ride(dest, t, 0.05)
    if (pos === 1 || pos === 3) this.ride(dest, t + swing, 0.03)

    // Brush swish on 2 and 4.
    if (pos === 1 || pos === 3) this.brush(dest, t)

    // A sparse muted-trumpet phrase, sometimes.
    if (pos === 0 && Math.random() < 0.18) {
      let when = t + spb * (Math.random() < 0.5 ? 0 : 0.66)
      const notes = 2 + Math.floor(Math.random() * 3)
      let idx = Math.floor(Math.random() * BLUES.length)
      for (let i = 0; i < notes; i++) {
        idx = Math.max(0, Math.min(BLUES.length - 1, idx + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2))))
        const len = spb * (Math.random() < 0.5 ? 0.66 : 1)
        this.horn(dest, BLUES[idx], when, len * 0.95)
        when += len
      }
    }
  }

  bass(dest, midi, t, len) {
    const ctx = this.ctx
    const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = midiToHz(midi)
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500
    const g = ctx.createGain()
    this.env(g, t, 0.012, 0.32, len)
    osc.connect(lp).connect(g).connect(dest)
    osc.start(t); osc.stop(t + len + 0.1)
  }

  rhodes(dest, chord, t, len, level) {
    const ctx = this.ctx
    chord.forEach((m, i) => {
      const f = midiToHz(m)
      const body = ctx.createOscillator(); body.type = 'sine'; body.frequency.value = f
      const bell = ctx.createOscillator(); bell.type = 'sine'; bell.frequency.value = f * 4.01
      const g = ctx.createGain(); const gb = ctx.createGain()
      const start = t + i * 0.012 // a slightly rolled chord
      this.env(g, start, 0.01, level, len)
      this.env(gb, start, 0.003, level * 0.25, 0.18)
      body.connect(g).connect(dest)
      bell.connect(gb).connect(dest)
      body.start(start); bell.start(start)
      body.stop(start + len + 0.2); bell.stop(start + 0.4)
    })
  }

  ride(dest, t, level) {
    const ctx = this.ctx
    const src = this.noiseSource()
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 7800; bp.Q.value = 3
    const g = ctx.createGain()
    this.env(g, t, 0.002, level, 0.35)
    src.connect(bp).connect(g).connect(dest)
    src.start(t, Math.random()); src.stop(t + 0.4)
  }

  brush(dest, t) {
    const ctx = this.ctx
    const src = this.noiseSource()
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(2500, t); bp.frequency.linearRampToValueAtTime(4500, t + 0.25)
    const g = ctx.createGain()
    this.env(g, t, 0.06, 0.05, 0.25)
    src.connect(bp).connect(g).connect(dest)
    src.start(t, Math.random()); src.stop(t + 0.35)
  }

  horn(dest, midi, t, len) {
    const ctx = this.ctx
    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = midiToHz(midi)
    const vib = ctx.createOscillator(); vib.frequency.value = 5
    const vibDepth = ctx.createGain(); vibDepth.gain.value = 3
    vib.connect(vibDepth).connect(osc.frequency)
    const mute = ctx.createBiquadFilter(); mute.type = 'bandpass'; mute.frequency.value = 1100; mute.Q.value = 1.6
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.03, t + 0.06)
    g.gain.setValueAtTime(0.03, t + len * 0.7)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    osc.connect(mute).connect(g).connect(dest)
    osc.start(t); vib.start(t); osc.stop(t + len + 0.05); vib.stop(t + len + 0.05)
  }

  // ---------- sound effects ----------
  play(name) {
    if (!this.settings.sfx || !this.ensure()) return
    const ctx = this.ctx
    const t = ctx.currentTime + 0.01
    const out = this.sfxBus

    const burst = (freq, type, q, dur, level, start = t) => {
      const src = this.noiseSource()
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q
      const g = ctx.createGain()
      this.env(g, start, 0.002, level, dur)
      src.connect(f).connect(g).connect(out)
      src.start(start, Math.random()); src.stop(start + dur + 0.05)
      return f
    }
    const tone = (from, to, type, dur, level, start = t) => {
      const osc = ctx.createOscillator(); osc.type = type
      osc.frequency.setValueAtTime(from, start)
      osc.frequency.exponentialRampToValueAtTime(to, start + dur)
      const g = ctx.createGain()
      this.env(g, start, 0.004, level, dur)
      osc.connect(g).connect(out)
      osc.start(start); osc.stop(start + dur + 0.05)
    }

    switch (name) {
      case 'key':
        burst(3200 + Math.random() * 1500, 'highpass', 0, 0.025, 0.09)
        tone(1600 + Math.random() * 300, 1200, 'square', 0.012, 0.012)
        break
      case 'match': {
        const f = burst(3500, 'bandpass', 2, 0.28, 0.35)
        f.frequency.exponentialRampToValueAtTime(700, t + 0.25)
        burst(900, 'lowpass', 0, 0.9, 0.08, t + 0.2)
        break
      }
      case 'stamp':
        tone(140, 38, 'sine', 0.3, 0.7)
        burst(500, 'lowpass', 0, 0.12, 0.5)
        break
      case 'pin':
        tone(900, 380, 'triangle', 0.08, 0.18)
        burst(5000, 'highpass', 0, 0.02, 0.12)
        break
      case 'tick':
        tone(2400, 2300, 'square', 0.01, 0.05)
        break
      case 'tock':
        tone(1500, 1450, 'square', 0.012, 0.06)
        break
      case 'paper': {
        const f = burst(1800, 'bandpass', 0.8, 0.35, 0.16)
        f.frequency.linearRampToValueAtTime(3200, t + 0.3)
        break
      }
      case 'clue':
        [72, 75, 79].forEach((m, i) => tone(midiToHz(m), midiToHz(m), 'sine', 0.5, 0.08, t + i * 0.09))
        break
      case 'reveal':
        tone(midiToHz(36), midiToHz(36), 'sawtooth', 1.4, 0.12)
        tone(midiToHz(37), midiToHz(37), 'sawtooth', 1.4, 0.08, t + 0.02)
        burst(200, 'lowpass', 0, 1.2, 0.25)
        break
      case 'cold': {
        const f = burst(400, 'bandpass', 0.7, 2.6, 0.3)
        f.frequency.exponentialRampToValueAtTime(1600, t + 1.5)
        tone(midiToHz(84), midiToHz(83), 'sine', 2.4, 0.03, t + 0.3)
        break
      }
      case 'rankup':
        [60, 64, 67, 72, 76].forEach((m, i) => tone(midiToHz(m), midiToHz(m), 'triangle', 0.6, 0.12, t + i * 0.11))
        break
      default:
        break
    }
  }
}

export const sound = new SoundEngine()

// Unlock audio on the first interaction anywhere on the page.
if (typeof window !== 'undefined') {
  const unlock = () => {
    if (sound.ctx?.state === 'suspended') sound.ctx.resume()
    window.removeEventListener('pointerdown', unlock)
  }
  window.addEventListener('pointerdown', unlock)
}
