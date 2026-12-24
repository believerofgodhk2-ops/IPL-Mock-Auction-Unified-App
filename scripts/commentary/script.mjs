// Lists every clip the commentary needs. Usage: node scripts/commentary/script.mjs > clips.json
import { script } from '../../packages/engine/src/commentary.ts'
import data from '../../packages/engine/src/data/official.json' with { type: 'json' }
console.log(JSON.stringify({ clips: script(data.players), sets: Object.fromEntries(data.players.map(p => ['n.' + p.name, p.set])) }))
