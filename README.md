# Rivals Workshop Builder · v2

A portable project for creating **original Rivals of Aether 1 Workshop content**. Fighters are the main workflow. The same project can track a stage, rule set, buddy, costume or palette. The assistant records your brief, waits for your creative decisions and handles requested technical work. It offers suggestions or artwork only when invited. The Rivals 1 look is the default for requested character art until you specify another style.

## Start here

**Just talk.** Open this project with your assistant and say “let’s make a fighter”. You describe them in your own words. The assistant writes every decision down, shows you each move as a picture, asks one question at a time and hands you a page where you can play the fighter. You never have to fill in a form, and every design choice stays yours. Say “later” to skip a question, “go back” to undo, or “show me” at any time.

- **ChatGPT** — Use `@build-roa-fighter` with your brief or a frame question. In a chat without that installation, share the [instructions](.claude/skills/build-roa-fighter/SKILL.md) and relevant files. A runtime with file access is needed to run tools.
- **Claude Code** — Extract the archive, open the folder containing CLAUDE.md and invoke `/build-roa-fighter`. Use `/pixelfx` for an explicit effects task. Keep the hidden .claude directory when moving the project. Other Claude clients can read the same instructions manually.
- **Either** — Ask for a walkthrough when you want one neutral step at a time. Switch assistants with the whole project folder including the progress log, current design JSON, art direction, assets, scripts, credits, trials and last tested build. There is no automatic cross-app memory.
- **Fighter Studio** — The screen you share with your assistant. Look at moves, play the result and nudge anything by hand if you want to. To use it alone, download and open [Fighter-Studio.html](docs/Fighter-Studio.html) to design moves, drag hitboxes, add art, colors and any of the 244 pixel effects, and download a folder for the game. It works offline on a computer or phone. Ask your assistant to open your project in it and you both edit the same files.
- **Offline** — Open [Frame Desk](docs/Rivals-Frame-Desk.html) in a browser. Pick a move and metric, select a bar to set A and choose B separately. The calculator takes A's startup and B's endlag. Signed adjustments affect only the calculation. Leave active time blank until it is known. The detailed records stay on the historical baseline.

## Workbench

| Task | Guide or tool |
|---|---|
| Fighter from brief through local test and release | [Production order](.claude/skills/build-roa-fighter/references/production.md) |
| Fill out a fighter in chat | [Conversation guide](.claude/skills/build-roa-fighter/references/conversation.md) |
| Look, try and build a fighter on screen | [Fighter Studio guide](.claude/skills/build-roa-fighter/references/studio.md) |
| Main cast comparisons and version notes | [Frame data](.claude/skills/build-roa-fighter/references/frame-data.md) |
| Sprite scale, outlines, light, colors and contact | [Illustrated guide](docs/Rivals-1-Art-Guide.pdf) · [Art handoff](.claude/skills/build-roa-fighter/references/art.md) |
| Pack and overlay equal-canvas frames | [Strip Studio](.claude/skills/build-roa-fighter/assets/strip-studio.html) |
| Multihits, timed boxes and projectiles | [Grid implementation](.claude/skills/build-roa-fighter/references/grids.md) |
| Costumes, palettes, stage editor, modes and buddies | [Item workflows and 18 skin template links](.claude/skills/build-roa-fighter/references/items.md) |
| 244 premade effects and authoring | [Integration](.claude/skills/build-roa-fighter/references/effects.md) · [Catalog](vendor/pixelfx/docs/CATALOG.md) · [Authoring](vendor/pixelfx/docs/AUTHORING.md) |
| Official manual, API, patches and community lessons | [Sourcebook](.claude/skills/build-roa-fighter/references/sources.md) |
| Scope and verification | [Release checks](docs/Checks.md) |

## Repeated builds

Your assistant can do this. Python 3.10+ uses its standard library. The effects tools require Node 18+. Run from this directory. On Windows use py -3 if needed. The effects commands below are technical examples.

```sh
python .claude/skills/build-roa-fighter/scripts/frames.py rank "forward tilt"
python .claude/skills/build-roa-fighter/scripts/frames.py mix Wrastor "forward smash" Etalus "neutral B"
python .claude/skills/build-roa-fighter/scripts/forge.py new projects/001 --idea "Your exact brief"
python .claude/skills/build-roa-fighter/scripts/forge.py build projects/001 builds/001-r1
python .claude/skills/build-roa-fighter/scripts/forge.py build projects/001 builds/001-r2
python .claude/skills/build-roa-fighter/scripts/forge.py diff builds/001-r1 builds/001-r2
python .claude/skills/build-roa-fighter/scripts/forge.py check "path/to/working-fighter" --project projects/001
node .claude/skills/build-roa-fighter/scripts/studio.mjs next projects/001
node .claude/skills/build-roa-fighter/scripts/studio.mjs open projects/001
node .claude/skills/build-roa-fighter/scripts/studio.mjs numbers projects/001
node .claude/skills/build-roa-fighter/scripts/studio.mjs fighter projects/001 builds/001-game
node .claude/skills/build-roa-fighter/scripts/fx.mjs list frost
node .claude/skills/build-roa-fighter/scripts/fx.mjs export fire/torch builds/torch fx_torch
```

1. Start with a fresh folder. Add `--kind stage`, `mode`, `skin`, `palette` or `buddy` to the new command for a different item. Record decisions in fighter.json or mod.json. Keep hand-edited files under your own version control. The sample projects, builds and working-copies directories are ignored by default.
2. For fighters, map approved art and mechanics to the 17 combat inputs and taunt. Verify an authorized local base. Prototype movement, first strike and masks, then recovery and the signature interaction. Build remaining approved moves in small groups. Inspect moves.md, frames.csv, timeline.csv, art.csv and generated GML. Finish UI, color, audio and CPU. Change one parameter per balance pass.
3. Build each revision in a new directory. For other items review the generated checklist, settings and fragments. Merge only reviewed changes into a working copy. The stage editor owns geometry. Custom mechanics, win rules and assets require their own implementation.
4. Check the actual item folder. Use --strict to count warnings. Reproduce playtests in the target game. Complete a clean release check and record evidence. The tools do not upload anything. No game files or runtime character templates are distributed.

## Provenance

Numeric and categorical fighter facts come from [Rivals Academy and Sector 7-G](https://rivals.academy/library/) via [their data](https://github.com/blair-c/rivals.academy/tree/main/data/rivals). Baseline 2.1.5.6 with selected patch checks. These are community measurements. Verify contested and current-build behavior in Practice.

The [PixelFX snapshot](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826) includes its effect library, runtime, authoring skill, guides, CLI and renderer under the [MIT license](vendor/pixelfx/LICENSE) from Patch and Hugo Duprez. The upstream gallery site, web server, marketing materials and repository history are omitted. The vendor README describes that full upstream project. For this offline copy use the commands above. Assets ship as readable source and render locally. Keep the license and attribution with derivatives.
