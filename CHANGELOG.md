# Release history

## 정진 v2.1.20 — Clean official arms, waiting uniforms and fitted ribbons

- Remove the fused sleeve/forearm faces that produced fins and stretched shirt triangles during flag raises. Retain authored faces, torsos and hands, and build continuous sleeve/forearm surfaces from the same measured elbow and wrist targets. Close the shirt side beneath the retained texture; use matching navy sleeves for waiting athletes and coaches.
- Remove source trouser strips below waiting athletes' waists and overlap their hakama waistband with the higher official-source torso. Recolor collar highlights with the uniform setting.
- Replace thick glowing ribbon boxes with a narrow, non-emissive cloth strip following the helmet and neck contour. Preserve left white/right red identities independently of uniform selection.
- Verify 92 regressions, production build, six close-up visual smoke views and individual/team victory and substitution smoke. Speech is request-spied, not acoustically auditioned.

## 정진 v2.1.19 — Competitor ribbons and full uniform colors

- Preserve the existing chief right-hand red flag and opposite-facing assistants left-hand red flag placement.
- Identify the left/player competitor with white and the right/opponent competitor with red, independently of uniform selection. Use the same identity for point flags and victory declarations.
- Replace the tiny torso-mounted ribbon with a wider contrasting helmet-bone ribbon, including equipped waiting athletes.
- Recolor the separate pleated hakama along with the upper uniform; update waiting and reserve athletes consistently.
- Solve official elbows from measured upper/lower arm lengths with forward flexion, and remove excessive coach wrist rotation.
- Validate 92 regression tests and the production build; browser smoke checks navy uniforms, ribbons, referee hands, victory declarations and roster timing.

## 정진 v2.1.18 — Lineup, victory declaration and exit

- After a bout-winning point, return both competitors to their original starting lines, settle, raise only the winning side flag and call victory before any exit or roster update. Freeze the match clock and reject attacks during this ceremony.
- Defer individual/final-team result overlays until retreat, mutual bow and exit finish. Continue ordinary team bouts into the existing separate-player substitution only after the declaration.
- Keep draw declarations flag-neutral, preserve encho/representative rules and clear presentation targets before the next bout.
- Add winner-side, lineup, clock/input, declaration-order and final-exit regressions.
- Pass real Chromium smoke for individual red/blue-side victory, white team victory, lineup coordinates, flag transforms, declaration-before-roster change and exit-before-result overlay. Capture both declaration screens; victory speech requests are spied, not acoustically auditioned.


## 정진 v2.1.17 — Occasional inspections and quick kiai

- Roll an automatic equipment-check chance once per bout (18%), at most once, after 35–110 seconds of bout time. Wait for a safe break and keep a 90-second spacing across team bouts. Exclude practice, extension/representative play and the final 20 seconds.
- Automatic inspections stop the clock and resume after about 4.5 seconds. Manual control-panel inspections still require explicit completion.
- Remove drawn-out vowel spellings and raise fighter speech rates to 1.6/1.7 for short, brisk calls while retaining distinct male profiles and current-attack speech priority.
- Add automatic-frequency, safe-state, clock-freeze, manual-resume and quick-call regressions.
- Run a real Chromium smoke against the game: five-member entry, automatic stop/clock freeze/automatic resume, no-stop case, manual completion and short team speech requests. Browser runtime errors: none. Speech is spied for request verification, not acoustically auditioned. Store the passing report and resumed-game screenshot.


## 정진 v2.1.16 — Attack-synced kiai

- Remove fighter FIFO speech, which could play a previous waist call during a later head attack. Coalesce rapid requests to the current technique and replace obsolete fighter utterances with a short cancellation handoff.
- Preserve referee priority. With the single-channel browser speech engine, prioritize the controlled blue fighter over conflicting opponent calls rather than queueing delayed opponent kiai.
- Add waist-to-head and before-onset replacement regression cases.


## 정진 v2.1.15 — Reliable sustained kiai

