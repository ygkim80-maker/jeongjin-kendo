# 정진 v2.0: graphics replacement, not a new reduced game

Baseline: v2.1.1 / 4ccb3b43c6d6a4a068e89acf03b6ee90f0964b45.
Production stays on main. Development branch: codex/v3-character-animation.

## Preserve without omissions

- W big men, S small men, D kote, A do, Q tsuki.
- Left/right movement; backward + W/S hiki-men; backward + A hiki-do; forward + A gyaku-do.
- Up men guard; either Shift kote/do guard; Space seme; 1 boundary push.
- E chudan/tsuba engagement; R jodan; C camera; Escape pause/resume/end navigation; F1 intro.
- Touch controls, movement joystick, held inputs, keyboard/touch release handling.
- Kaeshi-do after a successful head guard, existing waist swing directions, hit-before-pass trajectory.
- AI difficulty 1–10, distance/timing/guard/score probabilities, penalties and two-warning points.
- Solo, 3/5-member team rosters, wins/points/draws/representative bout, settings and records.
- Entry/bow/draw, referee flags, restart, audio, highlight replay, free practice and pre-match training.

The engine remains the sole authority for scoring, state and position. The new
renderer consumes that state; an animation event must not award a point or
silently change distance, timings, cooldowns or key mappings.

## Required graphics change

Replace disconnected procedural body parts with a genuinely skinned humanoid
asset and reusable clips; attach shinai to a hand socket, constrain the second
hand, ground feet with bounded leg reach and preserve hakama/body connectivity.
Do not claim improved models from just adding seams, metallic material or lights.

First acceptance sample: one complete kendoka, chudan -> men -> contact -> landing
-> follow-through -> recovery; front and side playback, slow motion and real time.
Then every existing action/state, both teams, referee signals and mobile controls.
Measure load size, frame time and mobile behavior before replacing production.

## Current status — 2026-12-10

- Public naming is Jeongjin v2.0. The existing branch/project names containing v3 stay unchanged by user request.
- The inspected free candidate is now retargeted to the full existing game through a 19-bone cage, with a continuous pleated hakama and independent low-clearance foot placement.
- All existing attacks, counter, guards, stance, entry and bow use the existing renderer's action targets. This is runtime retargeting, not an asset containing authored animation clips.
- Referees and tournament arena are replaced on the development branch; scoring/input sources remain byte-preserved against historical tag v2.1.1.
- The user explicitly requested completing the game integration and deploying this separate project without asking at every stage.
- Production target: `10004/jeongjin-kendo-v3`, branch `codex/v3-character-animation`. Existing `jeongjin-kendo` main is not merged or promoted.
- No claim of photo-real or key-art-equivalent quality. Mobile hardware performance is not certified by desktop frame measurements.
