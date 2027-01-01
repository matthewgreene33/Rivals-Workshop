# Answer timing questions in player language

Answer at once from the lookup. No project setup required. The numbers here concern the original game. Treat local measurements with a named version and conditions separately from published reference data.

## Direct lookup

From the skill root run only the relevant command. With no Python access use data/academy.json or [Frame Desk](../assets/Rivals-Frame-Desk.html) in a browser. Its calculator combines A startup with B endlag and allows signed tweaks. Leave the active field blank for unknown durations. Retain the source and patch caveats.

```sh
python scripts/frames.py show Wrastor "forward smash"
python scripts/frames.py stats Etalus
python scripts/frames.py rank "forward tilt"
python scripts/frames.py rank fair landing.whiff
python scripts/frames.py --archive rank ftilt
python scripts/frames.py mix Raster "forward smash" Edelus "neutral B"
```

1. Map wording to the input. Raster or Rastor means Wrastor in this context. Edelus means Etalus. Smash means strong. Neutral B means neutral special. Side B is fspecial. State the interpreted names naturally. Clarify only a material ambiguity. Confirm a named part, charge, airborne state, resource, hit or whiff if it changes the answer. Do not assume the first row answers every question.
2. Read every relevant variant and part. Preserve ranges, gaps, alternate hits and overlapping boxes. Never sum damage across mutually exclusive hit regions. A projectile’s active life can outlast the attacker’s commitment. A missing entry is unknown. Check the character page for qualitative mechanics, special routes or footnotes. The index omits narrative notes.
3. At 60 game frames per second, S frames of startup imply first contact opportunity on S+1 for an immediate local attack. A source using frame of first hit may differ by one. For a single uninterrupted sequence with A contiguous active frames and E endlag, occupied frames = S+A+E and first actionable frame (FAF) = S+A+E+1. For several intervals take the last inclusive active frame plus E+1 only if that attack actually follows that rule. Use published FAF when available. Handle hitstop, movement, custom cancels, charge, landing and whiff penalties separately. The upstream key firstActiveFrame is displayed as FAF by Academy and can exceed the end of the attack. Never use that field for first contact.
4. For a comparison use **rank**. Metrics include startup, endlag.hit, endlag.whiff, landing.hit, landing.whiff and faf. It uses one opening per fighter from the first listed variant. The first part supplies startup, with initial preferred over loop. Other metrics accept consistent scalar values among reporting parts or a matching conditional value. Report coverage, exclusions, min/max names with ties, and mean or median as asked. If mixed states or a different variant matter, filter the underlying rows explicitly and describe the cohort. Keep fractional averages. Integer implementation needs a user decision.
5. For a hybrid, give the requested phases separately, with each source. Wrastor forward strong startup is 13 frames, first active on 14. Etalus neutral special (Ice Hammer) supplies 20 frames of endlag. His own FAF of 88 belongs to the entire hammer move. With active duration open, the hybrid has no fixed total. If the user later specifies two contiguous active frames, the nominal sequence would occupy 35 frames and allow action on 36. This is a calculation example only. “Two faster” applied to startup changes 13 to 11 and leaves recovery untouched. If directed to apply it, save the request, source, baseline and signed delta in progress.md, edit just approved fields and diff the builds. Hold partial specifications outside simple mode until all inputs are known.

## Evidence and updates

- Credit [Rivals Academy and Sector 7-G](https://rivals.academy/library/) including SNC, Blair, Menace13, IGL and Jade. The [structured data](https://github.com/blair-c/rivals.academy/tree/main/data/rivals) supplies 18 fighters × 17 combat inputs, plus three indexed taunts. Numeric and categorical facts are kept locally. For a detailed answer link the character URL returned by the tool. Stats and hurtboxes retain the source's units.
- The baseline is **2.1.5.6**. Default rankings include selected patch checks only. Read patch_notice and separate_corrections before quoting archive_variants. [2.1.6.0](https://rivalsofaether.com/rivals-of-aether-balance-patch-2-1-6-0/) explicitly reduces Hodan forward tilt startup from 17 to 14. This changes the mean from 141/18 to 138/18. Do not shift all historical hitboxes or reuse old FAF. Conflicting Olympia down strong startup counts are excluded from adjusted startup. No warning does not establish currency.
- For “latest” or a target version, check the [official updates](https://steamcommunity.com/app/383980/announcements/) and intervening [patches](https://rivalsofaether.com/category/news/patch-notes/) for the specific move and system changes, then confirm in Practice if needed. For an absent field say what is known and which observation would resolve it. Do not present estimates as measurements. Record input frame, first and last contact, buffered first actionable frame, hitstop, surface, charge, hit or miss, patch and repeated trials. Preserve baseline rows so measurements can be audited.
