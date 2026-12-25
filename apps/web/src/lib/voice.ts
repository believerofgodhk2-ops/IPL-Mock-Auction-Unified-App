import { switchedOn, type Line, type Part } from '@auction/engine/commentary'
import { EMBED, mobileApp, pref } from './platform.ts'

/**
 * Speaks commentary from recordings that ship with the app, so it works on devices with no voice of their own.
 * The device voice is only a fallback, for uploaded player names that were never recorded.
 */
interface Index { v: string; files: string[]; clips: Record<string, [file: string, start: number, seconds: number]> }
export type VoiceState = 'loading' | 'tap' | 'ready' | 'failed'
const base = new URL(EMBED ? 'commentary/' : '/commentary/', document.baseURI).href
const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis
const RANK: Record<Line['kind'], number> = { pass: 0, bid: 1, warn: 1, intro: 2, event: 2, result: 3 }

class Voice {
  on = pref.get('commentary') !== '0'
  state: VoiceState = 'loading'
  private ctx: AudioContext | null = null; private index: Index | null = null; private bufs = new Map<string, Promise<AudioBuffer | null>>(); private loading: Promise<void> | null = null
  private queue: Line[] = []; private now: Line | null = null; private turn = 0; private speed = 1; private playing: AudioBufferSourceNode[] = []; private fs = new Set<() => void>()
  subscribe = (f: () => void) => { this.fs.add(f); return () => { this.fs.delete(f) } }
  private tell(s = this.state) { this.state = s; for (const f of this.fs) f() }
  constructor() { for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, () => { if (this.on && this.ctx?.state !== 'running') this.wake() }, true) }

  /** Browsers only allow sound after a tap or key press, so this runs on each one until audio is going. */
  private wake() {
    try { this.ctx ??= new AudioContext({ sampleRate: 24_000 }) } catch { return this.tell('failed') }
    const c = this.ctx; c.onstatechange = () => { this.settle(); if (c.state === 'running') void this.next() }
    void c.resume().catch(() => {})
  }
  private settle() { this.tell(!this.index ? this.state : this.ctx?.state === 'running' ? 'ready' : 'tap') }
  load() {
    return (this.loading ??= (async () => {
      try { const r = await fetch(base + 'index.json'); if (!r.ok) throw new Error(String(r.status)); this.index = (await r.json()) as Index; this.settle(); if (this.ctx) await this.file('common'); void this.fetchAll() }
      catch { this.loading = null; this.tell('failed') }
    })())
  }
  private url(f: string) { return `${base}${f}.mp3?v=${this.index!.v}` }
  private file(f: string): Promise<AudioBuffer | null> {
    let b = this.bufs.get(f)
    if (!b) {
      b = fetch(this.url(f)).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() }).then(x => this.ctx!.decodeAudioData(x)).catch(() => { this.bufs.delete(f); return null })
      this.bufs.set(f, b)
      const sets = [...this.bufs.keys()].filter(k => k !== 'common'); if (sets.length > 4) this.bufs.delete(sets[0]!) // decoded audio is large, so keep only recent sets
    }
    return b
  }
  /** Downloads the remaining sets quietly so the installed app has them offline. */
  private async fetchAll() { if (EMBED || !navigator.serviceWorker?.controller || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return; for (const f of this.index!.files) { if (!this.on) return; await fetch(this.url(f)).then(r => r.blob()).catch(() => {}) } }

  set(v: boolean) { this.on = v; pref.set('commentary', v ? null : '0'); if (v) { this.wake(); void this.load(); this.say([switchedOn()], 1) } else this.stop(); this.tell() }
  /** Live first: a newer price replaces one still waiting, and a result or new player cuts off stale bid talk. */
  say(lines: Line[], speed: number) {
    this.speed = speed
    if (!this.on || speed > 4) return
    if (mobileApp && this.ctx?.state !== 'running') this.wake() // the apps may play sound without a tap first
    void this.load()
    for (const l of lines) {
      const r = RANK[l.kind]
      this.queue = this.queue.filter(q => RANK[q.kind] > r || (r >= 2 && RANK[q.kind] >= 2 && q.kind !== l.kind))
      if (l.kind === 'pass' && (this.now || this.queue.length)) continue
      this.queue.push(l)
      const cur = this.now
      if (cur && r >= 2 && (RANK[cur.kind] < 2 || (cur.kind === 'intro' && l.kind !== 'event'))) this.cut()
    }
    void this.next()
  }
  stop() { this.queue = []; this.cut() }
  private cut() { this.turn++; this.now = null; for (const s of this.playing) { s.onended = null; try { s.stop() } catch { /* not started */ } } this.playing = []; synth?.cancel() }

  private find(p: Part): string[] | null { for (const opt of p.clip.split('|')) { const ids = opt.split('+'); if (opt && ids.every(i => this.index!.clips[i])) return ids } return null }
  private async next() {
    if (this.now || !this.queue.length || !this.on) return
    if (!this.index || this.ctx?.state !== 'running') { if (this.state === 'failed') { const l = this.queue.shift()!; this.now = l; this.device(this.words(l), ++this.turn) } else this.queue = this.queue.slice(-1); return }
    const l = (this.now = this.queue.shift()!), turn = ++this.turn, parts = this.speed > 1 ? l.brief : l.parts, found = parts.map(p => this.find(p))
    if (found.some(f => !f) && synth?.getVoices().length) return this.device(this.words(l), turn)
    const ids = found.flatMap(f => f ?? []), clips = ids.map(i => this.index!.clips[i]!), files = [...new Set(clips.map(c => c[0]))], got = await Promise.all(files.map(f => this.file(f)))
    if (turn !== this.turn) return
    const rate = this.speed > 1 ? 1.12 : 1; let at = this.ctx.currentTime + 0.03
    this.playing = clips.flatMap(([f, start, secs]) => { const b = got[files.indexOf(f)]; if (!b) return []; const s = this.ctx!.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(this.ctx!.destination); s.start(at, Math.max(0, start - 0.02), secs + 0.06); at += (secs + 0.05) / rate; return [s] })
    const end = () => { if (turn === this.turn) { this.now = null; this.playing = []; void this.next() } }
    if (this.playing.length) this.playing.at(-1)!.onended = end; else end()
  }
  private words(l: Line) { return (this.speed > 1 ? l.brief : l.parts).map(p => p.text).join(' ') }
  private device(text: string, turn: number) {
    const done = () => { if (turn !== this.turn) return; clearTimeout(guard); this.now = null; void this.next() }, guard = setTimeout(() => { if (turn === this.turn) { this.cut(); void this.next() } }, 3000 + text.length * 110) // some browsers never report the end
    if (!synth) return done()
    const u = new SpeechSynthesisUtterance(text), vs = synth.getVoices(), v = ['en-IN', 'en-GB', 'en'].map(c => vs.find(x => x.lang.replace('_', '-').startsWith(c))).find(Boolean)
    if (v) u.voice = v
    u.lang = v?.lang ?? 'en-IN'; u.rate = this.speed > 1 ? 1.35 : 1.08; u.onend = done; u.onerror = done; synth.speak(u)
  }
}
export const voice = new Voice()
