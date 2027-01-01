# Release checks · v2

## Offline verification

Run these commands from the repository root. Set PYTHON to your Python executable if Node cannot find python3.

```sh
python -m unittest discover -s tests -v
node tests/studio.cjs
node tests/desk.cjs
node tests/fx.cjs
node tests/studio_core.mjs
node tests/chat_flow.mjs
node tests/fighter-studio.cjs
```

- The Python tests cover the blank brief and all 18 slots, preserving existing output, configuration and PNG validation, source links, cast coverage, historical vs adjusted numbers, hybrid references, multi-window physical and projectile timing, malformed inputs, all five nonfighter project kinds, basic skin restrictions and vendor consistency.
- The two HTML tools were exercised through simulated DOM interfaces. Frame Desk tests include the default references, signed changes, open active time, all inputs, both datasets and switching fighters. Strip Studio tests cover layout, navigation, masks, filenames and mismatches. Native browser file selection, downloads and display still need a real browser pass.
- Fighter Studio's rules are checked without a browser: 313 official records convert to valid moves, copied jab strings land on their published soonest frames, sampled PixelFX effects match the original renderer pixel for pixel, simulated first hit and duration match the written frames, a hit follows the published formulas, a blank project builds with its stand-ins listed, and the local server refuses other sites and stale saves. Its attack scripts match the Python builder line for line, and its folder passes the strict folder check.
- The chat flow test fills out a whole fighter with the assistant's commands, from an empty project to a game folder. It checks that refused changes alter nothing, undo goes back one step, questions can be put aside, the creator's own strip appears in the picture, and page changes come back in.
- The browser test needs Playwright and Chromium. It designs a move, drags a hitbox, undoes, lands the hit, loads art, recolors an effect and uses it on a hitbox and a projectile, downloads the fighter, reopens a saved project, checks every tab at phone width and edits the same project from the page and from disk. **No generated folder has been loaded in Rivals of Aether yet.**
- The [upstream checker log](PixelFX-checks.txt) records 244 passes, zero failures and eight warnings about rendering speed on this machine. It measures the JavaScript authoring renderer. In-game playback of exported PNGs remains unmeasured.
- The effects suite loads all 244 definitions, unpacks the offline copy, exports a loop and a one-shot, checks PNG dimensions and scanlines, and rejects unsafe names and existing destinations. A separate smoke test created a new effect using the upstream template and exported the 22 poses as a transparent strip with a nominal 42-frame duration. The output of a visual test is never an approved character design.
- A fresh assistant session used only the local instructions and data to interpret spoken aliases, find the longest forward tilt and apply a two-frame startup change without filling the open active duration. Claude Code itself has not been run here.

## Next on the gaming PC

0. Build a fighter in Fighter Studio and load the folder in Practice. Record the first Ctrl+8 error, if any. Confirm origins, hurtboxes, the combo stop, landing lag, alternate colors and that undecided moves are harmless.
1. Record the game build, template source and version. Enable Workshop and load an untouched local copy. Log warnings separately from actual errors.
2. In a browser, open docs/Rivals-Frame-Desk.html. Confirm the default 7.67 average changes to 7.83 in archive mode. Check 13 and 20 in the initial comparison. In Strip Studio load equal-size PNG poses with paired masks, verify leading zeros sort in order, preview both layers and inspect the downloaded PNGs and offsets.
3. Start from one approved action. Compare timeline.csv to the attack, masks, movement and Practice playback on hit, miss, parry, landing and interruption. Measure first contact and first control. Test both facings.
4. Check any effect strip for size limits, alpha, layering and pivot at match scale. Test one-shot triggering and cleanup. Keep effects out of collision geometry.
5. For a skin compare against the unmodified input. For stages inspect ground alignment, markers, spawns and both layouts. For modes check duplicate owners, tie logic, reset and exits. For a buddy test follower behavior and rematch.
6. Record results, including failures, in trials.csv. Verify author permissions, credits, clean install, replay and multiplayer separately. No game runtime tests or Steam upload were performed during packaging.

## Maintaining the reference

After changing anything under the skill's studio folder or data/academy.json, run python tools/build_studio.py. A test fails while the built pages are stale.

Use a reviewed local checkout of the Academy data with tools/import_academy.py INPUT_DIR NEW_JSON (PyYAML needed only for importing). Confirm version labels, run a numeric diff and review every change to scripts/frames.py corrections. Run python tools/frame_view.py docs/Rivals-Frame-Desk.html and copy the result to the skill assets. Update the tests for intentional data revisions.

To refresh PixelFX, compare a reviewed upstream revision with vendor/pixelfx, update the revision in the exporter and notes, and regenerate the bundled JSON with python tools/pack_fx.py. Remove retired category files only after checking their paths. Check the upstream license and run the test suite. Run node tools/check.mjs inside vendor/pixelfx for the upstream effect checks. This can take several minutes.
