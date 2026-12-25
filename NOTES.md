# Brazilian Zouk movement notes

23 December 2026 · [Matched cycles and trails](https://p.migdal.pl/advent-of-slop-17-sport-simulation/scoop-review.html) · [Six frames at 90°](public/phases/rau.png) · [Hip paths at the catch](public/phases/oval.png)

## Where the forward bend happens · 25 December 2026

**Trunk inclination, lumbar shape and lumbar motion answer different questions.** The trunk angle follows the hip-to-shoulder line. The signed shape here is the orientation of the displayed L1 axis minus that of L5, in the sagittal plane. Positive values mean forward rounding. Movement toward flexion can begin while the back is still arched. The change from the model’s resting shape measures that motion. The displayed angles exclude the lumbosacral joint and cannot be compared directly to radiographic L1–S1 measurements.

The starting point was `8a2f9d9`. Its mesh followed a straight reference chain. The lights used a separate sinusoidal depth offset. That produced a resting L5-to-L1 angle of −17.6°. The rebuilt model integrates 24 fixed-length links from a curved bind posture, with 17 motion intervals including the head. Skin, lights and landmarks now follow that column. The resting L5-to-L1 angle is −21.0°. The lower lumbar region retains more of the arch, the upper region takes more of the rounding and the pelvis carries increasing depth as spinal excursion saturates. Those distributions are animation choices.

| Figure and max bend | Peak forward shape before | Rebuilt peak | Shape at deepest trunk tilt | Peak rounding time |
| --- | ---: | ---: | ---: | ---: |
| Body roll 45° | −3.7° | +6.2° | −1.2° | 0.39 s |
| Body roll 90° | +3.9° | +10.3° | +2.4° | 0.39 s |
| Rau 45° | −5.9° | +5.7° | −9.4° | 3.38 s |
| Rau 90° | +6.5° | +10.4° | −6.7° | 3.38 s |

With 83% arm reach and 1.4 s wave delay, the 45° Body roll reaches maximum trunk inclination around 0.98 s. At that instant a rigid hip hinge retains −21° and a simultaneous rounded fold reaches +6.2°. Both illustrative controls use the same feet, hip midpoint and shoulder-line tilt as the wave. The wave has already begun to unfold. In Rau the deepest tilt precedes the rounding. For both figures at 45° the posterior mesh also rounds with three different choices of lower reference height. Its angles vary substantially with the landmarks.

I sampled 400 times per cycle, separating hip translation, pelvic pitch and local bends by sine and cosine projection. Across 324 combinations of figure, depth, delay and reach, the largest error in peak trunk inclination was 0.013° and the first-harmonic pitch peaks kept their order. At zero delay the spine hinges as a unit. The hip orbits now use a single sine and cosine pair. In Rau the front is at 1 s. In Body roll the hips follow the rib wave by 1.38 s. The sternum still turns tightly in deep Rau.

### Biomechanics references

- [Standing lordosis distribution, systematic review](https://pubmed.ncbi.nlm.nih.gov/37065105/) describes how much of the resting curve is distal and how much it varies.
- [Open MRI in 34 healthy adults](https://pubmed.ncbi.nlm.nih.gov/11718199/) found several combinations of local arch and rounding in forward flexion. The whole region need not change sign together.
- [Continuous fluoroscopy of flexion and extension](https://pubmed.ncbi.nlm.nih.gov/24487626/) tracks the changing contribution of individual levels through the cycle.
- [Lumbar and hip motion during forward bending](https://pubmed.ncbi.nlm.nih.gov/9122766/) separates early, middle and late trunk inclination. These studies do not establish Zouk choreography, dance-specific timing or safe individual limits.

## Refining the six figures · 25 December 2026

[90° trails](studies/wave-orbits.jpg) · [Rau and Body roll](studies/waves-cycles.jpg) · [Snake and Tree](studies/lateral-cycles.jpg) · [Roasted both ways](studies/roasted-cycles.jpg) · [Tilt both ways](studies/tilt-cycles.jpg)

The footage below suggested timing questions. The following choices describe the animation. In particular, two comparable stationary Rau sources leave the general hip path open. I kept the requested clockwise oval and explored how much the legs could yield while preserving it.

I compared the rig at `7629746` with the revised rig at 400 equally spaced phases per cycle. For each of eight variants at three settings I projected hip midpoint travel, pelvic rotation after removing steady yaw, and the 17 relative spinal rotations separately onto sine and cosine pairs. I then inspected the full paths and matched renders every third of a second. Reach was 83%, 50% and 100% in successive rows wherever applicable. The orbit plot uses 1.4 s delay for Body roll. The deep roll in the screenshot sheet uses 1.8 s.

| Measurement in the rig | Before | After |
| --- | ---: | ---: |
| Rau 90° · most backward trunk angle | −12.7° | −24.4° |
| Rau 90° · rear knee travel opposite the hips | 7.0 cm | 5.0 cm |
| Body roll 45°, 1.4 s · knee phase after hips | 37° | 20° |
| Body roll 90°, 1.8 s · most backward trunk angle | +3.1° | −29.8° |
| Body roll 90°, 1.8 s · pelvic pitch power in first harmonic | 88.2% | 100% |
| Roasted 36° · peak right ankle acceleration | 14.4 m/s² | 6.7 m/s² |

Angles use the hip to shoulder midpoint line. Knee phase here compares the forward motion of the knee midpoint and hip midpoint in **room coordinates**. The video analysis below subtracts the ankles. The two measurements differ when the heel lifts. See [leg contributions](studies/leg-drivers.mjs), [direction projections](studies/rau-directions.mjs) and [side coordinates](studies/pose_model.mjs).

- Rau keeps the 0.75 s upward wave. The larger forward reach and smaller drop reduce the amount of knee motion spent opposing the pelvis. Some opposition remains through the catch.
- Body roll superposes a hinge on a descending wave. The delay slider describes the travelling component. With 1.4 s of wave delay and 90° bend, the combined head and pelvic tilt crests are about 0.66 s apart. The phase buttons follow those combined crests. An inclined oval softens the tight head turn on the return. The shoulders and head still trace a small crossing near the back.
- Snake and Tree retain their spinal timing. A single weight transfer controls both depth and leg extension, with push-off earlier in Tree and absorption later in Snake.
- Both turns give the free foot longer to travel. Driving the pelvis directly from instantaneous foot pressure introduced a jolt. The final version follows the fundamental of the alternating support positions and uses the existing pressure calculation for the residual. Roasted keeps its room-fixed lean. In Tilt the advancing hand anticipates the shoulder and the other trails. Reversing the turn exchanges their roles.

## What leads the wave? · 25 December 2026

[Compare the traces locally](studies/pose-study.html) · [Matched tilt](studies/tilt-comparison.png) · [Partner examples](studies/partner-comparison.png) · [Follower coverage](studies/coverage.svg) · [Passage index](studies/passages.tsv)

**The strongest distinction is timing.** In [Tiago’s standing roll](https://youtu.be/-D4-sIcQBJI?t=98) the shoulders peaked 51–60° of a cycle before the hips. In [his ascending drill](https://youtu.be/-D4-sIcQBJI?t=646) they peaked 94–103° later. Both sets show less vertical than horizontal travel at the hips. The direction of a wave through the body does not determine the shape of the hip trail.

**Rau remains open.** I verified repeated in-place solo demonstrations in two teaching sources, [Jane](https://youtu.be/LDC2pP3eJts?t=923) and [Zouk Life Iceland](https://youtu.be/Q7ObSk70mw0?t=186). Their drills differ, and neither gives a stable, general answer for the loop. I did not reach five instructors with two comparable stationary Rau cycles each. The measurements in this section use the pre-revision simulation.

### A matched comparison

In the [Iceland repeat at 3:23](https://youtu.be/Q7ObSk70mw0?t=202), the line from hips to shoulders covers almost exactly the same range as the rig at 65°. Its **placement** differs. The dancer takes more of the range behind vertical. The knees also follow the hips sooner. This is one comparison, useful for generating a hypothesis.

| Measure | Iceland 202.9–208.8 s | Model 65° oval | Model 65° eight |
| --- | ---: | ---: | ---: |
| Trunk angle, 5th to 95th percentile | −23° to +50° | −8° to +65° | −8° to +65° |
| Shoulder delay from hips | +125° | +120° | +120° |
| Knee delay from hips | +29° | +46° | 0° |
| Horizontal hip excursion in torso lengths | 0.49 | 0.38 | 0.38 |
| Vertical hip excursion in torso lengths | 0.37 | 0.24 | 0.24 |

Trunk angle is a geometric angle. Delays are phases of the fundamental horizontal oscillation relative to the ankle midpoint, with 360° per passage. Excursions use the same percentile limits. The model's “max bend” control and measured trunk tilt are different quantities.

The faster Iceland demonstration has two height pulses. Their second harmonic amplitude is 11.8% of torso length against 7.5% for the first. In the slower demonstration the comparison is 6.8% against 13.8%. In the faster one the fitted path has two crossings in camera coordinates, one relative to the ankle midpoint. Only four of eight fits retain the latter crossing when one eighth of the passage is withheld. The measured positions near its two fitted phases differ by 0.11 torso lengths. All eight fits retain the model eight's crossing. A second harmonic can also express unequal time spent sinking and recovering.

Jane's closing drill at 923.7–930 s has three repetitions with height and forward travel nearly in phase, within 12°. The fitted crossing count relative to the ankles varies from two to one to zero. Her torso folds as her hips move back. Shoulder and hip displacement approach opposition, where phase wraps and the sign alone cannot identify initiation. Removing either Jane or Iceland leaves only one repeated solo source.

The [other Iceland recording](https://youtu.be/I8mTEbtQFps?t=180) has a slow solo example beside a partner. The [Flap lesson](https://youtu.be/iDUiriiFln4?t=43) has two supported passes facing opposite ways at 43.45 and 76.98 s. The hip endpoints miss by 0.52 and 0.39 torso lengths relative to the ankles. Forcing closure creates apparent loops. [Letícia's class](https://youtu.be/x94j1LqE_r4?t=197), [MyZouk](https://youtu.be/SCTwNZCbuQc?t=7) and [Helen's travelling lesson](https://youtu.be/W4bO73lhixY?t=308) show step, fold and recovery with a changing base. In [Helen's continuous ascending waves](https://youtu.be/ngI728iCNIE?t=400), the shoulders lag by 95–111°. These ascending drills provide comparisons for propagation. They do not increase the count of stationary Rau teachers.

### Body roll

One teacher per class in the main comparison, 17 passages from six recordings. Each row has equal weight in the between-class median. Timing refers to the first harmonic, so a held pose can shift it. A negative phase near −180° is especially sensitive to the choice of start and end.

| Teacher | Starts in seconds | Shoulder phase vs hips | Execution |
| --- | --- | --- | --- |
| [Mayara](https://youtu.be/9F_ooGc-Nm0?t=31) | 31.4, 36.2 | −26°, −57° | Small wave, faster repeat |
| [Tiago](https://youtu.be/-D4-sIcQBJI?t=98) | 98.7, 102.6, 106.3 | −51°, −60°, −58° | Standing, staggered feet |
| [Helen](https://youtu.be/ngI728iCNIE?t=348) | 348.1, 357.2 | −66°, −59° | Deep forward fold and recovery |
| [Allan](https://youtu.be/NsIV_5bS0o8?t=44) | 44.6, 50, 54.1, 57.4 | −51°, −43°, −52°, −56° | Camera moves, final pass sensitive to reference |
| [Hugo's class](https://youtu.be/YQXVj8R-6RQ?t=86) | 86.5, 218.7, 271 | −165°, −152°, −176° | Pronounced hinge, first pass has a hold |
| [Layssa](https://youtu.be/ATdNz7Oio7U?t=128) | 128.4, 131.2, 133.9 | −112°, −115°, −110° | Small shoulder excursion with pronounced knee action |

The median of the six within-class shoulder phases is −60°. Leaving out each class in turn gives −62° to −58°. The knee median is +16° with a range of +15° to +17° across omissions. The clockwise model gives −105° and +34° at 90°. Layssa's shoulder timing is closer to the model than to the group median. A pooled average would obscure the contrast between her knee timing and Allan's. The footage gives no single target delay.

Predicting unseen blocks of hip height with a once-per-cycle sinusoid beat a twice-per-cycle sinusoid by median error in five of six classes. The exception was Helen, by 0.13% of torso length. The median advantage across classes was 2.35% of torso length and remained positive after every class omission. This comparison tests frequencies. An inclined line, a narrow loop and a circle can all have one height cycle.

Denis, Arthur and the second dancer in Hugo's class are shown separately in the viewer. They share lessons with the main demonstrators. [Espaço Latino](https://youtu.be/9beM1kubEC4?t=378) adds three wall-assisted examples with a lifted foot. I could verify shared classes and repeated channels. Earlier training ties between schools remain unknown.

### The three priority followers

Both detectors ran over **all 106,260 frames of 16 recordings** in the priority set listed below under 24 December. I visually checked candidate passages and compared 20 selected windows, five each for Evelyn and Pati and ten for Ashe. I never obtained continuous anatomical spine tracks. The 16 recordings include a social dance with partner changes and a Pati recording with Słoń.

For a separate identity check I examined crops near 10%, 50% and 90% of candidate tracklets in three films. I retained 83 likely follower tracklets, excluded simultaneous duplicates and ran the silhouette detector again centred on each dancer. These are conservative selections with possible identity errors between samples. Counts use the entire recording, including introductions and camera cuts.

| Follower | Selected tracklets | Tracked frames / film | Usable outline, full frame → crop | Visible event |
| --- | ---: | ---: | ---: | --- |
| [Evelyn with Xandy](https://youtu.be/mm_5FgRya5s?t=43) | 33 | 2,288 / 5,317 | 641 → 828 | Rises from support into a turn. In [open work](https://youtu.be/PXIQ3G-QPvk?t=157) her outline is clearer, but she pivots. |
| [Pati with Luke](https://youtu.be/LyWCDFwKzdU?t=219) | 40 | 2,748 / 8,623 | 538 → 1,041 | The supported arch and return are clear. Feet leave the frame. The 4:14 acknowledgment was excluded. |
| [Ashe with Elias](https://youtu.be/GrOr46x_TXo?t=27) | 10 | 1,106 / 2,097 | 310 → 606 | Rear foot lifts in the approach. In the [social](https://youtu.be/q64-Qw3K1nk?t=31) a fold spans a partner switch and a tracking gap. |

A short track of one dancer can show the timing of a lean even when its hip path depends on the camera. None of the three supplied two confirmed stationary repetitions per figure in the reviewed passages. The [coverage strips](studies/coverage.svg) show exactly where the data run out.

### What the measurements can resolve

- **Footage.** [52 recordings](studies/coverage.tsv) total 4 h 18 min 15 s, 437,872 decoded frames. I processed every frame and visually reviewed selected sequences. The [78 measured windows](studies/passages.tsv) come from 24 recordings. They include partial events and controls. The 394,810 overlapping candidate windows are search results, never independent repetitions. Coverage counts refer to any person until identity is checked. In [one distant demo](https://youtu.be/D0-QeziD6yw) only 16 of 6,387 frames passed the paired outline filter.
- **Shape.** Match shoulder and hip centres between YOLO11s-pose and MediaPipe within 0.21 projected torso lengths. At 19 levels sample both silhouette edges perpendicular to the hip-to-shoulder line. Fit offset, slope, sin(πs) and sin(2πs) simultaneously to each edge when at least 16 levels survive with coverage near both ends. The average captures a change of midline, the difference captures changes in width. These are image samples, **zero directly measured vertebrae**.
- **Independent check.** Track up to 45 image patches at nine torso levels between adjacent frames. Subtract the translation, rotation and uniform scale predicted by the endpoints. Reject failed forward/backward matches. Compare the first temporal harmonic of residual motion with the contour estimate using [both spatial modes](studies/shape.tsv). At 202.9 s in Iceland the first mode agrees within 4° between crops and 13° between outline and optical flow. At 185.1 s in Pati's recording the second mode flips almost 180° with cropping. I would discard that apparent local reversal. Image motion can include clothing, arms and contact.
- **Reference and closure.** Use camera, ankle midpoint and each ankle separately. A visible ankle can be swinging. Preserve gaps and inspect the original footage for changes of support. Compare equal-size first and second harmonic height fits by holding out eight successive blocks in turn. For the [crossing analysis](studies/crossings.tsv), solve for distinct phases giving the same point on the two-harmonic curve. Require at least 10% cycle separation and an absolute sine of the intersection angle above 0.3. Check endpoint mismatch and the observed separation near the fitted crossing.
- **Rig.** Across 14 bend settings, sample 400 poses per loop. Project 17 local bends onto 257 signed wave spans. The best spans are +0.1875 for Rau and −0.3516 for Body roll with 1.4 s delay. The model's own amplitude envelope explains the local oscillation by construction. The comparison with video uses the shoulder midpoint, which differs from the surface sternum marker and the local bend angles.
- **Knees.** At 90° in Rau the hips peak at 0.91 s and knees at 1.25 and 1.47 s. During intervals when hips and rear knee move oppositely, dropping and rising contributes 9.02 cm along the knee's direction, fore–aft hip motion opposes it by 3.03 cm and the remaining inputs add about 0.98 cm. Net opposing travel is 6.97 cm for the oval and 14.92 cm for the eight. The second harmonic of that knee rises from 0.91% to 46.57% of horizontal variance. [The decomposition](studies/leg-drivers.mjs) averages all 120 orders of replacing five solver inputs. It explains the constraint solver. A dancer can vary support and pelvic timing.

<details>
<summary>Reproduce the measurements</summary>

Open `studies/pose-study.html` beside `passages.js` in a browser. The stored traces work offline. Source links open the corresponding public video at the slider time. Each recording in `coverage.tsv` is identified by its YouTube ID. The three crops per candidate used for visual identity review are independent of the every-frame crops used for measurement.

Reprocessing requires local video-only files in the original editions, named by ID, MediaPipe's full Pose Landmarker task and YOLO11s-pose weights. The local filenames for scdCwI_gRos and vKTs2hLGM5g had an extra `extra-` prefix. Frame rates, crops and detector versions can change the track IDs. Recheck them against the footage before reusing the index. The analysis used Python 3.13 with OpenCV, NumPy and SciPy, plus separate environments for MediaPipe and Ultralytics. The project already uses Node for model sampling.

```sh
node studies/rau-directions.mjs
node studies/rau-directions.mjs --roll
node studies/leg-drivers.mjs
python studies/pose_sections.py "$POSE_TASK" "$DIR" "$VIDEO"/*.mp4
python studies/pose_people.py "$YOLO_WEIGHTS" "$DIR/people" "$VIDEO"/*.mp4
python studies/pose_tracks.py "$DIR"
python studies/pose_waves.py "$DIR"
python studies/pose_flow.py "$DIR" "$VIDEO"
python studies/pose_crops.py "$DIR" "$VIDEO" "$POSE_TASK" studies/passages.tsv
python studies/pose_coverage.py "$DIR" --labels > "$DIR/labels.tsv"
python studies/pose_crops.py "$DIR" "$VIDEO" "$POSE_TASK" "$DIR/labels.tsv"
python studies/pose_coverage.py "$DIR" studies/coverage.svg
node studies/pose_model.mjs > "$DIR/model.json"
python studies/pose_passages.py "$DIR" studies/passages.tsv "$DIR/pass.json"
python studies/pose_export.py "$DIR/pass.json" studies/passages.js > studies/coverage.tsv
python studies/pose_shape.py "$DIR/pass.json" > studies/shape.tsv
python studies/pose_crossings.py "$DIR/pass.json" > studies/crossings.tsv
python studies/pose_summary.py "$DIR/pass.json"
```

</details>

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

### 25 December 2026 · Back surface versus vertebral column

I held each pose fixed and changed only how the exported body follows it. The original mesh retained a waist hollow even with limb influences removed. In the standing fold, removing those influences alone changed the surface angle from −13.6° to −6.9°. The column underneath turned +5.4°.

For the side projection, take the mean posterior mesh position within 45 mm of the midline and 25 mm of each rest height above the root. Subtract the direction of the 14–26 cm chord from that of the 22–34 cm chord, measured forward from vertical. Positive means rounding forward. These overlapping spans describe the region near the lower ribs, separate from L5–L1.

| Pose | Previous surface | Rebuilt surface | Column |
| --- | ---: | ---: | ---: |
| Standing fold, 44° lumbar input, 142.2° trunk tilt | −13.59° | +5.40° | +5.36° |
| Rau, 90° setting, phase 0.6275 | −19.25° | +0.54° | +0.89° |
| Body roll, 90° setting, phase 0.24 | −16.70° | +1.88° | +2.20° |

The measurements come from the local mesh and pose generator. The standing fold is a constructed reference pose. The tapered back profile and transverse response in `src/torso.ts` are artistic approximations. A shorter transition into the pelvis increased triangle stretch near the sacrum. The broader transition retains some hollow there. At 400 phases for each of 24 cycles, the sine and cosine projections of root travel, pelvic rotation and local joint bends were unchanged.

### 25 December 2026 · External checks of the rebuilt back

Three observables give different answers. Matching the local turn of the vertebral chain still leaves a shallow overall silhouette, excessive stretch near the pelvis and a discrepancy in the direction of skin sliding. The comparisons below concern a constructed standing fold. They establish no rule about a dance figure.

#### Contour from photographs

I manually marked 9–16 points on each visible outline, starting at the highest point over the hips and stopping behind the shoulder. I oriented each chord from hip to shoulder, normalized by chord length and intersected the outline with perpendiculars. For the model I took the outer projected triangle edges of the posterior trunk, excluding arms, and ended at the shoulder-centre plane perpendicular to the upper spine. This is the side silhouette, which can include the scapulae and clothing. It differs from the central strip in the preceding measurement.

| Full fold | Chord angle below horizontal | Outward distance at halfway, % of chord |
| --- | ---: | ---: |
| [Yoga Journal](https://www.yogajournal.com/poses/standing-forward-bend-2/) · palms down, pale edge | 39.7° | 14.2 |
| [Fb1](https://commons.wikimedia.org/wiki/File:Fb1.jpg) · palms down, loose top | 45.9° | 15.7 |
| [YogaEasy](https://www.yogaeasy.com/artikel/standing-forward-bend) · close fold | 53.8° | 15.9 |
| [Yoga Collective](https://www.theyogacollective.com/poses/standing-forward-fold-uttanasana/) · arms wrapped | 61.8° | 17.5 |
| [Advanced Uttanasana](https://commons.wikimedia.org/wiki/File:Advanced_version_of_uttanasana.jpg) · bound arms | 50.8° | 19.9 |
| [3Uttanasana](https://commons.wikimedia.org/wiki/File:3Uttanasana.JPG) · oblique, loose top | 39.8° | 17.2 |
| Previous surface, 44° lumbar input | 46.5° | 7.4 |
| Rebuilt, same pose | 46.5° | 8.9 |

The median is 16.5% across six photos. Omitting any one gives 15.9–17.2%. The closest chord inclination is Fb1. Trimming the first or last traced point or both gives 13.1–15.7% there. Across all six, the lowest trimmed reading was 10.9%. Changing the model shoulder plane by ±35 mm and viewing yaw by up to 0.30 radians gave 6.7–10.3% at 44° input and 8.4–12.0% at 50°. A nearly level hip contour makes the highest point unstable. The measured chord can jump when the highest vertex switches during a continuous movement. Use these as shape checks only. Photo estimates have a single rater, uncontrolled perspective, different builds and different grips.

Two half lifts gave different results, [YogaEasy](https://www.yogaeasy.com/artikel/half-standing-forward-bend) at 0.0% and [Yoga Collective](https://www.theyogacollective.com/poses/halfway-forward-fold-ardha-uttanasana) at −0.9%. At the closest chord angles the 44° model passing through a fold gave +3.6% and +2.3%. A [third half lift](https://www.yogajournal.com/poses/standing-half-forward-bend/) has a knot masking the waist. I excluded it from inference. A held half lift and a moving fold are different tasks.

#### Relative motion of skin and bone

[Xi et al. (2022), Table 2 and §3.1](https://pmc.ncbi.nlm.nih.gov/articles/PMC9428558/) measured six healthy women during quasi-static bending with paired radiographs. For each of 13 sites I intersected a ray with a rest triangle and tracked the same material point using barycentric coordinates. I took the five segment mid-heights as proxies for L5 through L1. L5, L3 and L1 use the midline and ±50 mm. L4 and L2 use ±25 mm. I matched a 45° change in the fitted line through five vertebral centres, then removed each vertebra's translation and rotation before subtracting its standing reference. Positive means anterior and proximal following the authors’ results text. The subtraction wording in the methods is ambiguous. The model has no explicit spinous processes, uses slightly bent knees and has different arms.

| Midline | Reported forward / headward, mm | Model forward / headward, mm |
| --- | ---: | ---: |
| L5 | +13.4 / +14.8 | −6.3 / −20.4 |
| L3 | +9.6 / +3.7 | −3.6 / −1.8 |
| L1 | +4.7 / +3.4 | −3.8 / −0.8 |

The forward direction disagreed at all 13 sites, including after shifting the grid −10, +10 or +30 mm and varying the fold input from 30° to 50°. The L5 midline headward discrepancy persisted. Other headward signs were placement-sensitive. [Dynamic biplane radiography in people with chronic pain](https://pubmed.ncbi.nlm.nih.gov/39368319/) also identifies substantial landmark placement errors. [Open MRI in seated postures](https://pmc.ncbi.nlm.nih.gov/articles/PMC3489463/) found much less skin shift. The tasks and populations differ.

#### Stretch and cause isolation

[Gibbons et al. (2025), Table 1, Figures 1 and 4 and equations 10–14](https://pmc.ncbi.nlm.nih.gov/articles/PMC12483186/) studied 30 participants reaching toward the floor. I reconstructed 36 marker locations and 42 triangles, using mean vertical gaps of 37.4 mm from S2 to L5, 19.8 mm per step up to L1 and 20 mm per step to T11. At 51 samples from standing to full fold I took the largest Green–Lagrange principal strain in each triangle and averaged the peaks by region. This is dimensionless. A value of 1.03 corresponds to a principal length ratio of about 1.75.

| Region | Published | Previous | Rebuilt | Rebuilt using model link heights |
| --- | ---: | ---: | ---: | ---: |
| Triangles 1–26 | 0.91 | 1.34 | 1.49 | 1.38 |
| Triangles 27–42 | 0.47 | 0.85 | 0.77 | 0.29 |
| Triangle 5 | 1.03 | 1.32 | 1.39 | 1.39 |

The upper result changes direction with landmark spacing. The lower excess survives both placements. The rebuilt mesh peaks near L5–L4 instead of triangle 5 near S2–L5. Scaling only the thigh contributions before dual quaternion normalization isolates their role.

| Fraction of thigh weight | L5 headward displacement at 45°, mm | Mean lower peak strain in full fold |
| --- | ---: | ---: |
| 0 | −0.9 | 0.29 |
| ¼ | −6.7 | 0.66 |
| ½ | −11.8 | 0.99 |
| ¾ | −16.3 | 1.27 |
| 1 | −20.4 | 1.49 |

The current section model changes lateral width and posterior depth. It has no independent longitudinal sliding along the back. The thigh blend pulls the sacral region distally. A future model needs to separate attachment to the pelvis, tangential tissue travel and change of thickness. Check those against the marker and strain fields independently of the visible outline. These observations do not identify a unique deformation law.

[Open the interactive study](studies/Compare.html) locally to compare traces, vary landmark placement and inspect the strain map. The original photos load from the linked publishers. The numerical snapshot works offline.

### 25 December 2026 · Sliding skin and distributed bending

At cf915e3 the [interactive comparison](studies/Compare.html) compared the revised standing fold with commit 0bbf234. The original three choices still isolate the earlier changes to the mesh. The new comparison changes both the motion and the surface. The diagnostic pose uses 56° across the first five controls and shares the wave model’s mobility distribution. It solves the pelvic hinge for 22 mm wrist clearance. The earlier reference used 44° and a different rib distribution. Neither input is a measured human joint angle.

**Calibration.** At the matched 45° lumbar inclination all 13 model sites moved forward and headward relative to the bone. The L5 midline moved +12.1 and +15.3 mm respectively. Mean absolute differences from the Xi group means were 2.4 and 2.1 mm. At L1 the forward shift was still 9.8 mm versus 4.7 mm. Lower and upper regional strain averaged 0.83 and 0.46 using the Gibbons spacing. The peak was in triangle 2, displaced laterally from the reported triangle 5. Moving the grid 10 mm up or down gave lower averages of 0.68–0.93. These are fits to published summaries. The slide distances, strain response and motion amplitudes are model choices.

**Independent length check.** After fixing the parameters I compared a separate [modified-modified Schober study of 200 adults](https://www.ijhsr.org/IJHSR_Vol.6_Issue.7_July2016/27.pdf) with a 15 cm material strip. I used the earlier estimated S2 height, 19 mm below the root, as a proxy for the line between the posterior pelvic landmarks. The paper reports 6.85 ± 1.18 cm of additional length. The earlier simulation gave 12.58 cm and the revision gives 6.95 cm. Moving the start by up to 20 mm gives 6.29–7.50 cm. Run `node studies/standing-fold.mjs` to reproduce the revised measurements. This checks total skin length independently of the 42-triangle fit. It cannot identify the correct deformation at any one joint.

**Outline.** The midpoint moved from 8.9% to 14.4% of the chord. Three additional manually traced deep bends gave [17.3%](https://www.gaia.com/article/uttanasana-standing-forward-bend), [19.5%](https://commons.wikimedia.org/wiki/File:Uttanasana_finita_1300px.jpg) and [21.9%](https://commons.wikimedia.org/wiki/File:Uttanasana.jpg). The last has a loose shirt. The revised result still rounds less than those examples. Two arms-forward variations had shallower contours. These examples were inspected during development and differ in support, reach and build.

**Motion.** I projected 400 phases per cycle at three settings for eight variants. Both sagittal waves retain the fundamental in local bend and the clockwise default hip orbit. The lateral figures share a cosine distribution of mobility and the turns ease into the shoulder girdle. I reused the ankle-relative shoulder and hip phases in `studies/passages.js`. At 90° the revised shoulder phase relative to the hips is +113° for Rau and −97° for Body roll. The eight Rau passages from four videos include conflicting directions and partner support. The 27 roll passages from seven videos vary widely. These are timing checks on existing observations. They provide no independent validation of a dance style or of the turning and lateral movements.

### 25 December 2026 · Rib flexion and roll timing after cf915e3

I varied the lumbar input over 52°, 56° and 60° and varied the thoracic contribution over five ratios from 0.85 to 1.45. I kept 56° and increased the rib component of the shared curvature profile from 3° to 3.6° per full interval. This keeps the skin law unchanged. At the end of the standing fold, the midpoint moved from 14.4% to 16.1% of chord length. For each trace I calculated the RMS difference at 21 equally spaced fractions of the chord. The mean error fell from 2.47 to 1.95 percentage points on the original six and from 4.08 to 2.84 on the three additional photos. Eight outlines improved. Yoga Journal worsened from 0.91 to 1.22. The three additional photos are now part of model selection. At matched marker locations the 15 cm strip lengthened by 6.97 cm and regional strains were 0.83 and 0.47. The viewer’s 56° option now includes this revision.

For Body roll I recalculated the six class medians above from 17 passages and omitted each class in turn. Shoulder lead was 60° of the cycle, ranging from 58° to 62° across omissions. The default 45° model now leads by 58° instead of 91°, using the ankle midpoint as reference. Knee timing remains later than the sample median. Earlier hip arrival at every depth put the estimated pressure up to 1.93 cm beyond the feet at 90° in the 1.4 s delay example. I used a fourth-power blend to retain the earlier arrival at moderate depth and restore the longer delay at maximum bend. This is a timing approximation. The model still leads by about 97° at 90°. The eight Rau passages from four recordings do not establish a stable timing target across omissions, so I retained its hip timing.
