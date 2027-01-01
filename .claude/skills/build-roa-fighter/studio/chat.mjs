// Filling out a fighter in conversation: what is still open, and careful edits to fighter.json. No files, no creative choices.
import { SLOTS, LABEL, AIR, STATS, CORE_STATS, MODES, normalize, newBox, fromCounts, moveGrid, moveProblems, readReference } from './core.mjs'

const clone = v => JSON.parse(JSON.stringify(v)), need = (ok, msg) => { if (!ok) throw Error(msg) }
const unplaced = b => [30, 42, 54].includes(b.HG_HITBOX_X) && b.HG_HITBOX_Y === -30 && b.HG_WIDTH === 40 && b.HG_HEIGHT === 40
const TEXT = { name: ['Name', 'What is the fighter called?'], idea: ['Idea', 'What is the fighter?'], loop: ['Game plan', 'What do they try to do in a match?'], weakness: ['Weakness', 'What are they bad at?'], silhouette: ['Look', 'What do they look like?'] }
const STAT_ASK = { dash_speed: 'How fast do they run?', air_max_speed: 'How fast do they move in the air?', jump_speed: 'How high do they jump?', gravity_speed: 'How floaty or heavy is their jump?', max_fall: 'How fast do they fall?', knockback_adj: 'How easily do they get launched?' }

// Every open decision in the order the conversation takes them. `later` in fighter.json holds the ones the creator put aside.
export function openDecisions(project, cast) {
  const d = normalize(project), out = [], add = (key, label, ask) => out.push({ key, label, ask, later: (d.later || []).includes(key) || (d.later || []).includes(key.split('.').slice(0, 2).join('.')) })
  for (const [k, [label, ask]] of Object.entries(TEXT)) if (!d[k].trim() || (k === 'name' && d.name === 'Untitled')) add(k, label, ask)
  if (!d.body?.height) add('body', 'Body size', 'How big are they?')
  for (const k of CORE_STATS) if (d.stats[k] === null) { const r = cast?.stats[k]; add('stats.' + k, STATS[k][0], STAT_ASK[k] + (r ? ` The cast runs from ${Math.min(...Object.values(r.rows))} to ${Math.max(...Object.values(r.rows))}.` : '')) }
  for (const s of SLOTS) {
    const m = d.moves[s], g = moveGrid(s, m), at = 'moves.' + s, L = LABEL[s], low = L.toLowerCase()
    if (!m.action.trim()) add(at + '.action', L, `What happens on ${low}?`)
    if (m.mode === 'undecided') add(at + '.timing', L + ' timing', `How quick is ${low}, and how long is the recovery?`)
    if (m.mode !== 'grid' || !g) continue
    if (s !== 'taunt' && !g.boxes.length) { add(at + '.reach', L + ' reach', `Where does ${low} hit, and how far does it reach?`); continue }
    if (g.boxes.some(unplaced)) add(at + '.reach', L + ' reach', `Where does ${low} hit, and how far does it reach?`)
    if (g.boxes.some(b => !b.HG_DAMAGE)) add(at + '.damage', L + ' damage', `How much damage does ${low} do?`)
    if (g.boxes.some(b => b.HG_DAMAGE && !b.HG_BASE_KNOCKBACK && !b.HG_KNOCKBACK_SCALING)) add(at + '.launch', L + ' launch', `How hard does ${low} send them, and which way?`)
  }
  if (!d.palette?.shades?.length) add('palette', 'Colors', 'What are their colors?')
  return out
}

