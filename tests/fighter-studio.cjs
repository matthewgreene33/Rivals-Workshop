// Uses Fighter Studio the way a person does, in a real browser. Needs Playwright and Chromium.
const { chromium } = require('playwright'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { pathToFileURL } = require('node:url')
const root = path.join(__dirname, '..'), skill = path.join(root, '.claude/skills/build-roa-fighter')
const until = async (fn, what) => { for (let i = 0; i < 60; i++) { if (await fn()) return; await new Promise(r => setTimeout(r, 100)) } throw Error('Timed out: ' + what) }
;(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-')), browser = await chromium.launch(), errors = []
  const core = await import(pathToFileURL(path.join(skill, 'studio/core.mjs'))), cli = await import(pathToFileURL(path.join(skill, 'scripts/studio.mjs')))
  let served
  try {
    const open = async (url, options) => { const c = await browser.newContext(options), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errors.push(e.stack)); p.on('console', m => m.type() === 'error' && !/409/.test(m.text()) && errors.push(m.text())); await p.goto(url); await p.waitForSelector('#tabs button'); return p }
    const tab = (p, t) => p.click(`[data-id=tab-${t}]`), set = async (p, id, v) => { await p.fill(`[data-id="${id}"]`, String(v)); await p.press(`[data-id="${id}"]`, 'Tab') }
    const page = pathToFileURL(path.join(root, 'docs/Fighter-Studio.html')).href, p = await open(page, { viewport: { width: 1280, height: 800 }, acceptDownloads: true })

    // Design a move from blank numbers.
    await set(p, 'name', 'Fixture'); await tab(p, 'moves')
    await set(p, 'na', 5); await set(p, 'nb', 3); await p.fill('[data-id=nc]', '9'); await p.click('text=Create the move')
    await p.waitForSelector('text=Window 1'); await p.click('text=Add hitbox'); await p.waitForSelector('h2:text("Hitbox 1")')
    // Leaving a field by clicking a button must keep the value and do the click.
    await p.click('.time .win:nth-child(2)'); await p.click('.time .hit'); await set(p, 'bHG_WINDOW_CREATION_FRAME', 0)
    await p.fill('[data-id=bHG_DAMAGE]', '12'); await p.click('text=Duplicate'); await p.waitForSelector('h2:text("Hitbox 2")')
    assert.equal(await p.inputValue('[data-id=bHG_DAMAGE]'), '12')
    await p.click('text=Remove hitbox'); await p.waitForSelector('h2:text("Window 1")')
    // Drag the hitbox on the picture.
    await p.click('.time .hit'); await p.waitForSelector('h2:text("Hitbox 1")')
    const x0 = Number(await p.inputValue('[data-id=bHG_HITBOX_X]')), y0 = Number(await p.inputValue('[data-id=bHG_HITBOX_Y]')), r = await p.locator('canvas.stage').boundingBox(), k = r.width / 300
    await p.mouse.move(r.x + (130 + x0) * k, r.y + (168 + y0) * k); await p.mouse.down(); await p.mouse.move(r.x + (150 + x0) * k, r.y + (168 + y0) * k, { steps: 4 }); await p.mouse.up()
    await until(async () => Math.abs(await p.inputValue('[data-id=bHG_HITBOX_X]') - x0 - 20) <= 1, 'drag')
    await p.click('#undo'); await until(async () => Number(await p.inputValue('[data-id=bHG_HITBOX_X]')) === x0, 'undo'); await p.click('#redo')
    // Land it in Play.
    await set(p, 'bHG_WIDTH', 200); await tab(p, 'play'); await p.waitForTimeout(150); await p.keyboard.press('KeyJ', { delay: 60 })
    await until(async () => /12% to 12%/.test(await p.textContent('.log')), 'hit log')
    // Copy an official record, load art, build and download.
    await tab(p, 'moves'); await p.click('.list button:has-text("Forward air")'); await p.click('text=Copy its numbers'); await p.waitForSelector('text=First hit')
    const art = path.join(dir, 'idle_strip2.png'); fs.writeFileSync(art, await core.png(core.standInStrip('idle', 2), cli.deflate))
    await tab(p, 'art'); await p.setInputFiles('main input[type=file]', art); await p.waitForSelector('text=Remove this strip')
    const grab = async sel => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)]); const f = path.join(dir, d.suggestedFilename()); await d.saveAs(f); return f }
    // Find an effect, recolor it, add it, and use it on a hitbox and a projectile.
    await tab(p, 'effects'); await p.fill('[aria-label="Search effects"]', 'hit spark'); await p.click('.picks button:text-is("Hit spark")'); await p.waitForSelector('text=game frames'); await p.fill('[aria-label="Color 3"]', '#22cc88'); await set(p, 'fxn', 6); await set(p, 'fxname', 'fx_hit')
    await p.click('text=Add to this fighter'); await p.waitForSelector('h2:text("In this fighter")')
    // An effect that wraps a body uses the loaded idle, and can go back to the plain figure.
    await p.fill('[aria-label="Search effects"]', 'frozen'); await p.click('.picks button:text-is("Frozen")'); await p.waitForSelector('text=first idle drawing'); await until(async () => /pixels/.test(await p.textContent('.fx canvas ~ .note')), 'body effect')
    await p.click('text=Add to this fighter'); await p.click('text=Fit my idle drawing'); await set(p, 'fxname', 'fx_plain'); await p.click('text=Add to this fighter'); await p.waitForSelector('.fx ~ section :text("fx_plain")')
    // Size, text and variation change the drawing and are saved with it.
    await p.fill('[aria-label="Search effects"]', 'damage number'); await p.click('.picks button:text-is("Damage number")'); await set(p, 'fxo_text', '123456'); await p.click('text=Another variation'); assert.equal(await p.inputValue('[data-id=fxo_seed]'), '3'); assert.equal(await p.inputValue('[data-id=fxo_text]'), '123456'); assert(!/null|undefined/.test(await p.textContent('.fx')))
    await set(p, 'fxname', 'fx_ow'); await p.waitForTimeout(150); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT }); await p.click('text=Add to this fighter'); await p.waitForSelector('.fx ~ section :text("fx_ow")')
    await tab(p, 'moves'); await p.selectOption('[data-id=bvfx]', 'fx_hit'); await until(async () => await p.inputValue('[data-id=bvfx]') === 'fx_hit', 'hit effect')
    await p.click('text=Duplicate'); await p.click('text=This is a projectile'); await p.selectOption('[data-id=bart]', 'fx_hit'); await until(async () => await p.inputValue('[data-id=bart]') === 'fx_hit', 'projectile picture')
    await tab(p, 'build'); await p.waitForSelector('button.go:not([disabled])')
    const raw = async b => new Uint8Array(require('node:zlib').inflateRawSync(b)), fighter = await core.unzip(new Uint8Array(fs.readFileSync(await grab('text=Download the fighter folder'))), raw)
    assert(fighter.has('fixture/config.ini') && fighter.has('fixture/scripts/attacks/fair.gml') && fighter.has('fixture/sprites/idle_strip2.png') && fighter.has('fixture/sprites/fx_hit_strip6.png')); assert.match(Buffer.from(fighter.get('fixture/scripts/init.gml')).toString(), /vfx_fx_hit = hit_fx_create/)
    // The work survives a reload, and a saved project opens elsewhere.
    const saved = await grab('#save'); await until(async () => /Kept/.test(await p.textContent('#saved')), 'autosave'); await p.reload(); await until(async () => await p.textContent('#title') === 'Fixture', 'restore')
    const q = await open(page, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await q.setInputFiles('#file', saved); await until(async () => await q.textContent('#title') === 'Fixture', 'open project')
    // Phone layout, every tab, and touch controls.
    for (const t of ['fighter', 'movement', 'moves', 'art', 'effects', 'build', 'play']) { await tab(q, t); await q.waitForTimeout(120); assert(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow in ' + t) }
    assert(await q.isVisible('.pad')); await q.dispatchEvent('.pad button[aria-label=attack]', 'pointerdown', { pointerId: 1 }).catch(() => {}); errors.splice(0, errors.length, ...errors.filter(e => !/setPointerCapture/.test(e)))

    // Live: the page and the files on disk follow each other, and a clash asks.
    const proj = path.join(dir, 'p'), file = path.join(proj, 'fighter.json'), read = () => JSON.parse(fs.readFileSync(file)); fs.mkdirSync(proj); fs.writeFileSync(file, JSON.stringify(core.blankProject('Disk', 'Test only')))
    served = await cli.serve(proj); const l = await open(served.url, { viewport: { width: 1280, height: 800 } })
    await set(l, 'idea', 'From the page'); await until(() => read().idea === 'From the page', 'save to disk')
    fs.writeFileSync(file, JSON.stringify({ ...read(), name: 'From disk' })); await until(async () => await l.textContent('#title') === 'From disk', 'load from disk')
    await set(l, 'loop', 'mine'); fs.writeFileSync(file, JSON.stringify({ ...read(), name: 'Clash' })); await l.click('text=Keep mine'); await until(() => read().loop === 'mine' && read().name === 'From disk', 'conflict')
    assert.deepEqual(errors, [])
    console.log('Fighter Studio design, drag, undo, play, art, build, save, phone and live file checks passed')
  } finally { await browser.close(); served?.server.close(); served?.server.closeAllConnections?.(); fs.rmSync(dir, { recursive: true, force: true }) }
})().catch(e => { console.error(e); process.exit(1) })
