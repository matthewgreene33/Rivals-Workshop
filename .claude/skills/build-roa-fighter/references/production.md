# Production order for Rivals 1

Use this as an internal checklist. The creator decides the concept, move behavior, art and balance. Never turn the checklist into unsolicited proposals. Do only the requested work. Section numbers refer to sources.md.

## 1 · Capture the brief

Keep one folder per character. Preserve the input verbatim in fighter.json. Track the user’s requested interaction, intended result, constraints and unresolved items separately. An unnamed project can use a neutral working ID. Never treat a folder name as an approved display name. Capture refinements without erasing prior decisions. A goal such as “harder to punish” is an intended outcome. Distinguish that from a specific frame edit.

## 2 · Plan the assets and controls

Follow art.md when requested. Map confirmed actions to the engine slots from §§2.2–2.3 and 3.6.

| Input | Basenames |
|---|---|
| Ground | jab, dattack, ftilt, utilt, dtilt |
| Air | nair, fair, bair, uair, dair |
| Strong | fstrong, ustrong, dstrong |
| Special | nspecial, fspecial, uspecial, dspecial |
| Other | taunt |

For each approved move, track its action, purpose, timing, contact shape, vulnerable area, resource changes, end state and intended answer. Leave undecided entries open. Keep technical dependencies visible. Changing reach affects the contact drawing, origin, hurt mask, damage volume and spacing trials.

## 3 · Establish a working copy

- With no template, `studio.mjs fighter` generates a complete original folder per studio.md. Otherwise use §1.1 to locate an authorized extracted template. Keep the original intact. Inspect existing scripts and helper conventions first. Avoid mixing template-only helpers with the vanilla Workshop dialect.
- The Steam subscription cache is under steamapps/workshop/content/383980. Build in a distinct folder at %LOCALAPPDATA%\RivalsofAether\workshop\PROJECT on Windows. Place config.ini directly inside PROJECT. Keep original layered art, logs and backups elsewhere. Never edit the subscription cache.
- Preserve the working template’s config syntax. In [general] check type="0", the approved name, description, version, author, background and info pages. For a new item clear url, set finished="0" during development and clear inherited contest or special-format tags. For an authorized update preserve the correct numeric ID. Never borrow another item's ID. See §1.2.
- Test the unmodified base first. Enable Workshop in the match settings, select the local cog entry in Practice, press Ctrl+8 for errors, then use F5 after an identifiable change. Confirm the correct local version loaded. Record the game build and first error verbatim. If local access is absent, mark the baseline pending.

## 4 · First movement and strike

- Inspect scripts/init.gml for existing speed, jump, gravity and knockback settings (§3.5). Higher knockback_adj means lighter. Do not let duplicate assignments shadow edits. Copy only requested assignments from movement.gml. Test a turnaround, short hop, full jump, fall, landing and wall interaction on the same stage.
- Check scripts/load.gml origins for idle, jump, the body masks and the chosen move. Default origin is top left. X for a hitbox is measured from the player's center and Y from the bottom. Above the feet is normally negative Y. Inspect both facing directions. Drawing offsets alone cannot repair collision alignment.
- The visible sprite shows the action. The hurtbox defines what can be struck. A hitbox deals the hit. Keep these separate. Use equal cells across a horizontal PNG strip. Pair the move and its _hurt strip. Record the origin with sprite_change_offset for each. Inspect attack silhouettes and rectangular nonattack masks (§2.1).
- Inspect scripts/attacks and search for every writer of the same AT_ index. All files in this directory execute, including differently named duplicates. Do not put backups there. Remove unused empty scripts from a working copy or add a comment if a file must remain (§3.1).

### Simple grid contract

Only render a simple grid when the creator requested that behavior or explicitly authorized technical prototyping. One normal physical hit, one rounded rectangle, group and priority 1, no scaling on hitpause. Three windows use consecutive pose ranges. Up special applies a negative vertical speed and ends in pratfall. Strong charge follows window one. Specials share ground and air art. Landing frames apply to aerials only. Taunt has no damage box. Review these assumptions before applying. For additional windows, multihits and projectiles use grid mode per grids.md. For dynamic behavior write reviewed custom scripts. Do not silently use a simple strike as a substitute.