const TOP = ['name', 'idea', 'loop', 'weakness', 'silhouette', 'config', 'body', 'stats', 'palette', 'art', 'effects', 'moves', 'later']
// pairs: [['stats.dash_speed', '7'], ['moves.jab.action', 'A quick poke']]. All of them apply, or none do.
export function setValues(project, pairs, fields) {
  const d = normalize(project)
  for (const [path, raw] of pairs) {
    const keys = path.split('.'), last = keys.pop(); let at = d
    need(path && ![...keys, last].some(k => ['__proto__', 'constructor', 'prototype', ''].includes(k)), 'Bad field name ' + path)
    need(TOP.includes(keys[0] ?? last) || Object.hasOwn(d, keys[0] ?? last), `There is no field called ${path}`)
    if (keys[0] === 'moves') need(SLOTS.includes(keys[1]), `There is no move called ${keys[1] ?? last}. Use ${SLOTS.join(', ')}`)
    for (const k of keys) { if (at[k] === undefined || at[k] === null) at[k] = {}; at = at[k]; need(typeof at === 'object', `${path} goes inside a plain value`) }
    need(!Array.isArray(at) || /^\d+$/.test(last) && Number(last) < at.length, `${path} points past the end of the list`)
    if (keys[0] === 'moves' && keys.length === 2) need(Object.hasOwn(at, last) || last === 'grid', `A move has no field called ${last}`)
    let v = raw; if (typeof at[last] !== 'string') { try { v = JSON.parse(raw) } catch { /* plain words */ } }
    if (keys[0] === 'stats') { need(STATS[last] || Object.hasOwn(at, last), `There is no movement value called ${last}. Use ${Object.keys(STATS).join(', ')}`); need(v === null || Number.isFinite(v), `${last} needs a number`) }
    if (last === 'mode' && keys[0] === 'moves') need(MODES.includes(v), 'Use one of ' + MODES.join(', '))
    at[last] = v
  }
  return checked(project, d, fields)
}
// An edit may not break a move that was fine before.
function checked(before, after, fields) {
  const was = normalize(before), d = normalize(after)
  for (const s of SLOTS) { const bad = moveProblems(s, d.moves[s], fields); need(!bad.length || moveProblems(s, was.moves[s], fields).length, `Nothing saved. ${LABEL[s]} ${bad[0]}`) }
  return d
}
const slotOk = slot => need(SLOTS.includes(slot), `There is no move called ${slot}. Use ${SLOTS.join(', ')}`)

// Startup, active and recovery frames, as the creator said them. Keeps hitboxes that are already placed.
export function setTiming(project, slot, counts, landing, fields) {
  slotOk(slot); need(counts.length === 3 && counts.every(n => Number.isInteger(n) && n > 0), 'Use three whole numbers: startup, active and recovery')
  need(landing === undefined || AIR.has(slot) && Number.isInteger(landing) && landing >= 0, 'Landing frames are a whole number and belong to air moves only')
  const d = normalize(project), m = d.moves[slot], g = moveGrid(slot, m) && clone(moveGrid(slot, m))
  if (!g) m.grid = fromCounts(slot, counts, counts.map(n => Math.min(2, n)), landing || 0)
  else {
    need(g.windows.length === 3, `${LABEL[slot]} has ${g.windows.length} windows. Set the ones you mean, such as moves.${slot}.grid.windows.0.AG_WINDOW_LENGTH`)
    const old = g.windows.map(w => w.AG_WINDOW_LENGTH); let at = 0
    g.windows.forEach((w, i) => { w.AG_WINDOW_LENGTH = counts[i]; w.AG_WINDOW_ANIM_FRAMES = Math.min(w.AG_WINDOW_ANIM_FRAMES, counts[i]); w.AG_WINDOW_ANIM_FRAME_START = at; at += w.AG_WINDOW_ANIM_FRAMES })
    for (const b of g.boxes) if (b.HG_HITBOX_TYPE === 1) { const n = counts[b.HG_WINDOW - 1]; if (!b.HG_WINDOW_CREATION_FRAME && b.HG_LIFETIME === old[b.HG_WINDOW - 1]) b.HG_LIFETIME = n; need(b.HG_WINDOW_CREATION_FRAME + b.HG_LIFETIME <= n, `A hitbox would no longer fit in window ${b.HG_WINDOW}. Move it with the hit command first`) }
    if (landing !== undefined) Object.assign(g.attack, { AG_HAS_LANDING_LAG: landing > 0 ? 1 : 0, AG_LANDING_LAG: landing })
    m.grid = g
  }
  m.mode = 'grid'
  return checked(project, d, fields)
}

