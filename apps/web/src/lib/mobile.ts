/** Everything that only exists inside the Android and iOS apps. Loaded on demand, so the website never downloads it. */
import { App } from '@capacitor/app'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { SplashScreen } from '@capacitor/splash-screen'
import { KeepAwake } from '@capacitor-community/keep-awake'

const inAuction = () => location.pathname === '/play' || location.pathname.startsWith('/room/')

/** Resolves once the launch screen has gone, so the opening sequence is never played behind it. */
export async function showApp() {
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  await SplashScreen.hide({ fadeOutDuration: 150 }).catch(() => {})
  await new Promise(r => setTimeout(r, 250))
}
export function startMobile() {
  // Android's back button: close what is on top, ask before leaving a live auction, then go back, then leave the app.
  void App.addListener('backButton', ({ canGoBack }) => {
    const dialogs = document.querySelectorAll('dialog[open]'), top = dialogs[dialogs.length - 1]
    if (top) return void top.dispatchEvent(new Event('cancel', { cancelable: true }))
    const leave = inAuction() && document.querySelector<HTMLButtonElement>('.bar2 .btn.quiet')
    if (leave) return leave.click()
    if (canGoBack && location.pathname !== '/') history.back(); else void App.minimizeApp()
  })
  // A 30 second clock is no use on a screen that has gone to sleep.
  let awake = false
  const check = () => { const want = inAuction(); if (want !== awake) { awake = want; void (want ? KeepAwake.keepAwake() : KeepAwake.allowSleep()).catch(() => {}) } }
  check(); setInterval(check, 2000)
}

export async function shareFile(name: string, data: Blob) {
  const base64 = await new Promise<string>((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] ?? ''); r.onerror = () => bad(r.error); r.readAsDataURL(data) })
  const { uri } = await Filesystem.writeFile({ path: name, data: base64, directory: Directory.Cache })
  await Share.share({ title: name, files: [uri] }).catch(() => {}) // closing the share sheet is not an error
}
