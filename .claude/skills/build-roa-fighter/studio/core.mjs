// Fighter Studio core. No DOM and no Node built-ins, so the browser page, the command line and the tests share it.
// Identifiers and value meanings follow the official Workshop manual (references/sources.md).
// Knockback, hitstun and hitpause follow the Rivals Academy glossary.

export const SLOTS = 'jab dattack ftilt utilt dtilt nair fair bair uair dair fstrong ustrong dstrong nspecial fspecial uspecial dspecial taunt'.split(' ')
export const AIR = new Set('nair fair bair uair dair'.split(' '))
export const LABEL = Object.fromEntries(SLOTS.map((s, i) => [s, 'Jab|Dash attack|Forward tilt|Up tilt|Down tilt|Neutral air|Forward air|Back air|Up air|Down air|Forward strong|Up strong|Down strong|Neutral special|Side special|Up special|Down special|Taunt'.split('|')[i]]))
export const MODES = ['undecided', 'simple', 'grid', 'custom', 'inherit']

// key: [label, documented low, documented high, step, group]. Ranges are the manual's "Rivals values".
export const STATS = {
  walk_speed: ['Walk speed', 3, 4.5, .05, 'Ground'], walk_accel: ['Walk acceleration', .2, .5, .05, 'Ground'],
  initial_dash_speed: ['Initial dash speed', 4, 11, .25, 'Ground'], initial_dash_time: ['Initial dash frames', 8, 16, 1, 'Ground'],
  dash_speed: ['Run speed', 4.75, 9, .25, 'Ground'], dash_turn_time: ['Run turnaround frames', 8, 20, 1, 'Ground'],
  dash_turn_accel: ['Run turnaround acceleration', .1, 2, .05, 'Ground'], dash_stop_time: ['Run stop frames', 4, 6, 1, 'Ground'],
  ground_friction: ['Ground friction', .3, 1, .05, 'Ground'],
  jump_speed: ['Full hop speed', 7.6, 12, .1, 'Jumping'], short_hop_speed: ['Short hop speed', 4, 7.4, .1, 'Jumping'],
  djump_speed: ['Double jump speed', 8, 12, .1, 'Jumping'], max_djumps: ['Double jumps', 0, 3, 1, 'Jumping'],
  max_jump_hsp: ['Max drift from a jump', 4, 8, .25, 'Jumping'],
  walljump_hsp: ['Wall jump, sideways', 4, 7, .25, 'Jumping'], walljump_vsp: ['Wall jump, upward', 7, 10, .25, 'Jumping'],
  air_max_speed: ['Air speed', 3, 7, .25, 'Air'], air_accel: ['Air acceleration', .2, .4, .01, 'Air'],
  air_friction: ['Air friction', .02, .07, .005, 'Air'], gravity_speed: ['Gravity', .3, .6, .01, 'Air'],
  max_fall: ['Fall speed', 8, 11, .25, 'Air'], fast_fall: ['Fast fall speed', 11, 16, .25, 'Air'],
  air_dodge_speed: ['Air dodge speed', 7.5, 8, .1, 'Air'],
  knockback_adj: ['Knockback taken (higher is lighter)', .9, 1.2, .01, 'Defense'], hitstun_grav: ['Gravity in hitstun', .45, .525, .005, 'Defense'],
  roll_forward_max: ['Roll speed', 9, 11, .25, 'Defense'], techroll_speed: ['Tech roll speed', 8, 11, .25, 'Defense'],
  land_time: ['Landing frames', 4, 6, 1, 'Landing'], prat_land_time: ['Pratfall landing frames', 3, 24, 1, 'Landing'],
  prat_fall_accel: ['Pratfall drift multiplier', .4, 1.5, .05, 'Landing'],
  wave_land_time: ['Waveland frames', 6, 12, 1, 'Landing'], wave_friction: ['Waveland friction', 0, .15, .01, 'Landing'],
}
// The values the original planner always tracked. They stay present, blank or not.
export const CORE_STATS = ['dash_speed', 'air_max_speed', 'jump_speed', 'gravity_speed', 'max_fall', 'knockback_adj']
// Documented single values or midpoints for settings the cast table does not list.
const FIXED = { walk_turn_time: 6, dash_stop_percent: .35, moonwalk_accel: 1.3, jump_start_time: 5, jump_change: 3, leave_ground_max: 6,
  double_jump_time: 32, walljump_time: 32, wave_land_adj: 1.35, idle_anim_speed: .1, crouch_anim_speed: .1, walk_anim_speed: .125, dash_anim_speed: .2, pratfall_anim_speed: .25, bubble_x: 0, bubble_y: 8 }
const SOUNDS = { land_sound: 'sfx_land_med', landing_lag_sound: 'sfx_land', waveland_sound: 'sfx_waveland_zet', jump_sound: 'sfx_jumpground', djump_sound: 'sfx_jumpair', air_dodge_sound: 'sfx_quick_dodge' }

// Animation name: frames in the stand-in strip.
export const ANIMS = { idle: 4, walk: 6, walkturn: 2, jumpstart: 1, jump: 3, doublejump: 4, walljump: 2, airdodge: 6, dash: 6, dashstart: 2, dashstop: 1, dashturn: 2, land: 1, landinglag: 1, waveland: 1, pratfall: 2, crouch: 3, tech: 4, roll_forward: 8, roll_backward: 8, parry: 5, hurt: 1, plat: 1 }
const OPTIONAL_ANIMS = 'wallcling bighurt hurtground bouncehurt spinhurt uphurt downhurt airdodge_forward airdodge_back airdodge_up airdodge_upforward airdodge_upback airdodge_down airdodge_downforward airdodge_downback'.split(' ')
export const UI_IMAGES = { charselect: [102, 72], hud: [48, 32], hurt: [48, 32], icon: [15, 15], offscreen: [34, 34], portrait: [350, 350], preview: [960, 540], result_small: [79, 31] }

// Flat layouts from the Rivals Academy stage table: width, side, top and bottom distance in pixels. Platforms are not in it.
export const STAGES = { 'Merchant Port': [672, 452, 596, 384], 'Fire Capital': [832, 484, 612, 432], 'Air Armada': [688, 396, 564, 416], 'The Rock Wall': [768, 356, 580, 400], 'Treetop Lodge': [512, 484, 612, 368], 'Blazing Hideout': [640, 500, 596, 384], 'Tempest Peak': [512, 536, 628, 400], 'Frozen Fortress': [768, 442, 600, 396], 'Tower of Heaven': [640, 420, 596, 384], 'Aethereal Gates': [640, 500, 612, 376], 'The Endless Abyss': [672, 464, 570, 432], 'The Spirit Tree': [576, 484, 556, 392] }

const num = v => typeof v === 'number' && Number.isFinite(v)
const int = (v, lo = 0, hi = 1e6) => Number.isInteger(v) && v >= lo && v <= hi
const ident = v => typeof v === 'string' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(v)
const clone = v => JSON.parse(JSON.stringify(v))
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/* ---------- project ---------- */
const blankMove = () => ({ mode: 'undecided', role: '', action: '', response: '', timing: null, poses: null, box: null, damage: null, angle: null, base: null, growth: null, pause: null, landing: null, velocity: null })
export function blankProject(name = 'Untitled', idea = '') {
  return { name, idea, loop: '', weakness: '', silhouette: '', stats: Object.fromEntries(CORE_STATS.map(k => [k, null])), moves: Object.fromEntries(SLOTS.map(s => [s, blankMove()])) }
}
// Accepts older fighter.json files and keeps every field it does not know.
export function normalize(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !raw.moves || !raw.stats) throw Error('This is not a fighter.json project')
  const d = clone(raw), b = blankProject()
  for (const k of ['name', 'idea', 'loop', 'weakness', 'silhouette']) if (typeof d[k] !== 'string') d[k] = b[k]
  d.stats = { ...b.stats, ...d.stats }
  const moves = {}
  for (const s of SLOTS) {
    moves[s] = { ...blankMove(), ...(d.moves[s] || {}) }
    if (!MODES.includes(moves[s].mode)) throw Error(`${LABEL[s]} has an unknown mode`)
  }
  d.moves = moves
  return d
}