- Stop cancelling every utterance on every swing. Retain and serialize fighter calls; only referee calls preempt, and stale cancelled callbacks cannot stop a new call. Clear pending speech on mute and recover a stalled utterance with a bounded watchdog.
- Refresh available voices at call time without discarding a previously loaded voice list during a transient empty response.
- Use sustained kiai vowel spellings for head/wrist/waist calls and preserve separate team timbres at less rushed rates. Default speech engines still cannot guarantee an expressive shout.
- Add queue ordering, referee priority, mute, stale-callback and kiai-label regressions.


## 정진 v2.1.14 — Team voice selection and greeting clearance

- Remove the explicit female-priority fighter voice selection. Route swing events separately for blue/white; choose distinct identified Korean male voices when available, with different low pitch/tempo profiles when only one exists. Skip fighter TTS if no male voice is identified instead of falling back to a female default; strike effects remain available.
- New Sound voice creation was attempted after user approval but was blocked by Sound content policy. No fixed generated kiai files are included.
- Widen outside-line teammate separation and reduce depth overlap. Both right gloves retain the shared greeting target; preserve the left-hand carry and continuous entry.
- Existing sculpted head assets remain in use; complete head/texture replacement is outstanding.


## 정진 v2.1.13 — Brisk referee calls

- Remove the excessively low 0.55 referee pitch; use 0.95 pitch, 1.55 speech rate and maximum speech volume for shorter, clearer calls.
- Use a short exclamatory call and reduce the scoring-call delay from 80 to 40 ms. Preserve fighter kiai and existing mute behavior. Browser voice timbre and expressive shouting still depend on the installed speech engine.


## 정진 v2.1.12 — Waiting arm poses and facial sculpt correction

- Give both navy/white uncovered waiting athletes explicit close-to-body elbows and relaxed wrists. Pose kneeling coaches with flatter palms over their thighs; restrict the kneeling leg bake to original leg vertices so hand vertices are not folded as legs.
- Keep referee flag animation on its existing solver; optional waiting-pose elbow/hand controls apply only to the waiting cast.
- Correct facial depth thresholds to the measured source mesh front (around z 0.05, rather than 0.13). Adjust nose/brow/eye/jaw shapes across the existing fictional Korean/Japanese cast and keep hair recoloring off the face. These remain sculpts of the existing asset, not newly scanned heads.
- Inspect both team colors and a face closeup in an isolated browser view. Add regression coverage for waiting elbows/palms, real head-vertex changes and source/body preservation.


## 정진 v2.1.11 — Continuous outgoing heading

- Stop tracking the stationary teammate greeting target after the handoff. Face an exit goal beyond the outgoing route so passing the former target cannot cause a reverse turn.
- Preserve the left-hand carry, outside-line greeting and existing exit/entry positions. Add full-route heading regression coverage.


## 정진 v2.1.10 — Anatomical left-hand carry

- Correct the model-facing convention: +Z forward means the +X glove is anatomical left. Carry with arm 1 and greet with arm 0.
- Apply the same single-left-hand carry to initial entry, bow, approach, substitution and outgoing retreat; blend into two-hand grip only during the draw phase.
- Add regression checks for handedness and initial-entry/draw lifecycle.


## 정진 v2.1.9 — Waist carry during retreat

- Reinspect supplied high-school match frames at 22–27 seconds. Keep the exiting athletes facing the opponent during backward retreat and bow.
- Replace the downward carry with a near-horizontal left-hand shinai beside the waist; share carry landmarks between waiting models and outgoing/incoming actors.
- Relax uncovered rear waiting hands and remove visible floor-shinai props. Preserve outer sideline waiting clearance and the outside-line teammate greeting.


## 정진 v2.1.8 — Sideline waiting clearance

- Move both fully equipped sideline competitors to the outer arena ends (x ±9.8, z −1.5).
- During substitution, approach the existing outside-line greeting position smoothly and stop before greeting. Preserve the inside-line bow and continuous next-player entry.
- Cover waiting clearance and approach/entry continuity with regression checks.


