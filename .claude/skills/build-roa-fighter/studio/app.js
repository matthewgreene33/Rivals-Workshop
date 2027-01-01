/* Fighter Studio page. The creator decides every value. Blank stays blank, and stand-ins are always labelled. */
const $ = id => document.getElementById(id), TAU = Math.PI * 2
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
    else if (k === 'class') e.className = v
    else if (k in e && !['list', 'form'].includes(k)) e[k] = v
    else e.setAttribute(k, v === true ? '' : v)
  }
  e.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false))
  return e
}
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())
const deflate = b => pipe(b, new CompressionStream('deflate')), inflate = b => pipe(b, new DecompressionStream('deflate-raw'))
const unpack = o => new Map(Object.entries(o || {}).map(([k, v]) => [k, Uint8Array.from(atob(v), c => c.charCodeAt(0))]))
const pack = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s) }
const round = (v, n = 2) => Number(v.toFixed(n))

let project = normalize(BOOT?.project || blankProject()), art = unpack(BOOT?.art), custom = unpack(BOOT?.custom)
const S = { tab: 'fighter', slot: 'jab', sel: { kind: 'win', i: 0 }, frame: 0, playing: false, shade: 0, slotColor: 0, strip: 'idle', undo: [], redo: [] }

/* ---------- saving ---------- */
let db, live = BOOT?.live ? { key: BOOT.live, rev: BOOT.rev, dirtyArt: new Set(), removed: new Set(), dirty: false, busy: false } : null
const store = (mode, fn) => new Promise((ok, no) => { const t = db.transaction('s', mode), r = fn(t.objectStore('s')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error) })
async function openStore() {
  db = await new Promise((ok, no) => { const r = indexedDB.open('fighter-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
}
const status = t => { $('saved').textContent = t }
let timer
function persist() {
  clearTimeout(timer)
  if (live) live.dirty = true
  timer = setTimeout(live ? push : async () => {
    if (!db) return status('Not kept after you close this page. Save the project')
    try { await store('readwrite', s => s.put({ project, art, custom }, 'work')); status('Kept in this browser') } catch { status('Not kept here. Save the project to keep it') }
  }, 400)
}
async function call(path, options = {}) {
  const r = await fetch(path, { ...options, headers: { 'x-studio-key': live.key } })
  return { ok: r.ok, code: r.status, body: await r.json() }
}
async function push(force) {
  if (live.busy) return persist()
  live.busy = true
  const names = [...live.dirtyArt], gone = [...live.removed], sent = JSON.stringify(project)
  try {
    const r = await call('/api/project', { method: 'PUT', body: JSON.stringify({ base: live.rev, project, art: Object.fromEntries(names.filter(n => art.has(n)).map(n => [n, pack(art.get(n))])), removed: gone }) })
    if (r.ok) { live.rev = r.body.rev; names.forEach(n => live.dirtyArt.delete(n)); gone.forEach(n => live.removed.delete(n)); live.dirty = sent !== JSON.stringify(project) || live.dirtyArt.size > 0; status('Saved to the project folder'); if (live.dirty) persist() }
    else if (r.code === 409) conflict(r.body)
    else status('Not saved: ' + r.body.error)
  } catch { status('The studio command has stopped. Save the project to keep your changes') }
  live.busy = false
}
function adopt(s) {
  live.rev = s.rev; live.dirty = false; live.dirtyArt.clear(); live.removed.clear()
  S.undo.push(JSON.stringify(project)); project = normalize(s.project); art = unpack(s.art); custom = unpack(s.custom); decode().then(render)
}
function conflict(s) {
  const b = $('banner'); b.hidden = false
  b.replaceChildren(h('span', { class: 'grow' }, 'The project folder changed while you were editing. Which version do you want?'),
    h('button', { onclick: () => { b.hidden = true; adopt(s) } }, 'Load the folder version'), h('button', { onclick: () => { b.hidden = true; live.rev = s.rev; push() } }, 'Keep mine'))
}
if (live) setInterval(async () => {
  if (live.busy || !$('banner').hidden) return
  try { const r = await call('/api/rev'); if (r.ok && r.body.rev !== live.rev && !live.busy) { const s = (await call('/api/project')).body; if (live.dirty) conflict(s); else { adopt(s); status('Updated from the project folder') } } } catch { status('The studio command has stopped') }
}, 2000)

function change(fn, { redraw = true } = {}) {
  const before = JSON.stringify(project)
  fn(project)
  if (JSON.stringify(project) === before) return
  S.undo.push(before); if (S.undo.length > 200) S.undo.shift(); S.redo = []
  persist(); if (redraw) later()
}
function travelHistory(from, to) { if (!from.length) return; to.push(JSON.stringify(project)); project = JSON.parse(from.pop()); persist(); render() }
// Redraw after the browser has moved focus, then put focus back on the same field.
// A click that leaves a field must still land, so nothing redraws while a button is held down.
let down = false, waiting = false
addEventListener('pointerdown', () => { down = true }, true)
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => { down = false; if (waiting) later() }), true)
const later = () => setTimeout(() => { if (down) { waiting = true; return } waiting = false; const id = document.activeElement?.dataset?.id; render(); const e = id && document.querySelector(`[data-id="${CSS.escape(id)}"]`); if (e) { e.focus({ preventScroll: true }); e.select?.() } })

/* ---------- pictures ---------- */
const images = new Map(), cache = new Map()
const surface = (w, hh) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; return c }
async function decode() {
  images.clear(); cache.clear()
  for (const [file, bytes] of art) {
    const a = artName(file); if (!a || (UI_IMAGES[a.name] && !a.strip)) continue
    try { const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' })); images.set(a.name, { file, img, n: a.frames, w: img.width / a.frames, h: img.height }) } catch { /* reported in the Build tab */ }
  }
}
function strip(name, g) {
  const own = images.get(name), slot = S.tab === 'art' || S.tab === 'play' ? S.slotColor : 0
  const key = own ? `${name}|${slot}|${JSON.stringify(project.palette || 0)}` : name + JSON.stringify(g || 0)
  if (cache.has(key)) return cache.get(key)
  if (cache.size > 150) cache.clear()
  let out
  if (own) {
    const c = surface(own.img.width, own.h), x = c.getContext('2d'); x.drawImage(own.img, 0, 0)
    if (slot) { const d = x.getImageData(0, 0, c.width, c.height); recolor(d.data, project.palette, slot); x.putImageData(d, 0, 0) }
    const o = project.art?.origins?.[name] || project.art?.origins?.default || [Math.floor(own.w / 2), own.h - 1]
    out = { c, n: own.n, w: own.w, h: own.h, ox: o[0], oy: o[1], own: true }
  } else {
    const n = g ? poseCount(g) : ANIMS[name] || 1, s = standInStrip(name, n, g), c = surface(s.w, s.h)
    c.getContext('2d').putImageData(new ImageData(s.data, s.w, s.h), 0, 0); out = { c, n, w: CELL.w, h: CELL.h, ox: CELL.ox, oy: CELL.oy }
  }
  if (!own) cache.set(key, out); else cache.set(key + JSON.stringify(project.art || 0), out)
  return out
}
function blit(x, s, f, px, py, dir = 1) {
  f = clamp(Math.floor(f), 0, s.n - 1)
  x.save(); x.translate(Math.round(px), Math.round(py)); x.scale(dir, 1); x.drawImage(s.c, f * s.w, 0, s.w, s.h, -s.ox, -s.oy, s.w, s.h); x.restore()
}
function boxShape(x, b, cx, cy, fill, line, scale = 1) {
  const w = b.HG_WIDTH, t = b.HG_HEIGHT
  x.beginPath()
  if (b.HG_SHAPE === 0) x.ellipse(cx, cy, w / 2, t / 2, 0, 0, TAU); else if (b.HG_SHAPE === 1) x.rect(cx - w / 2, cy - t / 2, w, t); else x.roundRect(cx - w / 2, cy - t / 2, w, t, Math.min(w, t) * .3)
  x.fillStyle = fill; x.fill(); x.lineWidth = 1.5 / scale; x.strokeStyle = line; x.stroke()
}

/* ---------- small controls ---------- */
function number(id, label, value, set, { step = 1, blank = false, hint, min } = {}) {
  return h('label', { title: hint }, label, h('input', { type: 'number', step: 'any', 'data-id': id, value: value ?? '', placeholder: blank ? (typeof blank === 'string' ? blank : 'Open') : '', min,
    onkeydown: e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const v = round((Number(e.target.value) || 0) + (e.key === 'ArrowUp' ? step : -step), 4); e.target.value = v; set(v) } },
    onchange: e => { const raw = e.target.value.trim(); if (raw === '') return blank ? set(null) : later(); const v = Number(raw); if (Number.isFinite(v)) set(v) } }))
}
const choose = (id, label, value, options, set) => h('label', {}, label, h('select', { 'data-id': id, onchange: e => set(e.target.value) }, options.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) }, t))))
const tick = (id, label, value, set) => h('label', { class: 'check' }, h('input', { type: 'checkbox', 'data-id': id, checked: !!value, onchange: e => set(e.target.checked) }), label)
const words = (id, label, value, set, rows) => h('label', {}, label, h(rows ? 'textarea' : 'input', { 'data-id': id, value: value || '', rows, onchange: e => set(e.target.value) }))
const order = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th')
function dots(rows, mine, lo, hi) {
  const all = Object.entries(rows), a = Math.min(lo ?? Infinity, ...all.map(r => r[1]), mine ?? Infinity), b = Math.max(hi ?? -Infinity, ...all.map(r => r[1]), mine ?? -Infinity), at = v => (b > a ? (v - a) / (b - a) * 100 : 50) + '%'
  const e = h('div', { class: 'dots' }, all.map(([n, v]) => h('i', { title: `${n}: ${v}`, style: 'left:' + at(v) })), mine !== null && mine !== undefined && h('i', { class: 'me', title: `Yours: ${mine}`, style: 'left:' + at(mine) }))
  return e
}
function download(name, data, type) { const a = h('a', { download: name, href: URL.createObjectURL(new Blob([data], { type })) }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000) }