/* ---------- moves as windows and hitboxes ---------- */
export const category = slot => slot.endsWith('special') ? 2 : AIR.has(slot) ? 1 : 0
export function baseAttack(slot, landing = 0) {
  const a = { AG_CATEGORY: category(slot), AG_SPRITE: { sprite: slot }, AG_HURTBOX_SPRITE: { sprite: slot + '_hurt' } }
  if (a.AG_CATEGORY === 2) { a.AG_AIR_SPRITE = { sprite: slot }; a.AG_HURTBOX_AIR_SPRITE = { sprite: slot + '_hurt' } }
  if (AIR.has(slot)) { a.AG_HAS_LANDING_LAG = landing > 0 ? 1 : 0; a.AG_LANDING_LAG = landing }
  if (slot.endsWith('strong')) a.AG_STRONG_CHARGE_WINDOW = 1
  return a
}
export function newBox(w, fields = {}) {
  return { HG_HITBOX_TYPE: 1, HG_WINDOW: w, HG_WINDOW_CREATION_FRAME: 0, HG_LIFETIME: 1, HG_HITBOX_X: 30, HG_HITBOX_Y: -30, HG_WIDTH: 40, HG_HEIGHT: 40, HG_SHAPE: 2, HG_PRIORITY: 1, HG_HITBOX_GROUP: 1, HG_DAMAGE: 0, HG_ANGLE: 361, HG_BASE_KNOCKBACK: 0, HG_KNOCKBACK_SCALING: 0, HG_BASE_HITPAUSE: 0, HG_HITPAUSE_SCALING: 0, ...fields }
}
// A move from three counts. Used by "simple" moves and by the Studio's blank start.
export function fromCounts(slot, timing, poses, landing = 0) {
  let at = 0
  const windows = timing.map((n, i) => {
    const row = { AG_WINDOW_TYPE: slot === 'uspecial' && i === 2 ? 7 : 0, AG_WINDOW_LENGTH: n, AG_WINDOW_ANIM_FRAME_START: at, AG_WINDOW_ANIM_FRAMES: poses[i] }
    at += poses[i]
    return row
  })
  return { attack: baseAttack(slot, landing), windows, boxes: [] }
}
export function moveGrid(slot, m) {
  if (m.mode === 'grid') return m.grid || null
  if (m.mode !== 'simple') return null
  const g = fromCounts(slot, m.timing, m.poses, m.landing)
  'HV'.split('').forEach((axis, i) => { if (m.velocity[i]) { g.windows[1][`AG_WINDOW_${axis}SPEED_TYPE`] = 2; g.windows[1][`AG_WINDOW_${axis}SPEED`] = m.velocity[i] } })
  if (slot !== 'taunt') {
    const [x, y, w, h] = m.box
    g.boxes.push(newBox(2, { HG_LIFETIME: m.timing[1], HG_HITBOX_X: x, HG_HITBOX_Y: y, HG_WIDTH: w, HG_HEIGHT: h, HG_DAMAGE: m.damage, HG_ANGLE: m.angle, HG_BASE_KNOCKBACK: m.base, HG_KNOCKBACK_SCALING: m.growth, HG_BASE_HITPAUSE: m.pause }))
  }
  return g
}
export const poseCount = g => Math.max(...g.windows.map(w => w.AG_WINDOW_ANIM_FRAME_START + w.AG_WINDOW_ANIM_FRAMES))
export const totalFrames = g => g.windows.reduce((n, w) => n + w.AG_WINDOW_LENGTH, 0)
// End of the first string: a chain stops at its first listed window unless the button is pressed again.
const openingWindows = g => g.chain?.length ? g.windows.slice(0, g.chain[0]) : g.windows
export const windowStart = (g, i) => g.windows.slice(0, i).reduce((n, w) => n + w.AG_WINDOW_LENGTH, 0)
export const boxStart = (g, b) => windowStart(g, b.HG_WINDOW - 1) + b.HG_WINDOW_CREATION_FRAME + 1

// Problems in plain words. Mirrors the limits in scripts/workshop.py.
export function gridProblems(slot, g, fields) {
  const out = [], bad = m => out.push(m)
  if (!g || !Array.isArray(g.windows) || !g.windows.length || !Array.isArray(g.boxes) || !g.attack) return ['needs at least one window']
  const known = (table, row, what) => { for (const k of Object.keys(row)) if (fields && !fields[table].includes(k)) bad(`${what} has an unknown field ${k}`) }
  known('attack', g.attack, 'attack')
  g.windows.forEach((w, i) => {
    const n = `window ${i + 1}`
    known('window', w, n)
    if (!int(w.AG_WINDOW_LENGTH, 1)) bad(`${n} needs a length of 1 frame or more`)
    if (!int(w.AG_WINDOW_ANIM_FRAME_START) || !int(w.AG_WINDOW_ANIM_FRAMES, 1)) bad(`${n} needs a first drawing and a drawing count`)
    else if (w.AG_WINDOW_ANIM_FRAMES > w.AG_WINDOW_LENGTH) bad(`${n} has more drawings than frames`)
    if (![0, 7, 8, 9, 10].includes(w.AG_WINDOW_TYPE ?? 0)) bad(`${n} has an unknown type`)
  })
  const charge = g.attack.AG_STRONG_CHARGE_WINDOW
  if (charge !== undefined && !int(charge, 1, g.windows.length)) bad('the charge window does not exist')
  if (g.chain && (!Array.isArray(g.chain) || g.chain.some((v, i) => !int(v, 1, g.windows.length - 1) || (i && v <= g.chain[i - 1])))) bad('the combo stops must be rising window numbers before the last window')
  g.boxes.forEach((b, i) => {
    const n = `hitbox ${i + 1}`
    known('hitbox', b, n)
    const w = g.windows[b.HG_WINDOW - 1]
    if (!int(b.HG_WINDOW, 1) || !w) return bad(`${n} points at a window that does not exist`)
    if (![1, 2].includes(b.HG_HITBOX_TYPE)) bad(`${n} must be a strike or a projectile`)
    if (!int(b.HG_WINDOW_CREATION_FRAME, 0, w.AG_WINDOW_LENGTH - 1) || !int(b.HG_LIFETIME, 1)) bad(`${n} starts outside its window or has no lifetime`)
    else if (b.HG_HITBOX_TYPE === 1 && b.HG_WINDOW_CREATION_FRAME + b.HG_LIFETIME > w.AG_WINDOW_LENGTH) bad(`${n} lasts longer than its window`)
    for (const k of ['HG_WIDTH', 'HG_HEIGHT']) if (!num(b[k]) || b[k] <= 0) bad(`${n} needs a size`)
    for (const k of ['HG_HITBOX_X', 'HG_HITBOX_Y', 'HG_DAMAGE', 'HG_ANGLE', 'HG_BASE_KNOCKBACK', 'HG_KNOCKBACK_SCALING']) if (!num(b[k])) bad(`${n} needs ${k.slice(3).toLowerCase().replaceAll('_', ' ')}`)
    if (!int(b.HG_PRIORITY, 1, 10) || !int(b.HG_SHAPE, 0, 2)) bad(`${n} needs a priority from 1 to 10 and a shape`)
    if (b.HG_HITBOX_TYPE === 1 && !int(b.HG_HITBOX_GROUP, -1)) bad(`${n} needs a hit group`)
    if (b.HG_HITBOX_TYPE === 2 && ((b.HG_HITBOX_GROUP ?? -1) !== -1 || !ident(b.HG_PROJECTILE_SPRITE?.sprite))) bad(`${n} is a projectile, so it needs a projectile sprite and group -1`)
    if (b.HG_PARENT_HITBOX !== undefined && !int(b.HG_PARENT_HITBOX, 0, i)) bad(`${n} can only inherit from an earlier hitbox`)
  })
  return out
}
export function moveProblems(slot, m, fields) {
  if (m.mode === 'simple') {
    const tri = k => Array.isArray(m[k]) && m[k].length === 3 && m[k].every(v => int(v, 1))
    if (!tri('timing') || !tri('poses')) return ['needs startup, active and recovery frames and drawings']
    if (!Array.isArray(m.velocity) || m.velocity.length !== 2 || !m.velocity.every(num)) return ['needs a velocity pair']
    if (slot !== 'taunt' && (!Array.isArray(m.box) || m.box.length !== 4 || !m.box.every(num))) return ['needs a hitbox']
    if (!['damage', 'angle', 'base', 'growth', 'pause', 'landing'].every(k => num(m[k]))) return ['needs damage, angle, knockback, hitpause and landing values']
  } else if (m.mode !== 'grid') return []
  return gridProblems(slot, moveGrid(slot, m), fields)
}

function arg(v) {
  if (num(v)) return String(v)
  const [k, x] = Object.entries(v || {})[0] || []
  if (ident(x) && Object.keys(v).length === 1) {
    if (k === 'sprite' || k === 'sound') return `${k}_get("${x}")`
    if (k === 'asset') return `asset_get("${x}")`
    if (k === 'effect') return 'vfx_' + x
  }
  throw Error('Use a finite number or a sprite, sound or asset name')
}
export function gridGml(slot, g) {
  const at = 'AT_' + slot.toUpperCase(), out = []
  const row = (what, r, i) => Object.entries(r).forEach(([k, v]) => out.push(`set_${what}_value(${at}, ${i ? i + ', ' : ''}${k}, ${arg(v)});`))
  row('attack', { ...g.attack, AG_NUM_WINDOWS: g.windows.length })
  g.windows.forEach((w, i) => { out.push('', `// Window ${i + 1}`); row('window', w, i + 1) })
  out.push('', `set_num_hitboxes(${at}, ${g.boxes.length});`)
  g.boxes.forEach((b, i) => { out.push('', `// Hitbox ${i + 1}`); row('hitbox', b, i + 1) })
  return out.join('\n')
}