## 정진 v2.1.7 — Waiting equipment and team handoff

- Keep three rear waiting positions populated in both team sizes; lower their hands, lay down their shinai, and fully equip the competitor nearest each coach.
- Fully equip the next competitor at each side. Carry the shinai low in the left hand, with the blade slanting downward, instead of projecting a two-handed guard or holding it high.
- Add a presentation-only exit sequence: stop one step inside the boundary, bow to the opponent, cross out, greet the incoming teammate with the right glove, and enter with distinct actors. Keep the match clock frozen through the existing ceremony.
- Separate glove skinning only for the single-hand waiting/greeting pose; preserve the existing common two-hand grip during combat.
- Check five-member waiting layout and isolated inside-line bow/outside-line glove greeting in the browser. Add coverage for rear occupancy, continuous exit placement and bounded greeting targets.


## 정진 v2.1.6 — Team cast and score records

- Stand waiting kendoka farther from the boundary with shinai; place kneeling coaches inside marked squares near the stands. Add compact practice movement for the end waiting slot.
- Vary fictional Korean/Japanese cast head shapes, hair, glasses and body builds; preserve roster builds during separate incoming/outgoing actor handoffs.
- Display team wins (total points) in the HUD and both sides of arena scoreboards, including live bout points without double counting completed bouts. Circle the first scoring record; show warnings as triangles and penalty points as ㅂ.
- Verify geometry grounding, team totals, two-warning penalty awards, roster identity consistency and existing animation/control regressions.
- Browser visual smoke attempt blocked by repeated CDP focus-emulation timeouts.


## 정진 v2.1.5 — Controls and referee calls

- Move head guard to Q and thrust to Space. Keep mobile head-guard hold and thrust tap actions intact; update the button legends, warning prompt and help text together.
- Correct the stale help text for full-floor movement, seme on 2, body-check on 1 and F1 home.
- Bring the referee's scoring call closer to the flag raise and use a slower, lower-pitched Korean speech setting. Prefer available Korean male voices without accidentally matching "female" as "male"; voice availability remains device-dependent.
- Continue tied individual regulation matches into a next-point-wins extension with the "승부" call. Preserve regular team draws and representative-bout handling.
- Add an explicit inspection request for shinai, uniform/armor, player welfare or other stoppages. Freeze the clock/actions, move the chief official closer, and resume only after "점검 완료 · 시작". These reasons are manually requested, not automatic defect or fall detection.
- Verify portrait 390×844 and landscape 844×390 layouts, thrust input, R stance and the inspection/resume UI. Add regression coverage for extension and inspection lifecycle.

## 정진 v2.1.4 — Arena scoreboards and team areas

- Replace the two white event signs with double-sided electronic scoreboards showing live individual points, remaining time, team wins/totals and bout role. Court and spectator faces share the same display; screens do not receive cast shadows.
- Lower the main championship banner and place the scoreboards in front of the stands with physical separation from the audience.
- Replace simple bench figures with shared baked seated kendoka geometry, textured uncovered heads and seated coaches. Remove the isolated shinai rack and use that side area for additional waiting players and coaching staff.
- Recheck the supplied high-school footage at 23–34 seconds. Move incoming competitors' waiting positions to the far side to avoid foreground perspective enlargement; preserve continuous entry and separate outgoing actors.

## 정진 v2.1.3 — Separate incoming team competitors

- Replace the apparent same-player retreat/re-entry with separate outgoing and incoming actor pairs. Next competitors wait outside the court, enter continuously, and remain active after the previous pair exits.
- Switch roster names at entry rather than at the previous bout's end. Reset inactive actors when restarting or returning home. Hidden reserves skip skinning updates.
- Add a repeatable "선수 교체 확인" control to the motion reviewer and regression coverage for actor identity, entry continuity and roster handoff timing.