/* ---------- fighter ---------- */
function fighterTab() {
  const set = k => v => change(d => { d[k] = v }), conf = k => v => change(d => { d.config = { ...d.config, [k]: v } }), c = project.config || {}
  const body = k => v => change(d => { d.body = { width: 42, height: 59, ...d.body, [k]: Math.max(4, v) } })
  const hex = c.bg ? '#' + c.bg.map(v => v.toString(16).padStart(2, '0')).join('') : '#3c4656'
  return h('div', { class: 'cols two' },
    h('section', { class: 'stack' }, h('h1', {}, 'Who is this fighter?'), h('p', {}, 'Write what you have decided and leave the rest empty.'),
      words('name', 'Name', project.name, set('name')), words('idea', 'The idea, in your words', project.idea, set('idea'), 3), words('loop', 'How they want to play', project.loop, set('loop'), 2),
      words('weakness', 'What beats them', project.weakness, set('weakness'), 2), words('silhouette', 'Shape and look', project.silhouette, set('silhouette'), 2),
      h('div', { class: 'fields' }, number('bw', 'Body width', project.body?.width ?? 42, body('width'), { hint: 'Used in Play. Most of the cast is 42 wide and 59 tall' }), number('bh', 'Body height', project.body?.height ?? 59, body('height')))),
    h('div', { class: 'stack' },
      h('section', { class: 'panel' }, h('h2', {}, `${SLOTS.filter(s => project.moves[s].mode !== 'undecided').length} of 18 moves started`), h('div', { class: 'kit' }, SLOTS.map(s => { const m = project.moves[s]; return h('button', { class: m.mode !== 'undecided' ? 'done' : '', onclick: () => pick(s) }, LABEL[s], h('small', {}, m.action || (m.mode === 'undecided' ? 'Open' : 'Started'))) }))),
      h('section', { class: 'panel stack' }, h('h2', {}, 'Steam and select screen text'), words('author', 'Author', c.author, conf('author')), words('desc', 'Short description', c.description, conf('description'), 2),
        [1, 2, 3].map(i => words('info' + i, `Info page ${i}`, c['info' + i], conf('info' + i))), h('div', { class: 'row' }, h('label', {}, 'Select screen color', h('input', { type: 'color', value: hex, 'data-id': 'bg', onchange: e => conf('bg')([1, 3, 5].map(i => parseInt(e.target.value.slice(i, i + 2), 16))) })), tick('plural', 'Name is plural (“win”, not “wins”)', c.plural, conf('plural'))))))
}
function pick(slot) { const g = moveGrid(slot, project.moves[slot]), b = g?.boxes[0]; S.slot = slot; S.sel = b ? { kind: 'box', i: 0 } : { kind: 'win', i: 0 }; S.frame = b && g.windows[b.HG_WINDOW - 1] ? boxStart(g, b) - 1 : 0; S.tab = 'moves'; render() }

/* ---------- movement ---------- */
function movementTab() {
  const groups = {}, r = resolveStats(project, CAST)
  for (const [k, v] of Object.entries(STATS)) (groups[v[4]] ||= []).push(k)
  const names = Object.keys(CAST.stats.dash_speed.rows), s = r.stats
  const copy = (who, all) => change(d => { for (const k of Object.keys(STATS)) { const v = CAST.stats[k].rows[who]; if (v !== undefined && (all || d.stats[k] === null || d.stats[k] === undefined)) d.stats[k] = v } })
  const sel = h('select', { 'aria-label': 'Fighter to copy' }, names.map(n => h('option', {}, n)))
  sel.value = S.copy || names[0]; sel.onchange = () => { S.copy = sel.value }
  const hop = v => `${Math.round(v * v / 2 / s.gravity_speed)} px`
  return h('div', { class: 'stack' }, h('h1', {}, 'How do they move?'), h('p', {}, 'Each dot is one of the 18 official fighters. Leave a value empty if you have not decided, and Play uses the middle of the cast until you do.'),
    h('div', { class: 'row' }, sel && h('div', {}, sel), h('button', { onclick: () => copy(sel.value, false) }, 'Fill my empty values from them'), h('button', { onclick: () => copy(sel.value, true) }, 'Replace all with theirs')),
    h('div', { class: 'facts' }, h('span', {}, 'Full hop ', h('b', {}, hop(s.jump_speed))), h('span', {}, 'Short hop ', h('b', {}, hop(s.short_hop_speed))), h('span', {}, 'Full hop airtime ', h('b', {}, Math.round(2 * s.jump_speed / s.gravity_speed) + ' frames')), h('span', {}, 'Initial dash ', h('b', {}, Math.round(s.initial_dash_speed * s.initial_dash_time) + ' px'))),
    Object.entries(groups).map(([g, keys]) => h('section', { class: 'panel' }, h('h2', {}, g), keys.map(k => {
      const [label, lo, hi, step] = STATS[k], mine = project.stats[k], rows = CAST.stats[k].rows, vals = Object.values(rows)
      const set = v => change(d => { if (v === null && !CORE_STATS.includes(k)) delete d.stats[k]; else if (v === null || v > 0 || (v === 0 && ['max_djumps', 'wave_friction'].includes(k))) d.stats[k] = v })
      const note = typeof mine !== 'number' ? `Open. Play uses ${s[k]}` : mine < lo || mine > hi ? `Outside the official ${lo} to ${hi}` : (n => n ? `Higher than ${n} of ${vals.length}` : 'At or below the lowest')(vals.filter(v => v < mine).length)
      const input = number('st-' + k, '', mine, set, { step, blank: true }); input.firstElementChild?.setAttribute('aria-label', label); input.querySelector('input').setAttribute('aria-label', label)
      return h('div', { class: 'stat' }, h('label', {}, label), input, dots(rows, typeof mine === 'number' ? mine : null, lo, hi), h('span', { class: 'note' + (/Outside/.test(note) ? ' warn' : '') }, note))
    }))))
}

/* ---------- moves ---------- */
const now = () => project.moves[S.slot]
const editGrid = fn => change(d => { const m = d.moves[S.slot], g = clone(moveGrid(S.slot, m)); fn(g); m.grid = g; m.mode = 'grid'; if (!m.action.trim()) m.action = 'Set in Fighter Studio' })
function startMove(g) { change(d => { const m = d.moves[S.slot]; m.grid = g; m.mode = 'grid'; if (!m.action.trim()) m.action = 'Set in Fighter Studio' }); S.sel = { kind: g.boxes.length ? 'box' : 'win', i: 0 }; S.frame = g.boxes.length ? boxStart(g, g.boxes[0]) - 1 : 0 }
const SFX = ['sfx_swipe_weak1', 'sfx_swipe_weak2', 'sfx_swipe_medium1', 'sfx_swipe_medium2', 'sfx_swipe_heavy1', 'sfx_swipe_heavy2'], HITS = ['sfx_blow_weak1', 'sfx_blow_weak2', 'sfx_blow_medium1', 'sfx_blow_medium2', 'sfx_blow_medium3', 'sfx_blow_heavy1', 'sfx_blow_heavy2']
const nice = k => k.replace(/^(AG_WINDOW|AG|HG)_/, '').toLowerCase().replaceAll('_', ' ').replace(/^./, c => c.toUpperCase())

function movesTab() {
  const m = now(), g = moveGrid(S.slot, m), bad = moveProblems(S.slot, m, FIELDS)
  return h('div', { class: 'moves' },
    h('div', { class: 'list' }, SLOTS.map(s => { const v = project.moves[s], broken = moveProblems(s, v, FIELDS).length, sum = !broken && moveSummary(s, v); return h('button', { class: v.mode === 'undecided' ? 'open' : '', 'aria-current': s === S.slot ? 'true' : null, onclick: () => pick(s) }, LABEL[s], h('em', { class: broken ? 'bad' : '' }, broken ? 'Fix' : sum ? (sum.firstActive ? 'f' + sum.firstActive : 'No hit') : v.mode === 'undecided' ? '' : v.mode)) })),
    h('div', { class: 'stack' }, h('h1', {}, LABEL[S.slot]), h('div', { class: 'cols two' }, words('action', 'What happens', m.action, v => change(d => { d.moves[S.slot].action = v })), words('role', 'What it is for', m.role, v => change(d => { d.moves[S.slot].role = v }))),
      bad.length ? h('ul', { class: 'bad' }, bad.map(t => h('li', {}, LABEL[S.slot] + ' ' + t))) : null, g && !bad.length ? editor(g) : starter(m)),
    g ? h('aside', { class: 'stack' }, inspector(g)) : h('aside'))
}
function starter(m) {
  const t = S.counts ||= { a: '', b: '', c: '' }, recs = Object.entries(CAST.records).flatMap(([who, mv]) => (mv[S.slot] || []).map((v, i) => [who, i, v])).filter(([, , v]) => { try { fromReference(S.slot, v); return true } catch { return false } })
  const list = h('select', { 'aria-label': 'Official move' }, recs.map(([who, i, v], n) => h('option', { value: n }, `${who}${v.variant ? ' · ' + v.variant : ''} · hits on ${fromReference(S.slot, v).windows[0].AG_WINDOW_LENGTH + 1}`)))
  const gaps = h('ul', { class: 'note gaps' }), tell = () => { if (recs.length) gaps.replaceChildren(...readReference(S.slot, recs[list.value][2]).gaps.map(t => h('li', {}, t + '.'))) }
  list.onchange = tell; tell()
  const field = (k, label) => h('label', {}, label, h('input', { type: 'number', min: 1, step: 1, value: t[k], 'data-id': 'n' + k, oninput: e => { t[k] = e.target.value } }))
  return h('div', { class: 'stack' }, m.mode === 'custom' || m.mode === 'inherit' ? h('p', {}, `This move is marked “${m.mode}”. Its script belongs in custom/scripts/attacks/${S.slot}.gml.`) : null,
    h('section', { class: 'panel stack' }, h('h2', {}, 'Start from your own numbers'), h('div', { class: 'fields' }, field('a', 'Startup frames'), field('b', 'Active frames'), field('c', 'Recovery frames')), h('div', { class: 'row' }, h('button', { class: 'go', onclick: () => { const v = [t.a, t.b, t.c].map(Number); if (!v.every(n => Number.isInteger(n) && n > 0)) return status('Enter three whole numbers of 1 or more'); S.counts = null; startMove(fromCounts(S.slot, v, v.map(n => Math.min(2, n)))) } }, 'Create the move'), h('span', { class: 'note' }, '60 frames is one second. You place the hitbox next.'))),
    recs.length ? h('section', { class: 'panel stack' }, h('h2', {}, 'Start from an official move'), h('p', {}, 'Copies its published timing, damage and knockback. Hitbox positions are not published, so you place those.'), h('div', { class: 'row' }, h('div', { class: 'grow' }, list), h('button', { onclick: () => startMove(fromReference(S.slot, recs[list.value][2])) }, 'Copy its numbers')), gaps) : null,
    h('div', { class: 'row' }, choose('mode', 'Handled outside the Studio', m.mode === 'grid' || m.mode === 'simple' ? 'undecided' : m.mode, [['undecided', 'No, still open'], ['custom', 'Custom script'], ['inherit', 'Keep the template’s move']], v => change(d => { d.moves[S.slot].mode = v }))))
}

