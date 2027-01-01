// Fighter Studio on the command line. Node 18+, built-ins only.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, lstatSync, renameSync } from 'node:fs'
import { join, dirname, resolve, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { deflateSync, inflateSync, inflateRawSync } from 'node:zlib'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import * as core from '../studio/core.mjs'
import * as chat from '../studio/chat.mjs'
import * as fx from '../studio/effects.mjs'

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
// Reads the PNG kinds art programs normally save: 8 bits, not interlaced.
export function readPng(b) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), { w, h } = core.pngSize(b), kind = b[25], n = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[kind]
  need(b[24] === 8 && n && !b[28], 'Save it as a normal 8-bit PNG without interlacing'); need(w * h <= 4e7, 'That picture is too large')
  const parts = []; let plte, trns
  for (let at = 8; at + 12 <= b.length;) { const len = d.getUint32(at), tag = String.fromCharCode(...b.subarray(at + 4, at + 8)), body = b.subarray(at + 8, at + 8 + len); if (tag === 'IDAT') parts.push(body); if (tag === 'PLTE') plte = body; if (tag === 'tRNS') trns = body; at += 12 + len }
  const row = w * n, raw = inflateSync(Buffer.concat(parts), { maxOutputLength: (row + 1) * h }), px = new Uint8Array(row * h), data = new Uint8ClampedArray(w * h * 4); need(raw.length === (row + 1) * h, 'That PNG is damaged')
  for (let y = 0; y < h; y++) { const f = raw[y * (row + 1)]; for (let x = 0; x < row; x++) { const L = x >= n ? px[y * row + x - n] : 0, U = y ? px[(y - 1) * row + x] : 0, C = x >= n && y ? px[(y - 1) * row + x - n] : 0, p = L + U - C, a = Math.abs(p - L), u = Math.abs(p - U), c = Math.abs(p - C); px[y * row + x] = raw[y * (row + 1) + 1 + x] + [0, L, U, (L + U) >> 1, a <= u && a <= c ? L : u <= c ? U : C][f] } }
  for (let i = 0; i < w * h; i++) { const s = px.subarray(i * n, i * n + n); data.set(kind === 3 ? [plte[s[0] * 3], plte[s[0] * 3 + 1], plte[s[0] * 3 + 2], trns?.[s[0]] ?? 255] : n < 3 ? [s[0], s[0], s[0], n === 2 ? s[1] : 255] : [s[0], s[1], s[2], n === 4 ? s[3] : 255], i * 4) }
  return { w, h, data }
}
// One picture of a move for the conversation: every drawing in order, feet on a line, hitboxes in red. Uses the creator's strip when there is one.
async function look({ project, art }, slot, out) {
  need(core.SLOTS.includes(slot), 'Unknown move ' + slot)
  const g = core.moveGrid(slot, project.moves[slot]); need(g, slot + ' has no timing yet')
  const bad = core.moveProblems(slot, project.moves[slot], fields); need(!bad.length, bad.join('\n'))
  const n = core.poseCount(g), own = [...art].map(([file, b]) => ({ b, ...core.artName(file) })).find(a => a.name === slot && a.strip)
  const s = own ? readPng(own.b) : core.standInStrip(slot, n, g), drawn = own ? own.frames : n, fw = Math.floor(s.w / drawn), [ox, oy] = own ? project.art?.origins?.[slot] || project.art?.origins?.default || [Math.floor(fw / 2), s.h - 1] : [core.CELL.ox, core.CELL.oy]
  let l = -40, r = 40, t = -70, d = 8
  for (const b of g.boxes) { l = Math.min(l, b.HG_HITBOX_X - b.HG_WIDTH / 2); r = Math.max(r, b.HG_HITBOX_X + b.HG_WIDTH / 2); t = Math.min(t, b.HG_HITBOX_Y - b.HG_HEIGHT / 2); d = Math.max(d, b.HG_HITBOX_Y + b.HG_HEIGHT / 2) }
  for (let y = 0; y < s.h; y++) for (let x = 0; x < fw * drawn; x++) if (s.data[(y * s.w + x) * 4 + 3]) { const X = x % fw - ox, Y = y - oy; l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); d = Math.max(d, Y) }
  l = Math.floor(l) - 6; t = Math.floor(t) - 6; const cw = Math.ceil(r) + 7 - l, ch = Math.ceil(d) + 7 - t, cols = Math.max(1, Math.min(n, Math.floor(1500 / cw))), rows = Math.ceil(n / cols), W = cols * cw, H = rows * ch, data = new Uint8ClampedArray(W * H * 4)
  need(W * H < 4e7, 'That move is too large to draw. Use the page')
  for (let f = 0; f < n; f++) {
    const X0 = f % cols * cw, Y0 = Math.floor(f / cols) * ch, hits = g.boxes.filter(b => { const w = g.windows[b.HG_WINDOW - 1], k = w.AG_WINDOW_ANIM_FRAMES / w.AG_WINDOW_LENGTH, a = w.AG_WINDOW_ANIM_FRAME_START; return f >= a + Math.floor(b.HG_WINDOW_CREATION_FRAME * k) && f <= a + Math.floor((Math.min(w.AG_WINDOW_LENGTH, b.HG_WINDOW_CREATION_FRAME + b.HG_LIFETIME) - 1) * k) })
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const X = x + l, Y = y + t, sx = X + ox, sy = Y + oy, c = !x ? [60, 74, 92] : Y === 1 ? [88, 108, 122] : [30, 36, 48]
      if (f < drawn && sx >= 0 && sx < fw && sy >= 0 && sy < s.h) { const i = (sy * s.w + f * fw + sx) * 4, a = s.data[i + 3] / 255; for (let k = 0; k < 3; k++) c[k] = c[k] * (1 - a) + s.data[i + k] * a }
      for (const b of hits) { const u = Math.abs(X - b.HG_HITBOX_X) / (b.HG_WIDTH / 2), v = Math.abs(Y - b.HG_HITBOX_Y) / (b.HG_HEIGHT / 2); if (b.HG_SHAPE === 0 ? u * u + v * v <= 1 : u <= 1 && v <= 1) { c[0] = c[0] * .6 + 102; c[1] *= .6; c[2] *= .65 } }
      data.set([...c, 255], ((Y0 + y) * W + X0 + x) * 4)
    }
  }
  writeFileSync(out, await core.png({ w: W, h: H, data }, deflate), { flag: 'wx' })
  return `${n} drawings${own ? '' : ' of the plain grey figure, since there is no ' + slot + ' strip yet'}. Red shows where it hits.`
}

