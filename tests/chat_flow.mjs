// A whole fighter filled out the way a conversation does it: one command per thing the creator says, from nothing to a game folder.
// Every value here is test data, not a design suggestion.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as c from '../.claude/skills/build-roa-fighter/studio/core.mjs'
import { openDecisions } from '../.claude/skills/build-roa-fighter/studio/chat.mjs'
import { cast, deflate, readPng } from '../.claude/skills/build-roa-fighter/scripts/studio.mjs'

const skill = fileURLToPath(new URL('../.claude/skills/build-roa-fighter/', import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'chat-')), dir = join(tmp, 'p')
const run = (...a) => { const r = spawnSync(process.execPath, [join(skill, 'scripts/studio.mjs'), ...a.map(String)], { encoding: 'utf8' }); return { ok: r.status === 0, text: r.stdout + r.stderr } }
const say = (cmd, ...a) => { const r = run(cmd, dir, ...a); assert(r.ok, `${cmd} ${a.join(' ')}\n${r.text}`); return r.text }
const no = (cmd, ...a) => { const before = readFileSync(join(dir, 'fighter.json'), 'utf8'), r = run(cmd, dir, ...a); assert(!r.ok, `${cmd} ${a.join(' ')} should be refused`); assert(!/\n\s+at /.test(r.text), r.text); assert.equal(readFileSync(join(dir, 'fighter.json'), 'utf8'), before); return r.text }
const now = () => JSON.parse(readFileSync(join(dir, 'fighter.json'), 'utf8'))
try {
  const made = spawnSync('python3', [join(skill, 'scripts/forge.py'), 'new', dir, '--idea', 'Test only'], { encoding: 'utf8' }); assert.equal(made.status, 0, made.stderr)
  assert.match(say('next'), /\[name\]/); say('set', 'name', 'Fixture', 'loop', 'x', 'weakness', 'x', 'silhouette', 'x')
  // A refused change leaves the file exactly as it was, even when part of it was fine.
  no('set', 'name', 'Half', 'stats.nope', 3); no('set', 'moves.jab.nope', 1); no('set', '__proto__.x', 1); no('set', 'stats.dash_speed', 'fast'); no('hit', 'jab', 'new', 'x=1'); no('timing', 'jab', 0, 2, 3); no('look', 'jab', join(tmp, 'x.png')); no('take', join(skill, 'SKILL.md')); no('later', 'nonsense')
  // Putting a question aside moves on, and saying it again brings it back.
  const first = openDecisions(c.normalize(now()), cast).find(o => !o.later).key; say('later', first); assert(!say('next').includes(`[${first}]`)); say('later', first); assert(say('next').includes(`[${first}]`))
  // Answer whatever is open until nothing is.
  say('copy', 'fair', 'Zetterburn'); assert.equal(now().moves.fair.copied, 'Zetterburn')
  for (const s of c.SLOTS) {
    say('set', `moves.${s}.action`, 'test')
    if (s !== 'fair') { say('timing', s, 6, 3, 12, ...(['nair', 'bair', 'uair', 'dair'].includes(s) ? [6] : [])); if (s !== 'taunt') say('hit', s, 'new', 'x=40', 'y=-30', 'w=46', 'h=32', 'damage=6', 'angle=45', 'base=6', 'growth=.4') }
  }
  for (let i = 1; i <= now().moves.fair.grid.boxes.length; i++) say('hit', 'fair', i, 'x=36', 'y=-34', 'w=50', 'h=40')
  say('set', 'body', '{"width":40,"height":58}')
  for (const o of openDecisions(c.normalize(now()), cast).filter(o => o.key.startsWith('stats.'))) say('set', o.key, 1)
  const left = openDecisions(c.normalize(now()), cast).map(o => o.key); console.log('left after the talk:', left.join(', ') || 'nothing')
  assert(left.every(k => /palette/.test(k)), left.join())
  // Undo goes back one step, and only one.
  say('hit', 'jab', 1, 'damage=9'); assert.equal(now().moves.jab.grid.boxes[0].HG_DAMAGE, 9); say('undo'); assert.equal(now().moves.jab.grid.boxes[0].HG_DAMAGE, 6)
  // Pictures use the grey figure until the creator's strip is there.
  assert.match(say('look', 'jab', join(tmp, 'a.png')), /grey figure/)
  const g = c.moveGrid('jab', now().moves.jab), n = c.poseCount(g); mkdirSync(join(dir, 'art'), { recursive: true })
  const mine = { w: 50 * n, h: 60, data: new Uint8ClampedArray(50 * n * 60 * 4) }; for (let i = 0; i < mine.data.length; i += 4) mine.data.set([20, 220, 90, 255], i)
  writeFileSync(join(dir, `art/jab_strip${n}.png`), await c.png(mine, deflate)); assert.doesNotMatch(say('look', 'jab', join(tmp, 'b.png')), /grey figure/)
  const pic = readPng(readFileSync(join(tmp, 'b.png'))); let green = 0; for (let i = 0; i < pic.data.length; i += 4) green += pic.data[i + 1] === 220; assert(green > 1000, 'own art in the picture')
  // An asked-for effect, with its options kept beside it.
  assert.match(say('effects', 'damage', 'number'), /ui\/damage-number .*text=-27/); say('effect', 'fx_ow', 'ui/damage-number', 'text=12', 'seed=5'); assert.deepEqual(now().effects.fx_ow.options, { text: '12', seed: 5 })
  no('effect', 'fx_b', 'ui/damage-number', 'seed=99999'); no('effect', 'fx_b', 'ui/damage-number', 'nope=1'); no('effect', 'fx_ow', 'ui/damage-number'); no('effect', '../x', 'ui/damage-number')
  // What the creator changed in the page comes back as a ZIP or as a copied design. Replaced art is kept.
  const d = { ...now(), weakness: 'changed in the page' }, zip = join(tmp, 's.zip'), art = await c.png({ w: 2, h: 1, data: new Uint8ClampedArray(8).fill(255) }, deflate)
  writeFileSync(zip, c.zip([['fighter.json', JSON.stringify(d)], ['art/idle_strip2.png', art], [`art/jab_strip${n}.png`, art], ['history/x.json', '{}']])); assert.match(say('take', zip), /weakness: x → changed in the page/)
  assert(existsSync(join(dir, 'art/idle_strip2.png'))); assert.equal(readdirSync(join(dir, 'removed-art')).length, 1); assert(!existsSync(join(dir, 'history/x.json')))
  rmSync(join(dir, `art/jab_strip${n}.png`)); rmSync(join(dir, 'art/idle_strip2.png'))
  writeFileSync(join(tmp, 'd.json'), JSON.stringify({ ...d, weakness: 'again' })); assert.match(say('take', join(tmp, 'd.json')), /again/)
  // And it builds.
  say('fighter', join(tmp, 'game')); assert(readdirSync(join(tmp, 'game')).length)
  console.log('Chat flow passed, from an empty project to a game folder')
} finally { rmSync(tmp, { recursive: true, force: true }) }
