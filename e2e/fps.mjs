import { webkit, firefox } from '@playwright/test'
for (const [n, t] of Object.entries({ webkit, firefox })) { const b = await t.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  await p.addInitScript(() => sessionStorage.setItem('intro', '1')); await p.goto('http://localhost:8787/new/single?team=CSK'); await p.getByRole('button', { name: 'Go to the briefing' }).click(); await p.getByRole('button', { name: 'Start the auction' }).click(); await p.waitForTimeout(1500)
  const fps = () => p.evaluate(() => new Promise(r => { let n = 0; const e = performance.now() + 3000, k = () => { n++; performance.now() < e ? requestAnimationFrame(k) : r(Math.round(n / 3)) }; requestAnimationFrame(k) }))
  console.log(n, 'as is', await fps())
  console.log(n, 'bid to screen, ms', await p.evaluate(() => new Promise(r => { const t = performance.now(), k = () => /You hold the highest bid/.test(document.body.innerText) ? r(Math.round(performance.now() - t)) : requestAnimationFrame(k); document.querySelector('.bidbtn').click(); k() })))
  for (const [w, css] of Object.entries({ 'no page backdrop': 'body::before{display:none}', 'no shadows': '*{box-shadow:none!important;text-shadow:none!important}', 'no filters': '*{filter:none!important}', 'no lot gradient': '.lot{background:#0d1650!important}', 'no live blink': '*::before{animation:none!important}' })) { await p.addStyleTag({ content: css }); console.log(n, '+', w, await fps()) }
  await b.close() }
