# Physics of Zouk

A browser-based study of six Brazilian Zouk figures for [Advent of AI Slop, day 17](https://advent-of-slop.quesma.com). Drag to orbit, scroll to zoom, press Space to pause and use the arrow keys to advance by 0.05 seconds. Open **Inertia & torque** to inspect a moment on either curve.

## Movement model

- **Roasted and Tilt** share a four-step weight transfer. Each supporting forefoot stays planted while its heel can pivot. The free foot lifts and steps. The diagonal stays parallel to itself in Roasted and turns with the body in Tilt.
- **Snake and Tree** send the same sideways displacement through the body in opposite directions. Select a landmark to pause at its rightmost position. The head leads in Snake and follows the hips in Tree.
- **Rau** starts low over a staggered stance. The pelvis sweeps forward, tucks and lifts before the chest follows. Elástico adds travel. In **Body roll**, the wave travels from the base of the skull through the chest to the hips. The delay slider sets the travel time.

Blue points form 24 vertebrae and a sacrum along 16 fixed-length links. A gold line marks the measurement axis. The glowing arrow follows the chest in a plane perpendicular to the axis. In waves, the bright arc on the small ring follows the tilt of the pelvis. The arrow expands for clarity in overhead views. Pink trails show past positions.

Leg positions follow foot contact and pelvic motion via inverse kinematics. The light under each foot represents assumed support. The model prescribes motion, with no motion capture, partner simulation or measured floor forces. The curves estimate upper-body inertia and net torque about the displayed axis over a four-second cycle. Playback speed only changes viewing time.

The hair has 288 tapered strands that interpolate between 23 simulated chains of nine links each. Gravity, damping and bend resistance act on the chains 64 times a second. Neighboring chains move together near the scalp and spread out at the tips. Contact with the head, neck, shoulders and back is approximate. The browser caches one loop so the hair follows the same path when you scrub backward.

## Sources

- Whole-body references from [Evelyn Magyari & Xandy Liberato](https://www.youtube.com/watch?v=ITRCYkFMqfk), [Organic Flow by Pati & Luke](https://www.youtube.com/watch?v=TkGseQXCOOw) (storyboard stills) and [Pati & Luke at Zouk RMN](https://www.youtube.com/watch?v=LyWCDFwKzdU).
- Turn studies from [Julinha](https://www.youtube.com/watch?v=woqKd7WHojg), [Helen Avelar](https://www.youtube.com/watch?v=NX30io-5lx8&t=60s) and [Salka & Phillip](https://www.youtube.com/watch?v=pENXh2wFeGk). [Rau / Elástico tutorial](https://www.youtube.com/watch?v=LDC2pP3eJts&t=432s) for the in-place sequence.
- The dancer mesh in `src/dancer.bin` uses adapted [MakeHuman MPFB geometry, adult proportions and rig weights](https://github.com/makehumancommunity/mpfb2/tree/232321450cb8f1090efb30dd70465c6749dc94d6/src/mpfb/data) under [CC0](https://github.com/makehumancommunity/mpfb2/blob/232321450cb8f1090efb30dd70465c6749dc94d6/LICENSE.ASSETS.md). Glowing points follow the connected mesh as it moves. The choreography, point rendering and loose hair are procedural. No footage or audio is embedded.
- The stylized vertebrae follow the diagrams in [OpenStax Anatomy and Physiology 2e](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column).
- [Three.js](https://threejs.org/) for 3D math and WebGL, with [Fraunces](https://fontsource.org/fonts/fraunces) and [Manrope](https://fontsource.org/fonts/manrope) hosted locally.

## How it was made

GPT-6 in Codex wrote the TypeScript, rendered the movement studies and checked the results in Chrome using Playwright. Exact token usage was unavailable.

Run `pnpm install`, then `pnpm dev`. Use `pnpm build` for the static site. Run `node check-motion.mjs` to check the kinematics and `node check.mjs` with Chrome installed for the interface. Add `--preview` to the browser check to update the 1200 × 630 sharing image.
