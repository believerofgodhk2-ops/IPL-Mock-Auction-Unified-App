import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { commentate, warning, type Cast, type Line } from '@auction/engine/commentary'
import type { View } from '@auction/engine'
import { voice } from '../lib/voice.ts'
import { Btn, useSession } from './ui.tsx'

const useVoice = () => { useSyncExternalStore(voice.subscribe, () => `${voice.on}${voice.state}`); return voice }
export function CommentaryToggle() {
  const v = useVoice()
  useEffect(() => { if (v.on) void v.load() }, [v, v.on])
  return <Btn aria-pressed={v.on} onClick={() => v.set(!v.on)}>{v.on ? 'Commentary on' : 'Commentary off'}</Btn>
}
/** Follows the auction, speaks each line and shows it as a caption. Affects this device only. */
export function Commentary() {
  const { s, snap } = useSession(), v = useVoice(), view = snap.view, prev = useRef<View | null>(null), live = useRef(view), [line, setLine] = useState<Line | null>(null); live.current = view
  const cast = useMemo<Cast>(() => ({ info: snap.info }), [snap.info])
  const tell = (l: Line[]) => { if (!l.length) return; setLine(l.at(-1)!); voice.say(l, live.current.config.speed) }
  useEffect(() => { if (!v.on) { prev.current = null; setLine(null); return } const was = prev.current; prev.current = view; if (was !== view) tell(commentate(was, view, cast)) }, [view, v.on])
  useEffect(() => { if (!v.on) return; let was = 99; const t = setInterval(() => { const x = Math.ceil(s.remaining() / 1000); if (x < was && was < 99 && live.current.config.speed === 1) for (const m of [10, 5]) if (was > m && x <= m && x > 0) { const w = warning(live.current, m); if (w) tell([w]) } was = x || 99 }, 200); return () => clearInterval(t) }, [s, v.on])
  useEffect(() => { if (view.core.paused) voice.stop() }, [view.core.paused])
  useEffect(() => () => { if (live.current.core.phase !== 'ended') voice.stop() }, [])
  if (!v.on) return null
  const note = view.config.speed > 4 ? 'Text only at 15x.' : { loading: 'Loading the voice.', tap: 'Click or tap anywhere to hear the commentary.', failed: 'The recorded voice could not be loaded. Check your connection, then turn commentary off and on.', ready: '' }[v.state]
  return <div className="caption" aria-label="Commentary" role="region"><p>{line?.text ?? 'Commentary is on.'}</p>{note && <small>{note}</small>}</div>
}