/* ---------- starting a move from a published reference ---------- */
const spans = a => {
  if (Array.isArray(a)) return a.flatMap(spans)
  if (!a || typeof a !== 'object') return []
  if (int(a.from) && int(a.to)) return [[a.from, a.to]]
  if (int(a.on)) return [[a.on, a.on + (int(a.frames, 1) ? a.frames : 1) - 1]]
  return a.minimum ? spans(a.minimum) : []
}
const scalar = (v, d) => num(v) ? v : Array.isArray(v) ? scalar(v[0]?.angle ?? v[0]?.priority, d) : num(v?.from) ? v.from : num(v?.hit) ? v.hit : num(v?.max) ? v.max : d
// Record field values that share their meaning with a Workshop field. Steering (asdiModifier) has no confirmed twin, so it is reported instead.
function refBox(p, win, fields) {
  const b = newBox(win, { HG_PRIORITY: clamp(Math.round(scalar(p.priority, 1)), 1, 10), HG_DAMAGE: scalar(p.damage, 0), HG_ANGLE: scalar(p.angle, 361), HG_BASE_KNOCKBACK: scalar(p.kb?.base, 0), HG_KNOCKBACK_SCALING: scalar(p.kb?.scaling, 0), HG_BASE_HITPAUSE: scalar(p.pause?.base, 0), HG_HITPAUSE_SCALING: oddPause(p) ? 0 : scalar(p.pause?.scaling, 0), ...fields })
  const extra = p.pause?.extra?.onOpponent ?? p.pause?.extra, lock = p.lockout?.internal ?? p.lockout
  if (num(p.flipper)) b.HG_ANGLE_FLIPPER = p.flipper
  if (num(p.stun) && p.stun !== 1) b.HG_HITSTUN_MULTIPLIER = p.stun
  if (num(extra)) b.HG_EXTRA_HITPAUSE = extra
  if (num(lock)) b.HG_HIT_LOCKOUT = lock
  if (int(p.forceFlinch, 1, 3)) b.HG_FORCE_FLINCH = p.forceFlinch
  if (p.untechable) b.HG_TECHABLE = /through/i.test(p.untechable.note || '') ? 2 : 1
  return b
}
const oddPause = p => num(p.pause?.scaling) && p.pause.scaling > 10 // one record reads 90 beside neighbors at 1
// Jab 1, Jab 2 and Jab 3 as separate windows. Each recovery can be cut short by pressing attack again, on the published frame.
function jabString(variant) {
  const jabs = new Map()
  for (const p of variant.parts) { const n = Number(/^jab (\d)(?!-)/i.exec(p.part || '')?.[1]); if (n) jabs.set(n, [...(jabs.get(n) || []), p]) }
  const steps = []
  let end = 0, from = 0 // last active frame of the jab before, and recovery frames spent before the next one
  for (let n = 1; jabs.has(n); n++) {
    const parts = jabs.get(n), p = parts[0], a = p.active || {}, [hit, more] = spans(spans(a).length ? a : a.soonest)
    if (!hit || more || (n > 1 && !from)) break
    const startup = (n > 1 && num(p.startup) && p.startup) || hit[0] - end - from - 1
    if (!int(startup, 1)) break
    const next = (p.cancel || []).find(c => new RegExp(`^jab ${n + 1}$`, 'i').test(c.with)), at = next?.windows?.[0]?.from ?? next?.from
    steps.push({ parts, startup, active: hit[1] - hit[0] + 1, endlag: p.endlag, from: int(at, 2) ? at - 1 : 0 })
    end = hit[1]; from = steps.at(-1).from
  }
  return steps
}
// Timing, damage and knockback come from the record. It lists no hitbox positions, so every box starts on a neutral spot to be placed.
// Returns the move and, in plain words, what the record holds that was left out.
export function readReference(slot, variant) {
  const hits = [], gaps = [], used = new Set(), steps = slot === 'jab' ? jabString(variant) : []
  let g
  if (steps.length > 1) {
    const timing = steps.flatMap(s => [s.startup, s.active, Math.max(1, Math.round(scalar(s.endlag, 15)))])
    g = fromCounts(slot, timing, timing.map(n => Math.min(2, n)))
    steps.forEach((s, i) => {
      s.parts.forEach((p, j) => { used.add(p); g.boxes.push(refBox(p, i * 3 + 2, { HG_LIFETIME: s.active, HG_HITBOX_GROUP: i + 1, HG_HITBOX_X: 30 + (j % 3) * 12 })) })
      const rest = g.windows[i * 3 + 2]
      if (num(s.endlag?.hit) && num(s.endlag?.whiff) && s.endlag.whiff > s.endlag.hit) rest.AG_WINDOW_HAS_WHIFFLAG = 1
      if (i < steps.length - 1) Object.assign(rest, { AG_WINDOW_CANCEL_TYPE: 1, AG_WINDOW_CANCEL_FRAME: s.from })
    })
    g.chain = steps.slice(1).map((_, i) => i * 3 + 3)
  } else {
    variant.parts.forEach(p => {
      const list = spans(p.active), name = /(?:hit|jab) (\d+)/i.exec(p.part || '')
      if (list.length) used.add(p)
      list.forEach(s => hits.push({ s, p, group: list.length > 1 ? hits.length + 1 : name ? 10 + Number(name[1]) : 1 }))
    })
    if (!hits.length) throw Error('That record has no fixed active frames to start from')
    const first = Math.min(...hits.map(h => h.s[0])), last = Math.max(...hits.map(h => h.s[1]))
    const end = hits.map(h => h.p.endlag).filter(v => v !== undefined).at(-1)
    const recovery = Math.max(1, Math.round(scalar(end, 15)))
    if (!num(scalar(end))) gaps.push('No single recovery is published, so 15 frames stands in')
    g = fromCounts(slot, [Math.max(1, first - 1), last - first + 1, recovery], [Math.min(2, Math.max(1, first - 1)), Math.min(2, last - first + 1), Math.min(2, recovery)], scalar(variant.parts.find(p => p.landing !== undefined)?.landing, 0))
    if (num(end?.hit) && num(end?.whiff) && end.whiff > end.hit) g.windows[2].AG_WINDOW_HAS_WHIFFLAG = 1
    const groups = [...new Set(hits.map(h => h.group))]
    hits.forEach((h, n) => g.boxes.push(refBox(h.p, 2, { HG_WINDOW_CREATION_FRAME: h.s[0] - first, HG_LIFETIME: h.s[1] - h.s[0] + 1, HG_HITBOX_GROUP: groups.indexOf(h.group) + 1, HG_HITBOX_X: 30 + (n % 3) * 12 })))
  }
  const left = variant.parts.filter(p => !used.has(p)).map(p => p.part || 'an unnamed part')
  if (left.length) gaps.push('Not copied, because its timing depends on play: ' + [...new Set(left)].join(', '))
  if ([...used].some(p => p.active?.loop || p.active?.soonest?.loop)) gaps.push('It can repeat. Only the first pass is copied')
  if ([...used].some(oddPause)) gaps.push('One hitpause growth value looks like a typing error in the source, so it was left at 0')
  if ([...used].some(p => p.asdiModifier !== undefined)) gaps.push('It changes how far the target can steer during hitpause, which is not copied')
  return { grid: g, gaps }
}
export const fromReference = (slot, variant) => readReference(slot, variant).grid

/* ---------- combat math ---------- */
export const knockback = (b, pct, adj) => (b.HG_BASE_KNOCKBACK || 0) + (b.HG_KNOCKBACK_SCALING || 0) * pct * adj * .12
export const hitstun = (b, pct, adj) => Math.ceil((b.HG_HITSTUN_MULTIPLIER || 1) * ((b.HG_BASE_KNOCKBACK || 0) * (adj * 2.4 + 1.6) + (b.HG_KNOCKBACK_SCALING || 0) * pct * adj * .312) - 1e-9)
export const hitpause = (b, pct) => Math.ceil((b.HG_BASE_HITPAUSE || 0) + (b.HG_HITPAUSE_SCALING || 0) * pct * .05 - 1e-9)
export const launchAngle = (b, grounded) => b.HG_ANGLE === 361 ? (grounded ? 40 : 45) : b.HG_ANGLE
const DUMMY = { knockback_adj: 1, air_friction: .04, hitstun_grav: .5, max_fall: 10 }

// Percent shown before the hit at which a target with no steering leaves the stage. An estimate for comparing moves.
export function koPercent(b, { stage = 'Merchant Port', from = 0, target = DUMMY, limit = 300 } = {}) {
  const [width, side, top, bottom] = STAGES[stage]
  if (!b.HG_KNOCKBACK_SCALING && !b.HG_BASE_KNOCKBACK) return null
  for (let pct = 0; pct <= limit; pct += 1) {
    const after = pct + b.HG_DAMAGE, kb = knockback(b, after, target.knockback_adj), a = launchAngle(b, true) * Math.PI / 180
    let x = from * width / 2, y = 0, h = Math.cos(a) * kb, v = -Math.sin(a) * kb
    if (v > 0) { if (Math.abs(x) < width / 2 + 1) v = -v * .8 } // a grounded spike pops up
    for (let t = hitstun(b, after, target.knockback_adj); t > 0; t--) {
      x += h; y += v; v = Math.min(v + target.hitstun_grav, Math.max(target.max_fall, v)); h -= Math.sign(h) * Math.min(Math.abs(h), target.air_friction)
      if (Math.abs(x) > width / 2 + side || y < -top || y > bottom) return pct
      if (y >= 0 && v > 0 && Math.abs(x) < width / 2) break
    }
  }
  return null
}
export function moveSummary(slot, m) {
  const g = moveGrid(slot, m)
  if (!g) return null
  const boxes = g.boxes, last = openingWindows(g).length, hit = boxes.filter(b => b.HG_WINDOW <= last)
  const base = openingWindows(g).reduce((n, w) => n + w.AG_WINDOW_LENGTH, 0)
  const whiff = openingWindows(g).reduce((n, w) => n + Math.floor(w.AG_WINDOW_LENGTH * (w.AG_WINDOW_HAS_WHIFFLAG ? 1.5 : 1)), 0)
  const first = hit.length ? Math.min(...hit.map(b => boxStart(g, b))) : null
  const strikes = hit.filter(b => b.HG_HITBOX_TYPE === 1), lastActive = strikes.length ? Math.max(...strikes.map(b => boxStart(g, b) + b.HG_LIFETIME - 1)) : null
  const strongest = boxes.reduce((best, b) => !best || knockback(b, 100, 1) > knockback(best, 100, 1) ? b : best, null)
  const groups = new Map()
  for (const b of hit) { const k = b.HG_HITBOX_GROUP === -1 || b.HG_HITBOX_TYPE === 2 ? Symbol('each') : b.HG_HITBOX_GROUP; groups.set(k, Math.max(groups.get(k) || 0, b.HG_DAMAGE)) }
  return { startup: first === null ? null : first - 1, firstActive: first, lastActive, total: base, whiffTotal: whiff, endlag: lastActive === null ? null : base - lastActive, whiffEndlag: lastActive === null ? null : whiff - lastActive,
    damage: [...groups.values()].reduce((a, b) => a + b, 0), landing: g.attack.AG_LANDING_LAG || 0, strongest,
    ko: strongest && { center: koPercent(strongest), edge: koPercent(strongest, { from: 1 }) }, poses: poseCount(g) }
}
// Frames the attacker can act before (positive) or after (negative) a struck target recovers.
export function advantage(slot, m, pct, adj = 1) {
  const g = moveGrid(slot, m), b = g && g.boxes.filter(b => b.HG_HITBOX_TYPE === 1).at(-1)
  if (!b) return null
  const end = g.windows.reduce((n, w) => n + w.AG_WINDOW_LENGTH, 0), at = boxStart(g, b)
  return hitstun(b, pct + b.HG_DAMAGE, adj) - (end - at)
}

