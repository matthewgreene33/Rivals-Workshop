// Shared rules behind Fighter Studio: references, simulation, build, files and the local server.
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request } from 'node:http'
import { inflateSync, inflateRawSync, deflateRawSync } from 'node:zlib'
import { allIds, loadEffect, renderFrames } from '../vendor/pixelfx/tools/lib/fxlib.mjs'
import * as fx from '../.claude/skills/build-roa-fighter/studio/effects.mjs'
import * as c from '../.claude/skills/build-roa-fighter/studio/core.mjs'
import { cast, fields, deflate, serve } from '../.claude/skills/build-roa-fighter/scripts/studio.mjs'

// Every official record either becomes a valid move or says why not.
let used = 0
for (const moves of Object.values(cast.records)) for (const [slot, list] of Object.entries(moves)) for (const v of list) {
  let g; try { g = c.fromReference(slot, v) } catch (e) { assert(e.message); continue }
  assert.deepEqual(c.gridProblems(slot, g, fields), []); used++
}
assert(used > 250, 'records usable: ' + used)

// A copied jab is the whole string, and mashing attack reaches each jab on the published soonest frame.
let strings = 0
for (const [who, moves] of Object.entries(cast.records)) for (const v of moves.jab || []) {
  let g; try { g = c.fromReference('jab', v) } catch { continue }
  if (!g.chain) continue
  const d = c.blankProject('Fixture', 'Test only'); d.moves.jab = { ...d.moves.jab, mode: 'grid', action: 'fixture', grid: g }
  const sim = new c.Sim(d, cast), seen = new Map()
  for (let f = 1; f < 90; f++) { sim.d.x = 300; sim.d.y = -900; sim.d.v = 0; sim.step({ attack: f % 2 }); if (sim.p.state !== 'attack') break; const n = (sim.p.now.win - 1) / 3 + 1; if (sim.active().length && !seen.has(n)) seen.set(n, f) }
  const want = [1, 2, 3].slice(0, g.chain.length + 1).map(n => { const a = v.parts.find(p => p.part === 'Jab ' + n).active, s = a.soonest?.from ? a.soonest : a.from ? a : a.minimum || a.soonest.minimum; return s.from })
  assert.deepEqual([...seen.values()], want, who); strings++
}
assert(strings >= 12, 'jab strings: ' + strings)
// Details with a matching Workshop field come along. A value that looks mistyped does not.
{ const all = (who, slot) => c.readReference(slot, cast.records[who][slot][0]), up = all('Sylvanos', 'ustrong')
  assert(up.grid.boxes.every(b => b.HG_HITPAUSE_SCALING < 10)); assert(up.gaps.some(t => t.includes('typing error')))
  assert(all('Zetterburn', 'fstrong').grid.boxes.some(b => b.HG_EXTRA_HITPAUSE === 6)) }

// Simulated timing agrees with the written timing.
const fixture = (slot, timing, box = {}) => { const d = c.blankProject('Fixture', 'Test only'), g = c.fromCounts(slot, timing, [1, 1, 1]); g.boxes = [c.newBox(2, { HG_LIFETIME: timing[1], HG_DAMAGE: 7, HG_BASE_KNOCKBACK: 6, HG_KNOCKBACK_SCALING: .5, HG_ANGLE: 45, HG_HITBOX_X: 120, HG_WIDTH: 120, HG_HITBOX_GROUP: 1, ...box })]; d.moves[slot] = { ...d.moves[slot], mode: 'grid', action: 'fixture', grid: g }; return d }
for (const timing of [[1, 1, 1], [5, 2, 11], [13, 4, 20]]) {
  const sim = new c.Sim(fixture('jab', timing), cast, { adj: 1 }); sim.d.x = 9999 // out of reach
  let first = 0, live = 0, free = 0
  for (let f = 1; f < 80 && !free; f++) { sim.d.x = 300; sim.d.y = -900; sim.d.v = 0; sim.d.stun = 0; sim.step({ attack: f === 1 }); if (sim.active().length) { first ||= f; live++ } if (sim.p.state !== 'attack') free = f }
  assert.equal(first, timing[0] + 1); assert.equal(live, timing[1]); assert.equal(free, timing[0] + timing[1] + timing[2])
}
// A hit lands once, with the published formulas.
{ const d = fixture('jab', [5, 4, 11]), sim = new c.Sim(d, cast), b = d.moves.jab.grid.boxes[0]
  for (let f = 0; f < 14; f++) sim.step({ attack: f === 0 })
  assert.equal(sim.log.length, 1); assert.equal(sim.d.pct, 7); assert.equal(sim.log[0].stun, c.hitstun(b, 7, 1)); assert.equal(sim.log[0].kb, 6.4) }
// Movement: full hop beats short hop, and the ledge is real.
const top = hold => { const s = new c.Sim(c.blankProject(), cast); let y = 0; for (let f = 0; f < 60; f++) { s.step({ jump: f < hold }); y = Math.min(y, s.p.y) } assert(s.p.ground); return -y }
assert(top(20) > top(1) * 2)
{ const s = new c.Sim(c.blankProject(), cast); for (let f = 0; f < 400 && !s.falls; f++) s.step({ left: 1 }); assert.equal(s.falls, 1) }

