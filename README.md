# Rivals Workshop · Fighter Builder

A creator-directed workflow for **Rivals of Aether 1 on Steam**. Start with a few words. The assistant keeps your decisions, prepares the files you ask for, and tracks tests. It waits for you to request creative help. New project files contain no invented moves, stats or art.

## Start here

**ChatGPT** — Invoke `@build-roa-fighter` with your idea. For a walkthrough, ask for one technical step at a time. If the skill is unavailable in a particular chat, provide the project instructions and the relevant files from this folder.

**Claude Code** — Open the extracted repository as your project and invoke `/build-roa-fighter`. The project skill is in [.claude/skills/build-roa-fighter](.claude/skills/build-roa-fighter/SKILL.md). See [Claude Code’s skill documentation](https://code.claude.com/docs/en/skills). The assistant needs local file access to run the utilities. Other Claude clients can use the same instructions and files manually.

**Switch assistants** — Take the entire fighter project with you. Include progress.md, fighter.json, art-direction.md, credits.csv, trials.csv, original art, approved scripts and last tested revision. Attach or open the current folder in the other environment. Neither assistant automatically sees changes made elsewhere.

## Where things live

| Need | Open |
|---|---|
| Step-by-step workflow | [Production guide](.claude/skills/build-roa-fighter/references/production.md) |
| Art handoff, sprites and hurtboxes | [Art process](.claude/skills/build-roa-fighter/references/art.md) |
| Manual, patch changes, creator guides and API | [Sourcebook](.claude/skills/build-roa-fighter/references/sources.md) |
| Assemble equal-size PNG poses and masks locally | [Strip Studio](.claude/skills/build-roa-fighter/assets/strip-studio.html) |
| Project creation, grid drafts and structural checks | [Python utility](.claude/skills/build-roa-fighter/scripts/forge.py) |

## How the work progresses

1. Record the idea exactly. Keep unmade decisions open.
2. Track approved visual direction and move inputs.
3. Verify a local base character with the game.
4. Check movement, a single strike and the matching vulnerability mask.
5. Test recovery and any special mechanic.
6. Integrate approved moves in groups.
7. Finish animation, UI, colors, audio, CPU and credits.
8. Compare recorded playtests, changing one approved value per revision.
9. Review a clean candidate before any explicit upload request.

The full workflow can begin away from the gaming PC. Testing requires a local Steam installation. When a test is blocked, keep its status visible. Do not call a draft playable based on the static checks.

## Optional command line

The assistant can perform these steps. Python 3.10+ needs no external packages. Run from the repository root. On Windows, substitute `py -3` if appropriate. Replace the quoted text with the creator's words.

```sh
python .claude/skills/build-roa-fighter/scripts/forge.py new projects/001 --idea "Your exact idea"
python .claude/skills/build-roa-fighter/scripts/forge.py build projects/001 builds/001-r1
python .claude/skills/build-roa-fighter/scripts/forge.py check "path/to/working-character"
```

The first command creates a blank record with 17 attack slots and taunt. The second writes a move ledger, timing table and asset checklist. It emits GML only for specified movement stats and complete simple attack definitions. Existing destinations are protected, so use a fresh revision folder each time. The third reads a conventional character folder without editing it. It checks config, key paths, empty scripts, root PNG dimensions, strip divisibility, matching attack masks and sound extensions. Header checks cannot detect all corrupt images.

Read the simple grid contract before integration. Advanced mechanics require custom scripting. No runtime template, game files, art, music or third-party guide copies are included. The official template and examples are linked in the sourcebook. Keep authoring work and original licensed material outside the folder submitted to Steam.

## Maintaining the project

Use `python -m unittest discover -s tests -v` for the Python suite. Use `node tests/studio.cjs` for the offline JavaScript layout checks. The latter uses a simulated browser interface. Manually verify real PNG loads and downloads in a modern browser. Test data is synthetic.

For updates, compare the official manual contents and patch archives against the sourcebook. Check each identifier against its page and the target game build. Record discrepancies and build numbers in the project log. Keep new files private until you have reviewed rights and chosen to publish. Local projects and generated builds are ignored by default, so back them up separately.