/* ---------- play test ---------- */
export function resolveStats(project, cast) {
  const out = { ...FIXED }, standIns = []
  for (const k of Object.keys(STATS)) {
    const v = project.stats[k]
    if (num(v)) out[k] = v
    else { out[k] = cast.stats[k]?.median ?? (STATS[k][1] + STATS[k][2]) / 2; standIns.push(k) }
  }
  return { stats: out, standIns }
}
const NONE = { left: 0, right: 0, up: 0, down: 0, jump: 0, attack: 0, special: 0, strong: 0, dodge: 0, walk: 0 }
// A flat stage, one fighter and a target that does not steer. It follows the manual's window rules at 60 steps a second.
// It leaves out platforms, walls, parry, rolls, charge damage, custom scripts and status effects.
export class Sim {
  constructor(project, cast, opt = {}) {
    Object.assign(this, { project, cast, stageName: opt.stage || 'Merchant Port', targetAdj: opt.adj || 1, hold: opt.hold ?? null })
    this.s = resolveStats(project, cast).stats
    this.size = { w: project.body?.width || 42, h: project.body?.height || 59 }
    this.reset()
  }
  reset() {
    const [width, side, top, bottom] = STAGES[this.stageName]
    this.stage = { half: width / 2, side, top, bottom }
    this.frame = 0; this.prev = { ...NONE }; this.shots = []; this.sparks = []; this.log = []; this.kos = 0; this.falls = 0
    this.p = { x: -80, y: 0, h: 0, v: 0, dir: 1, state: 'idle', t: 0, jumps: 0, slot: null, win: 0, wt: 0, groups: new Set(), hit: false, stop: 0, charge: 0, buffer: null, usedUp: false, ground: true }
    this.d = { x: 60, y: 0, h: 0, v: 0, pct: this.hold ?? 0, stun: 0, stop: 0, ground: true, combo: 0, comboDamage: 0, flash: 0, lock: 0 }
  }
  set(state) { this.p.state = state; this.p.t = 0 }
  act(slot) {
    const m = this.project.moves[slot], p = this.p
    if (moveProblems(slot, m).length) return
    const g = moveGrid(slot, m)
    if (!g || (slot === 'uspecial' && p.usedUp && !p.ground)) return
    Object.assign(p, { slot, g, win: 0, wt: 0, groups: new Set(), hit: false, charge: 0, chained: false })
    if (slot === 'uspecial' && g.windows.some(w => w.AG_WINDOW_TYPE === 7)) p.usedUp = true
    this.set('attack'); this.enter()
  }
  enter() {
    const p = this.p, w = p.g.windows[p.win]
    p.wt = 0
    for (const [k, axis, sign] of [['h', 'H', p.dir], ['v', 'V', 1]]) {
      const v = w[`AG_WINDOW_${axis}SPEED`], type = w[`AG_WINDOW_${axis}SPEED_TYPE`] || 0
      if (v === undefined) continue
      if (type === 0) p[k] += v * sign
      else p[k] = v * sign
    }
    if (p.v < 0) p.ground = false
  }
  choose(i, edge) {
    const p = this.p, side = i.right - i.left
    if (edge.special) { if (side && !i.up && !i.down) p.dir = side; return i.up ? 'uspecial' : i.down ? 'dspecial' : side ? 'fspecial' : 'nspecial' }
    if (edge.strong && p.ground) { if (side) p.dir = side; return i.up ? 'ustrong' : i.down ? 'dstrong' : 'fstrong' }
    if (edge.attack || edge.strong) {
      if (!p.ground) return i.up ? 'uair' : i.down ? 'dair' : side ? (side === p.dir ? 'fair' : 'bair') : 'nair'
      if (p.state === 'dash' || p.state === 'run') return 'dattack'
      if (side) p.dir = side
      return i.up ? 'utilt' : i.down ? 'dtilt' : side ? 'ftilt' : 'jab'
    }
    return edge.taunt && p.ground ? 'taunt' : null
  }
  step(input = {}) {
    const i = { ...NONE, ...input }, p = this.p, s = this.s, edge = {}
    for (const k of Object.keys(i)) edge[k] = i[k] && !this.prev[k]
    this.prev = i; this.frame++
    const side = i.right - i.left
    if (edge.attack || edge.special || edge.strong || edge.jump || edge.dodge || edge.taunt) p.buffer = { edge: { ...edge }, n: 6 }
    else if (p.buffer && --p.buffer.n <= 0) p.buffer = null
    if (p.stop > 0) p.stop--
    else { p.now = null; this.player(i, side, p.buffer?.edge || {}, edge) }
    this.moveShots()
    this.target()
    if (p.stop <= 0) this.contact()
  }
  player(i, side, press, edge) {
    const p = this.p, s = this.s
    p.t++
    const free = ['idle', 'walk', 'dash', 'run', 'crouch', 'air'].includes(p.state)
    if (free) {
      const slot = this.choose(i, press)
      if (slot) { p.buffer = null; this.act(slot); if (p.state === 'attack') { p.t = 0; return this.attack(i, side, edge) } }
      else if (press.jump) {
        if (p.ground) { p.buffer = null; this.set('squat') }
        else if (p.jumps < s.max_djumps) { p.buffer = null; p.jumps++; p.v = -s.djump_speed; if (side) p.h = clamp(side * Math.max(Math.abs(p.h), s.jump_change), -s.air_max_speed, s.air_max_speed) }
      } else if (press.dodge && !p.ground && !p.dodged) {
        p.buffer = null; p.dodged = true
        const up = i.down - i.up, len = Math.hypot(side, up) || 1
        p.h = side / len * s.air_dodge_speed; p.v = up / len * s.air_dodge_speed; this.set('airdodge')
      }
    }
    if (p.state === 'attack') return this.attack(i, side, edge)
    if (p.state === 'squat') {
      p.h -= Math.sign(p.h) * Math.min(Math.abs(p.h), s.ground_friction)
      if (p.t > s.jump_start_time) { p.ground = false; p.v = -(i.jump ? s.jump_speed : s.short_hop_speed); p.h = clamp(p.h + side * 2, -s.max_jump_hsp, s.max_jump_hsp); this.set('air') }
    } else if (['land', 'prat_land', 'waveland', 'lag'].includes(p.state)) {
      const f = p.state === 'waveland' ? s.wave_friction : s.ground_friction
      p.h -= Math.sign(p.h) * Math.min(Math.abs(p.h), f)
      if (p.t >= p.until) this.set('idle')
    } else if (p.ground) this.walk(i, side)
    else this.drift(i, side, edge)
    this.travel()
  }
  walk(i, side) {
    const p = this.p, s = this.s
    if (i.down) { if (p.state !== 'crouch') this.set('crouch'); side = 0 } else if (p.state === 'crouch') this.set('idle')
    if (!side) {
      if (p.state === 'run') p.h *= s.dash_stop_percent
      if (p.state !== 'idle' && p.state !== 'crouch') this.set('idle')
      p.h -= Math.sign(p.h) * Math.min(Math.abs(p.h), s.ground_friction)
      return
    }
    if (i.walk) { if (p.state !== 'walk') this.set('walk'); p.dir = side; p.h = clamp(p.h + side * s.walk_accel, -s.walk_speed, s.walk_speed); return }
    if (p.state === 'run' && side !== p.dir) { p.h += side * s.dash_turn_accel; if (Math.sign(p.h) === side) p.dir = side; return }
    if (p.state !== 'run' && (p.state !== 'dash' || side !== p.dir)) { p.dir = side; this.set('dash') }
    if (p.state === 'dash') { p.h = side * s.initial_dash_speed; if (p.t >= s.initial_dash_time) this.set('run') }
    if (p.state === 'run') p.h = side * s.dash_speed
  }
  drift(i, side, edge, grav = this.s.gravity_speed, frict = this.s.air_friction) {
    const p = this.p, s = this.s
    if (p.state === 'airdodge') { if (p.t > 8) { p.h *= .85; p.v *= .85 } if (p.t > 22) this.set('air'); return }
    const accel = s.air_accel * (p.state === 'pratfall' ? s.prat_fall_accel : 1)
    if (side && (Math.abs(p.h) < s.air_max_speed || Math.sign(p.h) !== side)) p.h = clamp(p.h + side * accel, -Math.max(s.air_max_speed, Math.abs(p.h)), Math.max(s.air_max_speed, Math.abs(p.h)))
    else if (!side) p.h -= Math.sign(p.h) * Math.min(Math.abs(p.h), frict)
    if (edge?.down && p.v > 0) p.v = s.fast_fall
    else if (p.v < s.max_fall) p.v = Math.min(s.max_fall, p.v + grav)
  }
  attack(i, side, edge) {
    const p = this.p, s = this.s, g = p.g, w = g.windows[p.win]
    p.now = { win: p.win, f: p.wt, g }
    const typeH = w.AG_WINDOW_HSPEED_TYPE || 0, typeV = w.AG_WINDOW_VSPEED_TYPE || 0
    const grav = g.attack.AG_USES_CUSTOM_GRAVITY ? w.AG_WINDOW_CUSTOM_GRAVITY || 0 : s.gravity_speed, custom = w.AG_WINDOW_HAS_CUSTOM_FRICTION
    if (p.ground) p.h -= Math.sign(p.h) * Math.min(Math.abs(p.h), custom ? w.AG_WINDOW_CUSTOM_GROUND_FRICTION || 0 : s.ground_friction)
    else this.drift(i, side, edge, grav, custom ? w.AG_WINDOW_CUSTOM_AIR_FRICTION || 0 : s.air_friction)
    if (typeH === 1 && w.AG_WINDOW_HSPEED !== undefined) p.h = w.AG_WINDOW_HSPEED * p.dir
    if (typeV === 1 && w.AG_WINDOW_VSPEED !== undefined) p.v = w.AG_WINDOW_VSPEED
    for (const [n, b] of g.boxes.entries()) if (b.HG_HITBOX_TYPE === 2 && b.HG_WINDOW === p.win + 1 && b.HG_WINDOW_CREATION_FRAME === p.wt) this.shots.push({ b, n, x: p.x + b.HG_HITBOX_X * p.dir, y: p.y + b.HG_HITBOX_Y, h: (b.HG_PROJECTILE_HSPEED || 0) * p.dir, v: b.HG_PROJECTILE_VSPEED || 0, t: 0, dir: p.dir })
    this.travel()
    if (p.state !== 'attack') return
    const stopHere = g.chain?.includes(p.win + 1)
    if (edge.attack && (stopHere || w.AG_WINDOW_CANCEL_TYPE === 1)) p.chained = true
    if (edge.special && w.AG_WINDOW_CANCEL_TYPE === 2) p.chained = true
    if (p.chained && p.wt + 1 >= (w.AG_WINDOW_CANCEL_FRAME || 0) && (stopHere || w.AG_WINDOW_CANCEL_TYPE)) return this.next(true)
    const len = Math.floor(w.AG_WINDOW_LENGTH * (w.AG_WINDOW_HAS_WHIFFLAG && !p.hit ? 1.5 : 1))
    if (++p.wt < len) return
    if (g.attack.AG_STRONG_CHARGE_WINDOW === p.win + 1 && i.strong && p.charge < 60) { p.charge++; p.wt = len - 1; return }
    const type = w.AG_WINDOW_TYPE || 0
    if (type === 7) { p.slot = null; if (p.ground) { p.until = s.prat_land_time; this.set('prat_land') } else this.set('pratfall'); return }
    if ((type === 9 || type === 10) && !(type === 10 && p.ground) && p.t < 600) { p.wt = 0; return }
    this.next(false)
  }
  next(chained) {
    const p = this.p
    if (p.win + 1 >= p.g.windows.length || (p.g.chain?.includes(p.win + 1) && !chained)) { p.slot = null; return this.set(p.ground ? 'idle' : 'air') }
    p.chained = false; p.win++; this.enter()
  }
  travel() {
    const p = this.p, st = this.stage, was = p.y
    p.x += p.h; if (!p.ground) p.y += p.v
    const over = Math.abs(p.x) <= st.half
    if (p.ground && !over) {
      if (p.state === 'attack' && !p.g.attack.AG_OFF_LEDGE) { p.x = clamp(p.x, -st.half, st.half); p.h = 0 }
      else { p.ground = false; p.v = 0; if (p.state !== 'attack') this.set('air') }
    } else if (!p.ground && over && was <= 0 && p.y >= 0 && p.v >= 0) this.land()
    else if (!over && p.y > 0 && Math.abs(p.x) < st.half + 4) p.x = Math.sign(p.x) * (st.half + 4)
    if (Math.abs(p.x) > st.half + st.side || p.y > st.bottom || p.y < -st.top) { this.falls++; Object.assign(p, { x: -80, y: -200, h: 0, v: 0, ground: false, slot: null, jumps: 0, usedUp: false }); this.set('air') }
  }
  land() {
    const p = this.p, s = this.s, from = p.state
    Object.assign(p, { y: 0, v: 0, ground: true, jumps: 0, usedUp: false, dodged: false })
    if (from === 'attack') {
      const a = p.g.attack, type = p.g.windows[p.win].AG_WINDOW_TYPE
      if (type === 8 || type === 10) { this.next(false); return }
      if (a.AG_CATEGORY !== 1 || !a.AG_HAS_LANDING_LAG) return
      p.until = Math.floor(a.AG_LANDING_LAG * (p.hit ? 1 : 1.5)); p.slot = null; this.set('lag')
    } else if (from === 'airdodge') { p.h *= s.wave_land_adj; p.until = s.wave_land_time; this.set('waveland') }
    else { p.until = from === 'pratfall' ? s.prat_land_time : s.land_time; this.set(from === 'pratfall' ? 'prat_land' : 'land') }
  }
  // Boxes alive on the frame just played.
  active() {
    const p = this.p, now = p.now
    if (!now) return []
    return now.g.boxes.map((b, n) => ({ b, n, x: p.x + b.HG_HITBOX_X * p.dir, y: p.y + b.HG_HITBOX_Y })).filter(({ b }) => b.HG_HITBOX_TYPE === 1 && b.HG_WINDOW === now.win + 1 && now.f >= b.HG_WINDOW_CREATION_FRAME && now.f < b.HG_WINDOW_CREATION_FRAME + b.HG_LIFETIME)
  }
  moveShots() {
    for (const o of this.shots) {
      o.t++; o.x += o.h; o.y += o.v; o.v += o.b.HG_PROJECTILE_GRAVITY || 0
      if (Math.abs(o.x) < this.stage.half && o.y > 0) { const g = o.b.HG_PROJECTILE_GROUND_BEHAVIOR || 0; if (g === 0) o.t = 1e9; else if (g === 2) { o.y = 0; o.v = -o.v } }
    }
    this.shots = this.shots.filter(o => o.t <= o.b.HG_LIFETIME)
  }
  touches(o) {
    const d = this.d, b = o.b, hw = this.size.w / 2, left = d.x - hw, right = d.x + hw, top = d.y - this.size.h
    if (b.HG_SHAPE === 0) { const nx = (clamp(o.x, left, right) - o.x) / (b.HG_WIDTH / 2), ny = (clamp(o.y, top, d.y) - o.y) / (b.HG_HEIGHT / 2); return nx * nx + ny * ny <= 1 }
    return o.x + b.HG_WIDTH / 2 > left && o.x - b.HG_WIDTH / 2 < right && o.y + b.HG_HEIGHT / 2 > top && o.y - b.HG_HEIGHT / 2 < d.y
  }
  contact() {
    const p = this.p, d = this.d
    if (d.lock > 0) { d.lock--; return }
    const ground = b => !b.HG_GROUNDEDNESS || (b.HG_GROUNDEDNESS === 1) === d.ground
    const strike = this.active().filter(o => ground(o.b) && !(o.b.HG_HITBOX_GROUP === -1 ? p.groups.has(100 + o.n) : p.groups.has(o.b.HG_HITBOX_GROUP)) && this.touches(o)).sort((a, b) => b.b.HG_PRIORITY - a.b.HG_PRIORITY)[0]
    if (strike) {
      p.groups.add(strike.b.HG_HITBOX_GROUP === -1 ? 100 + strike.n : strike.b.HG_HITBOX_GROUP)
      p.hit = true; this.hurt(strike.b, p.dir, p.slot, p.x); p.stop = hitpause(strike.b, d.pct)
      if (d.lock) return
    }
    for (const o of this.shots) if (!o.done && o.t > 0 && ground(o.b) && this.touches(o)) { o.done = true; this.hurt(o.b, o.dir, 'projectile', o.x); if (!o.b.HG_PROJECTILE_ENEMY_BEHAVIOR) o.t = 1e9 }
  }
  hurt(b, dir, slot, from) {
    const d = this.d
    const before = d.stun > 0
    d.combo = before ? d.combo + 1 : 1; d.comboDamage = (before ? d.comboDamage : 0) + b.HG_DAMAGE
    d.pct += b.HG_DAMAGE
    const kb = knockback(b, d.pct, this.targetAdj), a = launchAngle(b, d.ground) * Math.PI / 180
    if ([3, 6, 8].includes(b.HG_ANGLE_FLIPPER)) dir = Math.sign(d.x - from) || dir
    d.h = Math.cos(a) * kb * dir; d.v = -Math.sin(a) * kb
    if (d.ground && d.v > 0) d.v = -d.v * .8
    d.stun = hitstun(b, d.pct, this.targetAdj); d.stop = Math.max(0, hitpause(b, d.pct) + (b.HG_EXTRA_HITPAUSE || 0)); d.flash = 6; d.lock = b.HG_HIT_LOCKOUT || 0
    if (b.HG_VISUAL_EFFECT?.effect) this.sparks.push({ name: b.HG_VISUAL_EFFECT.effect, x: d.x, y: d.y - this.size.h / 2, dir, at: this.frame })
    if (this.sparks.length > 12) this.sparks.shift()
    if (d.v < 0) d.ground = false
    this.log.unshift({ frame: this.frame, slot, damage: b.HG_DAMAGE, pct: d.pct, kb: Math.round(kb * 10) / 10, stun: d.stun, combo: d.combo })
    this.log.length = Math.min(this.log.length, 8)
  }
  target() {
    const d = this.d, st = this.stage
    if (d.flash) d.flash--
    if (d.stop > 0) { d.stop--; return }
    if (d.ground) { d.h -= Math.sign(d.h) * Math.min(Math.abs(d.h), .5); d.x += d.h; if (Math.abs(d.x) > st.half) d.ground = false }
    else {
      d.x += d.h; d.y += d.v; d.h -= Math.sign(d.h) * Math.min(Math.abs(d.h), DUMMY.air_friction)
      if (d.v < DUMMY.max_fall) d.v = Math.min(DUMMY.max_fall, d.v + DUMMY.hitstun_grav)
      if (Math.abs(d.x) <= st.half && d.y >= 0 && d.y - d.v <= 1 && d.v >= 0) { d.y = 0; d.v = 0; d.ground = true; d.stun = Math.min(d.stun, 12) }
    }
    if (d.stun > 0 && --d.stun === 0 && this.hold !== null) d.pct = this.hold
    if (Math.abs(d.x) > st.half + st.side || d.y > st.bottom || d.y < -st.top) {
      if (this.log[0]) { this.kos++; this.lastKo = { slot: this.log[0].slot, pct: d.pct } }
      Object.assign(d, { x: 60, y: -160, h: 0, v: 0, pct: this.hold ?? 0, stun: 0, stop: 0, ground: false, combo: 0 })
    }
  }
}

