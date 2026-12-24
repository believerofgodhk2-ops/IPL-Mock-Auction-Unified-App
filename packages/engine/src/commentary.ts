import { hash01 } from './rules.ts'
import { TEAM_IDS, type PlayerInfo, type TeamId } from './types.ts'
import type { View } from './view.ts'

/**
 * Turns what just changed in an auction into spoken lines. Each line is a list of parts, and each part names a recorded clip.
 * `clip` is "first|second+third": play the first if it exists, otherwise second then third.
 */
export type LineKind = 'intro' | 'bid' | 'pass' | 'warn' | 'result' | 'event'
export interface Part { clip: string; text: string }
export interface Line { kind: LineKind; text: string; parts: Part[]; /** Shorter version for 4x playback. */ brief: Part[] }
export interface Cast { info: Record<string, PlayerInfo> }

const SHORT: Record<TeamId, string> = { CSK: 'Chennai', MI: 'Mumbai', RCB: 'Bengaluru', KKR: 'Kolkata', SRH: 'Hyderabad', RR: 'Rajasthan', DC: 'Delhi', PBKS: 'Punjab', GT: 'Gujarat', LSG: 'Lucknow' }
const FULL: Record<TeamId, string> = { CSK: 'Chennai Super Kings', MI: 'Mumbai Indians', RCB: 'Royal Challengers Bengaluru', KKR: 'Kolkata Knight Riders', SRH: 'Sunrisers Hyderabad', RR: 'Rajasthan Royals', DC: 'Delhi Capitals', PBKS: 'Punjab Kings', GT: 'Gujarat Titans', LSG: 'Lucknow Super Giants' }
const TEAM_LINES = { open: 'open the bidding at', start: 'get us started at', join: 'join in at', go: 'go to', take: 'take it to', again: 'again, at', lead: 'lead at' } as const
const FIXED: Record<string, string> = {
  on: 'Commentary on.', welcome: 'Welcome to the auction. First up,', next0: 'Next up,', next1: 'Next in,', next2: 'On the block now,', next3: 'Our next player,', back0: 'Back on the block,', back1: 'Returning to the auction,',
  capped: 'Capped. Base price,', uncapped: 'Uncapped. Base price,', battle: 'It is a two-way battle.', once: 'Going once.', twice: 'Going twice.', takers: 'Any takers at', chance: 'Last chance for an opening bid.',
  sold: 'Sold!', none: 'No takers.', unsold: 'goes unsold.', times: 'That is more than ten times the base price!', atbase: 'At base price.',
  accel: 'The acceleration round is under way.', prep: 'The regular sets are paused. Franchises can now nominate players for the acceleration round.', end: 'That brings the auction to a close.',
  past500: 'We are past five crore!', past1000: 'We are past ten crore!', past1500: 'We are past fifteen crore!', past2000: 'We are past twenty crore!', past2500: 'We are past twenty-five crore!', past3000: 'We are past thirty crore!',
}
const THE = /^(west indies|usa|united states|netherlands|uae|united arab emirates)$/i
export const spokenMoney = (lakh: number) => { const cr = Math.floor(lakh / 100), l = lakh % 100; return [cr && `${cr} crore`, (l || !cr) && `${l} lakh`].filter(Boolean).join(' ') }
export const spokenRole = (p: PlayerInfo) => p.role === 'BOWLER' ? (p.roles[0] === 'S' ? 'spin bowler' : 'pace bowler') : p.role === 'BATTER' ? (p.roles[0] === 'O' ? 'opening batter' : 'batter') : p.role === 'WICKETKEEPER' ? 'wicketkeeper' : 'all-rounder'
const a = (s: string) => (/^[aeiou]/i.test(s) ? 'An ' : 'A ') + s
const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-')

const fix = (id: string): Part => ({ clip: id, text: FIXED[id]! })
const team = (id: TeamId, how: keyof typeof TEAM_LINES): Part => ({ clip: `t.${id}.${how}`, text: `${SHORT[id]} ${TEAM_LINES[how]}` })
const plain = (id: TeamId): Part => ({ clip: `t.${id}`, text: `${SHORT[id]},` })
const name = (p: PlayerInfo, end = ''): Part => ({ clip: `n.${p.name}`, text: p.name + end })
const amount = (l: number, end = '.'): Part => ({ clip: `m.${l}|${[l >= 100 && `cr.${Math.floor(l / 100)}`, l % 100 && `lk.${l % 100}`].filter(Boolean).join('+')}`, text: spokenMoney(l) + end })
const who = (p: PlayerInfo): Part => ({ clip: `r.${slug(spokenRole(p))}.${slug(p.country)}|r.${slug(spokenRole(p))}`, text: `${a(spokenRole(p))} from ${THE.test(p.country) ? 'the ' : ''}${p.country}.` })
const line = (kind: LineKind, parts: Part[], brief = parts): Line => ({ kind, parts, brief, text: parts.map(p => p.text).join(' ') })
const pick = <T,>(key: string, ...o: T[]): T => o[Math.floor(hash01(key) * o.length)]!
export const switchedOn = () => line('event', [fix('on')])

