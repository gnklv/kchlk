# Preparing motion for KCHLK

Research notes from December 17, 2026. After comparing SVG with a volumetric model, we chose 2D rendering with 3D motion calculations. We imported no third-party models or motion recordings into the project.

## Ideas to reuse

| Source | What to try in KCHLK | Limits |
| --- | --- | --- |
| [Rigify](https://docs.blender.org/manual/en/4.5/addons/rigging/rigify/rig_features.html) | Use separate pole targets to steer elbows and knees. Disable limb stretching | The animator needs the rig controls. The player only needs the resulting poses |
| [Cascadeur fixing tools](https://cascadeur.com/help/tools/animation_tools/fixing_tools) and [object constraints](https://cascadeur.com/help/tools/animation_tools/constraints_alpha) | Attach the hands to the bar or anchor a foot to a support for a specified interval | Each constraint acts in one direction. If the bar drives the hands, the hands cannot also drive the bar in the same calculation |
| [Blender glTF export](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html) | Preserve bone motion and corrective shape key weights. Check the exported result | Bake custom rig behavior into keyframes or implement it in TypeScript |
| [OpenSim inverse kinematics](https://opensimconfluence.atlassian.net/wiki/spaces/OpenSim/pages/53090022) | When marker data is available, fit the model to the recording frame by frame and measure errors | Requires a suitable model and matching markers. Pose estimation alone cannot determine muscle activation |
| [OpenGym3D inspector](https://assiamahs.github.io/opengym3d/inspect.html) and [checks](https://github.com/AssiamahS/opengym3d#readme) | Show the skeleton, contacts and 12 frames per cycle. Let reviewers jump to the frame with the largest error | Stable geometry does not guarantee correct technique |

## Motion sources

- [Gym Animation Pack](https://www.fab.com/listings/39841328-c98e-4d8d-b7fd-951cc0f17c00) contains 27 clips, including the bench press, deadlift, barbell squat, curls and dumbbell row. The count includes separate arm and movement variants. The listing offers a sample FBX file. The [Fab Standard License](https://www.fab.com/eula) distinguishes incorporating assets into a product from distributing standalone assets. Before release, check the terms for this specific pack and how the PWA delivers its files.
- [Adobe's Mixamo licensing FAQ](https://community.adobe.com/questions-696/mixamo-faq-licensing-royalties-ownership-eula-and-tos-589400) allows commercial projects and restricts redistribution of source assets. Whether we may publicly serve extractable files and their offline copies remains unresolved. A format change alone does not settle the question.
- The [Kuopio Full-Body Dataset in the NLM catalog](https://datasetcatalog.nlm.nih.gov/dataset?q=0003263934) includes dumbbell curls, deep squats and kettlebell swings. Check the version, license and attribution requirements in the [original record](https://doi.org/10.5281/zenodo.22110232) before adapting the data. Only reuse the squat arm positions after confirming that the recording shows a barbell squat.
- [Fit3D](https://fit3d.imar.ro/fit3d) covers 47 exercises. Its [terms](https://fit3d.imar.ro/legal) restrict use to noncommercial scientific research. Exclude it from the product library.

## Ten engine checks

The table lists exercise variants for animation development. Each variant requires a separate technique review. Define contacts in the local coordinates of the support or equipment, specifying the side of the body and the active interval. Distinguish fixed attachments, sliding contacts and rotation around an axis.

| Movement | What the animator controls | What the lab checks |
| --- | --- | --- |
| Dumbbell curl | Elbow angle | The dumbbell center follows the hand and the arc matches the grip |
| Barbell squat | Pelvis and torso inclination | Feet stay on the floor, the bar follows the back and both hands stay on the bar |
| Bench press | Bar path and orientation | Both hands follow the bar, the torso stays supported and the grip is clear from above |
| Deadlift | Bar path and torso pose | Plates lift off and return to the floor. The bar clears the legs |
| Pull-up | Body movement relative to the bar | Both hands remain on the stationary bar |
| Lat pulldown | Handle position | The cable runs over the pulley and the hands maintain their grip |
| Dumbbell lateral raise | Both arms and the shoulder girdle | Each dumbbell follows its hand and the elbows never flip |
| Bulgarian split squat | Pelvic path and leg positions | The front foot stays on the floor and the rear foot can pivot on the bench |
| Machine leg extension | Lever rotation | The pad follows the lever arc and stays in contact with the shin without passing through it |
| Crunch | Distribution of flexion along the spine | Back contact with the support changes by phase. The spine flexes segment by segment |

## First lab experiment

1. For the two exercises available at the time of this study, overlay projected joints, grips and support points on the SVG. Toggling the layer must preserve the camera and phase. Evaluate every frame in the test sample for errors and display 12 frames for review.
2. Check both models at 0°, 20°, 45°, 70° and 90°. Inspect the 20% mark and both extremes of the repetition. Rotating the camera must leave the 3D coordinates unchanged. Compare the outlines with highlights off and on.
3. Measure each contact's 3D distance to its own target point or surface. Show the maximum error over the cycle, the affected side and a link to the problematic frame. If a grip target is unreachable, report the error and preserve arm length.
4. If the joints and contacts are stable but the shoulder outline has a kink, inspect the projection, the overlap between arm and shirt, and the SVG armhole shape separately. Preserve the original joint coordinates.
5. Add the bench press next to test two hands on a moving bar and an overhead camera. Decide whether to build a full editor after evaluating how well the approach transfers to this third exercise.