/* ---------- filling out the fighter in conversation ---------- */
const put = (p, d) => { writeFileSync(p + '.tmp', d); renameSync(p + '.tmp', p) }
const history = dir => existsSync(join(dir, 'history')) ? readdirSync(join(dir, 'history')).filter(n => /^\d+\.json$/.test(n)).sort((a, b) => parseInt(a) - parseInt(b)) : []
// Saves the new design, keeps the one before it for undo, and says what changed.
function keep(dir, next) {
  const file = join(dir, 'fighter.json'), before = readFileSync(file, 'utf8'), diff = chat.changes(core.normalize(JSON.parse(before.replace(/^\uFEFF/, ''))), next)
  if (!diff.length) return 'Nothing changed.'
  mkdirSync(join(dir, 'history'), { recursive: true })
  writeFileSync(join(dir, 'history', String((parseInt(history(dir).at(-1)) || 0) + 1).padStart(4, '0') + '.json'), before, { flag: 'wx' })
  put(file, JSON.stringify(next, null, 2) + '\n')
  return 'Saved.\n' + diff.map(t => '  ' + t).join('\n')
}
function undo(dir) {
  const last = history(dir).at(-1); need(last, 'There is nothing to undo')
  const file = join(dir, 'fighter.json'), now = core.normalize(json(file)), p = join(dir, 'history', last), old = core.normalize(json(p))
  mkdirSync(join(dir, 'history', 'undone'), { recursive: true }); writeFileSync(join(dir, 'history', 'undone', Date.now() + '.json'), readFileSync(file)); put(file, readFileSync(p)); renameSync(p, join(dir, 'history', 'undone', `${Date.now()}-${last}`))
  return 'Went back one change.\n' + chat.changes(now, old).map(t => '  ' + t).join('\n')
}
function next(dir) {
  const { project } = load(dir), all = chat.openDecisions(project, cast), open = all.filter(o => !o.later), later = all.filter(o => o.later), ready = core.SLOTS.filter(s => project.moves[s].mode !== 'undecided').length
  const lines = [`${project.name} · ${ready} of 18 moves have numbers, ${open.length} decisions open${later.length ? `, ${later.length} put aside` : ''}.`]
  if (open.length) lines.push('', 'Ask only this one:', `  ${open[0].ask}   [${open[0].key}]`, '', 'Still open after it:', ...open.slice(1, 9).map(o => `  ${o.label}   [${o.key}]`), ...(open.length > 9 ? [`  and ${open.length - 9} more`] : []))
  else lines.push('', 'Nothing is open. Show it, then build the folder for the game.')
  if (later.length) lines.push('', 'Put aside: ' + later.map(o => o.label).join(', '))
  return lines.join('\n')
}
// Brings back what the creator changed in the page: the saved project ZIP, or the copied design as a .json file.
async function take(dir, from) {
  const b = readFileSync(from); let design = b, files = new Map()
  if (b.readUInt32BE(0) === 0x504b0304) { files = await core.unzip(new Uint8Array(b), async x => new Uint8Array(inflateRawSync(x, { maxOutputLength: 64e6 }))); design = files.get('fighter.json'); need(design, 'That ZIP has no fighter.json. Use Save project in the page, not the game folder') }
  const next = core.normalize(JSON.parse(Buffer.from(design).toString('utf8').replace(/^\uFEFF/, ''))), moved = []
  for (const [name, data] of files) {
    const [top, ...rest] = name.split('/'); if (!(top === 'art' && rest.length === 1 && core.artName(rest[0])) && !(top === 'custom' && rest.length)) continue
    need(!rest.some(x => !x || x.startsWith('.') || /[\\:]/.test(x)), 'Bad file name ' + name); const p = join(dir, name)
    if (existsSync(p)) { if (Buffer.compare(readFileSync(p), Buffer.from(data)) === 0) continue; mkdirSync(join(dir, 'removed-art'), { recursive: true }); renameSync(p, join(dir, 'removed-art', `${Date.now()}-${rest.join('-')}`)) }
    mkdirSync(dirname(p), { recursive: true }); put(p, data); moved.push(name)
  }
  return keep(dir, next) + (moved.length ? '\nNew or changed files: ' + moved.join(', ') : '')
}
// Effects the creator asks for, from the same library as the page's Effects tab.
const library = () => { const page = readFileSync(join(skill, 'assets/fighter-studio.html'), 'utf8'); return fx.effectLibrary(JSON.parse(inflateSync(Buffer.from(/const EFFECTS = "([^"]*)"/.exec(page)[1], 'base64')))) }
function effects(words) {
  const lib = library(), hit = lib.ids.filter(id => { const m = lib.meta(id), all = [id, m.name, m.desc, ...m.tags].join(' ').toLowerCase(); return words.every(w => all.includes(w.toLowerCase())) })
  return `${hit.length} of ${lib.ids.length} effects\n` + hit.map(id => { const m = lib.meta(id), c = fx.effectControls(m); return `${id}  ${m.desc}${c.length ? `  [${c.map(c => `${c.key}=${c.value}`).join(' ')}]` : ''}` }).join('\n')
}
async function addEffect(dir, name, id, pairs) {
  const { project, art } = load(dir), lib = library(); need(lib.ids.includes(id), 'Unknown effect ' + id + '. Use effects to search')
  const bad = fx.effectName(name, [...Object.keys(core.ANIMS), ...core.SLOTS, ...[...art].map(([f]) => core.artName(f)?.name)]); need(!bad, bad)
  const meta = lib.meta(id), kinds = Object.fromEntries(fx.effectControls(meta).map(c => [c.key, c.kind])), options = {}; let drawings, scale = 1
  for (const p of pairs) { const at = p.indexOf('='), k = p.slice(0, at), v = p.slice(at + 1); need(at > 0, 'Write options as name=value'); if (k === 'drawings') drawings = number(v, k); else if (k === 'scale') scale = number(v, k); else if (k === 'palette') { options.palette = v.split(','); need(options.palette.length === meta.options.palette?.length && options.palette.every(c => /^#[0-9a-f]{6}$/i.test(c)), `The palette needs ${meta.options.palette?.length || 0} colors like #22cc88, dark to bright`) } else options[k] = kinds[k] === 'number' ? number(v, k) : kinds[k] === 'yes' ? v === 'true' : v }
  let body = null; const idle = lib.body(id) && [...art].find(([f]) => { const a = core.artName(f); return a?.name === 'idle' && a.strip })
  if (idle) { const s = readPng(idle[1]), w = Math.floor(s.w / core.artName(idle[0]).frames), data = new Uint8ClampedArray(w * s.h * 4); for (let y = 0; y < s.h; y++) data.set(s.data.subarray(y * s.w * 4, (y * s.w + w) * 4), y * w * 4); body = fx.bodyFrom({ w, h: s.h, data }, project.art?.origins?.idle || project.art?.origins?.default || [Math.floor(w / 2), s.h - 1], scale) }
  const r = fx.renderEffect(lib, id, { drawings, scale, options, body }), { palette, ...set } = options, file = join(dir, 'art', `${name}_strip${r.n}.png`)
  const next = core.normalize({ ...project, art: { ...project.art, origins: { ...project.art?.origins, [name]: r.origin } }, effects: { ...project.effects, [name]: { id, length: r.length, drawings: r.n, scale, ...(lib.body(id) && { body: body ? 'idle' : 'plain' }), ...(palette && { palette }), ...(Object.keys(set).length && { options: set }) } } })
  mkdirSync(join(dir, 'art'), { recursive: true }); writeFileSync(file, await core.png(r, deflate), { flag: 'wx' })
  return keep(dir, next) + `\nDrawn to ${file}: ${r.n} drawings of ${r.frame} by ${r.h}, ${r.length} game frames`
}
const number = (v, what) => { need(v !== undefined && v.trim() !== '' && Number.isFinite(Number(v)), `${what} needs a number`); return Number(v) }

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
      const project = core.normalize(body.project)
      for (const name of Object.keys(body.art || {})) need(core.artName(name), 'Bad art name ' + name)
      for (const [name, data] of Object.entries(body.art || {})) { mkdirSync(join(dir, 'art'), { recursive: true }); put(join(dir, 'art', name), Buffer.from(data, 'base64')) }
      // Removed art moves aside. Nothing is deleted from disk.
      for (const name of body.removed || []) { need(core.artName(name), 'Bad art name ' + name); const p = join(dir, 'art', name); if (existsSync(p)) { mkdirSync(join(dir, 'removed-art'), { recursive: true }); renameSync(p, join(dir, 'removed-art', Date.now() + '-' + name)) } }
      keep(dir, project)
      send(200, { rev: rev() })
    }))
  })
  return new Promise((ok, no) => { server.on('error', no); server.listen(port, '127.0.0.1', () => ok({ server, url: `http://127.0.0.1:${server.address().port}/?key=${key}`, key })) })
}

const HELP = `Fill out the fighter in conversation
  next PROJECT                                What is decided, and the one question to ask now
  set PROJECT FIELD VALUE [FIELD VALUE ...]   Record decisions, such as moves.jab.action "A quick poke"
  timing PROJECT MOVE START ACTIVE END [LAND] Frames before it hits, while it hits and after
  hit PROJECT MOVE new|N x=40 y=-30 w=50 h=30 damage=6 ...   Add or change a hitbox
  copy PROJECT MOVE FIGHTER [N]               Use an official move's published numbers, when the creator names one
  later PROJECT FIELD                         Put a question aside. Say it again to bring it back
  undo PROJECT                                Go back one change
  take PROJECT SAVED.zip|DESIGN.json          Bring in what the creator changed in the page, and list it
Effects, only when the creator asks for one
  effects PROJECT [WORDS ...]                 Search the ready-made pixel effects
  effect PROJECT NAME ID [key=value ...]      Draw one into the fighter's art
Show it
  look PROJECT MOVE NEW.png                   A picture of the move with its hitboxes
  numbers PROJECT                             First hit, total, damage, KO estimates and advantage for every move
  page PROJECT NEW_FILE.html                  The playable page, with this fighter in it, as one file
  open PROJECT [--port N]                     The same page in a browser on this computer, in step with the files
Build it
  fighter PROJECT NEW_DIR                     A folder the game can read, with stand-ins for anything undecided`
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
  else if (cmd === 'look') { need(rest[1], HELP); const said = await look(load(dir), rest[0], resolve(rest[1])); console.log(`Saved ${resolve(rest[1])}\n${said}`) }
  else if (cmd === 'next') console.log(next(dir))
  else if (cmd === 'take') { need(rest[0], HELP); console.log(await take(dir, resolve(rest[0]))) }
  else if (cmd === 'effects') console.log(effects(rest))
  else if (cmd === 'effect') { need(rest[1], HELP); console.log(await addEffect(dir, rest[0], rest[1], rest.slice(2))) }
  else if (cmd === 'undo') console.log(undo(dir))
  else if (cmd === 'set') { need(rest.length && rest.length % 2 === 0, 'Give a field and a value, in pairs'); console.log(keep(dir, chat.setValues(load(dir).project, rest.flatMap((k, i) => i % 2 ? [] : [[k, rest[i + 1]]]), fields))) }
  else if (cmd === 'timing') { need(rest.length === 4 || rest.length === 5, HELP); console.log(keep(dir, chat.setTiming(load(dir).project, rest[0], rest.slice(1, 4).map(v => number(v, 'Timing')), rest[4] === undefined ? undefined : number(rest[4], 'Landing'), fields))) }
  else if (cmd === 'hit') { need(rest.length > 2, HELP); const values = Object.fromEntries(rest.slice(2).map(p => { const [k, v] = p.split('='); return [k, number(v, k)] })); console.log(keep(dir, chat.setHit(load(dir).project, rest[0], rest[1] === 'new' ? 'new' : number(rest[1], 'The hitbox'), values, fields))) }
  else if (cmd === 'copy') { need(rest[1], HELP); const r = chat.copyMove(load(dir).project, rest[0], rest[1], rest[2] === undefined ? 0 : number(rest[2], 'The version'), cast, fields); keep(dir, r.project); console.log([`Copied ${r.from}. Hitbox positions are not published, so they still need placing.`, ...r.gaps.map(t => '  ' + t)].join('\n')) }
  else if (cmd === 'later') { const p = load(dir).project, k = rest[0]; need(k && ((p.later || []).includes(k) || chat.openDecisions(p, cast).some(o => o.key === k || o.key.startsWith(k + '.'))), 'Name an open question, such as weakness or moves.taunt'); p.later = (p.later || []).includes(k) ? p.later.filter(x => x !== k) : [...(p.later || []), k]; console.log(keep(dir, p)) }
  else throw Error(HELP)
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1 })
