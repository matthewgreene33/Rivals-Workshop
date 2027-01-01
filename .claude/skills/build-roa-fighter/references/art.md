# Art direction and production

## Follow the creator’s lead

Default to recording supplied art direction. Do not offer creative options, requests for drawings, image prompts, references or styling advice unless asked. If asked to generate, follow the specified design. Do not invent a design to fill gaps. Request only a necessary missing input. If the current assistant lacks image tools, transfer the supplied direction and files. Prepare an image prompt only when requested. Keep artwork original or based on authorized source material. Clearly mark concept art versus game assets.

## Technical production order after authorization

1. Use the supplied design. Generate only the poses, variants or concepts requested. Wait for a selection if needed. Retain the chosen reference across shots.
2. Save the selected image as a reference. Record facing, body height, head/body ratio, foot line, limb lengths, dominant shapes, accent color, light direction and the parts that can be hit. Keep one identifiable feature visible in idle, jump and attack. Review on dark and light backgrounds at actual size.
3. Determine final canvas and origin from the working base. Many creators work smaller and export at an integer scale. Match the base and avoid double scaling. Keep generous reach above and ahead. Increase canvas for every frame in a strip as needed.
4. Use the requested first pose and the approved attack drawing count. Keep the same silhouette and palette. Use the accepted pose as a visual reference for each revision. Preserve solid pixel clusters and clear limb separation. Ask for one isolated pose at a time if a multi-pose sheet drifts. Check transparent alpha, stray pixels, edge cropping, consistent scale, hands, weapon side and foot registration in a pixel editor. An AI sheet can require cleanup, repainting or re-export.
5. Build accurate vulnerability masks separately. Draw solid pixels only over hittable regions. A sword, trail, rain splash or shadow often needs exclusion. Match each attack pose, frame size, facing and origin. Review any intentional disjoint between the damage volume and the body. Keep nonattack rectangular masks in the base's established format.
6. Name pose files 01.png, 02.png, 03.png in separate art and mask directories. Open assets/strip-studio.html, enter the basename, load poses first and masks second. Set origin, inspect previous pose and mask, export both strips and review the offset calls. Adjust original frames to fix drift. Preview speed is illustrative. Verify at real window timing in game.
7. Expand in order of use. Start with idle, walk, dash, jump, land, hurt, jab and recovery. Add signature, remaining attacks and taunt, then defensive and transition states. Use art.csv for the checklist and §2.2 for fallbacks. The platform sprite uses top center. Check wall alignment separately. Finish UI, colors and effects after scale is stable.

## Art handoff between assistants

Write art-direction.md per fighter. Keep the reference image next to it and attach both when switching environments. Populate only confirmed fields and mark missing ones open.

- **Locked design** — name, shape language, facing, anatomy landmarks, reference image filename, palette swatches and what stays fixed.
- **Requested drawing** — move, pose index, weight-bearing foot, line of action, contact point, readable negative space, expression and what must remain stationary.
- **Export target** — transparent PNG, desired final canvas, anchor, scale, pose filename, mask filename, corresponding window and duration. Verify the delivered resolution and alpha separately.
- **Acceptance** — recognizable thumbnail, steady planted foot, coherent joint motion, clear anticipation and recovery, attack readable without effects, no unintended vulnerable pixels.
- **Review state** — concept / selected / rough / cleaned / exported / verified in game. Track source and permission in credits.csv.

## Default Rivals 1 visual language

Use the illustrated [field guide](../assets/Rivals-1-Art-Guide.pdf) for measurement and review. These are observations from gameplay and the community guides, never hard engine limits. Preserve original anatomy and the user's aesthetic. A custom style overrides this section. Keep technical export checks.

1. Measure the occupied idle silhouette excluding padding and trailing effects. On a logical pixel grid many cast members span roughly 25–45 px in height and 35–60 in width before 2× nearest-neighbor export. About 35 high is a useful comparison. Preserve intended size differences. For compact bipeds check rough thirds for head, body and legs, slightly turned torso, leg separation and an obvious facing direction. Compare squat or long bodies by occupied area and negative space. Never force a humanoid rig.
2. View a solid silhouette at native size, facing both ways. Check gaps around hands, weapons and leading foot. Verify identity across idle, first anticipation, extension, recoil, airborne and hurt. Use controlled stair steps on straight edges, gradually changing runs on curves, a dark black outside contour and fewer internal lines. Keep isolated pixels and antialiasing rare. Luminous effects can break the outline.
3. Group the creator’s colors into readable materials. Compare three to five hue families with two to four tones per family. Separate values before adding hue shifts. Use broad connected patches, overhead light that survives flipping and selective highlights. Avoid busy dithering and pillow shading. Check grayscale value separation, a bright and a dark stage, mirror matches and alternate palette selection boundaries.
4. Block anticipation, contact and recovery. Anchor planted feet, hips and pivot, then space the arc of the striking limb. Use the timeline to allocate holds. Show the reach clearly on the first active frame, keep a distinct recoil pose, and remove effects to check readability. Export final equal-size canvases once. A 48 × 40 source at 2× becomes a 96 × 80 cell. Three poses form a 288 × 80 strip. Double the source pivot once. Never double an already exported sprite.
5. Review visible art, vulnerability mask and engine damage boxes independently. Record the earliest and latest vulnerable motion, strike position, clipping, scale, pivot drift and visual overlap. Keep the actual gameplay outcome separate from the drawing.

Read RivalsLib on [proportions](https://www.rivalslib.com/workshop_guide/art/proportion), [lines](https://www.rivalslib.com/workshop_guide/art/lines), [color](https://www.rivalslib.com/workshop_guide/art/color), [shading](https://www.rivalslib.com/workshop_guide/art/shading), [simplification](https://www.rivalslib.com/workshop_guide/art/simplification), [form](https://www.rivalslib.com/workshop_guide/art/form) and [workflow](https://www.rivalslib.com/workshop_guide/art/workflow). See the silhouette essay, official sprite rules and animation list in sources.md.