const VIEW = { w: 300, h: 210, ox: 130, oy: 168 }
function paintMove(cv, g) {
  const ratio = Math.min(2, devicePixelRatio || 1), cw = cv.clientWidth || 600, scale = cw / VIEW.w
  if (cv.width !== Math.round(cw * ratio)) { cv.width = Math.round(cw * ratio); cv.height = Math.round(cw * VIEW.h / VIEW.w * ratio) }
  const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.scale(scale * ratio, scale * ratio); x.imageSmoothingEnabled = false
  x.strokeStyle = '#1a2b37'; x.lineWidth = .5; x.beginPath(); for (let i = VIEW.ox % 20; i < VIEW.w; i += 20) { x.moveTo(i, 0); x.lineTo(i, VIEW.h) } for (let i = VIEW.oy % 20; i < VIEW.h; i += 20) { x.moveTo(0, i); x.lineTo(VIEW.w, i) } x.stroke()
  x.fillStyle = '#35505f'; x.fillRect(0, VIEW.oy, VIEW.w, 1)
  let at = 0, w = 0; while (w < g.windows.length - 1 && S.frame >= at + g.windows[w].AG_WINDOW_LENGTH) at += g.windows[w++].AG_WINDOW_LENGTH
  const win = g.windows[w], local = S.frame - at
  blit(x, strip(S.slot, g), win.AG_WINDOW_ANIM_FRAME_START + local * win.AG_WINDOW_ANIM_FRAMES / win.AG_WINDOW_LENGTH, VIEW.ox, VIEW.oy)
  g.boxes.forEach((b, i) => {
    const s = boxStart(g, b) - 1, on = S.frame >= s && S.frame < s + b.HG_LIFETIME, sel = S.sel.kind === 'box' && S.sel.i === i
    if (!on && !sel) return
    const age = b.HG_HITBOX_TYPE === 2 ? clamp(S.frame - s, 0, b.HG_LIFETIME) : 0, cx = VIEW.ox + b.HG_HITBOX_X + (b.HG_PROJECTILE_HSPEED || 0) * age, cy = VIEW.oy + b.HG_HITBOX_Y + (b.HG_PROJECTILE_VSPEED || 0) * age
    boxShape(x, b, cx, cy, on ? 'rgba(255,95,86,.38)' : 'rgba(255,95,86,.08)', sel ? '#ffca74' : '#ff8d84', scale)
    if (sel) {
      x.fillStyle = '#ffca74'; x.fillRect(cx + b.HG_WIDTH / 2 - 3, cy + b.HG_HEIGHT / 2 - 3, 6, 6)
      const a = launchAngle(b, true) * Math.PI / 180, n = 22; x.strokeStyle = '#ffca74'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, cy); const ex = cx + Math.cos(a) * n, ey = cy - Math.sin(a) * n; x.lineTo(ex, ey); x.stroke(); x.beginPath(); x.arc(ex, ey, 2.4, 0, TAU); x.fill()
    }
  })
  x.fillStyle = '#a5b9c7'; x.font = `${13 / scale}px system-ui`; x.fillText(`Frame ${S.frame + 1} of ${totalFrames(g)}, window ${w + 1}`, 12 / scale, 22 / scale)
}
let stopPlay = () => {}
function editor(g) {
  const cv = h('canvas', { class: 'stage', style: `aspect-ratio:${VIEW.w}/${VIEW.h}`, 'aria-label': 'Move preview' }), total = totalFrames(g), head = h('div', { class: 'head' }), sum = moveSummary(S.slot, now())
  let draft = g
  const paint = () => { if (!cv.isConnected) return; paintMove(cv, draft); head.style.left = (S.frame + .5) / total * 100 + '%' }
  const spot = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * VIEW.w - VIEW.ox, (e.clientY - r.top) / r.height * VIEW.h - VIEW.oy] }
  cv.onpointerdown = e => {
    const [px, py] = spot(e), inside = b => Math.abs(px - b.HG_HITBOX_X) <= b.HG_WIDTH / 2 + 4 && Math.abs(py - b.HG_HITBOX_Y) <= b.HG_HEIGHT / 2 + 4
    const live_ = (b, i) => (S.sel.kind === 'box' && S.sel.i === i) || (S.frame >= boxStart(g, b) - 1 && S.frame < boxStart(g, b) - 1 + b.HG_LIFETIME)
    const order_ = g.boxes.map((b, i) => [b, i]).filter(([b, i]) => live_(b, i) && inside(b)).sort((a, b) => (b[1] === S.sel.i && S.sel.kind === 'box') - (a[1] === S.sel.i && S.sel.kind === 'box'))
    if (!order_.length) return
    const [b, i] = order_[0], size = Math.hypot(px - b.HG_HITBOX_X - b.HG_WIDTH / 2, py - b.HG_HITBOX_Y - b.HG_HEIGHT / 2) < 10
    S.sel = { kind: 'box', i }; stopPlay(); cv.setPointerCapture(e.pointerId); let moved = false
    cv.onpointermove = e => { const [qx, qy] = spot(e), dx = Math.round(qx - px), dy = Math.round(qy - py); if (!dx && !dy && !moved) return; moved = true; draft = clone(g); const t = draft.boxes[i]
      if (size) { t.HG_WIDTH = Math.max(4, b.HG_WIDTH + dx * 2); t.HG_HEIGHT = Math.max(4, b.HG_HEIGHT + dy * 2) } else { t.HG_HITBOX_X = b.HG_HITBOX_X + dx; t.HG_HITBOX_Y = b.HG_HITBOX_Y + dy } paint() }
    cv.onpointerup = cv.onpointercancel = () => { cv.onpointermove = cv.onpointerup = null; if (moved) { const t = draft.boxes[i]; editGrid(n => { n.boxes[i] = t }) } else render() }
  }
  const pct = (a, n) => `left:${a / total * 100}%;width:${Math.min(n, total - a) / total * 100}%`
  const lanes = h('div', { class: 'time' }, h('div', { class: 'lane' }, g.windows.map((w, i) => h('button', { class: 'win', style: pct(windowStart(g, i), w.AG_WINDOW_LENGTH), 'aria-pressed': S.sel.kind === 'win' && S.sel.i === i ? 'true' : 'false', title: `Window ${i + 1}, ${w.AG_WINDOW_LENGTH} frames`, onclick: () => { S.sel = { kind: 'win', i }; render() } }, w.AG_WINDOW_LENGTH))),
    g.boxes.map((b, i) => h('div', { class: 'lane' }, h('button', { class: b.HG_HITBOX_TYPE === 2 ? 'shot' : 'hit', style: pct(boxStart(g, b) - 1, b.HG_LIFETIME), 'aria-pressed': S.sel.kind === 'box' && S.sel.i === i ? 'true' : 'false', title: `Hitbox ${i + 1}, frames ${boxStart(g, b)} to ${boxStart(g, b) + b.HG_LIFETIME - 1}`, onclick: () => { S.sel = { kind: 'box', i }; S.frame = boxStart(g, b) - 1; render() } }, `${b.HG_DAMAGE}%`))), head)
  lanes.onpointerdown = lanes.onpointermove = e => { if (!e.buttons && e.type === 'pointermove') return; const r = lanes.getBoundingClientRect(); S.frame = clamp(Math.floor((e.clientX - r.left) / r.width * total), 0, total - 1); stopPlay(); paint() }
  S.frame = clamp(S.frame, 0, total - 1)
  const speed = h('select', { 'aria-label': 'Playback speed', style: 'width:auto', onchange: e => { S.rate = Number(e.target.value) } }, [[1, 'Full speed'], [.25, 'Quarter speed'], [.1, 'Tenth speed']].map(([v, t]) => h('option', { value: v, selected: v === (S.rate || 1) }, t)))
  const play = h('button', { onclick: () => S.playing ? stopPlay() : run() }, S.playing ? 'Pause' : 'Play')
  function run() { S.playing = true; play.textContent = 'Pause'; let last = performance.now(), acc = 0; const loop = t => { if (!S.playing || !cv.isConnected) return; acc += Math.min(100, t - last) * (S.rate || 1) * .06; last = t; while (acc >= 1) { acc--; S.frame = (S.frame + 1) % total } paint(); requestAnimationFrame(loop) }; requestAnimationFrame(loop) }
  stopPlay = () => { S.playing = false; play.textContent = 'Play' }
  const nudge = n => { stopPlay(); S.frame = (S.frame + n + total) % total; paint() }
  requestAnimationFrame(() => { paint(); if (S.playing) run() }); new ResizeObserver(paint).observe(cv)
  const rows = CAST.moves[S.slot].startup, fast = Object.values(rows).filter(v => v < sum.startup).length, warn = Object.entries(CAST.notes).filter(([k]) => k.endsWith('/' + S.slot)).map(([, t]) => t)
  return h('div', {}, cv, h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { 'aria-label': 'Previous frame', onclick: () => nudge(-1) }, '←'), play, h('button', { 'aria-label': 'Next frame', onclick: () => nudge(1) }, '→'), h('div', {}, speed), h('span', { class: 'note' }, 'Drag a hitbox to move it, or its corner to resize it.')), lanes,
    h('div', { class: 'facts' }, h('span', {}, 'First hit ', h('b', {}, sum.firstActive ?? 'none')), h('span', {}, 'Recovery ', h('b', {}, sum.endlag ?? '–'), sum.whiffEndlag !== sum.endlag ? [' (', h('b', {}, sum.whiffEndlag), ' on a miss)'] : ''), h('span', {}, 'Total ', h('b', {}, sum.total)), h('span', {}, 'Damage ', h('b', {}, round(sum.damage))), AIR.has(S.slot) ? h('span', {}, 'Landing lag ', h('b', {}, sum.landing)) : null,
      sum.strongest ? h('span', {}, 'KOs from center near ', h('b', {}, sum.ko.center === null ? 'over 300%' : sum.ko.center + '%'), ', from the edge near ', h('b', {}, sum.ko.edge === null ? 'over 300%' : sum.ko.edge + '%')) : null, g.boxes.some(b => b.HG_HITBOX_TYPE === 1) && !g.chain?.length ? h('span', {}, 'If it lands at 0, 50 and 100%, you act ', h('b', {}, [0, 50, 100].map(p => { const a = advantage(S.slot, now(), p); return (a > 0 ? '+' : '') + a }).join(', ')), ' frames sooner') : null),
    sum.startup !== null && Object.keys(rows).length ? [h('h3', {}, `Startup against the cast. ${fast ? `${fast} of ${Object.keys(rows).length} are faster` : 'None are faster'}`), dots(rows, sum.startup)] : null, h('p', { class: 'note' }, 'KO values assume a flat Merchant Port and no steering. Use them to compare moves.'), warn.length ? h('details', { class: 'note' }, h('summary', {}, 'Patch notes that affect this comparison'), h('ul', {}, warn.map(t => h('li', {}, t)))) : null)
}

