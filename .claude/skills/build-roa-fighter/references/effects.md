# PixelFX for Rivals 1

[patch-gg/pixelfx](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826) by Patch and Hugo Duprez. Bundle includes the upstream authoring instructions, 244 effect definitions, shared rendering code, CLI tools, catalog and MIT notice. Keep attribution with derivatives. The website and promotional material are outside this integration.

Use only for requested effects. Read assets/pixelfx/METHOD.md for technique. The creator controls motif, color, size, timing, asset selection and whether to invent anything. Do not autonomously add an effect to a fighter. Treat the examples below as smoke tests. Use Node 18+ in a workspace outside the skill.

```sh
node scripts/fx.mjs list
node scripts/fx.mjs list frost
node scripts/fx.mjs export fire/torch work/preview-1 fx_torch
node scripts/fx.mjs unpack work/pixelfx
```

1. Search the installed catalog before writing new code. Use only the requested ID or authorized design. Export into a fresh directory. Inspect contact.png closely, then the strip against the actual stage and approved fighter art. Keep lighting, pixel scale and focal contrast compatible with the chosen style. Do not turn the demo actor or contact sheet into game art.
2. For new or edited FX, unpack once and use its skills/pixelfx/SKILL.md, docs/AUTHORING.md, docs/CATALOG.md and tools in that copy. The repository also provides vendor/pixelfx. No clone, package installation or external service is needed for PNGs. Inspect the nearest effect's metadata and code. Compose the approved timing in normalized time using separate color and light buffers. Seed randomness consistently. Render, inspect sampled poses at 1×, review extreme frames and loop seams, then refine only within the brief. Use original or creator-supplied artwork.
3. Re-export using `node scripts/fx.mjs export CATEGORY/ID NEW_DIR fx_name '{}' work/pixelfx`. The fourth argument after export is a JSON options object. Use only verified option names and values. The optional last path executes code, so use only an inspected, trusted copy. No external download is needed. The adapter copies the effect-only RGBA bytes into one transparent row. Review any effect with built-in imagery or scene content separately.
4. Read fx.json. It records pivot, dimensions, fps, poses, loop flag, duration and nominal 60 Hz timing. Long rows can exceed texture limits. Test the target machine and revise sampling or dimensions with the creator’s approval. Preserve the intended pivot at final export scale. Copy just the strip into sprites and merge load-fragment.gml once. Check name collisions first. Keep the license in credits. The source may use additive light. Compare the flattened PNG against dark and bright backgrounds.
5. For a one-shot fighter effect, review the init fragment and register once in init.gml through [hit_fx_create](https://rivalsofaether.com/hit_fx_create/). Its duration is in game frames. Assign the returned index to HG_VISUAL_EFFECT on the intended hitbox or call [spawn_hit_fx](https://rivalsofaether.com/spawn_hit_fx/) on the approved event once. Never allocate each update. For loops, manage playback and cleanup explicitly in the host. Check layer, facing, world position, pause, parry, miss, repeated hits, death, respawn and rematch. Keep visual pixels out of body masks and damage geometry.
