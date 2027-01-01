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