const WIN = { AG_WINDOW_LENGTH: ['Frames'], AG_WINDOW_ANIM_FRAME_START: ['First drawing'], AG_WINDOW_ANIM_FRAMES: ['Drawings'], AG_WINDOW_HSPEED: ['Forward speed', .5], AG_WINDOW_VSPEED: ['Vertical speed', .5] }
const SPEED = [[0, 'Add to current speed'], [1, 'Hold all window'], [2, 'Set once at the start']]
const BOX = { HG_DAMAGE: ['Damage'], HG_ANGLE: ['Angle', 5], HG_BASE_KNOCKBACK: ['Base knockback', .5], HG_KNOCKBACK_SCALING: ['Knockback growth', .05], HG_BASE_HITPAUSE: ['Hitpause'], HG_HITPAUSE_SCALING: ['Hitpause growth', .05], HG_HITBOX_X: ['Forward'], HG_HITBOX_Y: ['Height (up is negative)'], HG_WIDTH: ['Width'], HG_HEIGHT: ['Tall'], HG_WINDOW_CREATION_FRAME: ['Starts after'], HG_LIFETIME: ['Lasts'], HG_PRIORITY: ['Priority (1 to 10)'], HG_HITBOX_GROUP: ['Hit group'] }
const PICKS = { HG_SHAPE: ['Shape', [[0, 'Oval'], [1, 'Rectangle'], [2, 'Rounded rectangle']]], HG_ANGLE_FLIPPER: ['Sends them', [[0, 'At the exact angle'], [6, 'Away from you'], [3, 'Away from the hitbox'], [5, 'Backwards'], [7, 'Toward you'], [4, 'Toward the hitbox'], [1, 'Straight away from your center'], [2, 'Straight toward your center'], [8, 'Straight away from the hitbox'], [9, 'Straight toward the hitbox']]], HG_EFFECT: ['Effect', [[0, 'None'], [1, 'Burn'], [2, 'Burn consume'], [3, 'Burn stun'], [4, 'Wrap'], [5, 'Freeze'], [6, 'Mark'], [8, 'Auto wrap'], [9, 'Polite'], [10, 'Poison'], [11, 'Plasma stun'], [12, 'Crouch armor beats it']]], HG_GROUNDEDNESS: ['Can hit', [[0, 'Everyone'], [1, 'Grounded only'], [2, 'Airborne only']]] }
const SHOT = { HG_PROJECTILE_HSPEED: ['Forward speed', .5], HG_PROJECTILE_VSPEED: ['Vertical speed', .5], HG_PROJECTILE_GRAVITY: ['Gravity', .05] }
function extras(table, row, shown, put, drop) {
  const open = Object.keys(row).filter(k => !shown.includes(k) && typeof row[k] === 'number'), free = FIELDS[table].filter(k => !(k in row) && !shown.includes(k) && !/SPRITE|SFX|MASK|NUM_WINDOWS|CATEGORY/.test(k))
  return h('details', { open: open.length > 0 }, h('summary', {}, 'More game settings'), h('div', { class: 'fields', style: 'margin-top:10px' }, open.map(k => number('x' + k, nice(k), row[k], v => v === null ? drop(k) : put(k, v), { blank: true, step: .5 }))),
    h('label', { style: 'margin-top:10px' }, 'Add a setting', h('select', { onchange: e => e.target.value && put(e.target.value, 0) }, h('option', { value: '' }, 'Choose…'), free.map(k => h('option', { value: k }, nice(k))))))
}
function inspector(g) {
  const out = [], i = S.sel.i, w = g.windows, edit = editGrid
  const addBox = () => { const k = S.sel.kind === 'win' ? i : g.boxes[i]?.HG_WINDOW - 1 || 0, n = w[k].AG_WINDOW_LENGTH; edit(t => t.boxes.push(newBox(k + 1, { HG_LIFETIME: Math.min(3, n), HG_HITBOX_GROUP: 1 }))); S.sel = { kind: 'box', i: g.boxes.length }; S.frame = windowStart(g, k) }
  out.push(h('div', { class: 'row' }, h('button', { onclick: () => { const last = S.sel.kind === 'win' ? i : w.length - 1; edit(t => { const from = t.windows[last]; t.windows.splice(last + 1, 0, { AG_WINDOW_TYPE: 0, AG_WINDOW_LENGTH: 6, AG_WINDOW_ANIM_FRAME_START: from.AG_WINDOW_ANIM_FRAME_START + from.AG_WINDOW_ANIM_FRAMES - 1, AG_WINDOW_ANIM_FRAMES: 1 }); for (const b of t.boxes) if (b.HG_WINDOW > last + 1) b.HG_WINDOW++; if (t.chain) t.chain = t.chain.map(n => n > last + 1 ? n + 1 : n) }); S.sel = { kind: 'win', i: last + 1 } } }, 'Add window'), h('button', { class: S.slot !== 'taunt' && !g.boxes.length ? 'go' : '', onclick: addBox }, 'Add hitbox')))
  if (S.sel.kind === 'box' && g.boxes[i]) {
    const b = g.boxes[i], put = (k, v) => edit(t => { if (v === undefined) delete t.boxes[i][k]; else t.boxes[i][k] = v }), f = (k, src = BOX) => number('b' + k, src[k][0], b[k] ?? 0, v => put(k, v), { step: src[k][1] || 1 }), p = k => choose('b' + k, PICKS[k][0], b[k] ?? 0, PICKS[k][1], v => put(k, Number(v)))
    out.push(h('section', { class: 'panel stack' }, h('h2', {}, `Hitbox ${i + 1}`), h('div', { class: 'fields' }, ['HG_DAMAGE', 'HG_ANGLE', 'HG_BASE_KNOCKBACK', 'HG_KNOCKBACK_SCALING', 'HG_BASE_HITPAUSE', 'HG_HITPAUSE_SCALING'].map(k => f(k))), h('p', { class: 'note' }, b.HG_ANGLE === 361 ? '361 sends at 40° from the ground and 45° from the air.' : '0 is forward, 90 is up and 270 is down. 361 is the standard launch.'),
      h('div', { class: 'fields' }, choose('bw', 'In window', b.HG_WINDOW, w.map((_, n) => [n + 1, n + 1]), v => edit(t => { const q = t.boxes[i], n = t.windows[v - 1].AG_WINDOW_LENGTH; q.HG_WINDOW = Number(v); q.HG_WINDOW_CREATION_FRAME = Math.min(q.HG_WINDOW_CREATION_FRAME, n - 1); if (q.HG_HITBOX_TYPE === 1) q.HG_LIFETIME = Math.min(q.HG_LIFETIME, n - q.HG_WINDOW_CREATION_FRAME) })), ['HG_WINDOW_CREATION_FRAME', 'HG_LIFETIME', 'HG_HITBOX_X', 'HG_HITBOX_Y', 'HG_WIDTH', 'HG_HEIGHT'].map(k => f(k))),
      h('div', { class: 'fields' }, p('HG_SHAPE'), p('HG_ANGLE_FLIPPER'), p('HG_GROUNDEDNESS'), p('HG_EFFECT'), choose('bsfx', 'Hit sound', b.HG_HIT_SFX?.asset || b.HG_HIT_SFX?.sound || '', [['', 'Game default'], ...HITS.map(s => [s, s.slice(4).replace('_', ' ')]), ...(b.HG_HIT_SFX?.sound ? [[b.HG_HIT_SFX.sound, b.HG_HIT_SFX.sound]] : [])], v => put('HG_HIT_SFX', v ? { asset: v } : undefined)), choose('bvfx', 'Hit effect', b.HG_VISUAL_EFFECT?.effect || (b.HG_VISUAL_EFFECT ? '#' : ''), [['', 'Game default'], ...(typeof b.HG_VISUAL_EFFECT === 'number' && b.HG_VISUAL_EFFECT ? [['#', 'Built-in ' + b.HG_VISUAL_EFFECT]] : []), ...new Set([...Object.keys(project.effects || {}).filter(n => images.has(n)), ...(b.HG_VISUAL_EFFECT?.effect ? [b.HG_VISUAL_EFFECT.effect] : [])])].map(v => Array.isArray(v) ? v : [v, v]), v => v !== '#' && put('HG_VISUAL_EFFECT', v ? { effect: v } : undefined)), f('HG_PRIORITY'), b.HG_HITBOX_TYPE === 1 ? f('HG_HITBOX_GROUP') : null), h('p', { class: 'note' }, 'Hitboxes in the same group hit a target once between them. Give each strike of a multi-hit its own group.'),
      tick('bshot', 'This is a projectile', b.HG_HITBOX_TYPE === 2, on => edit(t => { const q = t.boxes[i]; if (on) Object.assign(q, { HG_HITBOX_TYPE: 2, HG_HITBOX_GROUP: -1, HG_LIFETIME: 60, HG_PROJECTILE_SPRITE: { sprite: S.slot + '_proj' }, HG_PROJECTILE_HSPEED: 6 }); else { for (const k of Object.keys(q)) if (k.startsWith('HG_PROJECTILE')) delete q[k]; q.HG_HITBOX_TYPE = 1; q.HG_HITBOX_GROUP = 1; q.HG_LIFETIME = Math.min(q.HG_LIFETIME, t.windows[q.HG_WINDOW - 1].AG_WINDOW_LENGTH - q.HG_WINDOW_CREATION_FRAME) } })),
      b.HG_HITBOX_TYPE === 2 ? h('div', { class: 'fields' }, Object.keys(SHOT).map(k => f(k, SHOT)), choose('bart', 'Picture', b.HG_PROJECTILE_SPRITE?.sprite, [...new Set([b.HG_PROJECTILE_SPRITE?.sprite, S.slot + '_proj', ...strips()])].map(n => [n, n + (images.has(n) ? '' : ' (stand-in)')]), v => edit(t => { const q = t.boxes[i], e = project.effects?.[v]; q.HG_PROJECTILE_SPRITE = { sprite: v }; if (e) q.HG_PROJECTILE_ANIM_SPEED = round(images.get(v).n / e.length, 3) }))) : null,
      extras('hitbox', b, ['HG_HITBOX_TYPE', 'HG_WINDOW', ...Object.keys(BOX), ...Object.keys(PICKS), ...Object.keys(SHOT)], put, k => put(k, undefined)),
      h('div', { class: 'row' }, h('button', { onclick: () => { edit(t => t.boxes.splice(i + 1, 0, { ...clone(t.boxes[i]), HG_HITBOX_X: t.boxes[i].HG_HITBOX_X + 10 })); S.sel = { kind: 'box', i: i + 1 } } }, 'Duplicate'), h('button', { class: 'danger', onclick: () => { edit(t => { t.boxes.splice(i, 1); for (const q of t.boxes) if (q.HG_PARENT_HITBOX) delete q.HG_PARENT_HITBOX }); S.sel = { kind: 'win', i: 0 } } }, 'Remove hitbox'))))
  } else {
    const n = Math.min(i, w.length - 1), q = w[n], put = (k, v) => edit(t => { if (v === undefined) delete t.windows[n][k]; else t.windows[n][k] = v })
    const len = v => edit(t => { v = Math.max(1, Math.round(v)); const r = t.windows[n]; r.AG_WINDOW_LENGTH = v; r.AG_WINDOW_ANIM_FRAMES = Math.min(r.AG_WINDOW_ANIM_FRAMES, v); for (const b of t.boxes) if (b.HG_WINDOW === n + 1) { b.HG_WINDOW_CREATION_FRAME = Math.min(b.HG_WINDOW_CREATION_FRAME, v - 1); if (b.HG_HITBOX_TYPE === 1) b.HG_LIFETIME = Math.min(b.HG_LIFETIME, v - b.HG_WINDOW_CREATION_FRAME) } })
    const speed = axis => q[`AG_WINDOW_${axis}SPEED`] !== undefined ? choose('wt' + axis, axis === 'H' ? 'Forward speed is' : 'Vertical speed is', q[`AG_WINDOW_${axis}SPEED_TYPE`] || 0, SPEED, v => put(`AG_WINDOW_${axis}SPEED_TYPE`, Number(v))) : null
    const velocity = (axis, v) => edit(t => { const r = t.windows[n]; r[`AG_WINDOW_${axis}SPEED`] = v; if (r[`AG_WINDOW_${axis}SPEED_TYPE`] === undefined) r[`AG_WINDOW_${axis}SPEED_TYPE`] = 2 })
    out.push(h('section', { class: 'panel stack' }, h('h2', {}, `Window ${n + 1}`), h('div', { class: 'fields' }, number('wl', 'Frames', q.AG_WINDOW_LENGTH, len, { min: 1 }), number('ws', 'First drawing', q.AG_WINDOW_ANIM_FRAME_START, v => put('AG_WINDOW_ANIM_FRAME_START', Math.max(0, Math.round(v))), { hint: 'The first drawing is 0' }), number('wn', 'Drawings', q.AG_WINDOW_ANIM_FRAMES, v => put('AG_WINDOW_ANIM_FRAMES', clamp(Math.round(v), 1, q.AG_WINDOW_LENGTH)))),
      h('div', { class: 'fields' }, number('wh', 'Forward speed', q.AG_WINDOW_HSPEED ?? 0, v => velocity('H', v), { step: .5 }), speed('H'), number('wv', 'Vertical speed', q.AG_WINDOW_VSPEED ?? 0, v => velocity('V', v), { step: .5, hint: 'Negative is up' }), speed('V')),
      choose('wty', 'When it ends', q.AG_WINDOW_TYPE || 0, [[0, 'Go to the next window'], [7, 'Fall helpless (pratfall)'], [8, 'Next window, sooner if you land'], [9, 'Repeat this window'], [10, 'Repeat until you land']], v => put('AG_WINDOW_TYPE', Number(v))),
      choose('wsfx', 'Sound', q.AG_WINDOW_SFX?.asset || q.AG_WINDOW_SFX?.sound || '', [['', 'None'], ...SFX.map(s => [s, s.slice(4).replace('_', ' ')]), ...(q.AG_WINDOW_SFX?.sound ? [[q.AG_WINDOW_SFX.sound, q.AG_WINDOW_SFX.sound]] : [])], v => edit(t => { const r = t.windows[n]; if (v) Object.assign(r, { AG_WINDOW_HAS_SFX: 1, AG_WINDOW_SFX: { asset: v }, AG_WINDOW_SFX_FRAME: r.AG_WINDOW_LENGTH - 1 }); else { delete r.AG_WINDOW_HAS_SFX; delete r.AG_WINDOW_SFX; delete r.AG_WINDOW_SFX_FRAME } })),
      tick('wwh', 'Takes 1.5 times as long on a miss', q.AG_WINDOW_HAS_WHIFFLAG, v => put('AG_WINDOW_HAS_WHIFFLAG', v ? 1 : undefined)),
      n < w.length - 1 && ['jab', 'ftilt', 'utilt', 'dtilt'].includes(S.slot) ? tick('wch', 'Stop here unless attack is pressed again', g.chain?.includes(n + 1), v => edit(t => { const c = new Set(t.chain || []); v ? c.add(n + 1) : c.delete(n + 1); t.chain = [...c].sort((a, b) => a - b); if (!t.chain.length) delete t.chain })) : null,
      extras('window', q, ['AG_WINDOW_TYPE', 'AG_WINDOW_HSPEED_TYPE', 'AG_WINDOW_VSPEED_TYPE', 'AG_WINDOW_HAS_WHIFFLAG', 'AG_WINDOW_HAS_SFX', 'AG_WINDOW_SFX_FRAME', ...Object.keys(WIN)], put, k => put(k, undefined)),
      w.length > 1 ? h('button', { class: 'danger', onclick: () => { edit(t => { t.windows.splice(n, 1); t.boxes = t.boxes.filter(b => b.HG_WINDOW !== n + 1); for (const b of t.boxes) { delete b.HG_PARENT_HITBOX; if (b.HG_WINDOW > n + 1) b.HG_WINDOW-- } if (t.chain) { t.chain = t.chain.filter(c => c !== n + 1).map(c => c > n + 1 ? c - 1 : c).filter(c => c < t.windows.length); if (!t.chain.length) delete t.chain } if (t.attack.AG_STRONG_CHARGE_WINDOW) t.attack.AG_STRONG_CHARGE_WINDOW = Math.min(t.attack.AG_STRONG_CHARGE_WINDOW, t.windows.length) }); S.sel = { kind: 'win', i: Math.max(0, n - 1) } } }, 'Remove window and its hitboxes') : null))
  }
  const a = g.attack, set = (k, v) => edit(t => { t.attack[k] = v })
  out.push(h('section', { class: 'panel stack' }, h('h2', {}, 'Whole move'), AIR.has(S.slot) ? number('al', 'Landing lag (1.5 times on a miss)', a.AG_LANDING_LAG || 0, v => edit(t => { t.attack.AG_LANDING_LAG = Math.max(0, Math.round(v)); t.attack.AG_HAS_LANDING_LAG = v > 0 ? 1 : 0 })) : tick('ao', 'Can slide off a ledge', a.AG_OFF_LEDGE, v => set('AG_OFF_LEDGE', v ? 1 : 0)),
    S.slot.endsWith('strong') ? choose('ac', 'Charges in window', a.AG_STRONG_CHARGE_WINDOW || 1, w.map((_, n) => [n + 1, n + 1]), v => set('AG_STRONG_CHARGE_WINDOW', Number(v))) : null, h('div', { class: 'row' }, h('button', { onclick: () => { S.tab = 'play'; S.focus = S.slot; render() } }, 'Try it in Play'), h('button', { class: 'danger', onclick: () => { change(d => { const m = d.moves[S.slot]; m.mode = 'undecided'; delete m.grid }); S.sel = { kind: 'win', i: 0 } } }, 'Clear this move'))))
  return out
}