- Set mode to simple and record action. Supply timing and poses as three counts each. Window and hitbox numbers start at 1. Pose indexes and the within-window creation frame begin at 0. Window 2 creates the hitbox at its start and its lifetime matches that window. Nominal total excludes hitpause, holds, interrupts and landing.
- Use box [X,Y,width,height], damage, angle, base, growth, pause, landing and velocity [X,Y]. Nonzero speed components are set on the first frame of window 2. Zero components leave momentum alone. For a grounded move use 0 for inapplicable landing. For taunt use zero for unused numeric combat fields and four zeros in box. Timing and art still apply.
- Build a fresh revision and diff. For each selected simple slot compare the matching strips against the sum of poses, then merge that file into scripts/attacks. Review scripts/set_attack.gml, attack_update.gml and any overrides. Leave unselected files untouched. Verify startup, contact, recovery and whiff by frame stepping. Record observations.
- For custom attacks, set the category, sprite, mask, window count and per-window lengths first (§3.7). Set the hitbox count and each creation window, lifetime, position, shape, damage, angle, knockback and pause (§3.9). Use the approved group/priority logic. A group can prevent a physical sweet spot and sour spot from dealing two hits. Check projectiles separately. Changing grid data after spawn does not edit a live hitbox (§3.8).

## 5 · Recovery and signature logic

Document the approved start condition, cost, effect, termination, interruption, stock reset and visible feedback. Test an empty resource and a full one if applicable. Use only documented Workshop functions. Keep transient state local to the correct player.

| Responsibility | Where to inspect |
|---|---|
| Initialize player state, other-player fields | init.gml, other_init.gml |
| Select a variant and run move-specific behavior | set_attack.gml, attack_update.gml |
| Per-frame logic outside attacks | update.gml, optionally pre_update.gml on supported builds |
| Contact, defense and resets | hit_player.gml, got_hit.gml, parry.gml, got_parried.gml, death.gml |
| Live projectile behavior | hitbox_init.gml and hitbox_update.gml run on the hitbox. Check original vs current owner after parry. |
| Persistent non-hitbox object | §3.3 articleN_init.gml, articleN_update.gml and matching draw hooks. Check owner, cap, lifetime, collision, cleanup on death and mirrors. |
| Display | animation.gml, pre_draw.gml, post_draw.gml, draw_hud.gml. Keep gameplay changes outside draws. |

Use state plus attack to avoid treating the last attack as current. Guard one-time costs against repeated frames during hitpause. Confirm all loops terminate. Test recovery from below the stage, at the wall, after a hit, on landing and after spending jumps. Check that no repeatable sequence grants unintended infinite height. Use patch-specific hooks only after checking the build.

## 6 · Complete the move list

Integrate approved groups separately. Review grounded reach and whiff, aerial landing, strong charge and interruption, specials on ground and in air, then taunt. Check every approved input in both facings. Record alternate move routing explicitly. An extra AT_ label alone does not activate a variant. Rebuild only affected slots. Keep hand-authored scripts separate from regenerated output.

## 7 · Presentation and CPU

Use art.csv for root image sizes and animation coverage. The preview permits any 16:9 size. Verify HUD hurt vs sprites/hurt, offscreen appearance, results and character select at native display size. Implement approved alternate palettes in colors.gml using the default profile, shade ranges and alternate slots. Check hue wrap and mirrored players (§4.3). Confirm any approved OGG cues in sounds, built-in effects and impact particles without obscuring contact. Audit the CPU's base attack lists and ai_update.gml recovery logic. Test CPU against a human and itself. Treat Abyss runes (§3.11) as optional work.

## 8 · Balance by evidence

Record the creator's target before making changes. Hold version, stage, positions, target, damage and directional influence (the defender’s steering during knockback) constant for each comparison. Log trials in trials.csv. Use low, medium and high damage at center and edge. Test lighter and heavier targets, different escape directions, grounded and airborne targets, and a moving opponent. Check hit, whiff, parry and trades. Label unknowns. Never fabricate a match or a KO threshold.

| Question | Measure | Inspect only when asked to adjust |
|---|---|---|
| Can the defender punish a miss? | Earliest successful response after a whiff, at close and tip range | Recovery, aerial landing lag, movement |
| Is the follow-up escapable? | Escape directions, gaps, repeated hits or forced loops | Angle, base knockback, hit groups, cancel timing |
| Is finishing power intentional? | First KO range at fixed location and steering | Growth, base, angle, stage position |
| Does recovery meet the target? | Return distance with and without a jump, interruptible frames | Initial speed, gravity, duration, final state |
| Is a move visually fair? | Earliest visible cue vs actual contact, missed hits | Pose timing, mask, origin, hitbox bounds |

Compare like-for-like moves using frame-data.md, recorded observations and dated community data. Change one approved parameter per revision. Save before and after values and retest the exact scenario plus one neighboring scenario. Roll back regressions. Do not equate a few wins with balance.

## 9 · Release review

Check a clean copy with the folder checker. Review warnings, then cold-load and test a complete match, mirrors, CPU, stock reset, alternate colors and results. Add multiplayer/replay checks where available. Recheck authorship, permissions, item ID, version, tags and preview. Keep authoring files outside the upload folder. Back up before submission. Use Extras → Steam Workshop with Steam overlay enabled (§1.3) only when the user explicitly requests submission. Verify identity, visibility and subscription behavior before calling a release complete.
