# Brazilian Zouk movement notes

Study dated 23 December 2026 against [77a9d4e](https://github.com/stared/advent-of-slop-17-sport-simulation/tree/77a9d4e). The [illustrated study](studies/movement-study.html) has the matching poses and interactive traces. The [measurement script](studies/measure.mjs) samples the local model.

## Follow-up after the support revision

The field log and original numbers below describe the baseline. [Matched screenshots](public/movement-review.html) compare it with the revised model. The script runs against the checkout in which you invoke it. Use [the baseline script](https://github.com/stared/advent-of-slop-17-sport-simulation/blob/b7b3d4f/studies/measure.mjs) with that revision to reproduce the earlier measurements.

- The new [support plan](src/support.ts) samples 64 poses, estimates pressure from the full skeleton, then uses a periodic approximation to distribute weight and move the trunk over the base. It uses the same mass assumptions as the audit below. Rechecking at 240 Hz tests the resulting paths under those assumptions. It provides no independent evidence of real foot forces.
- **Rau 90°** now yields 2.26 cm while moving 12.94 cm forward by 0.46 s. The forward peaks remain hips 0.89 s, sternum 1.80 s, head 2.24 s. The pressure estimate stays forward during the return. The initial downward component is a choice for the book cue. The previously tested downward retreat was a different interpretation.
- **Body roll** keeps the fitted spine timing. The stance and backward hip travel allow the chest to descend, with the pelvis coming forward last. A longer step combined with a narrow stance compressed the hip mesh at 90° and zero delay. The revised stance passes the mesh checks.
- **Snake and Tree** now vary the timing of the leg extension, rib displacement and arm response. The largest difference between time-reflected paths of the sampled joints at 1.4 s delay is about 3.7 cm.
- **Turns** keep the two distinct reference axes and directions. The trunk now compensates for both the moving arms and the stepping leg during the pivot. Reverse arm styling remains a modelling choice.
- **Switching during playback** carries velocities through the pose blend. At the two-second Rau to Body roll example, the head speeds just outside and inside the blend are 0.819 and 0.778 m/s at entry, 0.368 and 0.367 m/s at exit. Foot placement in these connectors remains illustrative.
- The support audit covers 38 settings. At ARM_REACH values 0, 0.83 and 1, all nominal gaps were zero. Scaling the lower-body masses to 130% yielded gaps of 0.28 and 0.29 mm in Tilt and Reverse Tilt at 55° and full reach. These are smaller than the uncertainty in the contact geometry.
- Recheck with `node check-motion.mjs`, `node check-skin.mjs`, `node studies/measure.mjs`, `node check.mjs --review` and `pnpm build`.

## Where the claims come from

- **Teaching cue.** The project author attributed the book analogy to Słoń in our conversation. I have no independent recording of that cue. My interpretation is to reach under a book on a low shelf, catch it with the front of the pelvis and draw it back.
- **Video observations.** Timestamped links identify the passages. Descriptions are my readings of the demonstrations unless explicitly identified as teaching or captions. The linked clips include related figures, variations and counterexamples. A teacher appearing several times counts as one teacher.
- **Measurements.** Video times refer to the source recording. Model times refer to a repeating four-second loop. Pixel coordinates refer to the sampled frames. The model audit can be repeated locally. The source videos and raw tracking files are outside this repository.
- **Working hypothesis.** Track what is still travelling when the leading region reverses. Then look back to the preparation in the feet, knees and pelvis. A smooth trail can hide a discontinuity in support or a head moving independently of the chest.

## Rau field log

| Passage | Hip midpoint in sampled pixels, x right and y down | Reading |
| --- | --- | --- |
| [Zouk Life Iceland, 3:01–3:06](https://www.youtube.com/watch?v=I8mTEbtQFps&t=181s) | (96,354) → (87,367) → (93,368) → (118,347) | Facing right. Back and down first, then forward while low, then forward and up. |
| [Helen Avelar, 3:17–3:21](https://www.youtube.com/watch?v=ngI728iCNIE&t=197s) | (339,186) → (324,192) → (272,191) → (303,192) | Facing left. Small drop, then nearly level forward travel. This is a related hips-first wave. |
| [Jane, 15:24–15:27](https://www.youtube.com/watch?v=LDC2pP3eJts&t=924s) | (515,406) → (545,352) between 924.92 and 925.52 s | Facing right. Already folded when this interval starts. The visible rise may belong to recovery. |

**Open question.** Does the point indicated by the book cue descend while the hip midpoint rises? A point a distance d forward of the midpoint changes height by −d sin θ relative to it for forward pitch θ. Track both points and align repetitions by the start of knee yield. A hip midpoint trace alone cannot settle the question.

## Rau and the handoff

Follow a reversal. When the hips start coming back, which parts are still going forward? That interval reveals more about the movement than the deepest pose.

### The book cue

Reaching under an object, catching it and drawing it back gives the pelvis a task. Track the front of the pelvis separately from the hip joints. A tuck can raise the front edge even as the joints descend.

### The handoff

In the 90° Rau model the hips reach farthest forward at 0.89 s, the sternum at 1.80 s and the head at 2.24 s. Pause at 1.80 s. The pelvis is already retreating while the head still has almost half a second to travel.

## Rau entry across demonstrations

Reaching forward and down is a plausible intention. The visible path depends on where we start counting. Track the preparation, the low reach and the rise separately.

### [Iceland · 3:01](https://www.youtube.com/watch?v=I8mTEbtQFps&t=181s)

The hips settle back and down, move forward near the bottom, then rise while still advancing. Watch the shoulders catch up during the retreat.

### [Helen · 3:17](https://www.youtube.com/watch?v=ngI728iCNIE&t=197s)

A related hip-led wave starts slightly down and forward, then travels almost level. Her shoulders continue after her hips reverse.

### [Jane · 15:24](https://www.youtube.com/watch?v=LDC2pP3eJts&t=924s)

Starting folded, the hips move forward and up. Compare the earlier [stepping version · 7:21](https://www.youtube.com/watch?v=LDC2pP3eJts&t=441s) where the feet also travel.

## Rau spinal articulation

A torso can still point forward while the lower back is already unfolding. Compare the orientation of each region with the change in angle between adjacent regions.

| Event | Model time | What to inspect |
| --- | --- | --- |
| Initial reach | 0–0.55 s | 15.2 cm forward and 1.8 cm up. Both knees initially bend a little more as the rear heel lifts. |
| Tuck passes upward | 0.61 → 0.72 → 0.86 → 1.07 s | Minimum pitch moves from pelvis through lower back and upper chest to head. The hips reverse during this sequence. |
| Highest pelvis | 1.30 s | Knees still bent about 49° and 39°. The slow Iceland example straightens more visibly. |
| Lowest pelvis | 2.69 s | The deepest sink comes well after the forward reach. Start the loop here and the next reach reads differently. |
| Rounding peaks | 3.10 → 3.42 → 3.65 s | Relative flexion reaches 28°, 21° and 22° in sequence. These are aggregate model angles. |

The strongest test would keep the entry step and tempo fixed and compare two entire cycles. In one, sustain the low reach until the catch. In the other, begin straightening sooner. Check the retreat, trailing ribs, head and next entry in both. Flipping the vertical curve alone would change the knee and support demands.

Frames 0, 5, 13 and 17 define the four orientations. Positive pitch points forward. Model angles are descriptive and give no clinical limits.

## Body roll

Compare 45° and 90° at 0.25, 0.75, 1.10, 1.65, 2.60 and 3.20 s. The legs support both waves. In Body roll the upper spine leads the change in orientation and the hips finish it.

### [Tiago · profile · 4:52](https://www.youtube.com/watch?v=-D4-sIcQBJI&t=292s)

Head travel peaks near 295 s, shoulders around 295.4 s and hips near 297.2 s. The shoulders have begun withdrawing as the pelvis arrives. [Helen · 5:39](https://www.youtube.com/watch?v=5EQiQSiWQaw&t=339s) breaks the action into chest, upper abdomen, lower abdomen and hips.

### The model uses two clocks

Maximum forward pitch passes head → chest → lower back → pelvis at 0.25, 0.74, 1.10 and 1.65 s. The sternum travels farthest forward at 1.73 s or 1.93 s depending on depth. The hips arrive at 2.60 s in both.

The head can travel forward because the chest carries it. Compare its angle relative to the chest before inferring an active neck movement.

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

### Exact symmetry in the model

Compare Snake at t with Tree at (2 + delay − t) modulo 4 s. Spine, hip midpoint, head, knees, ankles and balls of the feet coincide to floating-point precision at delays 0, 0.5, 1, 1.4 and 1.8 s.

### What the glow suggests

Tree offsets the indicated pressure by about 0.15 s. It can affect foot order in a transition. During the loop it leaves the knee paths unchanged. To test a different initiation, inspect the supporting leg before the hip departs.

This comparison excludes the arms. The matched frames in the illustrated study show equal clock times. The numerical test pairs reflected times.

## Roasted and Reverse Roasted

Use the hips as the origin. As the dancer turns, the shoulders stay displaced toward roughly the same wall. The bend changes from side to front to the other side relative to the dancer.

### Watch the pink shoulder

At 36° the hip-to-shoulder line leans sideways about 21–24° in the room with about 1.5° of forward variation. The anatomical left shoulder trades height with the right. Follow it through the half turn.

### Compare the references

[Julinha · 1:03](https://www.youtube.com/watch?v=woqKd7WHojg&t=63s) discusses axis, contraction depth and gaze. [Jane · 12:16](https://www.youtube.com/watch?v=zduz6YFQZXc&t=736s) holds the arms bent as the torso changes facing. [Helen · 0:58](https://www.youtube.com/watch?v=NX30io-5lx8&t=58s) travels with raised arms. Subtract travel before judging the lean.

[VMAC](https://www.vmacpdx.com/zouk.html) lists two directions. The precise arm timing and direction labels here follow the simulation.

## Tilt and Reverse Tilt

Now use the dancer as the reference. The same shoulder stays lower throughout. The lean rotates in the room. Follow the low arm relative to the chest as the turn starts.

### A different invariant

At 36° the left shoulder stays 16.9–19.6 cm below the right in Tilt and 20.1–22.7 cm below in Reverse Tilt. The opposite turn changes the arm lead. Check the first step, then the whole orbit.

### Separate entry, turn and exit

[Scott and Bec · 0:12](https://www.youtube.com/watch?v=rmWSnzV2-YM&t=12s) contrast neck and chest motion. Their [open arms · 0:49](https://www.youtube.com/watch?v=rmWSnzV2-YM&t=49s) collect into the exit. [Mayara · 0:43](https://www.youtube.com/watch?v=4oKlVyjJjAM&t=43s) crosses and changes head action at the exit. [Mirroring sides · 14:18](https://www.youtube.com/watch?v=SvKoTskz-R4&t=858s) alone cannot establish reverse technique.

[AmoZouk](https://amozouk.com/zouk-move-dictionary) distinguishes the travelling tilt. Evidence for a universal reverse arm sequence remains insufficient.

## Support estimates

Peak distance in cm beyond a generous estimate of the support area. The first test treats the light as a load split. The second allows any split between grounded feet. Zero means this test found no gap.

| Figure · ° or s | Light split | Free split | Light · mass range | Free · mass range |
| --- | --- | --- | --- | --- |
| Rau 45 | 0.17 | 0.00 | 0.00–2.50 | 0.00–0.00 |
| Rau 90 | 7.71 | 0.00 | 5.16–11.04 | 0.00–0.00 |
| Body roll 45 | 0.00 | 0.00 | 0.00–0.00 | 0.00–0.00 |
| Body roll 90 | 6.59 | 2.26 | 3.87–10.13 | 0.50–4.57 |
| Snake 1.4 | 2.17 | 0.00 | 1.26–3.37 | 0.00–0.00 |
| Tree 1.4 | 4.75 | 0.00 | 3.76–6.04 | 0.00–0.00 |
| Roasted 36 | 2.57 | 2.57 | 2.57–3.10 | 2.57–3.10 |
| Reverse Roasted 36 | 2.11 | 2.11 | 2.11–3.63 | 2.11–3.63 |
| Tilt 36 | 2.11 | 2.11 | 1.98–2.49 | 1.98–2.49 |
| Reverse Tilt 36 | 2.69 | 2.69 | 2.69–3.49 | 2.69–3.49 |

### Rau · check the return

At 2.24 s the light assigns about 37% to the front foot. The forward boundary alone requires roughly 61% in this scenario, or 53–71% across mass assumptions. A different transfer could close the gap.

### Body roll · check the depth

At 90° even the free split leaves a gap. Inspect the base, counterbalance and timing together. All four turns also warrant a support check, especially near single-foot contact.

This simplified solo model estimates the required center of pressure. Assumed masses, foot geometry and unmodelled partner forces limit the inference. The numbers describe the simulation and cannot establish dancer safety.

The two range columns vary added lower-body masses together from 70% to 130%. See Methods and limitations below.

## Organic Flow and Xandy

The Polish interview with [Pati and Luke · 7:58](https://www.youtube.com/watch?v=PzmwNHr3AiE&t=478s) returns to foot placement and [weight transfer · 10:06](https://www.youtube.com/watch?v=PzmwNHr3AiE&t=606s). Follow the base across changes of direction, especially when the head is still finishing the previous action.

| Reference | Watch | Interpretation |
| --- | --- | --- |
| [Xandy and Evelyn · 2:05](https://www.youtube.com/watch?v=ITRCYkFMqfk&t=125s) | Turn beneath joined hands | Flexion continues through the turn. The dancer changes facing before fully rising. |
| [Xandy and Evelyn · 1:06](https://www.youtube.com/watch?v=PXIQ3G-QPvk&t=66s) | Crossing during descent | Foot placement prepares the reopening. Compare the supported descent at [5:04 · 5:04](https://www.youtube.com/watch?v=PXIQ3G-QPvk&t=304s). |
| [Xandy and Evelyn · 0:38](https://www.youtube.com/watch?v=mm_5FgRya5s&t=38s) | Knees bend as chest opens | The next change goes sideways before the upper body returns to neutral. |
| [Pati and Luke · 2:35](https://www.youtube.com/watch?v=LyWCDFwKzdU&t=155s) | Rotation with contact | Heads travel beyond the feet. Partner support makes a solo balance inference unreliable. |
| [Pati and Luke · 1:26](https://www.youtube.com/watch?v=evMX8AnHf40&t=86s) | Close camera | Compare [the wider passage · 2:44](https://www.youtube.com/watch?v=evMX8AnHf40&t=164s) where the steps reveal how far the base travels. |
| [Pati and Luke · 1:04](https://www.youtube.com/watch?v=PKRRj7WBc80&t=64s) | Feet collect | The passing action flows into close position through a change in the base. |
| [Pati and Luke · 0:41](https://www.youtube.com/watch?v=k-hDyZ-WOzI&t=41s) | Lean into a new connection | The arm acquires a contact task while the torso is still travelling. |
| [Pati solo · 0:29](https://www.youtube.com/watch?v=EmWO7DJh3TM&t=29s) | Edit in the phrase | Useful for shape. The cut breaks the timing evidence. |

[Organic Flow](https://www.zoukisland.com/luke-pati-intensive) and the [Liberato Method](https://xandyliberato.com/page/liberato-method/) provide teaching context. The timing observations are my readings of the clips.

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

At the two-second mark, switching from Rau 90° to Body roll 45° blends poses over 760 ms. Model head speed falls from 0.94 to 0.01 m/s on entry and jumps from 0.01 to 0.37 m/s on exit. The blend briefly brakes at both ends.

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

For a dancing transition, match the supporting foot and incoming velocity, then assess the last half-cycle, crossing and first half-cycle together.

## Methods and limitations

These notes link to 66 timestamps across 47 videos. I reviewed selected passages through sampled frames, short clips and captions. This count includes context and counterexamples, repeated teachers and one interview. It is not a count of complete lessons watched.

### Video estimates

MediaPipe Pose estimates at roughly 15 samples per second. Each trace averages left and right landmarks for hips, shoulders or ears and takes a three-sample running median. I checked frames against the tracks. Perspective, clothing and occlusion still matter. The interview evidence comes from Polish captions.

### Model measurements

The simulation prescribes poses in a four-second loop. The charts sample at 60 Hz. The numerical audit uses 240 Hz and a 480 Hz cross-check. The gold hip midpoint in the study is a proxy for pelvic position. Neither the pelvic floor nor muscle effort is visible in the measurements.

### Support assumptions

Using the app’s upper-body points, add 6 kg for the pelvis and 7, 3 and 1 kg per thigh, shin and foot respectively. Estimate the ground contact coordinate along z as Σm[(g + aᵧ)z − y aᶻ] / Σm(g + aᵧ), and similarly along x. This assumes level ground and no external assistance. See the [MIT notes on contact dynamics](https://underactuated.csail.mit.edu/humanoids.html).

### Boundary test

Project onto 32 horizontal directions. Allow 21 cm behind and 10 cm ahead of the ball of each foot, with 6.5 cm half-width, even if the heel lifts. For free transfer use feet within 1 mm of the floor. A positive gap warrants inspection. This test omits friction, distributed segment inertia and measured forces.

### Further reading and reproduction

Compare [timing and excursion](https://pmc.ncbi.nlm.nih.gov/articles/PMC5639918/), [lateral bending](https://pubmed.ncbi.nlm.nih.gov/27630428/) and [pirouette preparation](https://pubmed.ncbi.nlm.nih.gov/25325768/). These studies provide mechanical context. For the app audit run `node studies/measure.mjs` from the repository root with TypeScript support. Set SAMPLE_RATE=480 to repeat at double resolution.

First priority for a new Rau is the relationship between the low reach, knee extension and sustained front support during the return. Compare full cycles at several depths before choosing a variant. This study leaves the animation unchanged.