/* ---------- play ---------- */
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyI: 'jump', KeyJ: 'attack', KeyK: 'special', KeyL: 'strong', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyO: 'dodge', KeyQ: 'walk', KeyT: 'taunt' }
const held = {}
let playing = null
const inField = e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !inField(e)) { e.preventDefault(); e.shiftKey ? travelHistory(S.redo, S.undo) : travelHistory(S.undo, S.redo); return }
  if (S.tab === 'play' && !inField(e) && KEYS[e.code] && !e.ctrlKey && !e.metaKey) { held[KEYS[e.code]] = 1; e.preventDefault() }
})
addEventListener('keyup', e => { if (KEYS[e.code]) held[KEYS[e.code]] = 0 })
addEventListener('blur', () => { for (const k in held) held[k] = 0 })
const stateArt = p => ({ idle: 'idle', walk: 'walk', dash: p.t < 6 ? 'dashstart' : 'dash', run: 'dash', crouch: 'crouch', squat: 'jumpstart', land: 'land', lag: 'landinglag', prat_land: 'land', waveland: 'waveland', airdodge: 'airdodge', pratfall: 'pratfall', air: p.jumps ? 'doublejump' : 'jump' })[p.state] || 'idle'
function playTab() {
  const o = S.play ||= { stage: 'Merchant Port', hold: null, adj: 1, speed: 1, boxes: true }
  const ready = SLOTS.filter(s => moveGrid(s, project.moves[s]) && !moveProblems(s, project.moves[s], FIELDS).length), blank = resolveStats(project, CAST).standIns.length
  const cv = h('canvas', { class: 'stage', width: 960, height: 540, tabIndex: 0, 'aria-label': 'Play area', style: 'aspect-ratio:16/9' }), log = h('table', { class: 'log' }), info = h('div', { class: 'facts' })
  const sim = new Sim(project, CAST, o); playing = sim
  const cam = { x: 0, y: -110, z: 1.35 }; let last = performance.now(), acc = 0, once = false, seen = -1
  const frame = t => {
    if (playing !== sim || !cv.isConnected) return
    acc += Math.min(100, t - last) * .06 * o.speed; last = t
    if (once) { acc = 1; once = false }
    while (acc >= 1) { acc--; sim.step(held) }
    draw(); requestAnimationFrame(frame)
  }
  function draw() {
    const x = cv.getContext('2d'), { p, d, stage } = sim, span = Math.abs(p.x - d.x) + 360, z = clamp(Math.min(960 / span, 540 / (Math.abs(p.y - d.y) + 250)), .45, 1.9)
    cam.z += (z - cam.z) * .08; cam.x += ((p.x + d.x) / 2 - cam.x) * .1; cam.y += ((p.y + d.y) / 2 - 60 - cam.y) * .1
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#0a1219'; x.fillRect(0, 0, 960, 540); x.translate(480, 290); x.scale(cam.z, cam.z); x.translate(-cam.x, -cam.y); x.imageSmoothingEnabled = false
    x.strokeStyle = '#442b30'; x.setLineDash([8, 8]); x.strokeRect(-stage.half - stage.side, -stage.top, (stage.half + stage.side) * 2, stage.top + stage.bottom); x.setLineDash([])
    x.fillStyle = '#1e3442'; x.fillRect(-stage.half, 0, stage.half * 2, stage.bottom); x.fillStyle = '#5c8091'; x.fillRect(-stage.half, 0, stage.half * 2, 3)
    const hurt = strip('hurt'), calm = strip('idle'), shake = d.stop ? (sim.frame % 2 ? 2 : -2) : 0
    x.globalAlpha = .9; blit(x, d.stun || !d.ground ? hurt : calm, 0, d.x + shake, d.y, p.x < d.x ? -1 : 1); x.globalAlpha = 1
    if (p.state === 'attack') { const w = p.g.windows[p.win]; blit(x, strip(p.slot, p.g), w.AG_WINDOW_ANIM_FRAME_START + Math.min(.999, p.wt / w.AG_WINDOW_LENGTH) * w.AG_WINDOW_ANIM_FRAMES, p.x, p.y, p.dir) }
    else { const n = stateArt(p), s = strip(n); blit(x, s, ['air', 'squat', 'land', 'lag'].includes(p.state) ? Math.min(s.n - 1, p.t / 8) : (p.t * (n === 'idle' ? .1 : .2)) % s.n, p.x, p.y, p.dir) }
    if (o.boxes) { const { w, h: t } = sim.size; x.lineWidth = 1; for (const q of [p, d]) { x.strokeStyle = '#7aebc9'; x.fillStyle = 'rgba(122,235,201,.13)'; x.fillRect(q.x - w / 2, q.y - t, w, t); x.strokeRect(q.x - w / 2, q.y - t, w, t) } for (const a of sim.active()) boxShape(x, a.b, a.x, a.y, 'rgba(255,95,86,.42)', '#ff8d84', cam.z) }
    for (const s of sim.shots) { const name = s.b.HG_PROJECTILE_SPRITE?.sprite; if (images.has(name)) { const a = strip(name); blit(x, a, s.t * (s.b.HG_PROJECTILE_ANIM_SPEED || .2) % a.n, s.x, s.y, s.dir) } if (o.boxes || !images.has(name)) boxShape(x, s.b, s.x, s.y, 'rgba(255,202,116,.4)', '#ffca74', cam.z) }
    for (const e of sim.sparks) { const a = images.has(e.name) && strip(e.name), n = project.effects?.[e.name]?.length || (a ? a.n * 3 : 0), at = sim.frame - e.at; if (a && at < n) blit(x, a, at / n * a.n, e.x, e.y, e.dir) }
    x.setTransform(1, 0, 0, 1, 0, 0); x.font = '700 30px system-ui'; x.fillStyle = d.pct > 100 ? '#ff8d84' : '#e6eef3'; x.textAlign = 'center'; x.fillText(Math.round(d.pct) + '%', 480, 514); x.textAlign = 'left'
    if (d.combo > 1 && d.stun) { x.font = '600 18px system-ui'; x.fillStyle = '#ffca74'; x.fillText(`${d.combo} hits, ${round(d.comboDamage, 1)}%`, 20, 34) }
    if (sim.frame !== seen) { seen = sim.frame; if (sim.log !== sim.shown || sim.log[0]?.frame !== sim.top) { sim.shown = sim.log; sim.top = sim.log[0]?.frame; log.replaceChildren(h('tr', {}, ['Move', 'Hit', 'Launch', 'Hitstun'].map(t => h('th', {}, t))), ...sim.log.map(l => h('tr', {}, [LABEL[l.slot] || 'Projectile', `${round(l.damage, 1)}% to ${Math.round(l.pct)}%`, l.kb, l.stun].map(t => h('td', {}, t))))) }
      info.replaceChildren(h('span', {}, 'State ', h('b', {}, p.state === 'attack' ? LABEL[p.slot] : ({ squat: 'jump start', prat_land: 'landing', lag: 'landing lag', airdodge: 'air dodge' })[p.state] || p.state)), h('span', {}, 'Speed ', h('b', {}, `${round(Math.abs(p.h), 1)} across, ${round(-p.v, 1)} up`)), h('span', {}, 'KOs ', h('b', {}, sim.kos), sim.lastKo ? ` (last: ${LABEL[sim.lastKo.slot] || 'Projectile'} at ${Math.round(sim.lastKo.pct)}%)` : '')) }
  }
  requestAnimationFrame(t => { last = t; cv.focus({ preventScroll: true }); requestAnimationFrame(frame) })
  const next = h('button', { hidden: o.speed > 0, onclick: () => { once = true } }, 'Next frame'), restart = later, btn = (k, t) => { const b = h('button', { 'aria-label': k }, t), on = v => e => { e.preventDefault(); held[k] = v; b.classList.toggle('on', !!v) }; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); on(1)(e) }; b.onpointerup = b.onpointercancel = on(0); return b }
  return h('div', { class: 'play' }, h('div', {}, cv, h('div', { class: 'pad' }, h('span'), btn('up', '↑'), h('span'), h('span'), btn('dodge', 'Dodge'), btn('strong', 'Strong'), btn('jump', 'Jump'), btn('left', '←'), btn('down', '↓'), btn('right', '→'), h('span'), h('span'), btn('special', 'Special'), btn('attack', 'Attack')), info),
    h('aside', { class: 'stack' }, h('section', { class: 'panel stack' }, h('h2', {}, ready.length ? `${ready.length} of 18 moves ready to try` : 'No moves to try yet'), ready.length < 18 ? h('p', { class: 'note' }, 'Open moves do nothing when pressed.' + (blank ? ` ${blank} movement values are stand-ins from the middle of the cast.` : '')) : null,
      h('div', { class: 'fields' }, choose('ps', 'Speed', o.speed, [[1, 'Full'], [.5, 'Half'], [.2, 'One fifth'], [0, 'Frame by frame']], v => { o.speed = Number(v); next.hidden = o.speed > 0 }), choose('pg', 'Stage size', o.stage, Object.keys(STAGES).map(n => [n, n]), v => { o.stage = v; restart() }), number('pp', 'Target percent', o.hold, v => { o.hold = v; restart() }, { blank: 'Adds up', step: 10, hint: 'Empty lets damage add up. A number puts the target back to it after each combo' }), choose('pw', 'Target weight', o.adj, [[.9, 'Heavy (Kragg)'], [1, 'Middle (Zetterburn)'], [1.2, 'Light (Wrastor)']], v => { o.adj = Number(v); restart() })),
      tick('pb', 'Show hitboxes', o.boxes, v => { o.boxes = v }), h('div', { class: 'row' }, h('button', { onclick: () => { sim.reset(); cv.focus() } }, 'Reset'), next)), h('section', { class: 'panel' }, h('h2', {}, 'Recent hits'), log),
      h('section', { class: 'panel' }, h('h2', {}, 'Keys'), h('dl', { class: 'keys' }, [['Arrows or WASD', 'Move and aim'], ['Space', 'Jump, hold for a full hop'], ['J', 'Attack'], ['K', 'Special'], ['L', 'Strong, hold to charge'], ['Shift', 'Air dodge, or waveland near the floor'], ['Q', 'Hold to walk'], ['T', 'Taunt']].flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]))), h('p', { class: 'note' }, 'This is a sketch of the game for feel and comparison. It has no platforms, parry, charge damage, effects or custom scripts, and the target never steers. Confirm in the real game.')))
}