/* ---------- stand-in art ---------- */
// A plain jointed mannequin, drawn on half-size pixels and doubled. It shows timing and reach until real art replaces it.
export const CELL = { w: 176, h: 152, ox: 88, oy: 124 }
const BODY = [150, 158, 170], BACK = [112, 119, 131], LINE = [30, 33, 41], JOINT = [205, 211, 220], LIMB = [236, 170, 84]
function poseOf(name, f, n, g) {
  const u = n > 1 ? f / (n - 1) : 0, c = Math.sin(f / n * Math.PI * 2), q = Math.cos(f / n * Math.PI * 2)
  const p = { crouch: 0, lean: 0, spin: 0, lift: 0, fh: [7, -15], bh: [-5, -14], ff: [4, 0], bf: [-4, 0] }
  const set = o => Object.assign(p, o)
  if (g) {
    const w = g.windows.findIndex(w => f >= w.AG_WINDOW_ANIM_FRAME_START && f < w.AG_WINDOW_ANIM_FRAME_START + w.AG_WINDOW_ANIM_FRAMES) + 1 || 1
    const first = g.boxes.length ? Math.min(...g.boxes.map(b => b.HG_WINDOW)) : Infinity, now = g.boxes.filter(b => b.HG_WINDOW === w), next = g.boxes.filter(b => b.HG_WINDOW > w).sort((a, b) => a.HG_WINDOW - b.HG_WINDOW)
    const b = now[0] || next[0] || g.boxes.at(-1), air = g.attack.AG_CATEGORY === 1
    if (air) set({ ff: [5, -4], bf: [-4, -6], lift: 0 })
    if (b) {
      const tx = b.HG_HITBOX_X / 2, ty = b.HG_HITBOX_Y / 2, low = ty > -12, a = Math.atan2(ty + (low ? 13 : 22), tx), r = clamp(Math.hypot(tx, ty + (low ? 13 : 22)), 6, low ? 20 : 17), k = now.length ? 1 : w < first ? -.35 : .45
      const pt = [Math.cos(a) * r * k, (low ? -13 : -22) + Math.sin(a) * r * k]
      if (low) p.ff = [pt[0], Math.min(0, pt[1])]; else p.fh = pt
      set({ lean: clamp(Math.cos(a) * 4 * k, -4, 4), crouch: now.length ? 1 : 2, strike: now.length ? (low ? 'ff' : 'fh') : null })
    }
    return p
  }
  const walk = (reach, rise) => set({ ff: [c * reach, -Math.max(0, q) * rise], bf: [-c * reach, -Math.max(0, -q) * rise], fh: [-c * reach * .7 + 2, -15], bh: [c * reach * .7, -15], crouch: Math.abs(c) })
  if (name === 'idle') set({ crouch: c > 0 ? 1 : 0 })
  else if (name === 'walk') walk(6, 3)
  else if (name === 'dash') { walk(10, 5); p.lean = 4 }
  else if (name === 'dashstart') set({ lean: 4, crouch: 3, ff: [7, 0], bf: [-9, 0] })
  else if (name === 'dashstop' || name === 'dashturn' || name === 'walkturn') set({ lean: -3, crouch: 2, ff: [7, 0] })
  else if (['jumpstart', 'land', 'landinglag', 'waveland', 'crouch'].includes(name)) set({ crouch: name === 'jumpstart' ? 5 : 8, lean: 2, ff: [6, 0], bf: [-6, 0], fh: [8, -9], bh: [-6, -9] })
  else if (name === 'jump') set({ ff: [3, -4 + u * 3], bf: [-4, -2 - u * 3], fh: [8, -22 + u * 4], bh: [-8, -20 + u * 4] })
  else if (name === 'doublejump' || name === 'tech' || name.startsWith('roll')) set({ spin: u * Math.PI * 2 * (name === 'roll_backward' ? -1 : 1), crouch: 7, lift: name === 'doublejump' ? 6 : 2, ff: [4, -4], bf: [-3, -4], fh: [6, -9], bh: [-4, -9] })
  else if (name === 'walljump') set({ ff: [-7, -4], bf: [-7, -9], fh: [7, -22], lean: 3 })
  else if (name === 'airdodge') set({ crouch: 4, ff: [4, -5], bf: [-4, -6], fh: [4, -18], bh: [-3, -18], fade: f > 0 && f < n - 2 })
  else if (name === 'pratfall') set({ fh: [9, -27], bh: [-9, -27 + f], ff: [4, -3], bf: [-5, -5], lean: -2 })
  else if (name === 'parry') set({ fh: [9, -22], bh: [7, -17], crouch: 2 })
  else if (/hurt/.test(name)) set({ lean: -6, fh: [6, -24], bh: [-11, -20], ff: [8, -3], bf: [-1, -2] })
  return p
}
function mannequin(buf, W, H, ox, oy, pose, scale = 1) {
  const s = scale, ink = new Uint8Array(W * H)
  const put = (x, y, c, k) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) { const i = y * W + x; ink[i] = k; buf.set([...c, 255], i * 4) } }
  const disc = (x, y, r, c, k) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if ((i + .5 - x) ** 2 + (j + .5 - y) ** 2 <= r * r) put(i, j, c, k) }
  const cx = ox, cy = oy - (14 + pose.lift) * s, co = Math.cos(pose.spin), si = Math.sin(pose.spin)
  const T = ([x, y]) => { const a = ox + x * s, b = oy + (y - pose.lift) * s, dx = a - cx, dy = b - cy; return [cx + dx * co - dy * si, cy + dx * si + dy * co] }
  const limb = (a, b, r, c, k) => { const p = T(a), q = T(b), n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1])) + 1; for (let i = 0; i <= n; i++) disc(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, r * s, c, k) }
  const joint = (a, b, len, bend) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(.01, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, len * len / 4 - d * d / 4)) * bend; return [a[0] + dx / 2 - dy / d * h, a[1] + dy / 2 + dx / d * h] }
  const hip = [0, -12 + pose.crouch * .7], neck = [pose.lean, -21 + pose.crouch], head = [pose.lean * 1.3 + 1, -26 + pose.crouch]
  const leg = (foot, c, k) => { const knee = joint(hip, foot, 13, -1); limb(hip, knee, 2, c, k); limb(knee, [foot[0], foot[1] - 1], 1.8, c, k); limb([foot[0], foot[1] - 1], [foot[0] + 2, foot[1] - 1], 1.4, c, k) }
  const arm = (hand, c, k) => { const el = joint(neck, hand, 14, 1); limb(neck, el, 1.7, c, k); limb(el, hand, 1.6, c, k); limb(hand, hand, 2.2, c, k) }
  arm([pose.bh[0], pose.bh[1] + pose.crouch * .6], BACK, 1); leg(pose.bf, BACK, 2)
  limb(hip, neck, 3.4, BODY, 3); limb(head, head, 4.4, JOINT, 4); limb([head[0] + 2.5, head[1] - .5], [head[0] + 2.5, head[1] + .5], .8, LINE, 4)
  leg(pose.ff, pose.strike === 'ff' ? LIMB : BODY, 5)
  arm(pose.strike === 'fh' ? pose.fh : [pose.fh[0], pose.fh[1] + pose.crouch * .6], pose.strike === 'fh' ? LIMB : BODY, 6)
  const edge = []
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!ink[y * W + x] && ((x && ink[y * W + x - 1]) || (x < W - 1 && ink[y * W + x + 1]) || (y && ink[(y - 1) * W + x]) || (y < H - 1 && ink[(y + 1) * W + x]))) edge.push(y * W + x)
  for (const i of edge) buf.set([...LINE, 255], i * 4)
  if (pose.fade) for (let i = 3; i < buf.length; i += 4) if (buf[i]) buf[i] = 130
}
function double(src, w, h) {
  const out = new Uint8ClampedArray(w * h * 16)
  for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) { const a = ((y >> 1) * w + (x >> 1)) * 4; out.set(src.subarray(a, a + 4), (y * w * 2 + x) * 4) }
  return out
}
export function standInFrame(name, f, n, g) {
  const w = CELL.w / 2, h = CELL.h / 2, buf = new Uint8ClampedArray(w * h * 4)
  if (name === 'plat') { for (let x = 24; x < 64; x++) for (let y = 62; y < 66; y++) buf.set([...(y === 62 ? JOINT : BACK), 255], (y * w + x) * 4) } else mannequin(buf, w, h, CELL.ox / 2, CELL.oy / 2, poseOf(name, f, n, g))
  return double(buf, w, h)
}
export function standInStrip(name, n, g, mask) {
  const out = new Uint8ClampedArray(CELL.w * n * CELL.h * 4)
  for (let f = 0; f < n; f++) {
    const one = standInFrame(name, f, n, g)
    if (mask) for (let i = 0; i < one.length; i += 4) if (one[i + 3]) one.set([0, 255, 0, 255], i)
    for (let y = 0; y < CELL.h; y++) out.set(one.subarray(y * CELL.w * 4, (y + 1) * CELL.w * 4), (y * CELL.w * n + f * CELL.w) * 4)
  }
  return { w: CELL.w * n, h: CELL.h, data: out }
}
export function standInUi(name) {
  const [w, h] = UI_IMAGES[name], data = new Uint8ClampedArray(w * h * 4), clear = ['hud', 'hurt', 'icon', 'offscreen'].includes(name)
  const s = name === 'icon' ? .9 : Math.max(1, Math.floor(Math.min(w / 30, h / (name === 'result_small' ? 18 : 34))))
  mannequin(data, w, h, w / 2, name === 'icon' ? 30 : name === 'hud' || name === 'hurt' || name === 'offscreen' || name === 'result_small' ? 34 * s - 2 : h * .94, poseOf(name === 'hurt' ? 'hurt' : 'idle', 0, 4), s)
  if (!clear) for (let i = 0; i < data.length; i += 4) if (!data[i + 3]) data.set([44, 50, 62, 255], i)
  return { w, h, data }
}

