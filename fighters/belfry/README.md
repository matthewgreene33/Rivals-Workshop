# Belfry

An original bat fighter for Rivals of Aether 1, filled out in conversation with the creator. Early design stage: nothing has been built or tested in the game.

## Continue in ChatGPT or another assistant

1. Read `AGENTS.md` at the top of this repository, then `.claude/skills/build-roa-fighter/SKILL.md` and its `references/conversation.md`.
2. Read `progress.md`, `art-direction.md` and `fighter.json` in this folder.
3. Ask the open question below, one plain question per message. Record the answer in the creator's words.

Paste this to start:

> Open fighters/belfry in this repository. Read README.md, progress.md, art-direction.md and fighter.json, follow AGENTS.md, and carry on filling out Belfry with me from the open question.

If the assistant cannot run the tools, it can edit `progress.md` and `fighter.json` directly, or keep a list of decisions to add later.

**Open question: what should Belfry's side special do?**

## Decided

| | |
|---|---|
| Look | Bell-shaped wing cloak, midnight blue outside, brass lining, rope around the waist, pale neck ruff. Approved reference: `concept/belfry-sketch-2.png` |
| Weakness | Low weight, 1.3 (lighter than anyone in the cast) |
| Movement | Run 6, air speed 6, gravity 0.44, fall speed 9 |
| Jumps | 5 in total, each about one Belfry high. Speed 7.2, calculated |
| Height | Average, 59 pixels without ears |
| Jab | Single quick headbutt. 3 startup, 2 active, 12 recovery, 3 percent, reaches one body width out; Etalus jab 3 main-hit knockback (361, 8 base, 0.55 scaling) |
| Neutral B | Echolocation blast, aimed 360 degrees during 60 frames of startup while the head turns to show it. Floats in the air. Can act 16 frames after firing. Fighter-sized circle, Zetterburn fireball speed, reaches 1.3x Julesvale (about 749 pixels). 7 percent, light backwards knockback. Leaves the echo mark |
| Echo mark | Stays until they hit or parry Belfry, or until Belfry's next hit sets off the echo |
| Echo | Same damage and knockback as the hit that set it off, launched in the exact opposite direction. Fires when that first hit's hitstun would end, even if more hits land. It may KO |

## Still open

- Jab hitpause
- Side, up and down specials. Ground moves and five aerials have design drafts in fighter.json awaiting implementation and testing.
- A number for the blast's light knockback, and the fireball speed, to be measured in Practice
- Body width, short hop, fast fall and the finer movement details
- Whether the mark survives losing a stock
- Game sprites. The sketches are concept art

`echo-script-draft.md` describes how the echo could be scripted and has not been run. `echo-comparisons.md` is reference data from the cast. `pictures/` uses stand-in boxes and figures. `history/` holds earlier saves for undo.