/* ---------- art ---------- */
async function addArt(list) {
  const bad = []
  for (const f of list) {
    if (!artName(f.name)) { bad.push(f.name); continue }
    const a = artName(f.name); for (const k of [...art.keys()]) { const b = artName(k); if (b && b.name === a.name && b.strip === a.strip && k !== f.name) dropArt(k) }
    art.set(f.name, new Uint8Array(await f.arrayBuffer())); live?.dirtyArt.add(f.name); live?.removed.delete(f.name); S.strip = a.name
  }
  await decode(); persist(); render(); if (bad.length) status(`Skipped ${bad.join(', ')}. Use names like idle_strip8.png, in lowercase`)
}
function dropArt(file) { art.delete(file); live?.dirtyArt.delete(file); live?.removed.add(file) }
function artTab() {
  const input = h('input', { type: 'file', accept: 'image/png', multiple: true, hidden: true, onchange: e => addArt(e.target.files) }), zone = h('div', { class: 'drop' }, h('p', { style: 'margin:0 auto 10px' }, 'Drop PNG strips here, named like ', h('b', {}, 'idle_strip8.png'), ', ', h('b', {}, 'jab_strip6.png'), ' and ', h('b', {}, 'jab_hurt_strip6.png'), '. Strip Studio joins separate drawings into a strip.'), h('button', { onclick: () => input.click() }, 'Choose PNG files'), input)
  zone.ondragover = e => { e.preventDefault(); zone.classList.add('over') }; zone.ondragleave = () => zone.classList.remove('over'); zone.ondrop = e => { e.preventDefault(); zone.classList.remove('over'); addArt(e.dataTransfer.files) }
  const names = [...new Set([...Object.keys(ANIMS), ...SLOTS, ...images.keys()])], g = SLOTS.includes(S.strip) ? moveGrid(S.strip, project.moves[S.strip]) || fromCounts(S.strip, [1, 1, 1], [1, 1, 1]) : null, s = strip(S.strip, g)
  const big = h('canvas', { class: 'stage', width: s.w, height: s.h, style: `aspect-ratio:${s.w}/${s.h};max-height:420px;object-fit:contain` }), shades = project.palette?.shades || []
  const paint = () => { const x = big.getContext('2d'); x.clearRect(0, 0, s.w, s.h); x.drawImage(s.c, (S.artFrame || 0) % s.n * s.w, 0, s.w, s.h, 0, 0, s.w, s.h); x.fillStyle = 'rgba(255,202,116,.8)'; x.fillRect(s.ox, 0, 1, s.h); x.fillRect(0, s.oy, s.w, 1) }
  paint()
  const origin = (x, y) => change(d => { d.art = { ...d.art, origins: { ...d.art?.origins, [S.strip]: [x, y] } } })
  big.onclick = e => {
    const r = big.getBoundingClientRect(), k = Math.min(r.width / s.w, r.height / s.h), x = clamp(Math.floor((e.clientX - r.left - (r.width - s.w * k) / 2) / k), 0, s.w - 1), y = clamp(Math.floor((e.clientY - r.top - (r.height - s.h * k) / 2) / k), 0, s.h - 1)
    if (S.picking) { const c = s.c.getContext('2d').getImageData((S.artFrame || 0) % s.n * s.w + x, y, 1, 1).data; if (!c[3]) return status('That spot is transparent'); change(d => { const q = d.palette.shades[S.shade]; q.colors[0] = [...c].slice(0, 3) }); S.picking = false } else if (s.own) origin(x, y)
  }
  const pal = fn => change(d => { d.palette ||= { shades: [] }; fn(d.palette.shades) }), toHex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''), from = v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16))
  const file = images.get(S.strip)?.file, count = Math.max(6, ...shades.map(q => q.colors.length))
  return h('div', { class: 'stack' }, h('h1', {}, 'Art and colors'), h('p', {}, 'The grey mannequin is a stand-in that shows timing and reach. Your strips replace it everywhere, one at a time.'), zone,
    h('div', { class: 'cols two' }, h('section', { class: 'panel stack' }, h('h2', {}, S.strip + (s.own ? '' : ' (stand-in)')), big, h('div', { class: 'row' }, h('button', { onclick: () => { S.artFrame = ((S.artFrame || 0) + s.n - 1) % s.n; paint() }, 'aria-label': 'Previous drawing' }, '←'), h('button', { onclick: () => { S.artFrame = ((S.artFrame || 0) + 1) % s.n; paint() }, 'aria-label': 'Next drawing' }, '→'), h('span', { class: 'note' }, `${s.n} drawings, ${s.w} × ${s.h} each`)),
      s.own ? [h('div', { class: 'fields' }, number('ox', 'Origin across', s.ox, v => origin(Math.round(v), s.oy)), number('oy', 'Origin down', s.oy, v => origin(s.ox, Math.round(v)))), h('p', { class: 'note' }, 'Click the picture where the feet meet the floor.'), h('div', { class: 'row' }, h('button', { onclick: () => change(d => { d.art = { ...d.art, origins: { ...d.art?.origins, default: [s.ox, s.oy] } } }) }, 'Use this origin for strips without one'), h('button', { class: 'danger', onclick: async () => { dropArt(file); await decode(); persist(); render() } }, 'Remove this strip'))] : null),
      h('section', { class: 'panel stack' }, h('h2', {}, 'Alternate colors'), h('p', { class: 'note' }, 'Group the art into up to 8 shades. Set each shade’s main color, then what it becomes in every alternate. The ranges decide which nearby colors follow it.'), shades.map((q, i) => h('div', { class: 'stack', style: 'border-top:1px solid var(--line);padding-top:12px' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, words('sn' + i, 'Shade name', q.name, v => pal(a => { a[i].name = v }))), h('button', { 'aria-pressed': S.picking && S.shade === i ? 'true' : 'false', onclick: () => { S.picking = true; S.shade = i; status('Click a color in the picture') } }, 'Pick from art'), h('button', { class: 'danger', onclick: () => pal(a => a.splice(i, 1)) }, 'Remove')),
        h('div', { class: 'swatch' }, Array.from({ length: count }, (_, n) => h('label', {}, n ? 'Alt ' + n : 'Main', h('input', { type: 'color', 'data-id': `sc${i}-${n}`, value: toHex(q.colors[n] || q.colors[0]), onchange: e => pal(a => { const t = a[i].colors; while (t.length < n) t.push([...t[0]]); t[n] = from(e.target.value) }) })))), h('div', { class: 'fields' }, ['Hue range', 'Saturation range', 'Brightness range'].map((t, n) => number(`sr${i}-${n}`, t, q.range[n], v => pal(a => { a[i].range[n] = clamp(Math.round(v), 0, n ? 100 : 180) })))))),
      shades.length < 8 ? h('button', { onclick: () => pal(a => a.push({ name: '', colors: [[128, 128, 128]], range: [20, 20, 20] })) }, 'Add a shade') : null, shades.length ? choose('pv', 'Preview', S.slotColor, Array.from({ length: count }, (_, n) => [n, n ? 'Alternate ' + n : 'Main colors']), v => { S.slotColor = Number(v); render() }) : null)),
    h('div', { class: 'strips' }, names.map(n => { const gg = SLOTS.includes(n) ? moveGrid(n, project.moves[n]) || fromCounts(n, [1, 1, 1], [1, 1, 1]) : null, t = strip(n, gg && !moveProblems(n, project.moves[n]).length ? gg : gg && fromCounts(n, [1, 1, 1], [1, 1, 1])), c = h('canvas', { width: t.w, height: t.h }); c.getContext('2d').drawImage(t.c, Math.floor(t.n / 2) * t.w, 0, t.w, t.h, 0, 0, t.w, t.h); return h('button', { class: t.own ? 'mine' : '', 'aria-current': n === S.strip ? 'true' : null, onclick: () => { S.strip = n; S.artFrame = 0; render(); scrollTo({ top: 0 }) } }, c, n + (t.own ? '' : ' · stand-in')) })))
}

