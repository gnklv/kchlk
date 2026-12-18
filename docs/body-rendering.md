# Body silhouettes and joint bends

## Core rule

Each joint has one position in 3D space. Both adjoining body segments, the muscle outlines and the visual cues use that position. Project it once per view. Rotating the camera preserves the pose, grip and support points. Scale the entire frame as a unit.

| Region | Drawing landmarks | Behavior during flexion |
| --- | --- | --- |
| Shoulder girdle | Clavicles, shoulders and base of the neck | Connect the projected shoulders. Draw the far arm behind the torso and the near arm in front of it |
| Elbow and knee | Three points along the limb and a shared joint radius | Wrap the outer contour around the joint. Allow surfaces to overlap inside the bend. Hide the crease when the joint is occluded |
| Pelvis | Pelvic center, both hip joints and waistband | Connect both legs to a single volume. Keep pelvic rotation independent of either thigh |
| Hand and foot | Handle, heel and toe | Define contact points in the pose. Preserve the grip and support positions through projection |

## Shared body model

`domain/proportions.ts` defines shoulder width, hip width and segment radii for both silhouettes. `domain/body.ts` stores segment lengths in drawing units, builds the shoulder girdle relative to the pelvis and solves for elbow position given a grip target. The distance from the elbow to the grip center includes the palm and measures 73 units in the shared model. The upper arm measures 64 units, the thigh 101 and the lower leg 96.

Calculate flexion from three points in 3D before projection. A straight limb gives 0, a right angle gives 0.5 and a fully folded limb gives 1. This parameter shapes the biceps and thigh illustrations. It does not measure load or muscle activation. Camera position affects apparent length and contour overlap. The current point in the repetition determines the pose and position along the path.

## Shoulder girdle and joint bends in the squat

Define the clavicles, shoulders, grip and direction of elbow flexion in the torso's coordinate system. Rotate the bend direction with the torso as it leans. Throughout the squat, the distances from the elbow to the clavicle and from the elbow to the pelvic center must remain constant.

Three adjacent points define each bend in the drawing. Round the inside of the bend with a quadratic curve near the intersection of the offset axes. If the intersection falls outside the adjoining segments or one segment appears end-on, let the contours overlap naturally. The near shoulder overlaps the shirt within the armhole, whose shape follows the projected shoulder joint.

## When a limb points toward the viewer

1. Compare the distance between the projected endpoints with their radii. If one circle completely covers the other, draw a single end cap. Otherwise, use the tangent points to define the edges of the segment. Draw Bézier curves between those points to shape the muscles. Gradually reduce curvature as the projected segment shortens. This keeps the outer contour continuous even when the endpoints coincide.
2. Estimate the visible length of the muscle in the drawing plane. Fade out longitudinal details as that length shrinks. Preserve the pose and the muscle's role in the exercise. Clip the highlight to the tissue boundary.
3. Determine which surface is closer by comparing depths in the overlapping region. For squat views from the front to the side, the order of the arms and plates is known in advance. Rear views require a different order. Sorting whole limbs by their center points cannot resolve partial occlusion.
4. If a pose exposes a drawing issue, refine the clothing outline and folds. Keep the knee, elbow and equipment positions unchanged when making cosmetic adjustments.

## Checks before adapting the model to another exercise

- Verify that 3D segment lengths stay constant. Check support points, symmetry and equipment contact.
- Inspect both characters at the start, partway through the movement and at the opposite extreme. Pause and rotate smoothly from 0° to 90° at camera elevations of 0° and 25°. Repeat with muscle highlights on and off.
- At the bottom of the squat, pay particular attention to 15–30°. The thigh points toward the viewer, so its longitudinal highlight may disappear. Check the junction of the neck, shoulders and arms at 45–70°. In profile, check how the near and far plates overlap.
- Check the return phase and scrub through the repetition. The same instant must produce the same drawing regardless of the preceding frame.

These guidelines support development and visual review. The squat uses simplified volumes and a depth buffer to determine which surfaces are visible from each angle. Folds and full occlusion of hidden surfaces still need refinement.
