# Brazilian Zouk movement notes

23 December 2026 · [Matched cycles and trails](https://p.migdal.pl/advent-of-slop-17-sport-simulation/scoop-review.html) · [Six frames at 90°](public/phases/rau.png) · [Hip paths at the catch](public/phases/oval.png)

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