/* ---------- effects ---------- */
let library
const openLibrary = async () => { library ||= effectLibrary(JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(EFFECTS), c => c.charCodeAt(0)), new DecompressionStream('deflate'))))); return library }
const strips = () => [...images.keys()].filter(n => !(n in ANIMS) && !SLOTS.includes(n) && !n.endsWith('_hurt')).sort()
function effectsTab() {
  if (!library) { openLibrary().then(() => S.tab === 'effects' && render()).catch(e => status('Could not open the effects: ' + e.message)); return h('p', {}, 'Opening the effects…') }
  const o = S.fx ||= { find: '', group: '', id: null }, groups = [...new Set(library.ids.map(i => i.split('/')[0]))]
  const list = h('div', { class: 'picks' }), count = h('span', { class: 'note' })
  const show = () => {
    const words = o.find.toLowerCase().split(/\s+/).filter(Boolean), hit = library.ids.filter(id => { if (o.group && !id.startsWith(o.group + '/')) return false; const m = library.meta(id), all = [id, m.name, m.desc, ...m.tags].join(' ').toLowerCase(); return words.every(w => all.includes(w)) })
    count.textContent = `${hit.length} of ${library.ids.length}`
    list.replaceChildren(...hit.map(id => h('button', { 'aria-current': id === o.id ? 'true' : null, onclick: e => { Object.assign(o, { id, name: 'fx_' + id.split('/')[1].replaceAll('-', '_'), drawings: null, length: null, scale: o.scale || 1, palette: null, set: {} }); list.querySelector('[aria-current]')?.removeAttribute('aria-current'); e.currentTarget.setAttribute('aria-current', 'true'); side.replaceChildren(detail()); if (matchMedia('(max-width:820px)').matches) side.scrollIntoView({ block: 'start' }) } }, library.meta(id).name)))
  }
  const side = h('div'); if (o.id) side.append(detail()); show()
  const mine = Object.entries(project.effects || {}).filter(([n]) => images.has(n))
  return h('div', { class: 'stack' }, h('h1', {}, 'Effects'), h('p', {}, 'Ready-made pixel effects from PixelFX. Pick one, recolor it and add it to your art. Then choose it in Moves as a hit effect or as a projectile’s picture.'),
    h('div', { class: 'cols two fx' }, h('section', { class: 'panel stack' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('input', { type: 'search', 'aria-label': 'Search effects', placeholder: 'Search, such as slash, ice or smoke', value: o.find, oninput: e => { o.find = e.target.value; show() } })), h('div', {}, h('select', { 'aria-label': 'Kind', onchange: e => { o.group = e.target.value; show() } }, ['', ...groups].map(g => h('option', { value: g, selected: g === o.group }, g || 'Every kind')))), count), list), side),
    mine.length ? h('section', { class: 'panel' }, h('h2', {}, 'In this fighter'), h('ul', {}, mine.map(([n, e]) => h('li', {}, h('b', {}, n), ` · ${library.ids.includes(e.id) ? library.meta(e.id).name : e.id} · ${e.length} frames`))), h('p', { class: 'note' }, 'Remove one in Art. PixelFX is free to use under the MIT license, Copyright (c) 2026 Patch and Hugo Duprez. Credit it on your Workshop page.')) : null)

  // The fighter's own first idle drawing, for effects that wrap a body.
  function idleBody() {
    const own = images.get('idle'); if (!own) return null
    const c = surface(own.w, own.h), x = c.getContext('2d'); x.drawImage(own.img, 0, 0, own.w, own.h, 0, 0, own.w, own.h)
    return bodyFrom(x.getImageData(0, 0, own.w, own.h), project.art?.origins?.idle || project.art?.origins?.default || [Math.floor(own.w / 2), own.h - 1], o.scale)
  }
  function detail() {
    const id = o.id, m = library.meta(id), base = m.options.palette, usual = usualDrawings(m), wraps = library.body(id), idle = wraps && images.has('idle')
    const controls = effectControls(m), pick = (c, v) => { if (v === c.value) delete o.set[c.key]; else o.set[c.key] = v; make() }
    const options = () => ({ drawings: o.drawings || usual, scale: o.scale, options: { ...o.set, ...(o.palette && { palette: o.palette }) }, body: idle && !o.plain ? idleBody() : null })
    const cv = h('canvas', { class: 'stage', style: 'height:300px;object-fit:contain' }), facts = h('p', { class: 'note' }), box = h('section', { class: 'panel stack' })
    let made, t0 = performance.now(), wait
    const make = () => { clearTimeout(wait); wait = setTimeout(() => {
      try { made = renderEffect(library, id, options()) } catch (e) { if (idle && !o.plain) { o.plain = true; side.replaceChildren(detail()); return status('This effect cannot wrap your idle drawing, so it uses a plain figure') } return status(e.message) }
      if (o.length) made.length = o.length
      const c = surface(made.w, made.h); c.getContext('2d').putImageData(new ImageData(made.data, made.w, made.h), 0, 0); made.c = c; cv.width = made.frame; cv.height = made.h; 
      facts.textContent = `${made.frame} × ${made.h} pixels, ${made.n} drawings, ${made.length} game frames${made.loop ? ', repeats' : ''}.`; facts.className = 'note' + (made.w > WIDE ? ' warn' : ''); if (made.w > WIDE) facts.textContent += ` The strip is ${made.w} pixels wide, which some computers cannot load. Use fewer drawings.`
    }, 60) }
    const loop = t => { if (!cv.isConnected && t - t0 > 1000) return; if (made) { const x = cv.getContext('2d'), f = Math.floor((t - t0) * .06 / made.length * made.n) % (made.n + (made.loop ? 0 : 3)); x.clearRect(0, 0, cv.width, cv.height); cv.style.background = o.bright ? '#b9c9d3' : ''; if (f < made.n) x.drawImage(made.c, f * made.frame, 0, made.frame, made.h, 0, 0, made.frame, made.h) } requestAnimationFrame(loop) }
    requestAnimationFrame(loop); make()
    const add = async () => {
      const bad = effectName(o.name, [...Object.keys(ANIMS), ...SLOTS, ...Object.keys(UI_IMAGES), ...images.keys()]); if (bad) return status(bad)
      const r = renderEffect(library, id, options()), file = `${o.name}_strip${r.n}.png`
      art.set(file, await png(r, deflate)); live?.dirtyArt.add(file); live?.removed.delete(file); await decode()
      change(d => { d.art = { ...d.art, origins: { ...d.art?.origins, [o.name]: r.origin } }; d.effects = { ...d.effects, [o.name]: { id, length: o.length || r.length, drawings: r.n, scale: o.scale, ...(wraps && { body: idle && !o.plain ? 'idle' : 'plain' }), ...(o.palette && { palette: o.palette }), ...(Object.keys(o.set).length && { options: { ...o.set } }) } } })
      status(`Added ${o.name}`)
    }
    box.append(...[h('h2', {}, m.name), cv, h('p', {}, m.desc), facts,
      h('div', { class: 'fields' }, number('fxn', 'Drawings', o.drawings || usual, v => { o.drawings = clamp(Math.round(v), 1, 120); make() }, { min: 1, hint: 'More is smoother and makes a wider file' }), number('fxl', 'Game frames', o.length || Math.round(m.duration * 60), v => { o.length = clamp(Math.round(v), 1, 600); make() }, { min: 1, hint: '60 is one second' }), choose('fxs', 'Pixel size', o.scale, [[1, 'Single'], [2, 'Double']], v => { o.scale = Number(v); make() }), words('fxname', 'Name in your art', o.name, v => { o.name = v.trim() })),
      controls.length ? h('div', { class: 'fields' }, controls.map(c => c.kind === 'yes' ? tick('fxo_' + c.key, c.label, o.set[c.key] ?? c.value, v => pick(c, v)) : c.kind === 'text' ? words('fxo_' + c.key, c.label, o.set[c.key] ?? c.value, v => pick(c, v.slice(0, 24))) : number('fxo_' + c.key, c.label, o.set[c.key] ?? c.value, v => pick(c, clamp(c.step === 1 ? Math.round(v) : v, c.min, c.max)), { min: c.min, max: c.max, step: c.step, hint: c.key === 'seed' ? 'Same effect, drawn a little differently' : `${c.min} to ${c.max}` }))) : null,
      controls.some(c => c.key === 'seed') ? h('div', {}, h('button', { onclick: () => { o.set.seed = (o.set.seed ?? m.options.seed) % 9999 + 1; side.replaceChildren(detail()) } }, 'Another variation')) : null,
      wraps ? h('p', { class: 'note' }, idle ? 'This effect wraps a body, and some of these paint the body too. It uses your first idle drawing and its origin.' : 'This effect wraps a body, and some of these paint the body too. It uses a plain figure now. Add your idle strip in Art to fit it to your fighter.') : null,
      idle ? tick('fxi', 'Fit my idle drawing', !o.plain, v => { o.plain = !v; make() }) : null,
      tick('fxb', 'Preview on a bright background', o.bright, v => { o.bright = v }),
      base?.every?.(c => /^#[0-9a-f]{6}$/i.test(c)) ? h('div', {}, h('div', { class: 'swatch' }, base.map((c, i) => h('label', {}, i ? i === base.length - 1 ? 'Bright' : '\u00a0' : 'Dark', h('input', { type: 'color', 'aria-label': `Color ${i + 1}`, value: (o.palette || base)[i], onchange: e => { o.palette = [...(o.palette || base)]; o.palette[i] = e.target.value; make() } })))), h('button', { style: 'margin-top:8px', onclick: () => { o.palette = null; side.replaceChildren(detail()) } }, 'Original colors')) : null,
      h('div', { class: 'row' }, h('button', { class: 'go', onclick: add }, 'Add to this fighter'))].filter(Boolean))
    return box
  }
}