## 정진 v2.1.2 — High-school match reference

- Add a short outgoing walk/bow and the existing entrance ceremony between team bouts. Both 3- and 5-member orders are retained and the match clock waits for the ceremony.
- Give the three officials independent observation speeds and start/stop thresholds. Stagger their point flags while retaining the existing unanimous scoring result.
- Add twelve seated court-side teammates, delayed reactions on the scoring side, and subtle head/torso movement in the public seats. Geometry is shared and instanced audience updates are capped at 24 Hz.
- Lower and rotate the torso more during received waist cuts, with less forward lunge and foot lift. Preserve the existing waist directions, hand trajectory and rigid shinai length.
- Advance the visible release badge and service-worker cache identifier together. Preserve previous kote, full-floor controls, mobile layout and non-scoring contact fixes.

## 정진 v2.1.1

- Pause match time and reject attack input during penalty stoppages. Open the passing lane only after a cut clears the block, evasion, and parry checks.

- Refine big and small men timing from the supplied head-strike montage. Join the lift and downswing without an abrupt hand-direction change, align torso commitment with the downswing, and retain the contact key and late follow-through.
- Use the same preparation key in the game and motion reviewer.

## 정진 v2.1.0 — 2026-12-14

- Expose 3/5-member team selection in the intro and preserve the exact senpo/chuken/taisho and senpo/second/chuken/fukusho/taisho roster orders. Retain saved team sizes and the existing bout/scoring engine.
- Add game-format eight-country individual and team knockout tournaments with country selection, visible quarterfinal/semifinal/final brackets, next-round play, explicit automatic results for other matches, draw replays and final champion results. This is a fictional game draw, not official WKC results/rules.
- Preserve all v2.0.5 drive, replay, body-check/F1, WKC signage and previous model changes. Keep the last point's counter flag when replaying kaeshi-do; provide a replay contact-freeze control for visual checks.
- The supplied kaeshi-do video confirms the existing men-guard → A counter workflow. See reference notes; this is not a claim that current motion reproduces that athlete exactly.

## 정진 v2.0.5 — 2026-12-14

- Carry momentum through contact using a nonzero starting slope on the shared forward/lateral finish curve. Keep the forward grip and torso drive through early run-out instead of restoring the idle arms while the body glides away. Existing foot-controller code and waist swing direction definitions are unchanged; training retains its shorter recovery.
- Remove residual source handle triangles that could deform beside the real rigid shinai. Reconstruct replay contact positions from the recorded attack instead of stale live fighter fields. Add an actual highlight replay control to the action reviewer for regression checks.
- Replace main, side and floor selection-trial signage with the requested `World Kendo Championships` / `2027 WKC` labels. This is user-directed game scenery, not an assertion of official event affiliation.
- Give `1` body-check its own highlighted/touch button instead of lighting wrist/do defense. Existing boundary-shove rules and F1 intro return remain unchanged; the preservation test permits only these exact UI edits.
- Validation: 28 automated tests including momentum, committed grip, source-handle removal, replay isolation, boundary shove and previous feature preservation; production build. Visual quality is assessed separately in the public application.

## 정진 v2.0.4 — 2026-12-14

- Replace the outward elbow pole with a forward folding, shoulder-to-grip constrained elbow solve. Keep both hands on the common handle through overhead actions.
- Make the men preparation compact and make men/small-men/kote/hiki-men hand height descend monotonically after preparation. Retain the separate do/gyaku-do/kaeshi-do arcs and existing contact timing.
- Stop filtering the already sampled attack hand/tip a second time in the renderer; the displayed blade now follows the attack key directly instead of lagging its contact pose.
- Retain the v2.0.3 attached tare/name panels, v2.0.2 feet/finish, human officials and original rule/input preservation. Validation: 25 tests including overhead downswing and inward elbow constraints, plus production build. Visual review remains separate from these numeric checks.

## 정진 v2.0.3 — 2026-12-13

