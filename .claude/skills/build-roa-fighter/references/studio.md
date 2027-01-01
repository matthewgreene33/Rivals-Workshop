# The shared view: Fighter Studio

The fighter is filled out in [conversation](conversation.md). Use this page to show it, let the creator play it and take back anything they change.

One page for the whole fighter: Fighter, Movement, Moves, Play, Art, Effects and Build. It reads and writes the same fighter.json as forge.py. The creator decides in the page, and the assistant edits the same file. Nothing in it proposes a design.

## Pick how to open it

| Where | How |
|---|---|
| Claude Code on the creator's computer | `node scripts/studio.mjs open PROJECT`, run in the background. Give the creator the full printed address. The page and the folder follow each other. If both change at once the page asks which to keep |
| A chat or a remote machine | `node scripts/studio.mjs page PROJECT NEW_FILE.html` and hand over the file. If they changed something in it, ask for the saved project ZIP or the copied design. `studio.mjs take PROJECT FILE` brings it in and lists what changed |
| No assistant | Open docs/Fighter-Studio.html. It starts blank and keeps the work in that browser |

Node 18+ is needed only for the commands. Read fighter.json again before editing it, because the creator may have changed it in the page.

## Assistant commands

Run from the skill folder. Outputs must be new paths.

- `studio.mjs numbers PROJECT` lists first hit, total, damage, KO estimates and advantage for every move. Answer "is this too slow?" from this and frames.py.
- `studio.mjs look PROJECT MOVE NEW.png` draws the move with its hitboxes, using the creator's strip when there is one. Look at it yourself after editing a hitbox, then show it.
- `next`, `set`, `timing`, `hit`, `copy`, `later`, `undo` and `take` are in the conversation guide.
- `studio.mjs fighter PROJECT NEW_DIR` writes a folder in the game's layout plus REPORT.md. Run forge.py check on the folder inside. Tell the creator every stand-in the report names.

## Effects

The Effects tab holds all 244 PixelFX effects. The creator searches, recolors, sets the length and adds one. It becomes an ordinary strip in art/, then can be chosen on a hitbox as its hit effect or on a projectile as its picture. Add one for the creator only when they ask. Written out, a hitbox uses `"HG_VISUAL_EFFECT": {"effect":"fx_hit"}` and the strip is art/fx_hit_stripN.png. The build writes the `hit_fx_create` line and the credit.

37 of them wrap a body, such as Frozen and Dissolve burn, and some paint the body into the strip. With an idle strip loaded, the tab fits them to its first drawing and origin. Without one they use PixelFX's plain figure, and the tab says so. `effects.fx_name.body` records `idle` or `plain`. Add the effect again after the idle changes.

## Copying an official move

A copied jab brings the whole Jab 1, 2, 3 string, with a stop after each jab until attack is pressed. The page lists what the published record does not say or could not be carried over. Read that list to the creator instead of guessing the missing values.

## What a build fills in

An undecided movement value uses the middle of the 18-fighter cast. Undecided moves get a harmless pose with no hitbox. Missing art is a grey mannequin. These appear only in the output and the report. **Never copy them into fighter.json or call them decisions.**

## Project folder

| Path | Use |
|---|---|
| fighter.json | Every decision |
| art/NAME_stripN.png | Approved strips, such as idle_strip8.png, jab_strip6.png and jab_hurt_strip6.png. Interface images use plain names such as portrait.png |
| custom/scripts, custom/sprites, custom/sounds | Hand-written work. Copied last, so it replaces a generated file of the same name. custom/scripts/attack_update.gml is added after generated combo code instead |
| history/ | The design before each change, for undo |
| removed-art/ | Strips removed in the page while it was open on the folder. Nothing is deleted |

Put lasting code in custom/, never in a build. Generated init.gml, load.gml, colors.gml and attacks are rewritten each time.

## Optional fields in fighter.json

- `config`: author, description, version, bg [r,g,b], info1 to info3, plural.
- `body`: width and height of the box used in Play and for char_height.
- `stats`: the original keys plus any documented movement value shown in the Movement tab.
- `palette.shades`: up to 8 of `{name, range:[hue,saturation,brightness], colors:[[r,g,b], ...]}`. The first color is the main one.
- `art.origins`: `{name:[x,y]}`, with `default` for the rest.
- `grid.chain`: windows where a ground combo stops unless attack is pressed again, such as `[3,6]`.
- `effects`: `{fx_hit:{id,length,...}}` keeps where an added effect came from and how many game frames it lasts.
- `{"asset":"sfx_swipe_weak1"}` as a sound value uses one of the game's own sounds.

## Limits to say out loud

Play is a sketch for feel and comparison. It has no platforms, parry, charge damage, custom scripts or full status effects, and the target never steers. KO numbers assume a flat Merchant Port with no steering. Only Practice in the real game settles timing, contact and balance. Copied official moves carry published timing, damage and knockback. Their hitbox positions are not published, so the creator places them.

## Changing the Studio

Edit studio/ (core.mjs rules, chat.mjs conversation edits, effects.mjs, app.js page, style.css, page.html), then run `python tools/build_studio.py` from the repository root. It refreshes both copies of the page and the cast table.