// Blank projects build, say what is a stand-in, and do not gain invented decisions.
const before = c.blankProject('Fixture', 'Test only'), copy = JSON.stringify(before), blank = await c.buildFighter(before, cast, { deflate, fields })
assert.equal(JSON.stringify(before), copy); assert.deepEqual(blank.errors, []); assert(blank.standIns.length > 20); assert.equal(blank.designed, 0)
for (const [name, size] of Object.entries(c.UI_IMAGES)) assert.deepEqual(Object.values(c.pngSize(blank.files.get(name + '.png'))).slice(0, 2), size, name)
// The PNG holds the pixels that went in.
const px = { w: 2, h: 1, data: new Uint8ClampedArray([1, 2, 3, 255, 9, 8, 7, 0]) }, made = Buffer.from(await c.png(px, deflate)), at = made.indexOf('IDAT')
assert.deepEqual([...inflateSync(made.subarray(at + 4, at + 4 + made.readUInt32BE(at - 4)))], [0, 1, 2, 3, 255, 9, 8, 7, 0])
// Own art and hand-written files win. Bad names do not get out of the folder.
const own = await c.buildFighter(fixture('fair', [4, 3, 9]), cast, { deflate, fields, art: new Map([['idle_strip2.png', new Uint8Array(made)]]), custom: new Map([['scripts/update.gml', new TextEncoder().encode('// mine')]]) })
assert.deepEqual(own.errors, []); assert.equal(Buffer.from(own.files.get('scripts/update.gml')).toString(), '// mine'); assert(own.files.has('sprites/idle_strip2.png')); assert(!own.standIns.some(t => t.startsWith('idle ')))
// The combo stop reaches the script.
{ const d = fixture('jab', [3, 2, 8]); d.moves.jab.grid.chain = [2]; const r = await c.buildFighter(d, cast, { deflate, fields }); assert.deepEqual(r.errors, []); assert.match(Buffer.from(r.files.get('scripts/attack_update.gml')).toString(), /AT_JAB/) }

