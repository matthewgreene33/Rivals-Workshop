# Rivals of Aether 1 · Workshop sourcebook

Research snapshot · 31 December 2026 · PC Steam · app 383980

Use the **official manual** for identifiers, **patch notes** for changes and **creator guides** for workflow. Read the specific page before implementing an unfamiliar call. Test behavior in the target build. Links point to their authors. No game files or guide mirrors are included.

## Contents

- [Manual and templates](#official-manual)
- [Patch changes](#version-changes-worth-checking)
- [Creator guides](#human-authored-learning-path)
- [Function directory](#official-function-directory)

## Official manual

All 27 entries of the [manual](https://rivalsofaether.com/workshop/) in order. Direct links avoid the old www/workshop redirects. The site still labels the manual beta. See items.md for the workflows in sections 1.4–1.6.

| § | Reference | When to open |
|---|---|---|
| 1.1 | [Introduction](https://rivalsofaether.com/introduction/) | Paths, base template, Steam ID, root PNG sizes and F5 |
| 1.2 | [Config.ini](https://rivalsofaether.com/config-ini/) | Character metadata, version, elements and new-item ID |
| 1.3 | [Uploading Your Item](https://rivalsofaether.com/uploading-your-item/) | In-game uploader, Steam overlay and error codes |
| 1.4 | [Buddies](https://rivalsofaether.com/buddies/) | Optional companion integration |
| 1.5 | [Stages](https://rivalsofaether.com/stages/) | Adjacent stage format |
| 1.6 | [Skins](https://rivalsofaether.com/workshop-skins/) | Adjacent skin format |
| 2.1 | [Sprites](https://rivalsofaether.com/sprites/) | Horizontal strips, origins, masks and collisions |
| 2.2 | [Animation Names](https://rivalsofaether.com/animation-names/) | State art, fallback poses and platform origins |
| 2.3 | [Attack Names](https://rivalsofaether.com/attack-names/) | Canonical move files and attack mask names |
| 3.1 | [Scripts](https://rivalsofaether.com/scripts/) | Hook timing, script ownership, attack path and AI |
| 3.2 | [Functions](https://rivalsofaether.com/functions/) | Allowed calls and reference pages below |
| 3.3 | [Articles](https://rivalsofaether.com/articles/) | Player-owned objects and movement rules |
| 3.4 | [Player States](https://rivalsofaether.com/player-states/) | State constants and categories |
| 3.5 | [Player Variables](https://rivalsofaether.com/player-variables/) | Locomotion, hurtboxes, input and runtime flags |
| 3.6 | [Attack Indexes](https://rivalsofaether.com/attack-indexes/) | Default slots and manual variants |
| 3.7 | [Attack Grid Indexes](https://rivalsofaether.com/attack-grid-indexes/) | Categories, timing, speed, landing and cancels |
| 3.8 | [Hitbox Variables](https://rivalsofaether.com/hitbox-variables/) | Live hitbox ownership, reflection and timers |
| 3.9 | [Hitbox Grid Indexes](https://rivalsofaether.com/hitbox-grid-indexes/) | Spawn parameters, damage, angles, grouping and projectiles |
| 3.10 | [Hit Effects](https://rivalsofaether.com/hit-effects/) | Custom impact animations |
| 3.11 | [Custom Abyss Runes](https://rivalsofaether.com/custom-abyss-runes/) | Optional mode metadata and gameplay checks |
| 4.1 | [Rivals Workshop Helper](https://rivalsofaether.com/rivals-workshop-helper/) | Origin and hitbox placement |
| 4.2 | [Available Objects](https://rivalsofaether.com/available-objects/) | Engine objects and valid targets |
| 4.3 | [Colors.gml](https://rivalsofaether.com/colors-gml/) | Palette slots, shade ranges and hue wrap |
| 4.4 | [Input Names](https://rivalsofaether.com/input-names/) | Input tokens for button logic |
| 4.5 | [SFX List](https://rivalsofaether.com/sfx-list/) | Built-in sound identifiers |
| 4.6 | [Sounds](https://rivalsofaether.com/sounds/) | Custom OGG assets and playback |
| 4.7 | [Visual Effects List](https://rivalsofaether.com/visual-effects-list/) | Built-in effect identifiers |

### Official pages outside the contents

- [Hit particles](https://rivalsofaether.com/hit-particles/) covers six particle slots. [get_player_name](https://rivalsofaether.com/get_player_name/) and [article_destroy](https://rivalsofaether.com/article_destroy/) have their own pages outside the main function list. Check the latter before assuming an object is immediately gone.
- Adjacent stage references cover [scripting](https://rivalsofaether.com/stage-scripting/), [hooks](https://rivalsofaether.com/stage-scripts/) and [objects](https://rivalsofaether.com/stage-articles/).
- [Workshop archive](https://rivalsofaether.com/category/workshop/) and [patch notes](https://rivalsofaether.com/category/news/patch-notes/) are the starting points for updates. Archive page 22 failed retrieval. Individual API pages were checked through the function index instead.
- [Blank fighter](https://rivalsofaether.com/wp-content/uploads/2020/02/WorkshopCharacterTemplate-1.zip), [offscreen guide image](https://www.rivalsofaether.com/wp-content/uploads/2019/08/offscreen.png) and [GMEdit dialect archive](https://rivalsofaether.com/wp-content/uploads/2019/02/roa.zip) are download targets from §1.1. Their contents were not tested. [Dialect setup](https://github.com/GameMakerDiscord/GMEdit/wiki/GML-dialects#installing-dialects) and [Workshop Helper](https://github.com/dfornace/workshophelper) are companion resources.
- Official examples linked by §1.1 are [Sandbert](https://steamcommunity.com/workshop/filedetails/?id=1865940669) for structure and [Guadua](https://steamcommunity.com/sharedfiles/filedetails/?id=1866016173) for complex interactions. Study them locally. Do not assume sample stats are balanced or redistribute their assets.

### Version changes worth checking

These are selected additions and compatibility notes. Historical announcements are not a complete changelog for every build.

| Version | What to check |
|---|---|
| [2.1.9.0 and hotfix](https://steamcommunity.com/app/383980/announcements/) | Stage update_end.gml, CSS guards, draw order, solid platform behavior, will_die_from_kb, trigger_hit_shockwave, set_kill_bg and buffered reverse forward tilt. Confirm the target build. |
| [2.1.8.0 and hotfix](https://rivalsofaether.com/rivals-update-2-1-8-0-a-lot-to-unpack/) | Player pre_update.gml, set_state.gml and ignore_camera |
| [2.1.7.3](https://rivalsofaether.com/rivals-of-aether-balance-patch-2-1-7-3/) | Palette crash fix |
| [2.1.6.4](https://rivalsofaether.com/patch-2-1-6-4-the-one-that-revamps-practice-mode/) | Workshop save states unsupported in that Practice update |
| [2.1.6.0](https://rivalsofaether.com/rivals-of-aether-balance-patch-2-1-6-0/) | wallcling sprite fallback and get_color_profile_slot_range |
| [2.1.3.2](https://rivalsofaether.com/patch-2-1-3-2-notes/) | CSS and results hooks, hit detection on articles, idle variation, synced variables and knockback helpers |
| [2.1.1.0](https://rivalsofaether.com/rivals-of-aether-balance-patch-2-1-1-0/) | New character and state macros |
| [2.0.7.4](https://rivalsofaether.com/patch-2-0-7-4-notes/) | Ctrl+8 error display, F5 and local setting macros |
| [1.5.13](https://rivalsofaether.com/steam-workshop-beta-patch-1-5-13-notes/) · [1.5.8](https://rivalsofaether.com/workshop-beta-branch-patch-1-5-8-notes/) · [1.5.7](https://rivalsofaether.com/workshop-beta-branch-patch-1-5-7-notes/) | Historical Workshop changes including draw behavior, palettes and fallback AI |
| [Original announcement](https://rivalsofaether.com/steam-workshop-open-beta-is-now-available/) | Background only. Ignore old beta opt-in steps for a current installation. |

## Human-authored learning path

Work down one row at a time. Videos are indexed using their creator descriptions. Some off-site documents require an interactive viewer. Check tool and sheet versions against your installation.

| Do this | Read or watch | Try it |
|---|---|---|
| Get oriented | Mawral’s [Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=2513394496) and [Mawscope edition](https://mawscope.dev/roa/workshop-guide/starter-guide/) are versions of the same guide. [Resource list](https://mawscope.dev/roa/workshop-guide/tools-and-resources/) | Locate the scripts, sprites and root UI files. Separate learning examples from release assets. |
| Set up | RivalsLib [software](https://www.rivalslib.com/workshop_guide/quickstart/software_setup), [project layout](https://www.rivalslib.com/workshop_guide/quickstart/project_setup) and [Practice](https://www.rivalslib.com/workshop_guide/quickstart/in_game_testing) | Change the local name. Load the cog entry and verify a visible edit after F5. |
| Follow along | EquinoxDoodles [file placement](https://www.youtube.com/watch?v=lDdO8fsUuO0) and [fighter setup](https://www.youtube.com/watch?v=-plXqjjQ0OA) | Compare paths. Watch for helper code specific to the video’s template. |
| Choose a silhouette | Dan Fornace on [silhouette design](https://fornace.medium.com/fighting-game-design-with-dan-fornace-the-power-of-silhouettes-915fde48318f), RivalsLib on [proportion](https://www.rivalslib.com/workshop_guide/art/proportion) and [simplification](https://www.rivalslib.com/workshop_guide/art/simplification) | Show facing and the striking limb in solid black. |
| Draw one attack | RivalsLib [workflow](https://www.rivalslib.com/workshop_guide/art/workflow.html), [pixel art](https://www.rivalslib.com/workshop_guide/art/pixel_art_basics.html), [animation export](https://www.rivalslib.com/workshop_guide/quickstart/change_animation), BBPTV [sprite demonstration](https://www.youtube.com/watch?v=HI65suVBvkY) | Export anticipation, contact and recovery, then draw a matching mask. |
| Tune movement | RivalsLib [movement](https://www.rivalslib.com/workshop_guide/quickstart/change_movement) and [general stats sheet](https://docs.google.com/spreadsheets/d/14JIjL_5t81JHqnJmU6BSsRosTe2JO8sFGUysM_9tDoU/edit) | Compare dash distance and jump arc with two similar fighters. |
| Code a strike | Mawral on [windows](https://mawscope.dev/roa/workshop-guide/attack-windows/) and [hitboxes](https://mawscope.dev/roa/workshop-guide/how-to-make-hitboxes/), RivalsLib [attack edit](https://www.rivalslib.com/workshop_guide/quickstart/change_attack) | Delay contact by two game frames while leaving the pose count unchanged. |
| Add a sweet spot | EquinoxDoodles on [attacks](https://www.youtube.com/watch?v=8-JoxB0U4iM) and [groups](https://www.youtube.com/watch?v=7ECDCvDGmvY), Fudgepop’s [RoABox](https://fudgepop01.github.io/RoABox/) | Put both physical boxes in one group and give the tip priority. Test overlap for one damage event. |
| Script a mechanic | Giik’s [GML primer](https://docs.google.com/document/d/1DRM8hyQC3U1_7d08ADyeB9Y4AJPzVskP9W6QCS449jo/edit), RivalsLib [exercises](https://www.rivalslib.com/workshop_guide/quickstart/programming), [programming](https://www.rivalslib.com/workshop_guide/programming/) | Trace one variable from creation through hit, use, interruption and death. |
| Review examples | [DarkDakurai and VVizard series materials](https://github.com/DarkDakurai/RoA-Tutorial-Series), [Menace13 and contributors](https://github.com/Menace13/RoA-Workshop-Templates), [community wiki](https://rivalswsmanual.miraheze.org/) | Check lesson availability and reuse terms. The wiki is linked by the developers but was inaccessible during review. |
| Check balance | [Workshop frame data sheet](https://docs.google.com/spreadsheets/d/17jr81iEImv84DsjorBlCSu6SYxGEyUXO1aeAvE6EFqs/edit) and the stats sheet above | Match by move purpose, measure a punish and record the build date. Do not treat archived numbers as current. |
| Polish | Hyuponia’s [palette generator](https://cl-9a.github.io/RoAColorsGmlHelper/), Aether’s Workshop [color lesson](https://www.youtube.com/watch?v=qo4hmRbW8lQ), [animation fundamentals](https://www.youtube.com/watch?v=uDqjIdI4bF4) | Inspect a mirror match, movement silhouettes and alternate colors in motion. |

### More resources by task

- VVizard · [setup](https://www.youtube.com/watch?v=zKuZ_f5F82A), [attack scripting](https://www.youtube.com/watch?v=Wfc8wD6B168) and [upload](https://www.youtube.com/watch?v=grLL0ry83RU).
- PK King544 · [stages](https://www.youtube.com/watch?v=4e4BiE4787w). Tubb · [skins](https://www.youtube.com/watch?v=sXoGzL0RA4E). See [item workflows](items.md) for the full character template list.
- [Rivals Academy](https://rivals.academy/library/) and [data sources and conventions](frame-data.md) for main cast comparisons. The separate Workshop data sheet covers community fighters.
- [RivalsLib art references](art.md) and [PixelFX workflow](effects.md) cover the character look and effects respectively.

## Official function directory

Grouped by §3.2. The links use the resolved page names, including the legacy address for `set_ui_element`. Common engine calls and easing names without dedicated Rivals pages are indexed under [Functions](https://rivalsofaether.com/functions/). Some entries are restricted to stages. Check the execution context first.

### Available Common GML Functions

- `place_meeting`
- `position_meeting`
- `point_distance`
- `instance_place`
- `instance_position`
- `instance_nearest`
- `instance_furthest`
- `instance_number`
- `instance_exists`
- `instance_find`
- [`instance_create`](https://rivalsofaether.com/instance_create/)
- [`instance_destroy`](https://rivalsofaether.com/instance_destroy/)
- `draw_sprite`
- `draw_sprite_ext`
- `get_string`

### General Functions

- [`asset_get`](https://rivalsofaether.com/asset_get/)
- [`draw_debug_text`](https://rivalsofaether.com/draw_debug_text/)
- [`trigger_b_reverse`](https://rivalsofaether.com/trigger_b_reverse/)
- [`random_func`](https://rivalsofaether.com/random_func/)
- [`random_func_2`](https://rivalsofaether.com/random_func2/)
- [`attack_end`](https://rivalsofaether.com/attack_end/)
- [`get_state_name`](https://rivalsofaether.com/get_state_name/)
- [`set_state`](https://rivalsofaether.com/set_state/)
- [`set_attack`](https://rivalsofaether.com/set_attack/)
- [`iasa_script`](https://rivalsofaether.com/iasa_script/)
- [`clear_button_buffer`](https://rivalsofaether.com/clear_button_buffer/)
- [`can_tap_jump`](https://rivalsofaether.com/can_tap_jump/)
- [`is_special_pressed`](https://rivalsofaether.com/is_special_pressed/)
- [`hit_fx_create`](https://rivalsofaether.com/hit_fx_create/)
- [`spawn_hit_fx`](https://rivalsofaether.com/spawn_hit_fx/)
- [`spawn_dust_fx`](https://rivalsofaether.com/spawn_dust_fx/)
- [`get_gameplay_time`](https://rivalsofaether.com/get_gameplay_time/)
- [`get_game_timer`](https://rivalsofaether.com/get_game_timer/)
- [`get_stage_data`](https://rivalsofaether.com/get_stage_data/)
- [`set_victory_bg`](https://rivalsofaether.com/set_victory_bg/)
- [`set_ui_element`](https://rivalsofaether.com/set_hud_element/)
- [`get_instance_x`](https://rivalsofaether.com/get_instance_x/)
- [`get_instance_y`](https://rivalsofaether.com/get_instance_y/)
- [`get_instance_player`](https://rivalsofaether.com/get_instance_player/)
- [`get_instance_player_id`](https://rivalsofaether.com/get_instance_player_id/)
- [`get_training_cpu_action`](https://rivalsofaether.com/get_training_cpu_action/)
- [`print_debug`](https://rivalsofaether.com/print_debug/)
- [`get_synced_var`](https://rivalsofaether.com/get_synced_var/)
- [`set_synced_var`](https://rivalsofaether.com/set_synced_var/)
- [`user_event`](https://rivalsofaether.com/user_event/)

### Player-related Functions

- [`get_char_info`](https://rivalsofaether.com/get_char_info/)
- [`get_player_team`](https://rivalsofaether.com/get_player_team/)
- [`set_player_team`](https://rivalsofaether.com/set_player_team/)
- [`get_player_stocks`](https://rivalsofaether.com/get_player_stocks/)
- [`set_player_stocks`](https://rivalsofaether.com/set_player_stocks/)
- [`get_player_color`](https://rivalsofaether.com/get_player_color/)
- [`get_player_damage`](https://rivalsofaether.com/get_player_damage/)
- [`set_player_damage`](https://rivalsofaether.com/set_player_damage/)
- [`take_damage`](https://rivalsofaether.com/take_damage/)
- [`is_laststock`](https://rivalsofaether.com/is_laststock/)
- [`is_player_on`](https://rivalsofaether.com/is_player_on/)
- [`get_player_hud_color`](https://rivalsofaether.com/get_player_hud_color/)
- [`has_rune`](https://rivalsofaether.com/has_rune/)

### Sprite Functions

- [`sprite_get`](https://rivalsofaether.com/sprite_get/)
- [`sprite_change_offset`](https://rivalsofaether.com/sprite_change_offset/)
- [`sprite_change_collision_mask`](https://rivalsofaether.com/sprite_change_collision_mask/)
- [`set_hit_particle_sprite`](https://rivalsofaether.com/set_hit_particle_sprite/)
- [`set_victory_portrait`](https://rivalsofaether.com/set_victory_portrait/)
- [`set_victory_sidebar`](https://rivalsofaether.com/set_victory_sidebar/)

### Sound Functions

- [`sound_get`](https://rivalsofaether.com/sound_get/)
- [`sound_play`](https://rivalsofaether.com/sound_play/)
- [`sound_stop`](https://rivalsofaether.com/sound_stop/)
- [`set_victory_theme`](https://rivalsofaether.com/set_victory_theme/)
- [`suppress_stage_music`](https://rivalsofaether.com/suppress_stage_music/)

### View Functions

- [`view_get_wview`](https://rivalsofaether.com/view_get_wview/)
- [`view_get_hview`](https://rivalsofaether.com/view_get_hview/)
- [`view_get_xview`](https://rivalsofaether.com/view_get_xview/)
- [`view_get_yview`](https://rivalsofaether.com/view_get_yview/)
- [`set_view_position`](https://rivalsofaether.com/set_view_position/)
- [`shake_camera`](https://rivalsofaether.com/shake_camera/)

### Custom Colors Functions

- [`set_num_palettes`](https://rivalsofaether.com/set_num_palettes/)
- [`set_color_profile_slot`](https://rivalsofaether.com/colors-gml/)
- [`set_color_profile_slot_range`](https://rivalsofaether.com/colors-gml/)
- [`get_color_profile_slot_r`](https://rivalsofaether.com/get_color_profile_slot_r/)
- [`get_color_profile_slot_g`](https://rivalsofaether.com/get_color_profile_slot_g/)
- [`get_color_profile_slot_b`](https://rivalsofaether.com/get_color_profile_slot_b/)
- [`set_character_color_slot`](https://rivalsofaether.com/set_character_color_slot/)
- [`set_article_color_slot`](https://rivalsofaether.com/set_article_color_slot/)
- [`set_character_color_shading`](https://rivalsofaether.com/set_character_color_shading/)

### Shader Functions

- [`shader_start`](https://rivalsofaether.com/shader_start/)
- [`shader_end`](https://rivalsofaether.com/shader_end/)
- [`init_shader`](https://rivalsofaether.com/init_shader/)

### Attack/Hitbox Grid Functions

- [`get_attack_value`](https://rivalsofaether.com/get_attack_value/)
- [`set_attack_value`](https://rivalsofaether.com/set_attack_value/)
- [`reset_attack_value`](https://rivalsofaether.com/reset_attack_value/)
- [`get_window_value`](https://rivalsofaether.com/get_window_value/)
- [`set_window_value`](https://rivalsofaether.com/set_window_value/)
- [`reset_window_value`](https://rivalsofaether.com/reset_window_value/)
- [`get_hitbox_value`](https://rivalsofaether.com/get_hitbox_value/)
- [`set_hitbox_value`](https://rivalsofaether.com/set_hitbox_value/)
- [`reset_hitbox_value`](https://rivalsofaether.com/reset_hitbox_value/)
- [`get_num_hitboxes`](https://rivalsofaether.com/get_num_hitboxes/)
- [`set_num_hitboxes`](https://rivalsofaether.com/set_num_hitboxes/)
- [`reset_num_hitboxes`](https://rivalsofaether.com/reset_num_hitboxes/)
- [`destroy_hitboxes`](https://rivalsofaether.com/destroy_hitboxes/)
- [`get_hitbox_angle`](https://rivalsofaether.com/get_hitbox_angle/)
- [`get_kb_formula`](https://rivalsofaether.com/get_kb_formula/)
- [`get_hitstun_formula`](https://rivalsofaether.com/get_hitstun_formula/)
- [`get_hitstop_formula`](https://rivalsofaether.com/get_hitstop_formula/)
- [`create_hitbox`](https://rivalsofaether.com/create_hitbox/)
- [`create_deathbox`](https://rivalsofaether.com/create_deathbox/)

### Stage Scripting Functions

- [`end_match`](https://rivalsofaether.com/end_match/)
- [`get_match_setting`](https://rivalsofaether.com/get_match_setting/)
- [`get_marker_x`](https://rivalsofaether.com/get_marker_x/)
- [`get_marker_y`](https://rivalsofaether.com/get_marker_y/)
- [`is_aether_stage`](https://rivalsofaether.com/is_aether_stage/)
- [`get_article_script`](https://rivalsofaether.com/get_article_script/)
- [`music_play_file`](https://rivalsofaether.com/music_play_file/)
- [`music_stop`](https://rivalsofaether.com/music_stop/)
- [`music_set_volume`](https://rivalsofaether.com/music_set_volume/)
- [`music_fade`](https://rivalsofaether.com/music_fade/)
- [`music_crossfade`](https://rivalsofaether.com/music_crossfade/)
- [`get_bg_data`](https://rivalsofaether.com/get_bg_data/)
- [`set_bg_data`](https://rivalsofaether.com/set_bg_data/)

### Easing Functions

- `ease_linear`
- `ease_backIn`
- `ease_backOut`
- `ease_backInOut`
- `ease_bounceIn`
- `ease_bounceInOut`
- `ease_circIn`
- `ease_circOut`
- `ease_circInOut`
- `ease_cubeIn`
- `ease_cubeOut`
- `ease_cubeInOut`
- `ease_expoIn`
- `ease_expoOut`
- `ease_expoInOut`
- `ease_quadIn`
- `ease_quadOut`
- `ease_quadInOut`
- `ease_quartIn`
- `ease_quartOut`
- `ease_quartInOut`
- `ease_sineIn`
- `ease_sineOut`
- `ease_sineInOut`