/* ---------- PNG and ZIP ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c } return t })()
export const crc32 = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0 }
const text = s => new TextEncoder().encode(s)
// deflate: async function returning a zlib stream. The page uses CompressionStream and the command line uses node:zlib.
export async function png({ w, h, data }, deflate) {
  const raw = new Uint8Array((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) raw.set(data.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1)
  const head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, w); v.setUint32(4, h); head.set([8, 6, 0, 0, 0], 8)
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])]
  for (const [tag, body] of [['IHDR', head], ['IDAT', await deflate(raw)], ['IEND', new Uint8Array()]]) {
    const b = new Uint8Array(12 + body.length), d = new DataView(b.buffer)
    d.setUint32(0, body.length); b.set(text(tag), 4); b.set(body, 8); d.setUint32(8 + body.length, crc32(b.subarray(4, 8 + body.length))); parts.push(b)
  }
  return join(parts)
}
const join = parts => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length } return out }
export function pngSize(b) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength)
  if (b.length < 45 || d.getUint32(0) !== 0x89504e47 || d.getUint32(12) !== 0x49484452) throw Error('Not a PNG file')
  return { w: d.getUint32(16), h: d.getUint32(20) }
}
export function zip(files) {
  const body = [], index = []
  let at = 0
  for (const [name, value] of files) {
    const n = text(name), data = typeof value === 'string' ? text(value) : value, crc = crc32(data)
    const head = (sig, extra) => { const b = new Uint8Array(extra), d = new DataView(b.buffer), o = sig === 0x02014b50 ? 2 : 0; d.setUint32(0, sig, true); if (o) d.setUint16(4, 20, true); d.setUint16(4 + o, 20, true); d.setUint16(6 + o, 0x800, true); d.setUint16(12 + o, 0x21, true); d.setUint32(14 + o, crc, true); d.setUint32(18 + o, data.length, true); d.setUint32(22 + o, data.length, true); d.setUint16(26 + o, n.length, true); if (o) d.setUint32(42, at, true); return b }
    const local = head(0x04034b50, 30)
    index.push(head(0x02014b50, 46), n); body.push(local, n, data); at += 30 + n.length + data.length
  }
  const dir = join(index), end = new Uint8Array(22), d = new DataView(end.buffer)
  d.setUint32(0, 0x06054b50, true); d.setUint16(8, files.length, true); d.setUint16(10, files.length, true); d.setUint32(12, dir.length, true); d.setUint32(16, at, true)
  return join([...body, dir, end])
}
export async function unzip(b, inflateRaw) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), out = new Map()
  let e = b.length - 22
  while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0) throw Error('Not a ZIP file')
  let at = d.getUint32(e + 16, true), total = 0
  const count = d.getUint16(e + 10, true)
  if (count > 2000) throw Error('Too many files in that ZIP')
  for (let i = 0; i < count; i++) {
    const method = d.getUint16(at + 10, true), size = d.getUint32(at + 20, true), full = d.getUint32(at + 24, true), n = d.getUint16(at + 28, true), skip = d.getUint16(at + 30, true) + d.getUint16(at + 32, true), local = d.getUint32(at + 42, true)
    const name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + n)), start = local + 30 + d.getUint16(local + 26, true) + d.getUint16(local + 28, true)
    at += 46 + n + skip
    if (name.endsWith('/') || name.startsWith('/') || name.split(/[\\/]/).includes('..')) continue
    if ((total += full) > 2e8) throw Error('That ZIP is too large')
    const data = b.subarray(start, start + size)
    out.set(name, method === 0 ? data : await inflateRaw(data))
  }
  return out
}

/* ---------- a folder the game can read ---------- */
export const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'fighter'
const quote = s => String(s ?? '').replace(/"/g, "'").replace(/\s+/g, ' ').trim()
export const artName = file => { const m = /^([a-z][a-z0-9_]*?)(?:_strip([1-9]\d*))?\.png$/.exec(file); return m && { name: m[1], frames: Number(m[2] || 1), strip: !!m[2] } }

function configIni(d) {
  const c = d.config || {}, bg = Array.isArray(c.bg) && c.bg.length === 3 ? c.bg : null
  const rows = [['name', d.name], ['author', c.author], ['type', 0], ['description', c.description], ['major version', c.version || 1], ['minor version', 0], ['url', ''], ['finished', 0], ['plural', c.plural ? 1 : 0], ['info1', c.info1], ['info2', c.info2], ['info3', c.info3], ['bg color', bg ? 'custom' : 'none']]
  if (bg) ['red', 'green', 'blue'].forEach((k, i) => rows.push(['bg ' + k, bg[i]]))
  return '[general]\r\n' + rows.map(([k, v]) => `${k}="${quote(v)}"`).join('\r\n') + '\r\n'
}
function initGml(d, stats, standIns, frames, effects) {
  const note = k => standIns.includes(k) ? ' // stand-in: cast middle value' : ''
  const split = n => n >= 3 ? [1, n - 2, 1] : [1, 1, 1]
  const out = ['// Generated by Fighter Studio from fighter.json. Put lasting custom code in the project folder under custom/scripts.', '', 'hurtbox_spr = asset_get("ex_guy_hurt_box");', 'crouchbox_spr = asset_get("ex_guy_crouch_box");', 'air_hurtbox_spr = -1;', 'hitstun_hurtbox_spr = -1;', '', `char_height = ${d.body?.height || 59};`]
  for (const k of ['idle', 'crouch', 'walk', 'dash', 'pratfall']) out.push(`${k}_anim_speed = ${stats[k + '_anim_speed']};`)
  let group = ''
  for (const [k, v] of Object.entries(STATS)) { if (v[4] !== group) out.push('', `// ${group = v[4]}`); out.push(`${k} = ${stats[k]};${note(k)}`) }
  out.push(`roll_backward_max = ${stats.roll_forward_max};`, '', '// Documented settings the planner does not ask about')
  for (const k of Object.keys(FIXED)) if (!k.endsWith('anim_speed') && !k.startsWith('bubble')) out.push(`${k} = ${stats[k]};`)
  const c = split(frames('crouch')); out.push('', '// Drawings in each part of an animation', `crouch_startup_frames = ${c[0]};`, `crouch_active_frames = ${c[1]};`, `crouch_recovery_frames = ${c[2]};`)
  for (const [k, a] of [['dodge', 'parry'], ['techroll', 'roll_forward'], ['air_dodge', 'airdodge'], ['roll_forward', 'roll_forward'], ['roll_back', 'roll_backward']]) split(frames(a)).forEach((n, i) => out.push(`${k}_${['startup', 'active', 'recovery'][i]}_frames = ${n};`))
  out.push('wall_frames = 1;', `tech_active_frames = ${Math.max(1, frames('tech') - 1)};`, 'tech_recovery_frames = 1;', '', '// Built-in sounds', ...Object.entries(SOUNDS).map(([k, v]) => `${k} = asset_get("${v}");`), '', `bubble_x = ${stats.bubble_x};`, `bubble_y = ${stats.bubble_y};`)
  if (effects.length) out.push('', '// Hit effects, and how many game frames each one lasts', ...effects.map(([n, t]) => `vfx_${n} = hit_fx_create(sprite_get("${n}"), ${t});`))
  return out.join('\n') + '\n'
}
export function colorsGml(d) {
  const shades = d.palette?.shades || []
  if (!shades.length) return '// No palettes chosen yet.\n'
  const count = Math.max(...shades.map(s => s.colors.length)), out = count > 6 ? [`set_num_palettes(${count});`, ''] : []
  shades.slice(0, 8).forEach((s, i) => {
    out.push(`// ${quote(s.name) || 'Shade ' + (i + 1)}`)
    s.colors.slice(0, 16).forEach((c, j) => c && out.push(`set_color_profile_slot(${j}, ${i}, ${c.map(v => clamp(Math.round(v), 0, 255)).join(', ')});`))
    out.push(`set_color_profile_slot_range(${i}, ${s.range.map(v => clamp(Math.round(v), 0, 360)).join(', ')});`, '')
  })
  return out.join('\n')
}
export function rgbToHsv([r, g, b]) { const m = Math.max(r, g, b), d = m - Math.min(r, g, b); let h = d ? m === r ? (g - b) / d % 6 : m === g ? (b - r) / d + 2 : (r - g) / d + 4 : 0; return [(h * 60 + 360) % 360, m ? d / m * 100 : 0, m / 2.55] }
export function hsvToRgb([h, s, v]) { s = clamp(s, 0, 100) / 100; v = clamp(v, 0, 100) * 2.55; const f = n => { const k = (n + ((h % 360) + 360) % 360 / 60) % 6; return Math.round(v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) }; return [f(5), f(3), f(1)] }
// Preview of the game's rule: a pixel inside a shade's range shifts by the distance between the two main colors.
export function recolor(data, palette, slot) {
  if (!slot || !palette?.shades?.length) return data
  const sets = palette.shades.filter(s => s.colors[0] && s.colors[slot]).map(s => ({ a: rgbToHsv(s.colors[0]), b: rgbToHsv(s.colors[slot]), r: s.range })), seen = new Map()
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    const key = data[i] << 16 | data[i + 1] << 8 | data[i + 2]
    if (!seen.has(key)) {
      const c = rgbToHsv([data[i], data[i + 1], data[i + 2]])
      const s = sets.find(({ a, r }) => { const h = Math.abs(a[0] - c[0]); return Math.min(h, 360 - h) <= r[0] && Math.abs(a[1] - c[1]) <= r[1] && Math.abs(a[2] - c[2]) <= r[2] })
      seen.set(key, s ? hsvToRgb(c.map((v, n) => v + s.b[n] - s.a[n])) : null)
    }
    const to = seen.get(key)
    if (to) data.set(to, i)
  }
  return data
}
function attackUpdate(chains) {
  const out = ['// Generated by Fighter Studio.']
  for (const [slot, g] of chains) {
    out.push('', `// ${LABEL[slot]}: stop here unless attack is pressed again.`, `if (attack == AT_${slot.toUpperCase()} && (${g.chain.map(n => `window == ${n}`).join(' || ')})) {`, '    if (window_timer >= get_window_value(attack, window, AG_WINDOW_LENGTH) - 1 && !attack_pressed) {', '        attack_end();', '        set_state(free ? PS_IDLE_AIR : PS_IDLE);', '    }', '}')
  }
  return out.join('\n') + '\n'
}

