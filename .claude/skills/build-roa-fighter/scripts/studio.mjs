// Fighter Studio on the command line. Node 18+, built-ins only.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, lstatSync, renameSync } from 'node:fs'
import { join, dirname, resolve, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import * as core from '../studio/core.mjs'

const skill = fileURLToPath(new URL('../', import.meta.url))
const json = p => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''))
export const cast = json(join(skill, 'studio/cast.json')), fields = json(join(skill, 'data/grids.json'))
export const deflate = async b => new Uint8Array(deflateSync(b, { level: 9 }))
const need = (ok, msg) => { if (!ok) throw Error(msg) }
const posix = p => p.split(sep).join('/')

function tree(dir, root = dir, out = new Map()) {
  if (!existsSync(dir)) return out
  for (const n of readdirSync(dir).sort()) {
    const p = join(dir, n), s = lstatSync(p)
    if (n.startsWith('.') || s.isSymbolicLink()) continue
    if (s.isDirectory()) tree(p, root, out)
    else if (s.size < 32e6) out.set(posix(relative(root, p)), new Uint8Array(readFileSync(p)))
  }
  return out
}
export function load(dir) {
  need(existsSync(join(dir, 'fighter.json')), `No fighter.json in ${dir}. Start one with forge.py new`)
  return { project: core.normalize(json(join(dir, 'fighter.json'))), art: tree(join(dir, 'art')), custom: tree(join(dir, 'custom')) }
}
export const build = dir => { const { project, art, custom } = load(dir); return core.buildFighter(project, cast, { art, custom, deflate, fields }) }
function save(out, files) {
  need(!existsSync(out), 'Destination exists. Pick a new directory: ' + out)
  for (const [name, data] of files) { const p = join(out, name); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, data, { flag: 'wx' }) }
}
const page = boot => readFileSync(join(skill, 'assets/fighter-studio.html'), 'utf8').replace('/*BOOT*/null', () => JSON.stringify(boot).replace(/</g, '\\u003c'))
const base64 = m => Object.fromEntries([...m].map(([k, v]) => [k, Buffer.from(v).toString('base64')]))

function table(project) {
  const rows = [['move', 'mode', 'first hit', 'total', 'whiff', 'damage', 'KO centre', 'KO edge', 'on hit at 0/50/100%']]
  for (const s of core.SLOTS) {
    const m = project.moves[s], bad = core.moveProblems(s, m, fields), x = bad.length ? null : core.moveSummary(s, m)
    rows.push(x ? [s, m.mode, x.firstActive ?? '-', x.total, x.whiffTotal, x.damage, x.ko?.center ?? '-', x.ko?.edge ?? '-', [0, 50, 100].map(p => core.advantage(s, m, p) ?? '-').join(' / ')] : [s, m.mode, bad[0] || '', '', '', '', '', '', ''])
  }
  const w = rows[0].map((_, i) => Math.max(...rows.map(r => String(r[i]).length)))
  return rows.map(r => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()).join('\n') + '\n\nKO is the percent before the hit on a flat Merchant Port with no steering. Use it to compare moves, then confirm in Practice.'
}
async function look(project, slot, out) {
  need(core.SLOTS.includes(slot), 'Unknown move ' + slot)
  const g = core.moveGrid(slot, project.moves[slot]); need(g, slot + ' has no windows yet')
  need(!core.moveProblems(slot, project.moves[slot], fields).length, core.moveProblems(slot, project.moves[slot], fields).join('\n'))
  const n = core.poseCount(g), { w, h, ox, oy } = core.CELL, strip = core.standInStrip(slot, n, g)
  for (let i = 0; i < strip.data.length; i += 4) if (!strip.data[i + 3]) strip.data.set([30, 36, 48, 255], i)
  for (const b of g.boxes) {
    const win = g.windows[b.HG_WINDOW - 1]
    for (let f = win.AG_WINDOW_ANIM_FRAME_START; f < win.AG_WINDOW_ANIM_FRAME_START + win.AG_WINDOW_ANIM_FRAMES; f++)
      for (let y = Math.round(oy + b.HG_HITBOX_Y - b.HG_HEIGHT / 2); y < oy + b.HG_HITBOX_Y + b.HG_HEIGHT / 2; y++) for (let x = Math.round(ox + b.HG_HITBOX_X - b.HG_WIDTH / 2); x < ox + b.HG_HITBOX_X + b.HG_WIDTH / 2; x++)
        if (x >= 0 && y >= 0 && x < w && y < h) { const i = (y * w * n + f * w + x) * 4; strip.data[i] = strip.data[i] * .55 + 115; strip.data[i + 1] *= .55; strip.data[i + 2] *= .6 }
  }
  writeFileSync(out, await core.png(strip, deflate), { flag: 'wx' })
}

