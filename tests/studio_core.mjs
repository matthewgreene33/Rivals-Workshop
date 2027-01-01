// Shared rules behind Fighter Studio: references, simulation, build, files and the local server.
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request } from 'node:http'
import { inflateSync, inflateRawSync, deflateRawSync } from 'node:zlib'
import * as c from '../.claude/skills/build-roa-fighter/studio/core.mjs'
import { cast, fields, deflate, serve } from '../.claude/skills/build-roa-fighter/scripts/studio.mjs'

// Every official record either becomes a valid move or says why not.
let used = 0
for (const moves of Object.values(cast.records)) for (const [slot, list] of Object.entries(moves)) for (const v of list) {
  let g; try { g = c.fromReference(slot, v) } catch (e) { assert(e.message); continue }
  assert.deepEqual(c.gridProblems(slot, g, fields), []); used++
}
assert(used > 250, 'records usable: ' + used)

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
