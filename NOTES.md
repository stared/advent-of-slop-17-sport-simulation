# Brazilian Zouk movement notes

23 December 2026 · [Matched cycles and trails](https://p.migdal.pl/advent-of-slop-17-sport-simulation/scoop-review.html) · [Six frames at 90°](public/phases/rau.png) · [Hip paths at the catch](public/phases/oval.png)

## Rau · instructor coverage · 24 December 2026

**Open question.** Do the hips make one loop, a crossing, or a nearly retraced arc in a stationary hips-first wave? The earlier recommendation based on three repetitions in one Jane recording is withdrawn. Those repetitions provide a single instructor observation. The trajectory of the hip midpoint in a video also differs from the rotation of the pelvis.

**Selection.** Seek two complete, comparable cycles from each of at least five instructors. Separate different dancers, recordings, repetitions and teaching lineages. Look for an identifiable entry, hip reversal, continuing torso motion and return. A stable profile with visible support allows a side-view trace. In partnered movement, consider the follower’s support changes, changing facing, contact, camera motion and cuts. A missing foot, overlap or turn can make a loop indeterminate even when the fold is clear. Keep travelling examples as a separate group.

**Screening log.** I screened 28 video sources with sampled two-person pose detection and visually reviewed candidate windows. I used the hip midpoint relative to the ankle midpoint and shoulder displacement relative to the hips to shortlist possible reversals. These are image coordinates. The ankle midpoint moves during a step and the tracker can switch dancers during overlap. I checked candidate frames at closer intervals and rejected ambiguous tracks. The search can miss small waves. The counts below are recordings screened, never votes for a trajectory.

| Priority follower | Recordings | Example windows and limits |
| --- | ---: | --- |
| Evelyn with Xandy | 5 | [Brazuka 2:20](https://youtu.be/PXIQ3G-QPvk?t=140) changes facing under a joined hand. [5:02](https://youtu.be/PXIQ3G-QPvk?t=302) includes Xandy’s own deep bend. [Prague 3:14](https://youtu.be/xtaX-0TcWtc?t=194) has a turning exit. Also screened [training](https://youtu.be/ITRCYkFMqfk?t=122), [second workshop](https://youtu.be/mm_5FgRya5s?t=77) and [demo](https://youtu.be/D0-QeziD6yw?t=67). |
| Pati with Luke, plus one with Słoń | 5 | In [Breathe Me 2:34](https://youtu.be/LyWCDFwKzdU?t=154) and [3:12](https://youtu.be/LyWCDFwKzdU?t=192), the follower rotates through the lean with contact. [Warsaw 0:20](https://youtu.be/k-hDyZ-WOzI?t=20) has changing support. Also screened [Brasil Camp](https://youtu.be/PKRRj7WBc80?t=124), [demo](https://youtu.be/evMX8AnHf40?t=98) and [Pati with Słoń](https://youtu.be/fLQTBhbfZwU?t=138). |
| Ashe with Elias, including a social recording with partner changes | 6 | In [Elastic Heart 0:27](https://youtu.be/GrOr46x_TXo?t=27) the rear foot leaves the floor. [0:38](https://youtu.be/GrOr46x_TXo?t=38) is a supported backbend. [Nova Fest 0:36](https://youtu.be/uH3UmJ_YjP4?t=36) and [0:59](https://youtu.be/uH3UmJ_YjP4?t=59) change facing. Also screened [Arrival](https://youtu.be/BuVyjmfTHG8), [Do You Remember](https://youtu.be/gL0M5hXA_Gg?t=26), [Nevada City](https://youtu.be/d1VApItlCxI), [social](https://youtu.be/q64-Qw3K1nk?t=29). |

The other 12 recordings included [Helen at 0:16](https://youtu.be/kWsqgU0zAV8?t=16) and [0:41](https://youtu.be/kWsqgU0zAV8?t=41), [Helen’s longer lesson](https://youtu.be/W4bO73lhixY?t=309), [Baila con Gabi at 0:06](https://youtu.be/M9Y-vp-RK6k?t=6) and [0:57](https://youtu.be/M9Y-vp-RK6k?t=57), [MyZouk at 0:07](https://youtu.be/SCTwNZCbuQc?t=7) and [0:16](https://youtu.be/SCTwNZCbuQc?t=16), [Andressa](https://youtu.be/scdCwI_gRos?t=213), [Alexis and Virginie](https://youtu.be/wiwuVvTv5eI?t=228), [GC](https://youtu.be/9PjVLc2JSgw?t=8), [Tina](https://youtu.be/tUXK5S3dXT0?t=10), [Bondy](https://youtu.be/8WRxTerS0D8?t=147), [Oesle and Sylvia](https://youtu.be/LiM2V8TLVko?t=126), [Tiago](https://youtu.be/Wmk-b0mFJEE?t=77) and [Jessica and Renato](https://youtu.be/1Dg5pJ2nH7g?t=45). The repeated passes in the short lessons illustrate why the step and the solo drill must be separated.

**Result.** I could not verify two comparable stationary Rau cycles for any of the three priority followers in the inspected passages. The five-instructor minimum remains unmet. The archive does not establish school independence. Removing Jane leaves no demonstrated consensus for a tilted oval, a clockwise circle or a horizontal eight. No motion parameters were changed from this review.

## Rau · counterclockwise comparison · 24 December 2026

[Matched poses](public/rau-directions.jpg) · [Synchronized playback](https://p.migdal.pl/advent-of-slop-17-sport-simulation/waves.html)

In the new comparison the hips travel forward low, rise at the front and return high. Only the vertical component of the prescribed hip oval changes sign around its centre. Forward travel, pelvic pitch and the ascending spine wave keep their timing. The legs and support respond to the new height. Over 400 samples of the 90° loop, both hip midpoints reached the front at 0.91 s. The centred vertical velocities there were −11.79 cm/s clockwise and +11.80 cm/s counterclockwise. This is a direction experiment. The main Rau still uses the clockwise oval.

### Which mode changes?

Run `node studies/rau-directions.mjs` for the [projection calculations](studies/rau-directions.mjs). I compared all three paths over 14 bend settings, 400 frames each. For each of 17 signed local bends, subtract its mean and take the dot products with sine and cosine at one cycle per loop. Scan 257 signed spatial spans between −1 and +1 cycles per chain, fitting a common gain and time origin.

- **Local bends.** Every scan peaks at +3/16 of a cycle along the chain, an ascending wave. A constant-amplitude wave explains 83.44% of the varying angle energy. Adding the rig’s prescribed 1 + 0.63 cos(2πs) amplitude envelope explains 100% by construction. The head pitch lags pelvic pitch by 0.75 s. These results verify the implementation only.
- **Root translation.** In Side view with forward to the right, height leads forward displacement by about 90° for clockwise and lags by about 90° for counterclockwise. Both are dominated by the first temporal harmonic (over 99% of height variance). The eight puts 96.1–96.3% into the second harmonic. Pelvic pitch lags forward displacement by 111.6° throughout.
- **Coupling.** At 90° the fundamental of hip height leads hip-relative sternum height by 48° clockwise and lags it by 132° counterclockwise. Their sum gives world sternum amplitudes of 32.9 and 23.3 cm respectively. Full vertical ranges including harmonics are 64.7 and 48.4 cm at the sternum, 82.5 and 71.3 cm at the head. Forward peaks remain at 0.91, 1.76 and 2.18 s for hips, sternum and head. At 45° the sternum ranges are 27.4 and 17.8 cm. The turned oval isolates one phase relation while holding spinal timing fixed. A dancer could also retime pelvic pitch or change the amplitude envelope.

## Constant timing per joint · 24 December 2026

[Compare the two paths](https://p.migdal.pl/advent-of-slop-17-sport-simulation/waves.html) · [Matched poses](public/wave-poses.jpg) · [Measured phase](public/wave-timing.png)

I sampled 400 poses per loop at 4904821 and again after the change with `node studies/sample-modes.mjs`. Of 556 settings, 48 were turns, 26 had zero delay and 482 had a travelling wave. For each of 17 adjacent frame pairs I projected the signed relative angle onto sine and cosine at one cycle per four seconds. I unwrapped the phase differences and measured the largest time deviation from the line joining the first and last moving joints. Snake and Tree keep the sacrum tangent to link 1.

| Figure | Earlier maximum deviation | Revised |
| --- | ---: | ---: |
| Snake 15 cm | 59 ms | < 0.01 ms |
| Tree 15 cm | 89 ms | < 0.01 ms |
| Rau 90° | 301 ms | < 0.01 ms |
| Body roll 45° | 128 ms | < 0.01 ms |
| Body roll 90° | 315 ms | < 0.01 ms |

The revised bound holds across the 482 travelling cases to numerical precision by construction. It describes phase per rig joint. Physical spacing varies and absolute landmark trajectories depend on the whole chain. The comparisons below this section describe earlier versions.

The lateral figures integrate a sine in local curvature then rotate the chain to meet the head and sacrum targets. In the forward waves, local amplitude follows 1 + 0.63 cos(2πu). This keeps the rib region quieter while phase advances uniformly. At the ends, the summed angular increments match two cosines with equal swing. Rau delays head pitch by 0.75 s. Body roll leads with the head by the selected delay. A shared hip hinge supplies extra depth.

**Hip path experiment.** Both front arcs descend in Side view, facing right. The eight doubles vertical frequency with the same commanded vertical range. The standing leg can limit actual height. At 90° and 1.4 s delay, the smallest angle between the front thigh (hip socket to knee) and lower trunk (hip midpoint to spine point 6) was 48° on the oval and 65° on the eight in Rau, 69° and 46° respectively in Body roll. The eight adds a second knee bend during the return. The oval keeps one continuous low sweep. These are geometric comparisons on the rig. The video estimates linked below do not settle which path a particular instructor uses.

## Spinal modes · 24 December 2026

[Six original C/S maps](studies/six-modes.png) · [One-plane examples](studies/spinal-waves.html) · [Pattern overview](studies/spinal-waves.png)

The six maps show the original two-shape approximation. The following comparison uses the [simulation at 4904821](https://github.com/stared/advent-of-slop-17-sport-simulation/blob/4904821/src/model.ts). All numbers describe prescribed motion. No dancer recordings enter these estimates.

### Travelling curvature from first principles

[Timing by level](studies/phase-map.png) · [Calculations](studies/travel.py). Run `node studies/sample-modes.mjs | uv run --with numpy python studies/travel.py`.

Use arc length s from 0 to 1 and cycle time u from 0 to 1. Start with signed curvature B cos(2π(u − qs)). Positive q sends the crest upward. Integrating curvature gives orientation. Integrating the unit tangent gives position while preserving length. The lower tangent is fixed in the analytical examples. The measurement of local rotation is independent of overall tilt in the plane.

**Geometry.** The top tangent oscillates with amplitude B sin(πq)/(πq). With one whole wave on the spine it stays parallel to the base throughout. The end still moves. At B = 45° and q = 1, the transverse excursion spans 24.8% of chain length. At B = 90° and q = ¼, the third harmonic in transverse displacement reaches 4.34% of the fundamental amplitude even though the input curvature contains only the fundamental. These are geometric examples, with 272 intervals and 400 times per cycle. B is integrated curvature amplitude, independent of the app’s Max bend setting.

**Direction.** Adding harmonics of the same travelling coordinate, F(u − qs), preserves the common velocity of every crest. Adding a different spatial frequency at the same temporal frequency is a different mechanism. For the complex spatial amplitude exp(ix) + a exp(2ix), the phase derivative has numerator 1 + 3a cos(x) + 2a². For positive a it can turn negative only for ½ < a < 1. At a = 0.6 this occurs over about 9.6% of a wavelength. A positive amplitude envelope alone cannot cause a reversal of the underlying local phase.

**Model comparison.** Remove each rotation’s mean. Project the fundamental onto 257 prescribed waves with signed phase spans from −1 to +1 in 1/128-cycle increments. Optimize only constant gain and time origin at each span. Scores give percentages of total varying local rotation captured. The following defaults use 1.4 s where delay is adjustable.

| Figure | All 17, equal index | Inner 15 | Length-weighted estimate |
| --- | ---: | ---: | ---: |
| Snake | 87.46 | 99.06 | 98.95 |
| Tree | 88.98 | 99.51 | 99.48 |
| Rau 90° | 79.57 | 78.78 | 79.77 |
| Body roll 45° | 82.55 | 81.58 | 82.38 |
| Body roll 90° | 79.16 | 78.71 | 78.97 |
| Roasted 36° | 88.15 | 92.26 | 82.94 |

The physical-length estimate places orientations at span centres, omits the unknown basal interval and divides angle by distance. The rig uses 16 spans of 3.71 cm followed by 10.15 cm. The final span includes the head. This convention tests sensitivity to endpoint geometry. It cannot convert the rig into measured anatomy. Roasted’s best full-index wave improves on synchronous bending by just 0.30 percentage points. Tilt has negligible time-varying lateral bend.

**Where timing changes.** At the stated settings the two largest adjacent timing changes account for 17% of absolute phase travel in Snake, 19% in Tree, 19% in Body roll at 45°, 34% at 90° and 100% in Rau. At 90° Body roll, phase steps across the two regional boundaries run opposite to the overall direction by 26 and 32 ms. These are measured fundamental phase differences. The [deep fit](scripts/fit-body-roll.py) includes additional temporal harmonics, so peak order must be examined separately. The plot uses a straight reference with the same endpoint delay, separate from the fitted phase spans in the table.

**Alternative mechanism.** Give the same travelling bend a smooth amplitude profile 1 + h cos(2πs), which lets the middle bend less. Compare uniform phase speed with phase proportional to accumulated amplitude. Sweep h = 0 to 0.75 by 0.15. At h = 0.45 the uniform-speed version captures 89.58% in Rau even though its measured delay occurs in only two jumps. For Body roll, transferring the 45° phase span to 13 other depths at fixed delay gives 92.43% on average versus 82.44% without the envelope. These are descriptive comparisons against the authored rig. They establish neither an anatomical stiffness profile nor which higher modes a dancer needs.

Human [undulatory swimming research](https://www.mdpi.com/1660-4601/19/7/3998) measures projected relative angles at several trunk levels. [Undulatory locomotion research](https://pmc.ncbi.nlm.nih.gov/articles/PMC3690875/) discusses how motion of the reference frame affects observed phase. These sources motivate the measurement choices. The values above come from calculations and the simulator.

### Fixed harmonics and the source of apparent detail

[Fixed-mode analysis](studies/harmonics.py) uses the same 556 cycles. Run `node studies/sample-modes.mjs | uv run --with numpy --with scipy python studies/harmonics.py`. Each joint's mean is removed before projecting along the 17 samples onto a discrete cosine basis, cos(kπ(j + ½)/17), and separately onto temporal sine and cosine pairs over one cycle. The spine is an open chain. A spatial cosine series avoids joining its two ends. Equal index spacing is a rig convention, not anatomical distance. Mode 0 is uniform bending, mode 1 has one sign change. The cutoff at k=4 is a diagnostic choice. None of these shapes is established as a mechanical eigenmode.

| Figure | Spatial k ≥ 4 | Temporal harmonics ≥ 2 |
| --- | ---: | ---: |
| Snake | 10.15% | 0.06% |
| Tree | 8.99% | 0.07% |
| Rau 90° | 6.40% | 2.17% |
| Body roll 45° | 7.76% | 0.00% |
| Body roll 90° | 2.62% | 6.66% |
| Roasted 36° | 7.25% | 0.23% |

Percentages use total time-centred squared local rotation. The columns overlap. Tilt's sideways bend is nearly constant.

**Rau.** The four pitch stations at indices 0, 5, 13 and 17 in [stationaryRau](src/model.ts) create three groups of 5, 8 and 4 local bends. Within each group, every angle change is a fixed multiple of the same waveform. The first joint has reduced amplitude. The 16 neighbouring phase differences at the fundamental are zero except at the two boundaries, which carry 488 and 113 ms. This accounts for the uneven regional timing below. Those boundaries also carry 84.6% of the sum of squared differences between neighbouring local bends across the cycle.

**Controls.** A synthetic bend containing only modes 0 and 1 gained 4.76% of its reconstructed variance in modes 2 and higher when its integrated pitch was sampled at four stations and linearly interpolated. Keeping the same four Rau pitch histories and using a natural cubic spline on joint index reduced k ≥ 4 from 6.40% to 0.021%, yet reversed some upper phase steps by up to 31 ms. Smoothness alone fails to select the intended propagation. Both controls are offline comparisons.

**Other sources.** Removing the first and last samples and recomputing the cosine basis brings k ≥ 4 to 0.27% in Snake and 0.29% in Tree. The first link shares the pelvic tangent and the last spans a different length. This sensitivity check also changes the sampled interval. At 90° Body roll, the fitted temporal harmonics and the spatial distribution change independently. A repeatable component may come from the fitting procedure. Identify its effect on timing and articulation before deciding to keep it.

### What two shapes explain

Each row measures the percentage of variation in time-centred local rotations. C/S uses a uniform bend and a cosine with opposite signs at the two ends. Per-cycle principal components give the strongest possible linear approximation for that particular cycle. The last column learns two shapes from all active cycles of that figure at other amplitudes, leaving out every delay at the stated amplitude.

| Figure and setting | C/S | Best one | Best two | Two learned at other amplitudes |
| --- | ---: | ---: | ---: | ---: |
| Snake · 15 cm | 81.93 | 58.71 | 99.97 | 99.96 |
| Tree · 15 cm | 82.80 | 52.93 | 99.96 | 99.95 |
| Rau · 90° | 85.00 | 80.57 | 99.88 | 99.88 |
| Body roll · 45° | 86.35 | 63.86 | 100.00 | 97.61 |
| Body roll · 90° | 88.71 | 59.74 | 95.99 | 93.24 |
| Roasted · 36° | 92.10 | 99.48 | 99.93 | — |

The default delay is 1.4 seconds where applicable. Tilt's sideways bend changes by only 0.0013° RMS per joint at 36°. Its average shape carries the signal. Normalizing this tiny variation would inflate the importance of a negligible component. For turns the measurement covers the local sideways component only.

### What survives a change of basis

- **Snake and Tree** share almost the same two-dimensional space. Training on Snake alone and projecting Tree captures 99.98% on average. The reverse gives 99.99%. Their order differs. The first pair missed substantial fundamental motion, especially near the ends.
- **Rau and Body roll** share some structure. Training on Rau captures 94.98% of Body roll on average, while training on Body roll captures 97.47% of Rau. The best fixed pair across held-out bend levels for both weights the middle region at 0.4 and the upper at 0.8 relative to the lower. It captures 96.95% and 95.93% respectively. These weights describe the rig's distribution of local angles.
- **Roasted** is close to a single oscillating shape at its default inclination. Across inclinations the best fixed pair splits after link 11, exactly where the model stops increasing inclination up the trunk. This result reflects construction of the rig.
- **Rau** rescales the same underlying rotation profiles at every bend. Its stable percentages across amplitudes follow directly from the formula. Its three regions interpolate four prescribed pitches, so three spatial components suffice to numerical precision.

### Direction and residuals

At the four-second fundamental, sum the signed local rotations over links 1–5, 6–13 and 14–17. Take the phase of each regional signal relative to the lower region and report the shortest signed time difference. A negative lag leads the lower region. These are phase differences of local bend, distinct from peaks of displacement or the delay slider.

| Figure | Middle vs lower | Upper vs lower |
| --- | ---: | ---: |
| Snake | −0.71 s | −1.45 s |
| Tree | +0.68 s | +1.37 s |
| Rau | +0.49 s | +0.60 s |
| Body roll 45° | −0.46 s | −0.88 s |
| Body roll 90° | −0.54 s | −0.88 s |

Independently shifting each joint in time preserved median two-mode fits above 99.9% in 100 scrambled cycles each of Snake and Tree. Any mixture of pure sinusoids at one frequency lies in at most two spatial dimensions. This makes phase order a separate question. Dropping the outermost joints preserved the direction in all four waves. The previous inference that a smaller S share alone means less articulation was too strong.

At 90° Body roll, the best two shapes leave 4.01% of the variation. The residual has cosine similarity 0.999 with the 85° residual and 0.96 at either neighbouring delay. Its second and third harmonics account for about 90% of residual power. The [deep fit](scripts/fit-body-roll.py) introduces higher harmonics above 45°. With the base orientation fixed, summing the errors along the chain gives a peak inclination error of 6.38° near link 14 at 1.11 s. Four modes reduce the peak to 1.06°. For the same two-mode reconstruction the peaks are 0.24° in Snake, 0.28° in Tree and 1.91° in Rau. Even small residuals contain repeatable structure. Whether that detail is desirable requires a visual or movement reference.

### Reproduction

Run from the repository root with Node's TypeScript support and Python with NumPy. The scripts report measurements without pass/fail criteria.

```sh
node studies/sample-modes.mjs | uv run --with numpy==2.5.5 python studies/modes.py
```

[Sampling grid](studies/sample-modes.mjs) · [Analysis](studies/modes.py). The grid covers 556 full cycles of 400 frames each. Relative rotations come from adjacent frames along the spine, including the terminal neck rotation. Use local X for forward waves and Z for side waves and turns. Remove each joint's cycle mean, retain equal joint weights, and normalize each active cycle to unit total variance for comparisons across settings. The 0.01° RMS cutoff leaves 506 cycles for normalized comparisons. The rest are Tilt and zero-delay cases with negligible changes.

The 140 distinct fixed two-dimensional subspaces include trigonometric pairs at different wavelengths, constant plus linear, powers, smooth transitions, discrete splits, paired Gaussian profiles and regionally weighted pairs. Orthogonalize each pair and deduplicate by projection matrix. Evaluate squared projection lengths through the covariance matrix. Within each training fold, select the fixed pair with the highest mean explained variance, and separately learn principal components. Hold out entire amplitudes or entire delays. No random frame splits. Subsampling at 50, 100, 200 and 400 frames per cycle gave the same two-mode residual percentages to four decimal places in the four reported wave cases.

## Rau · clockwise in Side view

With the dancer facing right, follow the midpoint of the hips across the top, down at the front, back underneath and up at the rear. [8e24696](https://github.com/stared/advent-of-slop-17-sport-simulation/commit/8e24696) made the forward reach and descent coincide over too much of the cycle. Its diagonal trail is on the left in the [comparison](https://p.migdal.pl/advent-of-slop-17-sport-simulation/scoop-review.html). The revised horizontal and vertical motions are a quarter turn apart. Pelvic pitch and the wave up the spine share the same changing pace.

At 90° and 83% arm reach the hip midpoint traces an oval about 26 cm wide by 15 cm high. It starts at the top, reaches the front at 0.91 s, the bottom at 2.00 s and the back at 3.09 s. The front surface crests about half a centimetre higher at 0.18 s as the pelvis rolls under. Its forward limit is at 0.90 s and its low point at 2.08 s. The sternum and head reach forward at 1.61 and 2.06 s.

The book cue attributed to Słoń and the clockwise direction come from the project author. Compare [Zouk Life Iceland at 3:01](https://youtu.be/I8mTEbtQFps?t=181) and [Jane at 15:24](https://youtu.be/LDC2pP3eJts?t=924). Their timing and entry differ. The exact radii and timing are modelling choices.

## Does the Body roll loop reverse?

[Matched side views](https://p.migdal.pl/advent-of-slop-17-sport-simulation/scoop-review.html#roll) show the hip midpoint in gold and a point on the moving surface in green. In these two versions the order of the wave reverses while the midpoint travels clockwise in both. At 90° the Body roll surface path crosses itself as the pelvis tilts.

In [Tiago’s profile at 4:52](https://youtu.be/-D4-sIcQBJI?t=292), compare the hip heights near 294.5 s and 299 s, at similar horizontal positions. The tracked midpoint passes higher going forward and lower coming back. [Helen at 5:48](https://youtu.be/ngI728iCNIE?t=348) faces left and bends the knees late as the torso unfolds. The stepping and camera angle limit how precisely these clips can establish a path. Other variations may time the knee bend differently.

## Turns and side waves

At 36° the lowest head speed in Reverse Roasted is now about 4.9 cm/s through the support change. Follow the left shoulder against the room in [Julinha’s drill](https://youtu.be/woqKd7WHojg?t=104). For Tilt, compare the entry with [Mayara’s travelling exercise](https://youtu.be/4oKlVyjJjAM?t=43). At 5° the left shoulder stays lower through both turns. The low hand leads forward in Tilt and backward in Reverse Tilt, including with gathered elbows. At 0° the shoulders are level.

Snake and Tree label the sacrum they track. Their arms use a consistent opening even after a turn with gathered hands. Body roll keeps its chest-first sequence.

## Earlier audit · [04fc3a7](https://github.com/stared/advent-of-slop-17-sport-simulation/tree/04fc3a7) · [Trails from three planes](studies/trail-audit.html) · [Matched poses](public/movement-review.html) · [Earlier study at 77a9d4e](studies/movement-study.html)

### Rau at 04fc3a7

At 90°, the **front of the pelvis rises too early**. The app follows the midpoint between hip joints. Pelvic rotation and skin deformation give the front surface a different path.

| Time | What happens |
| --- | --- |
| 0.29 s | The front surface starts rising. |
| 0.46 s | The hip midpoint bottoms out 2.26 cm below and 12.94 cm ahead of its starting position. |
| 0.55 s | The Drive button lands here. Both points are already rising. |
| 0.89 s | The midpoint reaches its forward limit, 19 cm ahead and just 0.23 cm below its start. The front is 0.45 cm higher than at the start. |
| 1.80 → 2.24 s | The sternum and then the head reach their forward limits while the pelvis retreats. |

The surface estimate averages six mesh vertices near the front midline. In the rest pose they are within 3.4 cm of the center line, within 2.5 cm of 88.8 cm height and forward of z = 6.5 cm. This is a proxy for the cue. The trail plots show the complete loop without fading.

### Where the error entered

These values come from running the archived models, starting at each version’s own phase zero. Early versions had different phase timing and depth controls. Differences in height below are relative to that version’s phase zero. Positive means up.

| Revision | Observation |
| --- | --- |
| [ac1361f](https://github.com/stared/advent-of-slop-17-sport-simulation/commit/ac1361f) | The first explicit stationary Rau already had a net rise of about 1 cm by the forward hip peak. The initial prototype before this had a nearly fixed hip midpoint. |
| [730ac11](https://github.com/stared/advent-of-slop-17-sport-simulation/commit/730ac11) | At the forward peak, the hip midpoint was 4.3 cm higher and the sampled front surface 5.6 cm higher. |
| [979ae68](https://github.com/stared/advent-of-slop-17-sport-simulation/commit/979ae68) | The wave revision retained a 4.3 cm rise in the midpoint by the peak. |
| [49eb46e](https://github.com/stared/advent-of-slop-17-sport-simulation/commit/49eb46e) | The stronger drive advanced the hips 19 cm by 0.89 s. The midpoint rose 3.9 cm and the surface rose 4.4 cm. |
| [b7b3d4f](https://github.com/stared/advent-of-slop-17-sport-simulation/commit/b7b3d4f) | The study identified the distinction between the two paths but only measured the hip midpoint. |
| [04fc3a7](https://github.com/stared/advent-of-slop-17-sport-simulation/commit/04fc3a7) | The model placed the low point at 0.46 s. A matching assertion [required continued forward travel during the rise](https://github.com/stared/advent-of-slop-17-sport-simulation/blob/04fc3a7/check-motion.mjs#L184-L195). That encoded the disputed timing as a condition for success. The assertion has been removed. |

### Other findings at 04fc3a7

- **Reverse Roasted.** At default settings the world-space head path almost stops near 1.03 s. Minimum speed fell from about 3 cm/s before the support revision to 1.1 cm/s afterward. The sharp change of direction is a candidate for visual review. At that speed a large change in angle alone says little about acceleration.
- **Tilt.** At 5° inclination and 83% reach the nominal low shoulder rises above the other by up to 6 mm for part of the cycle. This also occurred before the support revision. At 5° the direction of head motion relative to the floor disagrees with the intended sweep for about 34% of Tilt and 26% of Reverse Tilt. The sweep around the pelvis and travel of the pelvis combine. Neither conflict appeared at 36° in this sample.
- **Snake and Tree.** The app labels the sacrum “Hips” here. The hip midpoint reaches the right about 0.07 s later in Snake and 0.07 s earlier in Tree at default settings. The movement order survives that difference.
- **Body roll.** No reversal of the sternum → lower spine → hips sequence appeared across 42 combinations of bend and delay at 83% reach. This describes forward position maxima and cannot establish the quality of the recovery.

## Reading the sources

The 66 timestamped passages span 47 videos, including repeated teachers, related figures and one interview. Observations come from sampled frames, short clips and captions. Video times use each recording’s clock. Model times use a four-second loop.

A useful comparison is the moment the leading region reverses. Which parts are still travelling? Check when the supporting knee yields, whether the foot is moving, and how the ribs and head finish the action.

## Rau field log

| Passage | Hip midpoint in sampled pixels, x right and y down | Reading |
| --- | --- | --- |
| [Zouk Life Iceland, 3:01–3:06](https://www.youtube.com/watch?v=I8mTEbtQFps&t=181s) | (96,354) → (87,367) → (93,368) → (118,347) | Facing right. Back and down first, then forward while low, then forward and up. |
| [Helen Avelar, 3:17–3:21](https://www.youtube.com/watch?v=ngI728iCNIE&t=197s) | (339,186) → (324,192) → (272,191) → (303,192) | Facing left. Small drop, then nearly level forward travel. This is a related hips-first wave. |
| [Jane, 15:24–15:27](https://www.youtube.com/watch?v=LDC2pP3eJts&t=924s) | (515,406) → (545,352) between 924.92 and 925.52 s | Facing right. Already folded when this interval starts. The visible rise may belong to recovery. |

Jane’s [stepping version · 7:21](https://www.youtube.com/watch?v=LDC2pP3eJts&t=441s) includes travel. In the Iceland and Helen passages the shoulders continue advancing after the hips reverse. Align the entry by knee yield before comparing hip height.

### Spine at 90°

The minimum forward pitch travels from pelvis to lower back, upper chest and head at 0.40, 0.57, 0.70 and 0.90 s. Relative flexion peaks in the lumbar, thoracic and neck regions at 3.05, 3.41 and 3.62 s. The lower back can already be unfolding while the trunk still points forward.

## Body roll

Compare 45° and 90° at 0.25, 0.75, 1.10, 1.65, 2.60 and 3.20 s. The legs support both waves. In Body roll the upper spine leads the change in orientation and the hips finish it.

### [Tiago · profile · 4:52](https://www.youtube.com/watch?v=-D4-sIcQBJI&t=292s)

Head travel peaks near 295 s, shoulders around 295.4 s and hips near 297.2 s. The shoulders have begun withdrawing as the pelvis arrives. [Helen · 5:39](https://www.youtube.com/watch?v=5EQiQSiWQaw&t=339s) breaks the action into chest, upper abdomen, lower abdomen and hips.

### Orientation and travel

At 1.4 s delay, maximum forward pitch passes head → chest → lower back → pelvis at 0.25, 0.74, 1.10 and 1.65 s. The sternum travels farthest forward at about 1.75 s for 45° and 1.95 s for 90°. The hips arrive at 2.60 s in both. The chest can carry the head forward even as the neck starts to unfold.

## Lateral wave timing

Follow the rightward peaks in two adjacent passes. Keeping the dancer and camera fixed removes much of the ambiguity of comparing separate tutorials.

| Pass | First peak | Middle | Last peak |
| --- | --- | --- | --- |
| [Upper led · 9:32](https://www.youtube.com/watch?v=a4MYpfTi-RE&t=572s) | Ears ~573.3 s | Shoulders ~573.5 s | Hips ~574.3 s |
| [Hip led · 9:39](https://www.youtube.com/watch?v=a4MYpfTi-RE&t=579s) | Hips ~580.1 s | Shoulders ~580.8 s | Ears ~580.9 s |

### What survives measurement error

The hips exchange roles clearly. The second shoulder and ear peaks lie close enough together that a precise neck delay would be hard to defend. Watch the [next repetition · 9:46](https://www.youtube.com/watch?v=a4MYpfTi-RE&t=586s) and the [leg drill · 8:14](https://www.youtube.com/watch?v=a4MYpfTi-RE&t=494s).

### Check the base

Compare Helen’s [pelvis lead · 8:49](https://www.youtube.com/watch?v=ngI728iCNIE&t=529s), [head lead · 9:39](https://www.youtube.com/watch?v=ngI728iCNIE&t=579s) and [extended leg · 11:05](https://www.youtube.com/watch?v=ngI728iCNIE&t=665s). Look for which knee yields as the ribs pass through center. [Julinha · 38:03](https://www.youtube.com/watch?v=SvKoTskz-R4&t=2283s) shows an active head contribution from behind.

The plots in the illustrated study show horizontal screen coordinates increasing to the right. Timing is easier to compare than amplitude. A moving foot, a turn toward the camera or an obscured ear can change the projection.

The terms Snake and Tree here refer to the app. Helen also teaches a sagittal head-led action under the name Snake.

## Snake and Tree

At a 1.4 s delay, Snake reaches the side with the head at 1.00 s, ribs at 1.73 s and sacrum at 2.40 s. Tree reaches with the sacrum at 1.00 s, ribs at 1.67 s and head at 2.40 s.

Before the support revision, reversing time and shifting the phase aligned the spine and leg paths exactly. In 04fc3a7 the timing of leg extension, rib displacement and arm response differs. At 1.4 s delay, the largest difference across the sampled spine, head and leg points is about 3.7 cm.

## Roasted and Reverse Roasted

Use the hips as the origin. As the dancer turns, the shoulders stay displaced toward roughly the same wall. The bend changes from side to front to the other side relative to the dancer.

### Shoulder motion

At 36° the hip-to-shoulder line leans sideways about 21–24° in the room with about 1.5° of forward variation. The anatomical left shoulder trades height with the right. Follow it through the half turn.

### Compare the references

[Julinha · 1:03](https://www.youtube.com/watch?v=woqKd7WHojg&t=63s) discusses axis, contraction depth and gaze. [Jane · 12:16](https://www.youtube.com/watch?v=zduz6YFQZXc&t=736s) holds the arms bent as the torso changes facing. [Helen · 0:58](https://www.youtube.com/watch?v=NX30io-5lx8&t=58s) travels with raised arms. Subtract travel before judging the lean.

[VMAC](https://www.vmacpdx.com/zouk.html) lists two directions. The precise arm timing and direction labels here follow the simulation.

## Tilt and Reverse Tilt

The lean rotates with the dancer. The low shoulder stays on the same side as the turn changes direction.

At 36° the left shoulder stays 17.0–19.6 cm below the right in Tilt and 20.1–22.4 cm below in Reverse Tilt. The opposite turn changes the arm lead. Check the first step, then the whole orbit.

### Separate entry, turn and exit

[Scott and Bec · 0:12](https://www.youtube.com/watch?v=rmWSnzV2-YM&t=12s) contrast neck and chest motion. Their [open arms · 0:49](https://www.youtube.com/watch?v=rmWSnzV2-YM&t=49s) collect into the exit. [Mayara · 0:43](https://www.youtube.com/watch?v=4oKlVyjJjAM&t=43s) crosses and changes head action at the exit. [Mirroring sides · 14:18](https://www.youtube.com/watch?v=SvKoTskz-R4&t=858s) alone cannot establish reverse technique.

[AmoZouk](https://amozouk.com/zouk-move-dictionary) distinguishes the travelling tilt. Evidence for a universal reverse arm sequence remains insufficient.

## What the floor light estimates

The [support plan](src/support.ts) samples 64 poses per loop. It estimates the pressure required by the moving body, then shifts the trunk over the base during turns or estimates load sharing between planted feet. Both the planner and the [measurement script](studies/measure.mjs) use the same assumed masses. Agreement cannot establish how a dancer actually loads the feet.

The [earlier study](studies/movement-study.html#p9) reports the old 7.71 cm support gap for Rau at 90°. In 04fc3a7 the model showed no gap under nominal masses for 38 settings at each of three arm reaches. With 30% more lower-body mass, Tilt and Reverse Tilt at 55° and full reach exceeded the assumed boundary by 0.28 and 0.29 mm. Both values are smaller than the uncertainty in foot contact geometry.

## Organic Flow and Xandy

The Polish interview with [Pati and Luke · 7:58](https://www.youtube.com/watch?v=PzmwNHr3AiE&t=478s) returns to foot placement and [weight transfer · 10:06](https://www.youtube.com/watch?v=PzmwNHr3AiE&t=606s). Follow the base across changes of direction, especially when the head is still finishing the previous action.

| Reference | Watch | Interpretation |
| --- | --- | --- |
| [Xandy and Evelyn · 2:05](https://www.youtube.com/watch?v=ITRCYkFMqfk&t=125s) | Turn beneath joined hands | Flexion continues through the turn. The dancer changes facing before fully rising. |
| [Xandy and Evelyn · 1:06](https://www.youtube.com/watch?v=PXIQ3G-QPvk&t=66s) | Crossing during descent | Foot placement prepares the reopening. Compare the supported descent at [5:04](https://www.youtube.com/watch?v=PXIQ3G-QPvk&t=304s). |
| [Xandy and Evelyn · 0:38](https://www.youtube.com/watch?v=mm_5FgRya5s&t=38s) | Knees bend as chest opens | The next change goes sideways before the upper body returns to neutral. |
| [Pati and Luke · 2:35](https://www.youtube.com/watch?v=LyWCDFwKzdU&t=155s) | Rotation with contact | Heads travel beyond the feet. Partner support makes a solo balance inference unreliable. |
| [Pati and Luke · 1:26](https://www.youtube.com/watch?v=evMX8AnHf40&t=86s) | Close camera | Compare [the wider passage · 2:44](https://www.youtube.com/watch?v=evMX8AnHf40&t=164s) where the steps reveal how far the base travels. |
| [Pati and Luke · 1:04](https://www.youtube.com/watch?v=PKRRj7WBc80&t=64s) | Feet collect | The passing action flows into close position through a change in the base. |
| [Pati and Luke · 0:41](https://www.youtube.com/watch?v=k-hDyZ-WOzI&t=41s) | Lean into a new connection | The arm acquires a contact task while the torso is still travelling. |
| [Pati solo · 0:29](https://www.youtube.com/watch?v=EmWO7DJh3TM&t=29s) | Edit in the phrase | Useful for shape. The cut breaks the timing evidence. |

[Organic Flow](https://www.zoukisland.com/luke-pati-intensive) and the [Liberato Method](https://xandyliberato.com/page/liberato-method/) provide teaching context.

## Steps and waves

Separate the moving base from articulation. Compare how far the hips travel relative to the feet and how much the chest rotates relative to the pelvis.

| Reference | Watch | Interpretation |
| --- | --- | --- |
| [Helen · 4:50](https://www.youtube.com/watch?v=PKIsHQzvarg&t=290s) | Travelling wave | Toe midpoint shifts roughly 90 pixels. The hip trace includes the step. |
| [Helen · 0:15](https://www.youtube.com/watch?v=kWsqgU0zAV8&t=15s) | Arms overhead | Compare the [second travelling example · 1:07](https://www.youtube.com/watch?v=W4bO73lhixY&t=67s). The torso sinks as the step continues. Same teacher. |
| [MyZouk · 0:07](https://www.youtube.com/watch?v=SCTwNZCbuQc&t=7s) | Open partner position | Lean, fold and collection occur with changing separation. |
| [BZDC · 0:05](https://www.youtube.com/watch?v=WsOm8szGPEU&t=5s) | Long travelling opening | Return without a deep fold in this passage. Size of travel alone poorly predicts flexion. |
| [Freddy and Andressa · 3:34](https://www.youtube.com/watch?v=scdCwI_gRos&t=214s) | Arm clearance | Changing direction also changes the space available for the hands. |
| [Mayara and Denis · 0:20](https://www.youtube.com/watch?v=9F_ooGc-Nm0&t=20s) | Follower chest to hips | Track the follower through the step separately from the leader’s hand. |
| [VdanceClub · 2:05](https://www.youtube.com/watch?v=ATdNz7Oio7U&t=125s) | Knee softening | The legs change level during an upper-led action. |
| [Helen · 4:02](https://www.youtube.com/watch?v=ngI728iCNIE&t=242s) | Compact wave | Compare the [larger chest scoop · 5:48](https://www.youtube.com/watch?v=ngI728iCNIE&t=348s). Excursion and propagation order are separate variables. |
| [Helen · 2:45](https://www.youtube.com/watch?v=5EQiQSiWQaw&t=165s) | Head-led Snake | Compare the [reverse and rise · 9:11](https://www.youtube.com/watch?v=5EQiQSiWQaw&t=551s). Figure names vary across schools. |
| [MyZouk · 0:15](https://www.youtube.com/watch?v=5K0Dl9qvSC8&t=15s) | Closed partner connection | Occlusion limits individual joint timing. Use the visible shared sway. |

Related waves are comparisons. They do not all establish how a teacher performs a figure called Rau.

## Turns, arm connections and exits

Record the initial low side, direction of travel, direction of rotation, arm connection and exit separately. A mirrored demonstration can change several of these at once.

| Reference | Watch | Interpretation |
| --- | --- | --- |
| [Tiago and Julinha · 4:45](https://www.youtube.com/watch?v=I4NBdqdCGrs&t=285s) | Footwork choices | Forward and backward steps and variable step counts complicate a four-step model. |
| [Tiago and Julinha · 3:57](https://www.youtube.com/watch?v=Rgs7ZljMhlM&t=237s) | Exit options | Contraction and extension change the final shape even after similar rotations. |
| [Roasted variations · 0:06](https://www.youtube.com/watch?v=U8shyWiql3A&t=6s) | Held arms | The arm path is constrained by the hold. |
| [Partnered example · 0:06](https://www.youtube.com/watch?v=EKf7pr0A2Mg&t=6s) | Linked rotation | Read the upper-body diagonal independently of hand height. |
| [Bruno and Fae · 1:17](https://www.youtube.com/watch?v=7rOLLUkrqmI&t=77s) | Hand release | The release feeds travelling motion and changes the free arm task. |
| [Scott and Bec · 0:59](https://www.youtube.com/watch?v=cnSS5AjGN2Q&t=59s) | Partnered tilt | Check how proximity reduces the available arm arc. |
| [Julinha · 9:55](https://www.youtube.com/watch?v=SvKoTskz-R4&t=595s) | Chest opening | Compare [exit choices · 26:38](https://www.youtube.com/watch?v=SvKoTskz-R4&t=1598s). Weight can settle before the head lifts, or the head can lead out. |
| [Turn into wave · 7:25](https://www.youtube.com/watch?v=GwSyt8XHBN0&t=445s) | Active versus softer exit | A deliberate head action can begin the next wave. Treating every head motion as passive would miss this. |
| [Partnered tilt · 0:26](https://www.youtube.com/watch?v=7T4nvCbLIlg&t=26s) | Shared travel | Follow the low shoulder relative to the other shoulder as the base moves. |
| [Toalha · 0:03](https://www.youtube.com/watch?v=AvLdAs0zwNs&t=3s) | Two directions | Compare [the second direction · 0:17](https://www.youtube.com/watch?v=AvLdAs0zwNs&t=17s). This is a separate figure and cannot settle Reverse Tilt. |

Confidence is higher for the distinction between room and body axes than for a particular reverse hand path.

## Transitions and footwork

Switching from Rau 90° to Body roll 45° at 2 s takes 760 ms. The previous blend almost stopped the head at each end. In 04fc3a7 the head speeds just outside and inside the blend are 0.819 and 0.778 m/s at entry, 0.368 and 0.367 m/s at exit. The connecting footsteps are illustrative.

| Reference | Watch | Interpretation |
| --- | --- | --- |
| [Kadu and Larissa · 2:22](https://www.youtube.com/watch?v=fe7tjtzhORI&t=142s) | Angled placement | Check the foot angle before the next change of facing. |
| [Azúcar GMU · 1:43](https://www.youtube.com/watch?v=ruUmkqS6eBg&t=103s) | Heel roll | The contact changes within a step. An illuminated foot cannot show how pressure moves along it. |
| [Zouk Life Iceland · 0:26](https://www.youtube.com/watch?v=vaIjsKUjWlc&t=26s) | Whole-body transfer | A useful baseline for how much ribs can travel without an isolation. |
| [Tiago · 1:08](https://www.youtube.com/watch?v=RqK62OQ4qto&t=68s) | Lunge | Compare ankle and knee on the supporting side with the free leg. |
| [Partnered lunge · 0:17](https://www.youtube.com/watch?v=SiW_q_Qem-0&t=17s) | Support and reach | Contact changes the plausible depth and recovery. |
| [Linked turn · 0:05](https://www.youtube.com/watch?v=jr_RwtDw-_A&t=5s) | Hand connection | Check which hand remains linked as the torso passes under it. |
| [Aline and Michael · 0:26](https://www.youtube.com/watch?v=7Yfc4M0RX-s&t=26s) | Supported change | Relative position between partners shapes the available exit. |
| [Kadu and Larissa · 1:12](https://www.youtube.com/watch?v=zkvjd7WE_fg&t=72s) | Crossing step | The chest changes plane during the cross. The next step is underway before the previous shape resolves. |

## Measurement limits

MediaPipe Pose estimates use roughly 15 samples per second. Each trace averages left and right landmarks for hips, shoulders or ears and takes a three-sample running median. Perspective, clothing and occlusion affect the estimates. The interview evidence comes from Polish captions. Raw video and tracking files are outside this repository.

The three-plane plots sample the model at 60 Hz and the pelvic surface at 100 Hz. The support measurements use 240 Hz.

### Support assumptions

Using the app’s upper-body points, add 6 kg for the pelvis and 7, 3 and 1 kg per thigh, shin and foot respectively. Estimate the ground contact coordinate along z as Σm[(g + aᵧ)z − y aᶻ] / Σm(g + aᵧ), and similarly along x. This assumes level ground and no external assistance. See the [MIT notes on contact dynamics](https://underactuated.csail.mit.edu/humanoids.html).

### Foot contact geometry

Project onto 32 horizontal directions. Allow 21 cm behind and 10 cm ahead of the ball of each foot, with 6.5 cm half-width, even if the heel lifts. For free transfer use feet within 1 mm of the floor. A positive gap warrants inspection. The estimate omits friction, distributed segment inertia and measured forces.

### Further reading and reproduction

Compare [timing and excursion](https://pmc.ncbi.nlm.nih.gov/articles/PMC5639918/), [lateral bending](https://pubmed.ncbi.nlm.nih.gov/27630428/) and [pirouette preparation](https://pubmed.ncbi.nlm.nih.gov/25325768/). These studies provide mechanical context. For the app audit run `node studies/measure.mjs` from the repository root with TypeScript support. Set SAMPLE_RATE=480 to repeat at double resolution.