// Serves the page to this computer only, and keeps it in step with the files on disk.
export function serve(dir, port = 0) {
  const key = randomBytes(18).toString('hex'), file = join(dir, 'fighter.json')
  load(dir)
  const rev = () => { let n = String(statSync(file).mtimeMs); for (const d of ['art', 'custom']) if (existsSync(join(dir, d))) for (const [k, v] of tree(join(dir, d))) n += k + v.length + ':' + core.crc32(v); return String(core.crc32(new TextEncoder().encode(n))) }
  const state = () => { const s = load(dir); return { rev: rev(), project: s.project, art: base64(s.art), custom: base64(s.custom) } }
  const server = createServer((req, res) => {
    const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }); res.end(typeof body === 'string' ? body : JSON.stringify(body)) }
    const url = new URL(req.url, 'http://x'), host = `127.0.0.1:${server.address().port}`
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host)) return send(403, { error: 'Local only' })
    if ((req.headers['x-studio-key'] || url.searchParams.get('key')) !== key) return send(403, { error: 'Open the full address that the studio command printed' })
    const safe = fn => { try { fn() } catch (e) { send(400, { error: e.message }) } }
    if (req.method === 'GET' && url.pathname === '/') return safe(() => send(200, page({ live: key, ...state() }), 'text/html'))
    if (req.method === 'GET' && url.pathname === '/api/rev') return safe(() => send(200, { rev: rev() }))
    if (req.method === 'GET' && url.pathname === '/api/project') return safe(() => send(200, state()))
    if (req.method !== 'PUT' || url.pathname !== '/api/project') return send(404, { error: 'Not found' })
    const parts = []; let size = 0
    req.on('data', c => { size += c.length; if (size > 64e6) req.destroy(); else parts.push(c) })
    req.on('end', () => safe(() => {
      const body = JSON.parse(Buffer.concat(parts).toString('utf8'))
      if (body.base !== rev()) return send(409, state())
      const project = core.normalize(body.project), put = (p, d) => { writeFileSync(p + '.tmp', d); renameSync(p + '.tmp', p) }
      for (const name of Object.keys(body.art || {})) need(core.artName(name), 'Bad art name ' + name)
      for (const [name, data] of Object.entries(body.art || {})) { mkdirSync(join(dir, 'art'), { recursive: true }); put(join(dir, 'art', name), Buffer.from(data, 'base64')) }
      // Removed art moves aside. Nothing is deleted from disk.
      for (const name of body.removed || []) { need(core.artName(name), 'Bad art name ' + name); const p = join(dir, 'art', name); if (existsSync(p)) { mkdirSync(join(dir, 'removed-art'), { recursive: true }); renameSync(p, join(dir, 'removed-art', Date.now() + '-' + name)) } }
      put(file, JSON.stringify(project, null, 2) + '\n')
      send(200, { rev: rev() })
    }))
  })
  return new Promise((ok, no) => { server.on('error', no); server.listen(port, '127.0.0.1', () => ok({ server, url: `http://127.0.0.1:${server.address().port}/?key=${key}`, key })) })
}

const HELP = `Use one of
  open PROJECT [--port N]       Edit in a browser, in step with the files on disk
  fighter PROJECT NEW_DIR       Build a folder the game can read, with stand-ins for anything undecided
  page PROJECT NEW_FILE.html    Put the project inside one HTML file to send or open anywhere
  numbers PROJECT               First hit, total, damage, KO estimates and advantage for every move
  look PROJECT MOVE NEW.png     Draw a move's poses with its hitboxes`
async function main([cmd, dir, ...rest]) {
  need(cmd && dir, HELP)
  dir = resolve(dir)
  if (cmd === 'open') {
    const i = rest.indexOf('--port'), { url } = await serve(dir, i < 0 ? 0 : Number(rest[i + 1]))
    console.log(`Fighter Studio is open for ${dir}\n${url}\nPress Ctrl+C to stop.`)
  } else if (cmd === 'fighter') {
    need(rest[0], HELP)
    const { project } = load(dir), r = await build(dir), out = resolve(rest[0]), text = core.report(project, r)
    need(!existsSync(out), 'Destination exists. Pick a new directory: ' + out)
    save(join(out, r.folder), r.files); writeFileSync(join(out, 'REPORT.md'), text)
    console.log(text); if (r.errors.length) process.exitCode = 1
  } else if (cmd === 'page') { need(rest[0], HELP); const s = load(dir); writeFileSync(resolve(rest[0]), page({ project: s.project, art: base64(s.art), custom: base64(s.custom) }), { flag: 'wx' }); console.log('Saved ' + resolve(rest[0])) }
  else if (cmd === 'numbers') console.log(table(load(dir).project))
  else if (cmd === 'look') { need(rest[1], HELP); await look(load(dir).project, rest[0], resolve(rest[1])); console.log('Saved ' + resolve(rest[1])) }
  else throw Error(HELP)
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1 })