/* ---------- build ---------- */
const projectFiles = () => new Map([['fighter.json', JSON.stringify(project, null, 2) + '\n'], ...[...art].map(([k, v]) => ['art/' + k, v]), ...[...custom].map(([k, v]) => ['custom/' + k, v])])
function saveProject() { download(slug(project.name) + '-project.zip', zip([...projectFiles()]), 'application/zip') }
function buildTab() {
  const out = h('div', { class: 'stack' }, h('p', {}, 'Checking…'))
  buildFighter(project, CAST, { art, custom, deflate, fields: FIELDS }).then(r => {
    const list = (t, a, c) => a.length ? h('section', { class: 'panel' }, h('h2', { class: c }, t), h('ul', {}, a.map(x => h('li', {}, x)))) : null
    out.replaceChildren(h('div', { class: 'row' }, h('button', { class: 'go', disabled: r.errors.length > 0, onclick: () => download(r.folder + '.zip', zip([[r.folder + '-REPORT.md', report(project, r)], ...[...r.files].map(([k, v]) => [r.folder + '/' + k, v])]), 'application/zip') }, 'Download the fighter folder'), h('button', { onclick: saveProject }, 'Save project'), h('button', { onclick: async () => { try { await navigator.clipboard.writeText(JSON.stringify(project, null, 2)); status('Copied. Paste it to your assistant') } catch { download('fighter.json', JSON.stringify(project, null, 2), 'application/json') } } }, 'Copy design for your assistant')),
      h('p', {}, r.errors.length ? 'Fix the list below to unlock the download.' : `${r.files.size} files, ${r.designed} of 18 moves designed. The structure passes. Only the game can confirm how it plays.`), ...[list('Fix first', r.errors, 'bad'), r.standIns.length && h('details', { class: 'panel' }, h('summary', {}, `${r.standIns.length} things are still stand-ins`), h('ul', { style: 'margin-top:10px' }, r.standIns.map(x => h('li', {}, x)))), list('Worth checking', r.notes)].filter(Boolean),
      h('section', { class: 'panel' }, h('h2', {}, 'Try it in Rivals of Aether'), h('ol', {}, h('li', {}, 'Unzip it and put the ', h('b', {}, r.folder), ' folder in ', h('b', {}, '%LOCALAPPDATA%\\RivalsofAether\\workshop'), '.'), h('li', {}, 'Turn Workshop on in the match settings and pick the fighter in Practice.'), h('li', {}, 'Press Ctrl+8 to see script errors. After downloading a new version, replace the folder and press F5.'), h('li', {}, 'Tell your assistant what you saw, including the exact error text.'))))
  }).catch(e => out.replaceChildren(h('p', { class: 'bad' }, 'Could not build: ' + e.message)))
  return h('div', { class: 'stack' }, h('h1', {}, 'Build the fighter'), out)
}

/* ---------- shell ---------- */
const TABS = { fighter: ['Fighter', fighterTab], movement: ['Movement', movementTab], moves: ['Moves', movesTab], play: ['Play', playTab], art: ['Art', artTab], effects: ['Effects', effectsTab], build: ['Build', buildTab] }
function render() {
  const y = scrollY, list = document.querySelector('.list')?.scrollLeft; playing = null
  $('title').textContent = project.name || 'Untitled'; document.title = (project.name || 'Untitled') + ' · Fighter Studio'
  $('undo').disabled = !S.undo.length; $('redo').disabled = !S.redo.length
  $('tabs').replaceChildren(...Object.entries(TABS).map(([k, [t]]) => h('button', { 'data-id': 'tab-' + k, 'aria-current': k === S.tab ? 'page' : null, onclick: () => { S.tab = k; stopPlay(); render(); scrollTo(0, 0) } }, t)))
  $('view').replaceChildren(TABS[S.tab][1]()); scrollTo(0, y); const l = document.querySelector('.list'); if (l && list) l.scrollLeft = list
}
async function openFile(f) {
  try {
    const b = new Uint8Array(await f.arrayBuffer()); let next, a = new Map(), c = new Map()
    if (b[0] === 0x50 && b[1] === 0x4b) {
      const z = await unzip(b, inflate), key = [...z.keys()].filter(k => k.endsWith('fighter.json')).sort((p, q) => p.length - q.length)[0]
      if (!key) throw Error('That ZIP has no fighter.json. Open a saved project, not a built fighter folder')
      const root = key.slice(0, -12); next = JSON.parse(new TextDecoder().decode(z.get(key)))
      for (const [k, v] of z) { if (k.startsWith(root + 'art/')) a.set(k.slice(root.length + 4), v); if (k.startsWith(root + 'custom/')) c.set(k.slice(root.length + 7), v) }
    } else { next = JSON.parse(new TextDecoder().decode(b)); a = art; c = custom }
    next = normalize(next); S.undo.push(JSON.stringify(project)); project = next
    if (live) { for (const k of art.keys()) if (!a.has(k)) live.removed.add(k); for (const k of a.keys()) live.dirtyArt.add(k) }
    art = a; const code = live && [...c.keys()].some(k => !custom.has(k)); if (!live) custom = c
    await decode(); persist(); render(); status(code ? 'Opened. Copy its custom folder into the project folder yourself' : 'Opened ' + f.name)
  } catch (e) { status('Could not open that: ' + e.message) }
}
$('undo').onclick = () => travelHistory(S.undo, S.redo); $('redo').onclick = () => travelHistory(S.redo, S.undo); $('open').onclick = () => $('file').click(); $('save').onclick = saveProject
$('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openFile(f) }
;(async () => {
  if (live) status('Editing the project folder')
  else {
    try { await openStore(); const w = await store('readonly', s => s.get('work')); if (w && !BOOT) { project = normalize(w.project); art = w.art; custom = w.custom; status('Picked up where you left off') } } catch { status('Save the project to keep your work') }
  }
  await decode(); render()
})()