/** Every clip to record, as id and words. scripts/commentary uses this, so recordings and code cannot drift apart. */
export function script(players: PlayerInfo[]): Record<string, string> {
  const out: Record<string, string> = { ...FIXED }
  for (const t of TEAM_IDS) { out[`t.${t}`] = `${SHORT[t]},`; for (const k in TEAM_LINES) out[`t.${t}.${k}`] = `${SHORT[t]} ${TEAM_LINES[k as keyof typeof TEAM_LINES]}`; out[`out.${t}`] = `${SHORT[t]} are out.`; out[`to.${t}`] = `goes to ${FULL[t]}, for` }
  for (let l = 30; l <= 2500; l += l < 500 ? 5 : 25) out[`m.${l}`] = spokenMoney(l) + '.'
  for (let c = 1; c <= 40; c++) out[`cr.${c}`] = `${c} crore`
  for (let l = 5; l < 100; l += 5) out[`lk.${l}`] = `${l} lakh.`
  for (const p of players) { const w = who(p), [full, bare] = w.clip.split('|'); out[full!] = w.text; out[bare!] = a(spokenRole(p)) + '.'; out[`n.${p.name}`] = p.name + '.' }
  return out
}

function intro(v: View, c: Cast): Line {
  const l = v.lot!, p = c.info[l.pid]!, back = (v.players[l.pid]?.skips ?? 0) > 0 || l.round === 'accel'
  const lead = back ? pick('b' + l.no, 'back0', 'back1') : l.no === 1 ? 'welcome' : pick('i' + l.no, 'next0', 'next1', 'next2', 'next3')
  return line('intro', [fix(lead), name(p, '.'), who(p), fix(p.capped ? 'capped' : 'uncapped'), amount(p.base)], [name(p, '.'), who(p)])
}
const MARKS = [500, 1000, 1500, 2000, 2500, 3000]
function bid(prev: View, v: View): Line {
  const l = v.lot!, t = l.leader!, amt = amount(l.price), key = `${l.no}/${l.bidCount}`, brief = [plain(t), amt]
  const teams = v.log.filter(e => e.lot === l.no && e.kind === 'bid').map(e => e.team!), before = prev.lot?.no === l.no ? prev.lot.price : 0, mark = MARKS.findLast(m => before < m && l.price >= m), last4 = l.bids.slice(-4).map(b => b.team)
  const parts = l.bidCount === 1 ? [team(t, pick(key, 'open', 'start')), amt]
    : mark ? [fix(`past${mark}`), plain(t), amt]
    : teams.filter(x => x === t).length === 1 ? [team(t, 'join'), amt]
    : last4.length === 4 && new Set(last4).size === 2 && l.bidCount % 5 === 0 ? [fix('battle'), team(t, 'lead'), amt]
    : [pick(key, plain(t), team(t, 'go'), team(t, 'take'), team(t, 'again'), plain(t)), amt]
  return line('bid', parts, brief)
}
function result(v: View, c: Cast): Line {
  const r = v.last!, p = c.info[r.pid]!
  if (r.outcome === 'UNSOLD') return line('result', [...(hash01('u' + r.lot) < 0.5 ? [fix('none')] : []), name(p), fix('unsold')], [name(p), fix('unsold')])
  const main = [fix('sold'), name(p), { clip: `to.${r.team}`, text: `goes to ${FULL[r.team!]} for` }, amount(r.price)]
  return line('result', [...main, ...(r.price >= p.base * 10 ? [fix('times')] : r.price === p.base ? [fix('atbase')] : [])], main)
}

/** Lines for the step from one view to the next. Several bids between two views become one line for the latest price. */
export function commentate(prev: View | null, v: View, c: Cast): Line[] {
  const out: Line[] = [], l = v.lot, fresh = !!l && prev?.lot?.no !== l.no
  if (v.core.phase === 'open' && l) {
    if (prev && v.accel.stage === 'live' && prev.accel.stage !== 'live') out.push(line('event', [fix('accel')]))
    if (fresh) out.push(intro(v, c))
    if (l.leader && l.bidCount > (fresh ? 0 : prev!.lot!.bidCount)) out.push(bid(prev ?? v, v))
    else if (!fresh) {
      const seen = prev!.log.at(-1)?.n ?? 0, bidders = new Set(v.log.filter(e => e.lot === l.no && e.kind === 'bid').map(e => e.team))
      // Teams that never bid leave quietly unless a person made the call.
      const gone = v.log.filter(e => e.n > seen && e.lot === l.no && e.kind === 'pass' && (bidders.has(e.team) || v.teams[e.team!].controller === 'human')).map(e => e.team!)
      if (gone.length) out.push(line('pass', gone.map(t => ({ clip: `out.${t}`, text: `${SHORT[t]} are out.` }))))
    }
  }
  if (v.last && (prev?.last?.lot !== v.last.lot || prev.last.outcome !== v.last.outcome)) out.push(result(v, c))
  if (prev && prev.core.phase !== v.core.phase) {
    if (v.core.phase === 'prep') out.push(line('event', [fix('prep')]))
    if (v.core.phase === 'ended') out.push(line('event', [fix('end')]))
  }
  return out
}
/** Closing calls. Short countdowns skip them because the bidding would be over before they were spoken. */
export function warning(v: View, second: number): Line | null {
  const l = v.lot
  if (!l || v.core.phase !== 'open' || v.core.paused || l.total < 15_000) return null
  if (second === 10) return line('warn', l.leader ? [fix('once'), plain(l.leader), amount(l.price)] : [fix('takers'), amount(l.price, '?')])
  if (second === 5) return line('warn', [fix(l.leader ? 'twice' : 'chance')])
  return null
}
