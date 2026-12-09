# First character asset — 2026-12-08

## Day 2 — 2026-12-09

### Arm and weapon batch

- Added mirrored shoulder/forearm/hand bones (9 total), smooth conservative arm influences, and a small-range cyclic arm trial. Raw original geometry/UVs remain unchanged at rest.
- Added an asset-specific fitted shaft mask and reversible indexed-triangle removal, keeping hands and lower body. Replacement shaft has bamboo divisions, longitudinal seams and tip leather, parented to the right hand socket.
- Browser tested arm+shaft together. Found residual original shaft geometry and widened the asset-specific mask within safety tests; visually inspected again. No console errors captured.
- Added an edge-stretch diagnostic. Initial sharp influences produced ~4.5x worst edge stretch; smooth transitions reduced it. The accepted trial is deliberately bounded to small rotations with sampled maximum stretch below 1.5x. This is an engineering guardrail, NOT a claim of natural full attacks.
- Full overhead strikes remain unaccepted because this fused static asset lacks independently authored arm/weapon topology. Never promote this as a finished combat renderer. V2 input/engine and production unchanged.

- Topology inspection after positional welding found one connected component: 16,236 vertices, including body and weapon. Therefore independent arm/weapon motion cannot be assumed from separate object names.
- Added a reversible three-bone torso skinning trial on a cloned geometry, with original material/UVs retained and lower-body weights fixed to the pelvis. Original GLB unchanged.
- Added actual-asset tests for unchanged rest geometry, finite deformation and stationary lower-body vertices; total 15 tests and build pass.
- Local browser: torso trial button works, reported lower displacement 0.000000, no captured error logs; inspected rendered pose. This verifies only small torso deformation, NOT arms, legs, weapons or attack animation.
- Next prerequisite for full attacks: separate/retopologize the fused arms/hands/weapon or obtain a genuinely riggable equivalent without losing the selected external appearance. No paid service or v2 production changes.

## Revised external free candidate

The authored primitive-looking character was rejected by the user as a downgrade.
It is retained only as an internal rig experiment, not the visible V3 candidate.
Found and downloaded Mint's CC0 kendo GLB; provenance is stored alongside it.
The lab now displays this static asset with explicitly labeled inspection rotation.
Verified in-browser; the user found its appearance substantially better, while
noting the crude shinai. No approval of animated deformation or final integration
has been given. Next: validate riggability, separate/replace shinai and correct men
grille; no pretending that rotating a static mesh is character animation.

## Free-only decision and implementation

User declined paid credits. Do not generate paid assets or connect payment.
Blender executable not found in PATH or its usual Program Files location.
Implemented an authored Three.js SkinnedMesh prototype with 19 bones, weighted
clothing, hand-attached shinai and two-bone arm targeting. Local v3-lab.html
shows idle/overhead movement and front/side views. Tested normalized weights,
finite deformation, stationary feet and 0.17m two-hand grip spacing.
Browser renders and movement button checked, no captured console errors.
Not final artwork, not yet a correct complete men strike or walking cycle.
No new rig is installed into the production game. Next work: topology/armor
quality, a complete timed strike, lower-body IK and all-state renderer adapter.

Connected Higgsfield catalog inspected: tripo_3d (text-to-3D),
tripo_h3_1_image_to_3d, tripo_h3_1_multiview_to_3d.
No existing GLB/FBX/Blender character assets found in this repository.

Cost-only quote for one tripo_3d candidate: 12.5 credits. No job submitted.
Settings: textured PBR, detailed texture/geometry, 60,000 face limit, auto size.
This is a geometry candidate, not a validated rigged/animated game character.
Rigging, retargeting, animation correction and optimization are separate work.

Candidate brief: adult navy-uniform kendoka, accurate men/do/tare/kote,
natural athletic proportions, neutral A-pose, arms separated, separate legs
under hakama, bare feet. No held weapon, no platform/background geometry.
The shinai must be separately attached and both hands constrained later.

Prefer authorized multi-view references if text-only geometry is inaccurate.
Do not substitute a photo billboard or a generated video for an animated rig.

Before generation: obtain user approval for the quoted credit spend and inspect
current generation preferences. Do not retry a submitted generation on an
unknown result. Retain the returned job ID and exported asset provenance.

Acceptance: first inspect all sides, topology and separated limbs. Then rig
and test shoulder/hip/knee motion with armor and hakama. Only after that build
the real men clip, floor contacts and separate shinai attachment. V2 engine,
inputs, actions, training and modes stay preserved throughout.
