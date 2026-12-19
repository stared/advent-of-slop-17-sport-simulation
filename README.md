# Physics of Zouk

A browser-based study of six Brazilian Zouk figures for [Advent of AI Slop, day 17](https://advent-of-slop.quesma.com). Drag to orbit, scroll to zoom, press Space to pause and use the arrow keys to advance by 0.05 seconds. Open **Inertia & torque** to inspect a moment on either curve.

Switch movements or select a named phase to see the dancer step into the next pose. The loop clock holds during the transition and resumes if it was playing. Manual camera angles and zoom carry over. The default camera glides to the view for each figure. Frame stepping, graph scrubbing and reduced-motion mode stay immediate.

## Movement model

- **Roasted and Tilt** share a four-step weight transfer. Each supporting forefoot stays planted while its heel can pivot. The free foot lifts and steps. The diagonal stays parallel to itself in Roasted and turns with the body in Tilt.
- **Reverse Roasted and Reverse Tilt** start with the same leftward lean as the forward turns. Pause and select any of the four turns in the movement menu to compare them at the same time and camera angle. Tilt carries the head and low shoulder forward around the upright axis. Reverse Tilt carries them backward. In Roasted the chest folds first. In Reverse Roasted it opens first.
- **Snake and Tree** send a sideways wave through the body in opposite directions. The head and hips set the lean, the ribs shape the bend, and the pelvis follows the tangent at the base of the back. Select a landmark to pause at its rightmost position. The head leads in Snake and follows the hips in Tree.
- **Rau** isolates a hips-first wave over staggered feet. Both forefeet stay planted. The knees yield, the pelvis rolls forward, and the chest keeps coming through as the hips retreat. The head follows last. The small side shift toward the loaded foot and the depth of the curl are modelling choices.
- In **Body roll**, the wave travels from the base of the skull through the chest to the pelvis. The knees absorb the transfer and the rear heel releases as the weight comes forward. The delay slider sets the time between the forward peaks of the neck and sacrum.

In **Tilt** the low arm reaches into the direction of travel and the high arm counterbalances it. At full reach the upper arms anticipate the chest rotation by 0.06 seconds and the forearms by 0.13 seconds. In **Roasted** the arms follow the chest by the same intervals. At zero reach both arms gather in front of the ribs. These timings are choices for a solo study.

At the default inclination, increasing reach from 0% to 100% multiplies the model’s cycle-average upper-body inertia by 3.48 in either Roasted, 1.68 in Tilt and 1.43 in Reverse Tilt. The tilt values differ because the wider arm changes sides while the lean stays on the same side. In Rau the factor is 1.10 about the horizontal axis.

**Max bend** sets the deepest forward tilt in Rau and Body roll, from 5° to 90°. In Side view, follow the line from the midpoint of the hips to the midpoint of the shoulders. At 90° it reaches horizontal. Rau follows a fixed hips-first sequence. Body roll lets you vary the time between the forward peaks of the neck and sacrum while keeping the same maximum bend. At zero delay they arrive together. [Page 9](./public/visual-study.pdf#page=9) compares the head, sternum and hip paths before and after smoothing the fold.

**Arm reach** opens the elbows and spreads the arms in both forward waves. The model samples the tilt of the upper ribs 0.12 seconds earlier for the upper arms and 0.28 seconds earlier for the forearms. Compare the three settings on [page 8](./public/visual-study.pdf#page=8). [Pati and Luke’s Organic Flow method](https://organicflow.pl/en/about) emphasizes listening and connection. The timing here is a choice for a solo dancer with free hands. A partner could change which part moves first.

Blue points form 24 vertebrae and a sacrum along 16 fixed-length links. In turns, a short gold line shows the direction of the measurement axis above the head. Hide **Body** to see the full axis against the spine. The glowing arrow follows the chest in a plane perpendicular to the axis and expands in overhead views. In waves, the graphs use a horizontal axis through the sacrum. It runs back to front in Snake and Tree and right to left in Rau and Body roll. Switch on **Pelvic tilt** to see a short gold arc rock with the pelvis.

Each bright tip marks a current position. Its pink trail fades over the preceding three quarters of a cycle (three seconds of model time). Pause for labels or pick a phase to isolate one point. Trails start on for waves. In Snake and Tree they follow the head, ribs and sacrum. In Rau and Body roll they follow the head, sternum and midpoint between the hip joints. In turns, enable **Trails** to follow the head, sternum and wrists. Your choice carries across figures. The anatomy review links open with trails hidden.

The WebGL renderer adds light from the body, hair, spine, trails and axis in linear RGB before mapping the result to the display. The white tips and pink trails are small 3D Gaussian light sources. Their brightness depends on how much of the dancer lies between the light and the camera. The renderer approximates this using the first entry and exit along each ray and an illustrative attenuation coefficient. Overlapping limbs can hide further layers from this calculation. The surface and spine use glowing points. This is a visual aid, with no simulation of tissue scattering.

Between figures the model blends rotations relative to each joint’s parent. It chooses a stepping order by checking clearance between the feet and uses extra steps for large turns. These connections illustrate the pose change. They are outside the four-second loops used for the graphs, trails and axes.

Leg positions follow foot contact and pelvic motion via inverse kinematics. The light under each foot represents assumed support. The model prescribes motion, with no motion capture, partner simulation or measured floor forces. The curves estimate upper-body inertia and net torque about the measurement axis over a four-second cycle. Playback speed only changes viewing time.

The hair has 288 tapered strands that interpolate between 23 simulated chains of nine links each. Gravity, damping and bend resistance act on the chains 64 times a second. Neighboring chains move together near the scalp and spread out at the tips. Contact with the head, neck, shoulders and back is approximate. The browser caches one loop so the hair follows the same path when you scrub backward.

## Anatomy review

In the [illustrated comparison](./public/visual-study.pdf), the first two pages hold the camera and time fixed across two versions of the dancer. Look at the inside of the diagonal leg in Tree at 1.00 s. The previous mesh narrowed and widened abruptly here. The next pages place the model beside OpenStax drawings and show the forward waves and turns. [Page 7](./public/visual-study.pdf#page=7) compares the hip paths from two passages of Jane’s lesson with both versions of Rau. The [review sheets](./public/review.pdf) link 144 stills to the corresponding camera angles and times in the live model.

The visual study used 45 photos from Angle Ref’s [dance](https://angleref.com/bodies/dance-poses) and [standing](https://angleref.com/bodies/standing-poses) galleries, the tutorial sequences below and OpenStax diagrams of the [lower limb](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb), [pelvis and thigh muscles](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs) and [joint movements](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements). The photos served as pose references. The joint measurements come from the mesh.

## Body model

The exporter builds the connected surface and joint landmarks together from the original MPFB adult figure. It evaluates the subdivision surface and spreads the rig weights along the mesh by physical distance. The browser uses [dual quaternion skinning](https://users.cs.utah.edu/~ladislav/dq/) to blend rotations and translations. The same skeleton drives the moving lights, the foot placement and the joint diagrams. Each collarbone pivots with the arm. The two legs limit how high the pelvis can rise, given the foot positions.

The study checks visible proportions and motion. The body has no separate muscle or soft-tissue simulation. The fingers keep a fixed shape and the floor loads are estimates. Geometry checks cannot establish whether a dancer would balance in every pose.

## Sources

- Whole-body references from [Evelyn Magyari & Xandy Liberato](https://www.youtube.com/watch?v=ITRCYkFMqfk), [Organic Flow by Pati & Luke](https://www.youtube.com/watch?v=TkGseQXCOOw) (storyboard stills) and [Pati & Luke at Zouk RMN](https://www.youtube.com/watch?v=LyWCDFwKzdU).
- Turn studies from [Julinha](https://www.youtube.com/watch?v=woqKd7WHojg), [Helen Avelar](https://www.youtube.com/watch?v=NX30io-5lx8&t=60s) and [Salka & Phillip](https://www.youtube.com/watch?v=pENXh2wFeGk).
- [VMAC](https://www.vmacpdx.com/zouk.html) lists forward and reverse Roasted. [Julinha at 1:44](https://youtu.be/woqKd7WHojg?t=104) shows the gaze passing between shoulders. Compare [Mayara Gazzi’s solo Tilt at 0:43](https://youtu.be/4oKlVyjJjAM?t=43) with storyboard stills from [Bruno and Fae](https://youtu.be/7rOLLUkrqmI) and the [solo rotisserie drill](https://youtu.be/zduz6YFQZXc) for different arm positions.
- For Rau, compare [Jane’s stationary exercise](https://www.youtube.com/watch?v=LDC2pP3eJts&t=440s) and [repetitions with music](https://www.youtube.com/watch?v=LDC2pP3eJts&t=923s) with [Zouk Life Iceland’s isolated sequence](https://www.youtube.com/watch?v=I8mTEbtQFps&t=177s). [Maelly and Lucas](https://www.youtube.com/watch?v=1Y97gjFNWy8&t=231s) explain how weight transfer and pelvic motion initiate the move. In [Helen Avelar’s lesson](https://www.youtube.com/watch?v=W4bO73lhixY&t=65s) and the [Brazilian Zouk Dance Council demonstration](https://www.youtube.com/watch?v=WsOm8szGPEU&t=3s), follow the feet to see the added travel.
- [MediaPipe Pose](https://github.com/google-ai-edge/mediapipe) helped compare projected hip and shoulder positions in Jane’s clips. The model uses hand-authored poses. A side camera cannot establish the exact three-dimensional hip path.
- For Body roll, [Tiago Movimentus](https://www.youtube.com/watch?v=-D4-sIcQBJI&t=290s) shows the whole wave in profile. [Mayara and Denis](https://www.youtube.com/watch?v=9F_ooGc-Nm0&t=21s) separate the weight transfer, chest and pelvis. Their [figure eight at 0:52](https://www.youtube.com/watch?v=9F_ooGc-Nm0&t=52s) describes the leader’s hands.
- The dancer mesh in `src/body.bin` uses adapted [MakeHuman MPFB geometry, adult proportions and rig weights](https://github.com/makehumancommunity/mpfb2/tree/232321450cb8f1090efb30dd70465c6749dc94d6/src/mpfb/data) under [CC0](https://github.com/makehumancommunity/mpfb2/blob/232321450cb8f1090efb30dd70465c6749dc94d6/LICENSE.ASSETS.md). Glowing points follow the connected mesh as it moves. The choreography, point rendering and loose hair are procedural. No footage or audio is embedded.
- The stylized vertebrae follow the diagrams in [OpenStax Anatomy and Physiology 2e](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column).
- The illustrated comparison reproduces OpenStax College’s [vertebral column](https://commons.wikimedia.org/wiki/File:715_Vertebral_Column.jpg) and [pelvis](https://commons.wikimedia.org/wiki/File:807_Pelvis.jpg) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), and OpenStax’s [muscle diagram](https://commons.wikimedia.org/wiki/File:1105_Anterior_and_Posterior_Views_of_Muscles.jpg) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Hip and lumbar coordination during side bending](https://pubmed.ncbi.nlm.nih.gov/27630428/) and [motion at individual lumbar levels](https://pubmed.ncbi.nlm.nih.gov/19301040/) informed the checks for concentrated bends. The model's link angles are animation parameters. Neither study measured Zouk.
- [Three.js](https://threejs.org/) for 3D math and WebGL, with [Fraunces](https://fontsource.org/fonts/fraunces) and [Manrope](https://fontsource.org/fonts/manrope) hosted locally.

## How it was made

GPT-6 in Codex wrote the TypeScript, rendered the movement studies and checked the results in Chrome using Playwright. Exact token usage was unavailable.

Run `pnpm install`, then `pnpm dev`. Use `pnpm build` for the static site. Run `node check-motion.mjs` to check the kinematics and `node check-skin.mjs` to check for folds, thigh intersections and abrupt contour changes. With Chrome installed, `node check.mjs --review` checks the interface and pose links. Add `--preview` to update the 1200 × 630 sharing image. Run `node review.mjs` to regenerate the eight linked review sheets. Set `VITE_SITE_URL` to change the destination of its links.

The site includes the exported body. To regenerate `src/body.bin` and `src/landmarks.ts`, run `uv run scripts/export-dancer.py`. The script downloads the pinned MPFB inputs and verifies them. Supply a directory of input files as the final argument to use local copies.