// PixelFX inside the page: every effect opens, and the drawings match PixelFX's own renderer.
{ const html = readFileSync(new URL('../docs/Fighter-Studio.html', import.meta.url), 'utf8'), lib = fx.effectLibrary(JSON.parse(inflateSync(Buffer.from(/const EFFECTS = "([^"]*)"/.exec(html)[1], 'base64'))))
  assert.deepEqual(lib.ids, allIds().sort()); for (const id of lib.ids) assert(lib.meta(id).name, id)
  for (const id of ['impacts/hit-spark', 'melee/sword-slash', 'fire/fireball', 'moves/dash-strike'].filter(i => lib.ids.includes(i))) {
    const m = lib.meta(id), n = Math.round(m.duration * m.fps), a = fx.renderEffect(lib, id, { drawings: n, crop: false }), b = renderFrames(await loadEffect(id), { bg: 'none', actor: false, fps: n / m.duration })
    for (const i of [0, n >> 1, n - 1]) for (let y = 0; y < b.h; y++) assert.deepEqual(a.data.subarray((y * a.w + i * b.w) * 4, (y * a.w + (i + 1) * b.w) * 4), b.frames[i].clear.subarray(y * b.w * 4, (y + 1) * b.w * 4), id)
  }
  // An effect that wraps a body takes the fighter's own drawing. Reading the plain figure back from a picture gives the same body, and a large body is never cut off.
  const wraps = lib.ids.filter(lib.body), stock = lib.core().stockActor(2), pic = { w: 24, h: 38, data: new Uint8ClampedArray(stock.pixels.buffer.slice(0)) }, same = fx.bodyFrom(pic, [12, 38]); assert.equal(wraps.length, 37); assert.deepEqual([same.y, same.h, same.chest[1]], [stock.y, stock.h, stock.chest[1]]); for (let y = 0; y < same.h; y++) for (let x = 0; x < same.w; x++) { const i = y * same.w + x, j = y * 24 + x + same.x - stock.x; assert.equal(same.pixels[i], stock.pixels[j]); assert.equal(same.mask.data[i], stock.mask.data[j]) } assert(!lib.body('impacts/hit-spark'))
  const twice = { w: 48, h: 76, data: new Uint8ClampedArray(48 * 76 * 4) }; for (let y = 0; y < 76; y++) for (let x = 0; x < 48; x++) for (let k = 0; k < 4; k++) twice.data[(y * 48 + x) * 4 + k] = pic.data[((y >> 1) * 24 + (x >> 1)) * 4 + k]
  assert.deepEqual(fx.bodyFrom(twice, [24, 76], 2), same); assert.equal(fx.bodyFrom({ w: 2, h: 2, data: new Uint8ClampedArray(16) }, [1, 1]), null)
  const block = { w: 90, h: 120, data: new Uint8ClampedArray(90 * 120 * 4).fill(255) }, big = fx.bodyFrom(block, [45, 120])
  for (const id of wraps) assert(fx.renderEffect(lib, id, { drawings: 4, body: big }).data.some(v => v), id)
  const ice = fx.renderEffect(lib, 'status/frozen', { drawings: 4, body: big }); assert(ice.frame >= 90 && ice.h >= 120, `${ice.frame} x ${ice.h}`)
  // A cropped, doubled strip keeps its pivot on the same pixel, and reaches the game as a hit effect.
  const one = fx.renderEffect(lib, 'impacts/hit-spark', { drawings: 6 }), two = fx.renderEffect(lib, 'impacts/hit-spark', { drawings: 6, scale: 2 }); assert.deepEqual([two.frame, two.h, ...two.origin], [one.frame, one.h, ...one.origin].map(v => v * 2))
  assert.throws(() => fx.renderEffect(lib, 'impacts/hit-spark', { options: { constructor: 1 } })); assert(fx.effectName('Bad Name')); assert(fx.effectName('idle', ['idle'])); assert(!fx.effectName('fx_hit'))
  const d = fixture('jab', [3, 2, 8], { HG_VISUAL_EFFECT: { effect: 'fx_hit' } }), art = new Map([['fx_hit_strip6.png', await c.png(one, deflate)]])
  assert((await c.buildFighter(d, cast, { deflate, fields })).errors.some(t => t.includes('fx_hit')))
  d.effects = { fx_hit: { id: 'impacts/hit-spark', length: 21 } }; d.art = { origins: { fx_hit: one.origin } }
  const r = await c.buildFighter(d, cast, { deflate, fields, art }), text = n => Buffer.from(r.files.get('scripts/' + n)).toString(); assert.deepEqual(r.errors, [])
  assert.match(text('init.gml'), /vfx_fx_hit = hit_fx_create\(sprite_get\("fx_hit"\), 21\);/); assert.match(text('attacks/jab.gml'), /HG_VISUAL_EFFECT, vfx_fx_hit\)/); assert(text('load.gml').includes(`sprite_change_offset("fx_hit", ${one.origin.join(', ')})`)); assert(r.notes.some(t => t.includes('PixelFX'))) }

// ZIP round trip, stored and deflated, and no path tricks.
const z = c.zip([['a/b.txt', 'hello'], ['c.bin', new Uint8Array([0, 255])]]), inflate = async b => new Uint8Array(inflateRawSync(b)), back = await c.unzip(z, inflate)
assert.equal(Buffer.from(back.get('a/b.txt')).toString(), 'hello'); assert.deepEqual([...back.get('c.bin')], [0, 255])
{ let names = []; try { names = [...(await c.unzip(c.zip([['../x', 'bad']]), inflate)).keys()] } catch { /* refused */ } assert(!names.some(n => n.includes('..'))) }
// Recolouring moves only the named shade.
{ const a = new Uint8ClampedArray([200, 20, 20, 255, 20, 20, 200, 255]); c.recolor(a, { shades: [{ name: 'x', range: [10, 20, 20], colors: [[200, 20, 20], [20, 200, 20]] }] }, 1); assert(a[1] > 180 && a[0] < 40); assert.deepEqual([...a.slice(4)], [20, 20, 200, 255]) }

// The local server keeps unknown fields, refuses strangers and never overwrites newer work.
const dir = mkdtempSync(join(tmpdir(), 'studio-')), file = join(dir, 'fighter.json')
writeFileSync(file, JSON.stringify({ ...c.blankProject('Fixture', 'Test only'), mine: { keep: 1 } }))
const { server, url, key } = await serve(dir), base = new URL(url).origin
try {
  const call = (path, o = {}) => fetch(base + path, { ...o, headers: { 'x-studio-key': key, ...o.headers } })
  assert.equal((await fetch(base + '/api/project')).status, 403); assert.equal((await call('/api/rev', { headers: { origin: 'http://evil.test' } })).status, 403)
  assert.equal(await new Promise(ok => request({ host: '127.0.0.1', port: new URL(url).port, path: '/api/rev', headers: { host: 'evil.test', 'x-studio-key': key } }, r => { r.resume(); ok(r.statusCode) }).end()), 403)
  const s = await (await call('/api/project')).json(), put = (b, art = {}, removed = []) => call('/api/project', { method: 'PUT', body: JSON.stringify({ base: b, project: { ...s.project, name: 'Changed' }, art, removed }) })
  const r = await put(s.rev, { 'idle_strip2.png': made.toString('base64') }); assert.equal(r.status, 200)
  const saved = JSON.parse(readFileSync(file)); assert.equal(saved.name, 'Changed'); assert.deepEqual(saved.mine, { keep: 1 }); assert(existsSync(join(dir, 'art/idle_strip2.png')))
  assert.equal((await put(s.rev)).status, 409); const rev = (await r.json()).rev
  assert.equal((await put(rev, { '../evil.png': 'AA' })).status, 400); assert(!existsSync(join(dir, 'evil.png')))
  assert.equal((await put(rev, {}, ['idle_strip2.png'])).status, 200); assert.equal(readdirSync(join(dir, 'removed-art')).length, 1)
} finally { server.close(); server.closeAllConnections?.(); rmSync(dir, { recursive: true }) }
console.log(`${used} official records, simulation timing, build, files, recolour and local server checks passed`)
