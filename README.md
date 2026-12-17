# Physics of Zouk

An interactive 3D study for [Advent of AI Slop, day 17](https://advent-of-slop.quesma.com). Compare Roasted and Tilt from above, or watch Snake, Drzewo, Raul and Body roll in profile or from the front. Pause with Space, scrub, drag to orbit and scroll to zoom. Hide Body with Trails on to see ten spine shapes at once.

## How it works

The model integrates 16 spine tangents from a fixed sacrum. Roasted and Tilt reverse the order of spin and inclination. The waves vary the phase of a bend along the spine. Upper-body inertia and net torque are computed from point masses about the mint axis. Motion is prescribed, with schematic footwork and no partner simulation. Drzewo and Raul are tentative interpretations.

## Sources

Movement references were [Evelyn Magyari & Xandy Liberato](https://www.youtube.com/watch?v=ITRCYkFMqfk), [Organic Flow by Pati & Luke](https://www.youtube.com/watch?v=TkGseQXCOOw) (storyboard stills) and [Pati & Luke at Zouk RMN](https://www.youtube.com/watch?v=LyWCDFwKzdU). The [Art of Movement syllabus](https://theartofmovement.studio/brazilian-zouk-progressive-series-intermediate/) lists rotisserie and tilted turns separately. All poses and artwork are procedural. No footage, audio or measured motion data are embedded.

[Three.js](https://threejs.org/) provides vector and quaternion math. [Fraunces](https://fontsource.org/fonts/fraunces) and [Manrope](https://fontsource.org/fonts/manrope) are hosted locally via Fontsource.

## How it was made

GPT-6 in Codex wrote the TypeScript, Canvas renderer and controls and checked them with Playwright. Exact token usage was unavailable.

Run `pnpm install`, then `pnpm dev`. Use `pnpm build` for the static site. With Chrome installed, `node check.mjs` runs the browser checks and `node check.mjs --preview` also captures the sharing image.
