# Fill out the fighter in conversation

The creator talks. You write it down, show it and ask the next thing. They never need to see a file, a field name or a command. Run everything from the skill folder with Node 18+.

## Start

1. Make the folder once with `python scripts/forge.py new PROJECT --idea "their exact words"`. When resuming, read progress.md and run `next` instead.
2. Record everything they already told you before asking anything. People answer several questions at once.
3. Run `node scripts/studio.mjs next PROJECT`. It prints what is open and the one question to ask now.

## Each turn

1. Turn what they said into edits. One message can change many fields.
2. Say back what you recorded in a short sentence, in their words.
3. If a move changed, run `look`, check the picture yourself and show it to them.
4. Ask the one question from `next`. Ask it in your own plain words if that reads better. Give no options, examples or favorite answer.

If they jump to another move, go with them. The order in `next` is only a default. If they say “later” or “skip”, run `later`. If they say “go back”, run `undo`. If they say “stop asking”, just listen and record.

| They say | Do |
|---|---|
| Words about the fighter, a move or its purpose | `set PROJECT moves.fair.action "their words"`. Fields: name, idea, loop, weakness, silhouette, moves.X.action, moves.X.role |
| Frame counts | `timing PROJECT fair 9 3 16 8` for startup, active, recovery and landing |
| Where it hits | `hit PROJECT fair new x=40 y=-35 w=50 h=40`. Later changes use its number: `hit PROJECT fair 1 damage=8 angle=45 base=6 growth=.5 pause=5` |
| “Like Zetterburn’s” | `copy PROJECT fair Zetterburn`. Tell them what it could not copy, then ask where it reaches |
| Speed, jump, weight, size | `set PROJECT stats.dash_speed 7.5`, `set PROJECT body '{"width":40,"height":58}'` |
| “Is this slow?” or “who is fastest?” | Answer from `numbers` and frames.py. A question changes nothing |
| “Show me” or “let me try it” | `look` for a move. `page` or `open` for the playable fighter, per [studio.md](studio.md) |
| They send art | Save it as `PROJECT/art/fair_strip6.png`, with the number of drawings in the name, then `look` at it. Never redraw it unasked |
| “Give it an ice effect” | `effects PROJECT ice` to search, show what fits, then `effect PROJECT fx_ice ID seed=3` for the one they pick |
| “I changed something in the page” | `take PROJECT FILE` for a saved ZIP or copied design. With `open` it is already saved. Read the change list back to them |
| “Build it” | `fighter PROJECT NEW_DIR`, then tell them what is still a stand-in and how to load it |

## Feelings are not numbers

“Fast”, “heavy” or “huge reach” is a decision about feel. Record the words as they are. To turn them into a number, ask for one, or ask which cast member it should feel like and look that one up. If they say “you pick”, that covers the move or value they were talking about. Pick, say the number and why in one line, and note in progress.md that it was your pick. It does not cover the next one.

Keep their numbers even when they look unusual. State the cast range once if it helps, without arguing.

## Places and directions

x is pixels in front of the fighter, negative is behind. y is up when negative, and 0 is the floor. w and h are the full size. Base and growth are knockback at 0 percent and how much damage adds. Angle 0 is straight forward, 90 is up, 361 is the game's standard launch. Describe places to the creator in words, such as “from the chest to just past the fist”, and let the picture do the rest.

## Keep the thread

Every change saves the design before it in history/. `set` changes all its fields or none, and no command can break a move that worked. After a good stretch, update progress.md with decisions in their words, the picks they handed to you, and what comes next, so any assistant can continue the same conversation.

Art, effects and sounds come in when the creator asks or sends them. Never end the conversation as finished because the questions ran out. Only Practice in the real game shows whether the fighter works.