const WORDS = { x: 'HG_HITBOX_X', y: 'HG_HITBOX_Y', w: 'HG_WIDTH', h: 'HG_HEIGHT', damage: 'HG_DAMAGE', angle: 'HG_ANGLE', base: 'HG_BASE_KNOCKBACK', growth: 'HG_KNOCKBACK_SCALING', pause: 'HG_BASE_HITPAUSE', pausegrowth: 'HG_HITPAUSE_SCALING', window: 'HG_WINDOW', start: 'HG_WINDOW_CREATION_FRAME', lasts: 'HG_LIFETIME', priority: 'HG_PRIORITY', group: 'HG_HITBOX_GROUP', shape: 'HG_SHAPE' }
// Adds a hitbox (which = 'new') or changes number `which`. values: { x: 40, damage: 6 }.
export function setHit(project, slot, which, values, fields) {
  slotOk(slot); const d = normalize(project), m = d.moves[slot], g = moveGrid(slot, m) && clone(moveGrid(slot, m)); need(g, `Give ${LABEL[slot].toLowerCase()} its timing first`)
  const row = {}; for (const [k, v] of Object.entries(values)) { need(Object.hasOwn(WORDS, k), `A hitbox has no ${k}. Use ${Object.keys(WORDS).join(', ')}`); need(Number.isFinite(v), `${k} needs a number`); row[WORDS[k]] = v }
  if (which === 'new') {
    const win = row.HG_WINDOW ?? Math.min(2, g.windows.length), w = g.windows[win - 1]; need(w, `Window ${win} does not exist`)
    for (const k of ['x', 'y', 'w', 'h']) need(k in values, 'A new hitbox needs x, y, w and h')
    g.boxes.push(newBox(win, { HG_LIFETIME: w.AG_WINDOW_LENGTH - (row.HG_WINDOW_CREATION_FRAME || 0), ...row }))
  } else { const b = g.boxes[which - 1]; need(b, `${LABEL[slot]} has no hitbox ${which}`); Object.assign(b, row) }
  Object.assign(m, { mode: 'grid', grid: g })
  return checked(project, d, fields)
}

const plain = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')
export const references = (cast, slot) => Object.entries(cast.records).flatMap(([who, mv]) => (mv[slot] || []).map((v, i) => { try { readReference(slot, v); return { who, n: i + 1, variant: v.variant || '', v } } catch { return null } }).filter(Boolean))
// Published numbers of an official move, for when the creator names one. Returns what the record leaves out.
export function copyMove(project, slot, who, n, cast, fields) {
  slotOk(slot); const all = references(cast, slot), mine = all.filter(r => plain(r.who) === plain(who)); need(mine.length, `No usable ${LABEL[slot].toLowerCase()} for ${who}. There is one for ${[...new Set(all.map(r => r.who))].join(', ')}`)
  need(n || mine.length === 1, `${mine[0].who} has more than one. Add its number: ${mine.map(r => `${r.n} ${r.variant || 'plain'}`).join(', ')}`)
  const pick = n ? mine.find(r => r.n === n) : mine[0]; need(pick, 'No version with that number')
  const d = normalize(project), { grid, gaps } = readReference(slot, pick.v)
  Object.assign(d.moves[slot], { mode: 'grid', grid, copied: [pick.who, pick.variant].filter(Boolean).join(', ') })
  return { project: checked(project, d, fields), gaps, from: d.moves[slot].copied }
}

// What changed, for reading back to the creator.
export function changes(a, b, path = '') {
  if (JSON.stringify(a) === JSON.stringify(b)) return []
  const obj = v => v && typeof v === 'object'
  if (obj(a) && obj(b) && Array.isArray(a) === Array.isArray(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => changes(a[k], b[k], path ? path + '.' + k : k))
  const say = v => v === undefined || v === null || v === '' ? 'blank' : obj(v) ? JSON.stringify(v).slice(0, 90) + (JSON.stringify(v).length > 90 ? '…' : '') : String(v)
  return [`${path}: ${say(a)} → ${say(b)}`]
}
