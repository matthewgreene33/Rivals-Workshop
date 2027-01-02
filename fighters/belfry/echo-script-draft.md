# Reversed echo launch: script draft

Draft. Not parsed or run in the game. The echo equals the original hit in damage and knockback. The echo is allowed to KO.

The documented angle flipper 5 reverses only left and right, so a full reversal needs script:

1. hit_player.gml: when a marked opponent is struck by anything except the blast or an echo, clear the mark and store
   `echo_angle = (get_hitbox_angle(my_hitboxID) + 180) mod 360`, on hit_player_obj.
   This helper already accounts for angle flippers.
   Also save `echo_time`, the full hitstun of that first hit. Later hits never change either value.
2. update.gml: count echo_time down every frame, whatever else hits the target. At zero, `create_hitbox(ECHO_ATTACK, 1, target x, target y - 30)` and set the new hitbox's kb_angle to echo_angle. Copy damage, base knockback and growth saved from the first hit.
3. got_hit.gml and parry handling: clear the mark when the marked opponent hits or parries the bat. There is no mark timer.
4. Always clear a pending echo angle on death. Whether the mark itself survives a lost stock is undecided.

Check in Practice:
- create_hitbox's page does not state its return value. Confirm it returns the hitbox id.
- Whether get_hitbox_angle already includes facing. Test both facings; mirror only if it does not.
- Angle 361 must resolve to the real 40 or 45 degrees first, or its opposite is wrong.
- A grounded target hit downward bounces up, which would undo the reversal.
- The frame hitstun ends: the target must not get a free frame to act or air dodge before the echo connects. Also cover teching, landing and a KO during hitstun (no echo).
- Whether the countdown should hold during hitpause. The first hit's hitstun does not run during its own hitpause, so counting through it would fire early.
- Low percent launchers: by the studio formula (base 6, growth 0.5, straight up from the ground) the target is only 6 to 40 px up when the echo fires at 0 to 50 percent, so the echo may find them landing.
- Parry during the delay, and two bat players marking the same target.

Sources: rivalsofaether.com pages get_hitbox_angle, create_hitbox, hitbox-grid-indexes.