- Hide the old procedural model's duplicate name plane while continuing to share its live name material. Move the replacement name panel and side tare flaps back onto the hakama front instead of leaving black plates suspended ahead of the waist. No action, rule or input changes.

## 정진 v2.0.2 — 2026-12-13

- Fix the L-shaped run-out: lateral and forward travel now share one progress curve through the complete finish; return both axes together. Preserve contact-first timing and waist swing definitions.
- Preserve world-space support contacts during diagonal travel, drive follow-through steps by floor distance, and discard stale foot anchors at exchange resets.
- Separate vertical hakama drape from shin stretching and counter torso pitch below the waist. Lock the padded glove centres to the shared shinai grip and exclude them from white-shirt recoloring.
- Correct the action review to include the engine's full 0.85-second passing recovery instead of truncating it to 0.29 seconds. Remove the foreground chief from player motion review; retain the separate official view and all officials in the actual game.
- Gather the driving rear foot during the latter half of entry and limit its reach under the widening hem, preventing an isolated bare foot from being left behind the garment.
- Record observations from the supplied world-championship clip in `docs/WORLD-CHAMPIONSHIP-REFERENCE.md`. Close-contact outcomes, mobile performance and fully authored hand anatomy remain future work. Automated validation: 24 tests and production build.

## 정진 v2.0.1 — 2026-12-10

- December 13 verification: isolate officials from foreground players in the action reviewer, visually check both flag signals and smoke the public full game. All 21 tests and production build pass; preserve original main production. This remains a stylized runtime rig, below the intro key-art quality target.

- Replace authored referee body silhouettes with a free CC0 textured human asset and a seven-bone arm rig; keep independent flag pivots, recolor the tie red and retain three officials.
- Raise the continuous hakama waist under the do, broaden its pleated hem and remove the underlying split-trouser/hip surface. Enlarge the men further and add side tare flaps; retain the thick do silhouette and grounded low-clearance feet.
- Replace the side-step-then-forward finish with a continuous diagonal after contact. Forward and lateral motion begin together, with a restrained body turn toward the pass. Contact timing and waist swing directions remain unchanged.
- Preserve v2.0.0 at tag `jeongjin-v2.0.0` before this follow-up. New asset provenance is recorded alongside the source model.

## 정진 v2.0.0 개편 — 2026-12-10

- Public version naming follows the user's v1 baseline / v2 major remodel convention. Existing historical v2.1.x tags are retained; use release tag `jeongjin-v2.0.0` for this remodel.
- Connect the detailed free kendoka candidate to the full existing game's action targets, including all eight attacks, kaeshi-do, guards, stances, seme, clinch, entry, bow and training. Preserve engine, input, roster and training logic against historical v2.1.1.
- Replace trouser-like lower geometry with one continuous pleated hakama, enlarge the men and thicken the do silhouette. Retain bare-foot coloring. Use a 19-bone cage and independently grounded, bounded low-clearance feet; preserve exact local joint matrices under parent scaling.
- Replace the referee silhouettes with tailored slim sleeves, shaped faces/hair, grey trousers, black socks, white shirts and red ties. Preserve three referees and independent red/white flag pivots.
- Replace the old dojo with a tournament court, bleachers, officials' desk and ceiling lighting. Remove arena brand slogans; use the requested 2027 world-championship national-team-trials setting.
- Provide a full action review at `/v3-lab.html`; root `/` remains the complete game. The key art remains the visual target, not a claim that the real-time scene matches its quality.
- Validation: 20 automated tests and production build; browser checks of action selection/poses, 5-member team start, pause, and automatic training 10/10 completion. Desktop review displayed approximately 16.7ms average frame interval; mobile hardware remains unverified.
- Deploy only the separate `jeongjin-kendo-v3` project from `codex/v3-character-animation`. Existing main production stays separate.

## v2.1.1 — 2026-12-08

