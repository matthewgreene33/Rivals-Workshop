# Belfry · session handoff

a new idea full original. something that would fit in Rivals

Current step · 1 Concept
Next · Resume with the creator on side special. Neutral special already has a draft.
Last tested build · none
Unverified · all in-game behavior

## Milestones

- [ ] 1 Concept, play loop and counterplay
- [ ] 2 Silhouette, scale, palette and kit outline
- [ ] 3 Local template loads and F5 shows a change
- [ ] 4 Movement, body masks and first strike
- [ ] 5 Recovery and signature mechanic survive interruption
- [ ] 6 Complete moveset and timing review
- [ ] 7 Finished art, UI, palettes, CPU and audio
- [ ] 8 Balance comparisons and regression pass
- [ ] 9 Clean release candidate and credits

## Creative authority

Creator controls all decisions. Offer no creative suggestions unless requested.
Record specific requests for assistance here. Keep suggestions separate from approvals.

- Look: the creator said "Lets work on that togethr". Ideas for Belfry's look are welcome. This covers the look only, and nothing is approved until they pick it.
- Body shape: they picked A. Offered: A bell-shaped wing cloak, B huge ears on a small lean body, C long wing-arms used like a fencer's blades.
- Colors: they picked B, midnight blue outside with a bright brass lining. Offered: A aged bronze and verdigris, B midnight blue and brass, C pale cream and plum.
- Clothing: they picked A, the bell ringer. Offered: A bell ringer, B duelist, C bare fur with bell parts.

## Decisions and revisions

Record choices, deferred questions, file paths, changes and evidence by build.
Keep one current step and one next action. Mark blocked game checks pending.

- Concept picked by the creator: the bat duelist (pitched by the assistant, chosen by them). Their words: "The Bat Duelist sounds awesome but way strong".
- Early note, now superseded: the echo was to be weaker than first pitched. Its limits are the reversed direction, the slow mark and the ways to lose the mark.
- Cast comparisons for the echo are in echo-comparisons.md. Facts only, nothing applied.
- Echo direction decided: the opposite launch vector, both horizontal and vertical. Their reasons: no cheesing off the side, no easy KO off the top, no double spike.
- Neutral B decided: aimed 360 degrees during a long startup, blast places the mark, next hit triggers the echo, head turns to show the aim. Aim can move pretty fast (their message stopped mid-sentence after this). Startup 60 frames. In the air you float there during it. They can act again 16 frames after the blast fires, entered as 60 startup, 1 firing frame and 15 recovery (76 total).
- Echo may KO. Their words: "i think its okay if the Echo KOs, we might have to nerf its down hit but ill see that later". Revisit the downward echo in playtesting. The opposite launch direction stands.
- DECLINED proposal, kept for reference: echo knockback 4 with no growth. Estimated drop from a downward echo is about 121 px on an average fighter and 137 px on Wrastor, at any percent. The shallowest bottom blast zone is 368 px below the stage. At 6 base and 0.65 growth, a normal spike, Wrastor drops 427 px by 50 percent. Calculated with the studio's launch formula, no steering, starting at stage level; not game tested. Someone already low can still be KO'd.
- Script approach: echo-script-draft.md, untested. Pictures: pictures/.
- Neutral B blast reach, in the creator's words: "1.3x the size of Julesvalles stage". Rivals Academy lists Julesvale's floor at 576 pixels wide, so 1.3x is about 749. Read as floor width, measured from the fighter.
- Neutral B blast, in the creator's words: "Size of a fighter in a circle, travels speed of Zetterburns fireball". The most common cast body is 59 pixels tall and 42 wide, so a circle about 59 across would match its height (reading, not confirmed). The fireball's speed is not in the Academy data, which only gives active frames 16 to 74. Measure it in Practice before setting a number.
- Echo mark lasts, in the creator's words: "Permanent until they hit or Parry you". Their next hit from the bat still sets off the echo. Whether losing a stock clears it is not decided.
- Echo timing, in the creator's words: "Echo Hits the moment the original hitstun ends, this will prevent it from stealing our kills and work the best".
- Echo during combos, in the creator's words: "It should save how many frames of hitstun the original hit would do, and the opposite vector, and it fires at that time and vector even if more hits are done".
- Echo strength: asked about damage and knockback, they said "I think equal". The echo copies the original hit's damage and knockback. Tentative wording, so tune after playtesting.
- Neutral B needs hand-written GML for the aim, head turn, air float, blast and mark. The timing grid alone does not cover them. Blast hitbox not placed yet.
- Blast hit, in the creator's words: "7 percent light backwards knockback". Read as a light push away from the bat, and told them so. "Light" has no number yet; ask for one or a cast move before building.
- Weakness, in the creator's words: "Low Weight?" Recorded as low weight. The question mark makes it tentative. Weight set by them at 1.3, lighter than anyone in the cast (Wrastor 1.2).
- First sketch drawn at the creator's request: concept/belfry-sketch-1.png, both cloak poses. Concept only, not approved and not a game sprite. Face, ear size and height in it are placeholders. About 50 logical pixels tall with ears, where many of the cast are 25 to 45.
- On sketch 1 the creator said: "Make it look more like Rivals of Ather". Sketch 2 follows the Rivals 1 art guide: 45 logical pixels tall with ears, larger flat color areas, heavier black outline, brighter colors, crouched stance. Approved as the look: "yeah i like that!"
- Jumps, in the creator's words: "I want 5 jumps that are smaller". Read as five in total, one from the ground and four in the air (max_djumps 4), and told them so. The studio's usual range for this field is 0 to 3, so check the extra jump in Practice. Speeds are set below.
- Correction: the creator rightly said full jumps go well above body height. By calculation the cast full hop is about 1.6 to 2.7 times standing hurtbox height (Zetterburn about 121 px against 59). The 90 px comparison used Belfry's sketch with ears, which is taller than the cast. Compare jumps in body heights from now on.
- Jump height, in the creator's words: "each of the jumps should go about exactly Belfry's height". Covers all five. Jump speed = sqrt(2 x gravity x height).
- Height, in the creator's words: "average height". Set to 59 px without ears, the most common standing height in the cast. Body width is open, so the body field is still blank. Each jump therefore rises about 59 px.
- Full hop and air jump speed set to 7.2, calculated from their jump height and gravity 0.44 for a rise of about 59 px over 16 frames. Not measured in game. The short hop is open.
- Jab: 3 frames of startup, set by the creator, so it first hits on frame 4. 
- Jab: 3 percent damage, set by the creator. Recovery 12 frames, set by the creator. Active 2 frames, set by the creator. Timing entered, 17 frames in total. Knockback is open.
- Jab reach, in the creator's words: "full body width out". Hitbox placed at head height, x 42, y -42, 42 wide, 26 tall, so it ends one body width past Belfry's front. Assistant's assumptions, told to them: body width 42, the most common in the cast, and the box's height.

- Jab knockback: creator said "normal jab", then "etalus jab3". Applied main hit angle 361, base 8, scaling 0.55 from bundled Academy 2.1.5.6 data. Preserved damage, timing and hitbox; hitpause remains undecided. Not game tested.

## Ground and air design pass

Short regular jumps with multiple air jumps. In the air, the wings stay open and flap. Attacks interrupt the wingbeat, then return to flapping. Fold into the bell silhouette only on grounded recovery or rest. Creator delegated down strong and all five aerials. Specials reserved for creator. See fighter.json actions for frame drafts. KO numbers target midweights before Echo, uncharged. No in-game tests. Check short-hop landing windows, late dash pop-up, third-hit-only Echo and up strong jump preservation. Attack grids still pending for these moves.