// art: Map of file name to PNG bytes. custom: Map of relative path to contents, copied last so hand-written work wins.
export async function buildFighter(project, cast, { art = new Map(), custom = new Map(), deflate, fields } = {}) {
  const d = normalize(project), files = new Map(), errors = [], standIns = [], notes = [], used = {}
  if (!d.name.trim()) errors.push('Give the fighter a name')
  if (!d.idea.trim()) notes.push('The idea is empty. The assistant’s planning tools need one line there')
  for (const [file, bytes] of art) {
    const a = artName(file)
    if (!a) { errors.push(`${file}: name art like idle_strip8.png, in lowercase`); continue }
    let size
    try { size = pngSize(bytes) } catch (e) { errors.push(`${file}: ${e.message}`); continue }
    if (UI_IMAGES[a.name] && !a.strip) {
      const [w, h] = UI_IMAGES[a.name], fine = a.name === 'preview' ? size.w * 9 === size.h * 16 : size.w === w && size.h === h
      if (!fine) errors.push(`${file} is ${size.w}×${size.h}. The game expects ${a.name === 'preview' ? 'a 16:9 image' : w + '×' + h}`)
      files.set(a.name + '.png', bytes); used['ui:' + a.name] = true
      continue
    }
    if (size.w % a.frames) { errors.push(`${file}: ${size.w} pixels do not divide into ${a.frames} equal drawings`); continue }
    if (used[a.name]) { errors.push(`Two strips share the name ${a.name}`); continue }
    used[a.name] = { frames: a.frames, w: size.w / a.frames, h: size.h, file, bytes }
    files.set('sprites/' + file, bytes)
  }
  for (const name of Object.keys(UI_IMAGES)) if (!used['ui:' + name]) { files.set(name + '.png', await png(standInUi(name), deflate)); standIns.push(`${name}.png`) }
  const origins = [], origin = name => d.art?.origins?.[name] || d.art?.origins?.default
  const place = name => { const u = used[name], o = origin(name) || [Math.floor(u.w / 2), u.h - 1]; if (!origin(name)) notes.push(`${name}: origin guessed at the bottom middle. Set it in the Art tab`); origins.push([name, ...o]) }
  const draw = async (name, n, g, mask) => { files.set(`sprites/${name}_strip${n}.png`, await png(standInStrip(name.replace(/_hurt$/, ''), n, g, mask), deflate)); origins.push([name, CELL.ox, CELL.oy]) }
  for (const [name, n] of Object.entries(ANIMS)) if (used[name]) place(name); else { await draw(name, n); standIns.push(`${name} animation`) }
  for (const name of OPTIONAL_ANIMS) if (used[name]) place(name)
  const chains = [], shots = new Set(), sparks = new Map()
  for (const slot of SLOTS) {
    const m = d.moves[slot], custom_ = custom.has(`scripts/attacks/${slot}.gml`), issues = moveProblems(slot, m, fields)
    if (issues.length) { errors.push(...issues.map(t => `${LABEL[slot]} ${t}`)); continue }
    let g = moveGrid(slot, m)
    if (!g && !custom_) {
      g = fromCounts(slot, [10, 1, 10], [1, 1, 1]); standIns.push(`${LABEL[slot]} (${m.mode === 'undecided' ? 'undecided' : m.mode + ', no script found'}): a harmless pose with no hitbox`)
    }
    const n = g ? poseCount(g) : used[slot]?.frames || 3
    if (g) files.set(`scripts/attacks/${slot}.gml`, (m.mode === 'grid' || m.mode === 'simple' ? `// ${quote(m.action) || LABEL[slot]}\n` : '// Stand-in. This move is not designed yet.\n') + gridGml(slot, g) + '\n')
    if (g?.chain?.length) chains.push([slot, g])
    if (m.mode === 'grid' && slot !== 'taunt' && !g.boxes.length) notes.push(`${LABEL[slot]} has no hitbox`)
    if (m.mode === 'grid') g.boxes.forEach((b, i) => { if (!b.HG_DAMAGE && !b.HG_BASE_KNOCKBACK) notes.push(`${LABEL[slot]}: hitbox ${i + 1} has no damage and no knockback`) })
    for (const b of g?.boxes || []) {
      if (b.HG_PROJECTILE_SPRITE) shots.add(b.HG_PROJECTILE_SPRITE.sprite)
      for (const k of ['HG_VISUAL_EFFECT', 'HG_PROJECTILE_DESTROY_EFFECT']) {
        const e = b[k]?.effect
        if (!e || sparks.has(e)) continue
        if (!used[e]) { errors.push(`${LABEL[slot]} uses the effect ${e}, but there is no ${e} strip in the art`); continue }
        if (!d.effects?.[e]?.length) notes.push(`${e}: no effect length set, so each drawing shows for 3 frames`)
        sparks.set(e, d.effects?.[e]?.length || used[e].frames * 3)
      }
    }
    if (used[slot]) {
      if (used[slot].frames !== n && g) errors.push(`${LABEL[slot]} uses ${n} drawings but ${used[slot].file} has ${used[slot].frames}`)
      place(slot)
      const h = used[slot + '_hurt']
      if (!h) { files.set(`sprites/${slot}_hurt_strip${used[slot].frames}.png`, used[slot].bytes); origins.push([slot + '_hurt', ...origins.at(-1).slice(1)]); notes.push(`${LABEL[slot]}: no hurt mask, so the whole drawing can be hit, weapon and effects included`) }
      else { if (h.frames !== used[slot].frames || h.w !== used[slot].w || h.h !== used[slot].h) errors.push(`${LABEL[slot]}: the hurt mask does not match the art strip`); origins.push([slot + '_hurt', ...(origin(slot + '_hurt') || origins.at(-1).slice(1))]) }
    } else { await draw(slot, n, g || fromCounts(slot, [1, 1, 1], [1, 1, 1])); await draw(slot + '_hurt', n, g || fromCounts(slot, [1, 1, 1], [1, 1, 1]), true); if (m.mode === 'grid' || m.mode === 'simple') standIns.push(`${LABEL[slot]} art`) }
  }
  for (const name of shots) if (used[name]) place(name); else { const c = new Uint8ClampedArray(24 * 24 * 4); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if ((x - 11.5) ** 2 + (y - 11.5) ** 2 < 120) c.set([...LIMB, 255], (y * 24 + x) * 4); files.set(`sprites/${name}_strip1.png`, await png({ w: 24, h: 24, data: c }, deflate)); origins.push([name, 12, 12]); standIns.push(`${name} projectile art`) }
  const extra = Object.keys(used).filter(k => !k.startsWith('ui:') && !origins.some(o => o[0] === k)); extra.forEach(place)
  const r = resolveStats(d, cast)
  if (r.standIns.length) standIns.push(`${r.standIns.length} movement values, set to the middle of the 18-fighter cast`)
  files.set('config.ini', configIni(d))
  files.set('scripts/init.gml', initGml(d, r.stats, r.standIns, a => used[a]?.frames || ANIMS[a], [...sparks]))
  files.set('scripts/load.gml', '// Origins. Generated by Fighter Studio.\n' + origins.map(([n, x, y]) => `sprite_change_offset("${n}", ${x}, ${y});`).join('\n') + '\n')
  files.set('scripts/colors.gml', colorsGml(d))
  if (chains.length) files.set('scripts/attack_update.gml', attackUpdate(chains))
  for (const [path, data] of custom) {
    if (!/^(scripts|sprites|sounds)\/[\w./-]+$/.test(path) || path.split('/').includes('..')) { errors.push(`custom/${path}: keep custom files under scripts, sprites or sounds`); continue }
    if (files.has(path) && !path.startsWith('scripts/attacks/')) notes.push(`custom/${path} replaces the generated file`)
    if (path === 'scripts/attack_update.gml' && chains.length) { data instanceof Uint8Array ? files.set(path, files.get(path) + '\n// From custom/scripts/attack_update.gml\n' + new TextDecoder().decode(data)) : files.set(path, files.get(path) + '\n// From custom/scripts/attack_update.gml\n' + data); notes.push('custom attack_update.gml was added after the generated combo code'); continue }
    files.set(path, data)
  }
  for (const [n, e] of Object.entries(d.effects || {})) if (used[n] && e.id) { notes.push(`${n} comes from the PixelFX effect ${e.id} (MIT, Copyright (c) 2026 Patch and Hugo Duprez). Credit it on your Workshop page`) }
  const designed = SLOTS.filter(s => d.moves[s].mode !== 'undecided').length
  return { folder: slug(d.name), files, errors, standIns, notes, designed }
}
export function report(d, r) {
  const list = (t, a) => a.length ? [`## ${t}`, '', ...a.map(x => `- ${x}`), ''] : []
  return ['# ' + d.name + ' · build report', '', `${r.designed} of 18 moves designed. ${r.files.size} files. Checked for structure only, never run in the game here.`, '', ...list('Fix before testing', r.errors), ...list('Stand-ins (not design decisions)', r.standIns), ...list('Worth checking', r.notes),
    '## Try it in Rivals of Aether', '', `1. Put the folder \`${r.folder}\` in \`%LOCALAPPDATA%\\RivalsofAether\\workshop\`.`, '2. Turn Workshop on in the match settings and pick the fighter in Practice.', '3. Press Ctrl+8 for the error log and F5 to reload after a change.', ''].join('\n')
}
