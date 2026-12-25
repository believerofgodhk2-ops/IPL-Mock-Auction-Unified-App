// Installs the Android app on the connected device or emulator and plays the start of an auction inside it.
// Run with: node e2e/android-app.mjs path/to/app-debug.apk   (needs adb; the debug build allows inspection)
import { _android, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
const ID = 'com.mockauction.app', wait = ms => new Promise(r => setTimeout(r, ms)), adb = (...a) => execFileSync('adb', a, { maxBuffer: 64e6 }), sh = c => adb('shell', c).toString().trim()
mkdirSync('shots', { recursive: true })
const shot = n => writeFileSync(`shots/${n}.png`, adb('exec-out', 'screencap', '-p'))
// What the app's main thread is doing right now, from Android's own thread dump.
const stack = () => { const pid = sh(`pidof ${ID} || true`); if (!pid) return 'the app is not running'; sh(`kill -3 ${pid}`); execFileSync('sleep', ['4']); const t = sh('cat $(ls -t /data/anr/* | head -1)'); const i = t.indexOf('"main" prio'), j = t.indexOf('"RenderThread"'); return [t.slice(i, i + 2600), j < 0 ? '' : t.slice(j, j + 1500)].join('\n').split('\n').filter(l => /^"|^ +(at|native|- )/.test(l)).slice(0, 45).map(l => 'STACK ' + l).join('\n') }
const turned = () => 'device ' + sh('dumpsys window displays | grep -oE "mCurrentRotation=[A-Z_0-9]+|cur=[0-9x]+" | sort -u | tr "\\n" " " || true')
process.on('exit', code => { if (!code) return; try { console.log(turned(), focus()); console.log(stack()) } catch (e) { console.log('no stack: ' + e.message) } try { shot('failed'); const log = adb('logcat', '-b', 'all', '-d').toString(); writeFileSync('shots/log.txt', log); console.log('DEVICE tile warnings ' + (log.match(/tile memory limits/g) || []).length + ' ' + top(), log.split('\n').filter(l => /ANR in|Reason: Input|Load:|Skipped \d{3,} frames|FATAL EXCEPTION|Fatal signal|OutOfMemory|lowmemorykiller: Kill|[Rr]ender(er)? process|am_(proc_died|anr|crash|low_memory)|(Killing|has died|Force finishing).*(mockauction|webview)/.test(l)).slice(-40).map(l => 'DEVICE ' + l).join('\n')); writeFileSync('shots/anr.txt', sh('dumpsys activity lastanr; dumpsys cpuinfo | head -20; uptime')) } catch { /* the device has gone */ } })
process.on('uncaughtException', e => { console.error(e); process.exit(1) })
const top = () => sh('dumpsys activity activities | grep -E "ResumedActivity" || true')
adb('root'); await wait(3000); adb('wait-for-device'); sh('settings put global hide_error_dialogs 1') // the home screen's own error boxes took our Back press; the app's stalls are still caught from the log below
adb('install', '-r', process.argv[2]); sh('settings put system accelerometer_rotation 0; settings put system user_rotation 0'); adb('logcat', '-c')
// A freshly booted emulator spends minutes on its own setup. Start once it is quiet, so a stall here is the app's.
const load = () => Number(sh('cat /proc/loadavg').split(' ')[0]), focus = () => sh('dumpsys window | grep mCurrentFocus || true')
for (let i = 0; i < 60 && (i < 6 || load() > 2.5); i++) await wait(5000)
console.log('load before launch', load()); adb('logcat', '-b', 'all', '-c')
sh(`am start -W -n ${ID}/.MainActivity`); 
const [b] = await _android.devices(), p = await (await b.webView({ pkg: ID })).page(), errors = []; p.on('pageerror', e => errors.push(e.message))
const ua = await p.evaluate(() => navigator.userAgent); console.log(ua)
if (Number(ua.match(/Chrome\/(\d+)/)[1]) < 87) { expect(await p.evaluate(() => document.body.textContent)).toContain('One update needed'); shot('2-old-webview'); console.log('Too old a WebView: the app explains the update it needs. Passed.'); process.exit(0) }
await p.waitForSelector('#intro.go', { timeout: 20_000 }).catch(() => {}); await wait(2600); shot('1-opening')
await expect(p.locator('#intro')).toHaveCount(0, { timeout: 20_000 }); await wait(500); shot('2-home') // the opening plays by itself in the app
await expect(p.locator('.top')).toContainText('IPL 20th Anniversary')
await p.waitForFunction(() => innerWidth > 0); const insets = await p.evaluate(() => ({ head: document.querySelector('.top').getBoundingClientRect().height, sat: getComputedStyle(document.querySelector('.top')).paddingTop, over: document.documentElement.scrollWidth - innerWidth, w: innerWidth, h: innerHeight })); console.log(insets); expect(insets.over).toBeLessThanOrEqual(0)
await expect(p.getByRole('button', { name: 'Select mode: Multiplayer mode' })).toBeVisible(); await p.evaluate(() => document.querySelector('[aria-label="Select mode: Multiplayer mode"]').click()); await expect(p.getByRole('button', { name: 'Host a room' })).toBeEnabled()
const tap = async r => { await expect(r).toBeVisible(); await r.evaluate(e => e.click()) }
await tap(p.getByRole('button', { name: 'Select mode: Single player' })); await tap(p.getByRole('button', { name: /Chennai Super Kings/ })); await tap(p.getByRole('button', { name: 'Go to the briefing' })); await tap(p.getByRole('button', { name: 'Start the auction' }))
await tap(p.getByRole('button', { name: /^Bid/ })); await expect(p.getByText('You hold the highest bid')).toBeVisible(); await wait(500); shot('3-auction')
await wait(3000); if (!/KEEP_SCREEN_ON/.test(sh('dumpsys window windows'))) console.log('note: keep-screen-on flag not seen')
sh('settings put system user_rotation 1'); await p.waitForFunction(w => innerWidth !== w, insets.w, { polling: 300 }); await wait(3000); shot('4-sideways'); expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); sh('settings put system user_rotation 0'); await p.waitForFunction(w => innerWidth === w, insets.w, { polling: 300 }); await wait(3000)
console.log('before Back:', focus(), 'load', load()); sh('input keyevent 4'); await expect(p.getByText('Leave this auction?')).toBeVisible(); shot('5-back-button'); sh('input keyevent 4'); await expect(p.getByText('Leave this auction?')).toHaveCount(0)
const host = p.getByRole('region', { name: 'Host controls' }), show = host.getByRole('button', { name: 'Show', exact: true }); if (await show.isVisible()) await tap(show)
await tap(host.getByRole('button', { name: 'Quit auction' })); await tap(p.getByRole('button', { name: 'Yes, continue' })); await expect(p.getByRole('heading', { name: 'Auction results' })).toBeVisible()
await tap(p.getByRole('button', { name: 'Export PDF' })); await wait(5000); shot('6-export'); const sheet = top(); console.log(sheet); expect(sheet).toMatch(/Chooser|Resolver|intentresolver/i); sh('input keyevent 4'); await wait(1500)
// Launch time, next to Android's bare web viewer showing an empty page on the same device.
const skipped = async (pkg, start) => { sh(`am force-stop ${pkg}`); await wait(8000); adb('logcat', '-b', 'main', '-c'); const t = sh(start).match(/TotalTime: (\d+)/)?.[1]; await wait(9000); const pid = sh(`pidof ${pkg} || true`); return { pkg, ms: Number(t), skippedFrames: adb('logcat', '-b', 'main', '-d').toString().split('\n').filter(l => pid && l.includes(` ${pid} `) && /Skipped/.test(l)).map(l => Number(l.match(/Skipped (\d+)/)[1])) } }
const events = adb('logcat', '-b', 'events', '-d').toString(), mainLog = adb('logcat', '-d').toString()
try { console.log('LAUNCH', await skipped(ID, `am start -W -n ${ID}/.MainActivity`)); if (/webview_shell/.test(sh('pm list packages'))) console.log('LAUNCH', await skipped('org.chromium.webview_shell', 'am start -W -n org.chromium.webview_shell/.WebViewBrowserActivity -d about:blank')); else console.log('LAUNCH no bare web viewer here') } catch (e) { console.log('LAUNCH failed ' + e.message) }
const stalls = events.split('\n').filter(l => /am_anr/.test(l) && l.includes(ID)); console.log({ stalls })
const crash = mainLog.split('\n').filter(l => /FATAL EXCEPTION|E Capacitor/.test(l) && !/safe area CSS/.test(l) && !/\[object Object\]/.test(l)) // Capacitor's own notes: it tried before the page existed, and the share sheet was closed
console.log({ errors, crash }); expect(errors).toEqual([]); expect(crash).toEqual([]); expect(stalls).toEqual([])
await b.close(); console.log('Android app: all checks passed')
