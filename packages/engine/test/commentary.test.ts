import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { commentate, script, spokenMoney, spokenRole, switchedOn, warning, type Cast, type Line } from '../src/commentary.ts'
import { Auction, makeView, type Intent } from '../src/index.ts'
import { as, bid, cfg, data, host, pool, quiet } from './helpers.ts'
const cast: Cast = { info: Object.fromEntries(data.players.map(p => [p.id, p])) }
const H = (a: Auction, i: object) => a.act(host, { nav: a.s.nav, ...i } as Intent)

const recorded = (JSON.parse(readFileSync(new URL('../../../apps/web/public/commentary/index.json', import.meta.url), 'utf8')) as { clips: Record<string, number[]> }).clips

describe('commentary', () => {
  it('has a recording for every scripted clip', () => { expect(Object.keys(script(data.players)).filter(i => !(recorded[i]?.[2]! > 0.15))).toEqual([]); expect((switchedOn() as Line).parts.every(p => recorded[p.clip])).toBe(true) })
  it('says money the way an auctioneer would', () => { expect([30, 100, 220, 2800, 1525].map(spokenMoney)).toEqual(['30 lakh', '1 crore', '2 crore 20 lakh', '28 crore', '15 crore 25 lakh']) })
  it('introduces every player with name, role and country', () => {
    for (const p of data.players) { const a = quiet(); H(a, { t: 'selectPlayer', pid: p.id, confirm: true }); if (a.s.lot!.pid !== p.id) continue; const [l] = commentate(null, makeView(a), cast); expect(l!.kind).toBe('intro'); for (const x of [p.name, spokenRole(p), p.country, spokenMoney(p.base)]) expect(l!.text).toContain(x) }
  })
  it('follows bids, withdrawals and the sale', () => {
    const a = quiet(); H(a, { t: 'selectSet', set: 'AL1', confirm: true }); let v = makeView(a); const step = () => { const n = makeView(a), l = commentate(v, n, cast); v = n; return l }
    bid(a, 'MI'); expect(step()).toMatchObject([{ kind: 'bid', text: expect.stringMatching(/Mumbai.*2 crore/) }]); expect(step()).toEqual([])
    bid(a, 'KKR'); expect(step()[0]!.text).toMatch(/Kolkata.*2 crore 20 lakh/); a.act(as('MI'), { t: 'pass', lot: a.s.lot!.no }); expect(step()).toMatchObject([{ kind: 'pass', text: expect.stringMatching(/^Mumbai /) }])
    expect(warning(v, 10)!.text).toBe('Going once. Kolkata, 2 crore 20 lakh.'); expect(warning(v, 5)!.text).toBe('Going twice.'); expect(warning(v, 7)).toBeNull()
    H(a, { t: 'hammer' }); expect(step()).toMatchObject([{ kind: 'result', text: 'Sold! Ben Stokes goes to Kolkata Knight Riders for 2 crore 20 lakh.' }]); a.advance(4000); expect(step()).toMatchObject([{ kind: 'intro' }]); H(a, { t: 'unsold' }); expect(step()[0]!.text).toMatch(/unsold/)
    H(a, { t: 'prep', confirm: true }); expect(step()[0]!.text).toMatch(/nominate/)
  })
  it('covers a whole AI auction: one introduction and one result per lot, and the final price is always called', () => {
    const a = Auction.create(pool, cfg({ seed: 9 }), {}, () => 0); a.act(host, { t: 'start' }); let v = makeView(a); const n = { intro: 1, result: 0, bid: 0 }, said = new Set<string>(); let last = ''
    for (let i = 0; i < 40_000 && a.s.phase !== 'prep'; i++) { a.advance(100); const w = makeView(a); for (const l of commentate(v, w, cast)) { if (l.kind in n) n[l.kind as keyof typeof n]++; for (const p of [...l.parts, ...l.brief]) expect(p.clip.split('|').some(o => o.split('+').every(i => recorded[i])), p.clip).toBe(true); if (l.kind === 'bid') { last = l.text; said.add(l.text.replace(/\d.*(crore|lakh)|[A-Z]\w+/g, '#')) } if (l.kind === 'result' && w.last!.team) expect(last).toContain(spokenMoney(w.last!.price)) } v = w }
    expect(n.intro).toBe(a.s.lotNo); expect(n.result).toBe(a.s.results.length); expect(n.bid).toBe(a.s.seq); expect(said.size).toBeGreaterThan(8)
  })
})
