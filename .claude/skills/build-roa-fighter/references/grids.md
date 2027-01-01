# Build a move from approved timing

Read production.md for the simple three-window compiler. For an authored sequence use mode grid. Keep the input's action, role and response. Add a grid object containing attack, windows and boxes. The compiler recognizes the field names in data/grids.json. For unsupported logic use mode custom, preserve all files and write GML against the working template. See [attack grid](https://rivalsofaether.com/attack-grid-indexes/) and [hitbox grid](https://rivalsofaether.com/hitbox-grid-indexes/) via the sourcebook if the direct links change.

1. **Partition time.** Translate each change in motion, state, vulnerability or animation cadence into a window. Share a window across multiple timed hitboxes where appropriate. Label intervals in inclusive one-based game frames. The pose offset and box creation offset within a window start at zero. Use timeline.csv after building to verify both conventions.
2. **Set attack properties.** Category is 0 ground, 1 aerial or 2 shared ground/air in this compiler. Match AG_SPRITE and AG_HURTBOX_SPRITE to the input and its _hurt sprite. Category 2 requires shared AG_AIR_SPRITE and AG_HURTBOX_AIR_SPRITE. Add landing behavior, charge and custom gravity only as approved. Window count is generated. Numbers must be finite. Use {"sprite":"asset_name"} for a sprite {"sound":"asset_name"} for your own sound and {"asset":"sfx_name"} for one of the game's. An optional chain list beside windows names the windows where a ground combo stops unless attack is pressed again. Keep live variable references or expressions in reviewed manual code.
3. **Add windows in order.** Specify AG_WINDOW_LENGTH, AG_WINDOW_ANIM_FRAME_START and AG_WINDOW_ANIM_FRAMES each time. Holds may reuse a pose. Pose count cannot exceed window length in this helper. The largest exclusive pose end determines the strip length. Use the documented type, speed modes and cancel frames where needed. Treat AG_WINDOW_HAS_WHIFFLAG, early cancels and landing as separate branches when calculating actual recovery. Confirm the first controllable frame in each branch.
4. **Add boxes in order.** Each row needs HG_HITBOX_TYPE (1 physical, 2 projectile), HG_WINDOW (one-based), HG_WINDOW_CREATION_FRAME, HG_LIFETIME, HG_HITBOX_X, HG_HITBOX_Y, HG_WIDTH, HG_HEIGHT, HG_SHAPE, HG_PRIORITY, HG_DAMAGE, HG_ANGLE, HG_BASE_KNOCKBACK and HG_KNOCKBACK_SCALING. Explicitly record approved pause, scaling, flipper and other behavior. Check the template for inherited fields and defaults. A physical box needs HG_HITBOX_GROUP and must fit its window in this helper. Review intended single-hit groups and relative priority in overlapping regions. For successive hits verify rehit eligibility and hit lockout against the same opponent.
5. **Projectiles.** Set group -1 and supply HG_PROJECTILE_SPRITE. Separate projectile masks, motion, gravity, animation, lifetime and interactions with floor, wall, players, reflection, parry, other projectiles and special mechanics. A long-lived shot can outlast the action. Check owner loss, multiple instances, hitpause and cleanup. For dynamic behavior use the template's hitbox hooks and modify live instances where needed. Changing the grid alone affects future creations.
6. **Review.** Compare timeline.csv, frames.csv and art.csv with the intended outcomes. Occupied time excludes hitstop, extra whiff frames, looping, charge, cancels, landing and scripted changes. Merge only the targeted attack files. Check set_attack, attack_update, sprite origins, animation overrides and reset logic. Test startup, last active frame, contact at each region, whiff, parry, trade, hit interruption and landing. Record the results before revising.

The following is a structural test fixture for a single window with no hitbox. It has no gameplay recommendation. For a complete executable fixture including projectiles see tests/test_workshop.py in the repository.

```json
{
  "attack": {
    "AG_CATEGORY": 0,
    "AG_SPRITE": {"sprite":"jab"},
    "AG_HURTBOX_SPRITE": {"sprite":"jab_hurt"}
  },
  "windows": [
    {"AG_WINDOW_LENGTH": 1, "AG_WINDOW_ANIM_FRAME_START": 0, "AG_WINDOW_ANIM_FRAMES": 1}
  ],
  "boxes": []
}
```