- Replace the standalone underlined training link with an equal-sized rectangular button beside free practice. Keep the main start button on its own full-width row.
- Separate upright suburi from the match lunge and eliminate the post-render lateral root override. Counter-rotate pelvis against torso pitch and cap hakama angles to prevent plank-like lower-body lean.
- Local browser smoke: ten training repetitions completed, restart worked, men/kote inputs executed, no captured console errors. Not a full contact-range/all-technique visual certification.
- v2 maintenance baseline before v3; existing engine and blade direction definitions unchanged.

## v2.1.0 — 2026-12-08

- Production release requested by user, using the existing main branch and canonical domain. Includes the previously uncommitted referee fixes below. Training entry linked from intro. Automated tests/build passed; animation visual review and browser performance measurement remain incomplete.

- Fixed overextended planted feet during fast pass-through motion: constrain horizontal foot reach relative to the pelvis and drive hakama orientation from the corrected leg pose. Added a reach regression test (11 tests passing). Visual confirmation still pending.

- Added warmup.html as a local pre-match training prototype: forward/back shomen and faster repetition, 10/20/30 counts, tempo selection, automatic demonstration or Space/touch input, pause/reset. Uses existing men motion rather than claiming a validated hayasuburi-specific animation. No match scoring or engine changes. BKA warm-up guidance: https://www.britishkendoassociation.com/stretching-and-warm-up/ . Browser motion review is pending.

- Reviewed timestamped contact sheets from men, kote, retreat/reverse-do and kaeshi-do reference clips. Added a short men entry rise and bounded landing compression, disabled the unrelated walking sine during attacks, and floor-aligned entry support feet.
- Added referee collar leaves/pocket/seams and dojo timber panel trim/ceiling light fixtures; existing hair, proportions, uniform colors and flag behavior remain unchanged. These are incremental procedural details, not replacement human models.

- Follow-through: reduce step cadence from 0.09s to 0.24s, reduce foot clearance from 0.07 to 0.018 world units, and retain previous rendered foot contacts across steps instead of resetting anchors to the body-local pose.
- Reduce ordinary gait amplitude and pelvis roll; retain attack direction, contact timing, finish path and scoring.
- Added deterministic low-clearance/cadence and landing-profile regression tests. Ten tests and production build pass.
- Reference clips in ../media-analysis were reviewed as timestamped contact sheets after locating Python and installing a local video decoder. Continuous game playback comparison and performance measurements remain pending; no production deployment performed in this session.
- Existing uncommitted v2.0.2 referee/cache changes predate this session and are preserved; do not mistake the local package version for a verified live release.

## v2.0.2 — 2026-10-11

- Repaired the remaining referee shoulder/sleeve gap with an inset arm pivot and a closed, flattened sleeve head overlapping the shirt in depth and width.
- v2.0.1 preserved the previous geometry but did not solve this visual defect.
- Preserved referee profiles, uniforms, flags and all fighter motion/scoring.
- Added a six-arm geometry overlap regression check; advanced the service-worker cache and version marker.
- Visually checked the standing chief referee in the local practice screen and an enlarged shoulder capture; raised-flag poses are not yet visually verified.

## v2.0.1 — 2026-10-11

- Base: v1.2 commit 174009a; its final referee shoulder/sleeve geometry is preserved and regression-tested.
- Existing game's forward cuts now finish on a separate lateral lane after the contact-range decision. Retreat cuts and tsuki keep their existing behavior.
- Foot planting and extended follow-through run in the existing game, not only the demo.
- Waist swing direction, guard/scoring probabilities and uniforms are preserved.
- Updated service-worker cache generation and added visible version marker.
- Same repository, main branch and production URL; v2-demo is only a reference scene.
- This is procedural animation refinement, not a new photorealistic rig/model.

## v2.0.0

- Partial integration: foot planting only. Full demo route was not integrated.

## v1.2 — 174009a

- Final referee sleeve joins; fighter pleat shading; removed green background decoration.
