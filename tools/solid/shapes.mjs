/* What a grab should look like, where the pose in rider.js did not. Metres from the hips for a 178 cm rider: x + is the rider's left, y up, z ahead.
   foot, knee: where they are. tip, sole: which way the ski points and which way its top faces, each from -1 to 1. kneeL, kneeR: degrees, 180 is straight.
   keep: how much the old pose still counts. start: where to start looking (WARM=1 starts from the pose in rider.js instead). feet, knees: the most they may be apart. */
export const SHAPE = {
  ski: {
    // The right leg hangs long in front. The left is folded under it, its boot behind the right knee, and the right hand goes round the outside of that knee to the left ski.
    japan: {
      start: { cr: .5, lean: .1, tilt: .35, twist: -.1, hips: .1, open: [.3, -.1], L: [-.02, .25, -.28, .5, -.1, -.35], R: [-.14, .02, .16, -.1, 0, 0], tw: { cr: .6, lean: 0, tilt: .3, twist: -.3, hips: .2, open: [.3, -.1], L: [-.1, .4, -.35, .8, -.2, -.8], R: [-.2, .02, .2, -.1, 0, -.1] } },
      held: { keep: 0, feet: .36, kneeL: [55, 95], kneeR: [105, 150], footLx: [-.14, .06], footLy: [-.42, -.2], footLz: [-.35, -.08], footRx: [-.28, -.08], footRy: [-.68, -.45], footRz: [.02, .32], tipLy: [-.75, -.1], tipRy: [-.2, .35], soleLy: [.5, 1], up: [.75, 1], fold: [.1, .6], side: [-.35, .15] },
      tw: { keep: 0, feet: .36, kneeL: [48, 90], kneeR: [115, 172], footLx: [-.26, .02], footLy: [-.3, -.08], footLz: [-.42, -.12], footRx: [-.34, -.08], footRy: [-.72, -.42], footRz: [.02, .4], tipLy: [-.95, -.35], tipRy: [-.2, .5], up: [.78, 1], fold: [-.2, .45], side: [-.35, .3] }
    },
    // Knees up tight together, the skis in an X at the boots. The right hand has the right ski ahead of the boot, its tip up in front. The left hand pulls the left ski's tail up beside the hip.
    octo: {
      start: { cr: .7, lean: .45, tilt: .1, twist: -.2, hips: .05, open: [.1, .1], L: [-.02, .2, .02, .85, -.5, -.2], R: [.0, .16, .18, -.6, -.2, .2], tw: { cr: .8, lean: .45, tilt: .1, twist: .2, hips: .2, open: [.1, .1], L: [-.02, .25, -.05, 1.1, -.6, -.3], R: [0, .2, .15, -.8, -.3, .2] } },
      held: { keep: 0, feet: .3, knees: .24, kneeL: [55, 95], kneeR: [60, 105], footLx: [-.02, .16], footLy: [-.5, -.28], footLz: [-.08, .2], footRx: [-.24, -.04], footRy: [-.54, -.3], footRz: [.1, .42], tipLx: [-.75, -.3], tipLy: [-.85, -.5], tipLz: [.1, .7], tipRx: [-.5, .15], tipRy: [.35, .8], tipRz: [.45, .9], up: [.7, .95], fold: [.25, .65], side: [-.3, .3] },
      tw: { keep: 0, feet: .3, knees: .24, kneeL: [50, 95], kneeR: [55, 110], footLx: [-.05, .2], footLy: [-.46, -.2], footLz: [-.15, .2], footRx: [-.28, 0], footRy: [-.5, -.24], footRz: [.08, .46], tipLx: [-.75, -.2], tipLy: [-1, -.72], tipLz: [-.1, .5], tipRx: [-.6, .1], tipRy: [.6, .95], tipRz: [.2, .75], up: [.65, .95], fold: [.25, .7], side: [-.35, .35] }
    }
  }, board: {}
};
