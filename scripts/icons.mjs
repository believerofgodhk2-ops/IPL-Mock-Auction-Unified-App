// Renders the app icon and launch screens for the website, Android and iOS from the anniversary artwork.
// Run with: node scripts/icons.mjs   (CHROME=/path/to/chrome to use an installed browser)
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { DEFS, EMBLEM, MARK } from '../apps/web/src/anniversary/art.ts'
const at = p => new URL('../' + p, import.meta.url).pathname
const font = readFileSync(at('apps/web/src/anniversary/cinzel-latin-wght-normal.woff2')).toString('base64')
const BG = 'radial-gradient(75% 75% at 50% 35%,#3350d8,#14227a 60%,#0a1244)'
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), p = await b.newPage()
/** scale is the artwork's share of the shorter side; bg '' keeps the picture transparent. */
async function draw(file, w, h, art, scale, bg, radius = '0') {
  const s = Math.round(Math.min(w, h) * scale)
  await p.setViewportSize({ width: w, height: h })
  await p.setContent(`<style>@font-face{font-family:Cinzel;font-weight:400 900;src:url(data:font/woff2;base64,${font})}*{margin:0}body{width:${w}px;height:${h}px}.d{position:absolute;width:0;height:0}.i{width:100%;height:100%;display:grid;place-items:center;${bg && `background:${bg};`}border-radius:${radius}}.i svg{width:${s}px;height:${s}px;filter:drop-shadow(0 ${s * .02}px ${s * .03}px #0007)}</style><div class="d">${DEFS}</div><div class="i">${art}</div>`)
  await p.evaluate(() => document.fonts.load('900 20px Cinzel').then(() => document.fonts.ready))
  await p.screenshot({ path: at(file), omitBackground: !bg || radius !== '0' })
}
const web = 'apps/web/public/icons/', res = 'apps/mobile/android/app/src/main/res/', ios = 'apps/mobile/ios/App/App/Assets.xcassets/'
mkdirSync(at(web), { recursive: true })
const inner = s => s.replace(/^<svg[^>]*>|<\/svg>$/g, ''), defs = DEFS.replace(/^<svg[^>]*>|<\/svg>$/g, '')
const keep = defs.replace(/<symbol id="(?!mark)[\s\S]*?<\/symbol>/g, '')
writeFileSync(at(web + 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${keep}<rect width="64" height="64" rx="13" fill="#14227a"/><g transform="translate(6.4 6.4) scale(.8)">${inner(MARK)}</g></svg>`)
for (const n of [192, 512]) { await draw(`${web}icon-${n}.png`, n, n, MARK, .82, BG, '20%'); await draw(`${web}maskable-${n}.png`, n, n, MARK, .6, BG) }
await draw(web + 'icon-1024.png', 1024, 1024, MARK, .76, BG)
await draw(web + 'apple-touch-icon.png', 180, 180, MARK, .78, BG)
await draw(ios + 'AppIcon.appiconset/AppIcon-512@2x.png', 1024, 1024, MARK, .76, BG)
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  await draw(`${res}mipmap-${d}/ic_launcher.png`, 48 * k, 48 * k, MARK, .82, BG, '20%')
  await draw(`${res}mipmap-${d}/ic_launcher_round.png`, 48 * k, 48 * k, MARK, .68, BG, '50%')
  await draw(`${res}mipmap-${d}/ic_launcher_foreground.png`, 108 * k, 108 * k, MARK, .5, '')
}
const SPLASH = 'radial-gradient(80% 70% at 50% 45%,#1b2f96,#0b1349 55%,#03061a)'
for (const [d, w, h] of [['mdpi', 320, 480], ['hdpi', 480, 800], ['xhdpi', 720, 1280], ['xxhdpi', 960, 1600], ['xxxhdpi', 1280, 1920]]) { await draw(`${res}drawable-port-${d}/splash.png`, w, h, EMBLEM, .55, SPLASH); await draw(`${res}drawable-land-${d}/splash.png`, h, w, EMBLEM, .55, SPLASH) }
await draw(res + 'drawable/splash.png', 480, 320, EMBLEM, .55, SPLASH)
for (const n of ['', '-1', '-2']) await draw(`${ios}Splash.imageset/splash-2732x2732${n}.png`, 2732, 2732, EMBLEM, .24, SPLASH) // cropped to the middle on phones
await b.close()
