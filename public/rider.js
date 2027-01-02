/* The 3D rider: a jointed figure sized from height, weight and gear, plus the motion engine that performs a trick.
   Axes: +z downhill, +y up. In body space the chest faces +z and the rider's left is +x. */
import { GRIPS, BESIDE, sideOf, wayOf } from './handling.js';
import { makeCaked, cake } from './caked.js';
import { makeSnowman } from './snowman.js';
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { sculpt, clothe, clothOf, BONES, SPINE, MARKS } from './body.js';
import { ready, cutCloth, topOf, onRack, pictureOf, LOWS, VESTS, beneath, opens, piece as shapeOf } from './tailor.js';
import { cutOpen, vestFit, insulate, netOf, sheetOf, shadeOf } from './openfront.js';
import { printOf } from './kioskprint.js';
import { hat, soft, extras, COVERS } from './wear.js';
import { hairdo } from './hair.js';
import { read, trunk, HL, HR, SL, SR, HD, EL, ER, WL, KL, KR, FL, FR, TL } from './ragdoll.js';
import { mitt, cuff, HOLD, EDGE } from './gloves.js';
import { gear } from './stuff.js';
import { garmentFit, figure, cutBones, bonesOf, reshape, SKULL } from './shape.js';
import { dangle, twoFaced } from './dangle.js';
import { makeProd, makePartner, clearOfSnow, boombox, makeSwing, makePerch, BOX, DROP } from './carry.js';
import { cutBody, bodyOf, limbsOf, SLEEVE } from './anatomy.js';
import { COUNT, tensed, anatomyGeo, anatomyOf } from './muscles.js';
import { restOn } from './drape.js';
import { skinOf, napeShade, furOf, eyesOf, bristleOf, ownHair } from './face.js';
import { feel as feeling } from './feelings.js';
import { print, side as sideways, sideOn } from './scanned.js';
import { boot, binding, shaft } from './boots.js';
import { fitted, both as ridesBoth } from './fitted.js';
import { LOOK, join, fabricOf, makeHead, mirror, hood, plank, graphic, pole } from './kit.js';
import { decal } from './decals.js';
import { weight, chase, pendulum, edge, handle } from './flow.js';
import { glide, through, melt } from './fluid.js';
import { handOf } from './takeoff.js';
import { skiBend } from './recoil.js';
import { place as spotOn } from './habits.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), rad = d => d * Math.PI / 180;
import { APART, build, feel as rides, fromTag } from './shapes.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };

/* ---------- grabs ----------
   One line per grab, sized for a 175 cm rider and scaled to the real one. +x is the rider's left, +z the tips or toe side.
   Skis: L and R are [x, y, z, pitch (+ lifts the tails), yaw (+ tips left), roll]. Hands: hl and hr are [ski, edge (1 outside, -1 inside), how far along (-1 tail, 1 tip)].
   Board: B is the whole board in the same form (roll + lifts the nose). Hands: back and front are [edge (1 toe, -1 heel), how far along]. Written for regular and mirrored for goofy.
   twist turns the shoulders and hips turns the pelvis the other way, which is what makes a grab look tweaked: + is to the rider's left.
   lean folds forward, tilt drops the right shoulder, cr pulls the knees up. open pushes each knee, left then right, out to its own side, clear of the chest.
   tw is the same grab tweaked as far as it goes: a leg poked straight, or the whole thing pulled round behind you.
   arm moves the free hand somewhere other than FREE, and reach does it for each hand of a shape without a grab.
   by is the way round: how far off the straight line the legs and the hand swing half way into the grab and out of it, so nothing goes through anything
   on the way. L, R, B and open are added to the pose, and hand is [out, up, ahead] for the hand that grabs. tools/solid finds these.
   The skis are then pulled the last few centimetres so the hand really touches, whatever the rider's size. */
const FREE = [[.16, .84, .2], [.22, 1.2, -.02]]; // where the hand that isn't grabbing floats, on skis and on a board: [out, up, ahead]
const AROUND = [.1, 0, .05];
const GRABS = {
  ski: {
    eagle:    { name: 'Spread eagle', pts: 60, cr: 0, lean: -.37, tilt: 0, twist: 0, hips: 0, open: [0, 0], L: [.66, .08, .02, -.16, .16, .9], R: [-.66, .08, .02, -.16, -.16, -.9], free: 1.38 },
    daffy:    { name: 'Daffy', pts: 90, cr: .05, lean: .11, tilt: .01, twist: .3, hips: -.2, open: [0, 0], L: [.12, .13, .62, -1.02, 0, 0], R: [-.12, .12, -.56, 1.1, 0, 0], free: 1.15 },
    scratch:  { name: 'Backscratcher', pts: 130, cr: .06, lean: .42, tilt: .04, twist: .3, hips: -.15, open: [0, 0], L: [.07, .31, -.55, 1.7, 0, 0], R: [-.07, .3, -.55, 1.68, 0, 0], free: 1.2, reach: [[.09, 2.05, .02], [.2, .55, .16]] },
    seaman:   { name: 'Screamin’ seaman', pts: 160, cr: 0, lean: .15, tilt: .01, twist: .33, hips: -.48, open: [.04, .26], L: [-.3, .04, .33, -.2, -.2, -.43], R: [.28, .01, -.27, .2, .2, .43], free: 1.32,
      by: { L: [.022, -.09, .073, -.071, -.37, -.326], R: [.056, -.054, -.052, .184, .256, .146], open: [-.036, .112], hand: [.1, 0, .062] } },
    genie:    { name: 'Genie', pts: 230, cr: -.001, lean: .727, tilt: .077, twist: .881, hips: -.398, open: [1.546, 1.693], L: [.052, .483, .452, -.647, -.31, -.816], R: [.014, .323, .114, .33, .362, .663], pole: [.116, .819, -.93], hr: ['L', -1, .261],
      by: { L: [-.094, -.014, .19, -.054, .075, -.211], R: [.035, -.161, .009, .043, .025, .006], open: [.214, -.044], hand: [.158, .104, -.087] },
      tw: { cr: .417, lean: .508, tilt: .155, twist: .894, hips: -.373, open: [1.874, .926], L: [.048, .352, .531, -.917, -.33, -.713], R: [.076, -.218, .094, .087, .168, .102], pole: [.115, .826, -.93] } },
    safety:   { name: 'Safety', pts: 100, cr: .421, lean: -.133, tilt: .499, twist: .629, hips: .487, open: [.769, -.638], L: [-.109, .303, .022, .41, -.31, -.431], R: [-.581, -.324, -.138, .41, -.52, -.814], pole: [.084, .38, -.93], hr: ['R', 1, -.06],
      by: { L: [-.001, -.016, -.005, -.005, .03, -.059], R: [-.056, .039, .013, .231, -.235, -.24], open: [.675, -.52], hand: [.092, -.024, .038] },
      tw: { cr: 1.085, lean: -.612, tilt: .412, twist: .712, hips: .484, open: [.916, -.773], L: [-.322, .236, -.166, .236, -.322, -1.298], R: [-.593, .34, -.184, .329, -.443, -1.238], pole: [.047, 1.347, -.93] } },
    liukang:  { name: 'Liu Kang', pts: 200, cr: .163, lean: -.21, tilt: .43, twist: .168, hips: .208, open: [.053, -.426], L: [.485, .156, .325, .02, .206, .173], R: [-.511, .109, -.044, .638, -.319, -.929], pole: [.079, .283, -.93], hr: ['R', 1, -.08],
      by: { L: [-.017, -.03, -.021, -.025, .001, -.105], R: [-.095, .015, .034, .261, -.178, -.112], open: [.05, -.383], hand: [.093, -.008, .024] },
      tw: { cr: .433, lean: -.573, tilt: .41, twist: -.122, hips: .474, open: [1.139, .103], L: [.52, .289, .449, -.144, -.48, .36], R: [-.44, -.067, -.08, .521, -.769, -.628], pole: [-.046, .302, -.93] } },
    mute:     { name: 'Mute', pts: 110, cr: .272, lean: .498, tilt: .662, twist: 1.217, hips: .026, open: [1.248, 1.05], L: [-.166, .151, .377, -.609, -.52, -.98], R: [-.157, .144, -.051, .441, .672, -.097], pole: [-.033, .458, -.93], hr: ['L', 1, .239], arm: [.28, 1, .1],
      by: { L: [.327, .02, .229, -.424, .41, -.252], R: [-.165, -.015, -.073, .275, -.427, .435], open: [1.201, .339], hand: [-.155, -.105, .313] },
      tw: { cr: .755, lean: -.191, tilt: .807, twist: 1.786, hips: .542, open: [2.171, .519], L: [.614, -.051, .194, -.332, -.56, .324], R: [.418, .141, -.305, .528, .569, .627], pole: [-.08, .36, -.93] } },
    octo:     { name: 'Octograb', pts: 300, cr: .324, lean: .441, tilt: .077, twist: .873, hips: -.376, open: [-.778, 2.251], L: [.523, .06, .043, 1.113, -.847, 1.298], R: [-.097, -.522, .551, -.58, .126, .953], pole: [-.009, .422, -.93], poleL: [-.227, .848, -.93], hr: ['R', 1, .55], hl: ['L', 1, -.82],
      by: { L: [-.013, .021, -.176, .143, .687, .058], R: [-.284, .173, .107, .219, .225, -.35], open: [-.08, .845], hand: [.348, .291, -.136] },
      tw: { cr: .016, lean: .629, tilt: -.098, twist: -.195, hips: -.237, open: [-.773, 2.301], L: [.459, .529, -.066, 1.319, -.605, 1.107], R: [.599, -.487, .57, -.719, .11, 1.438], pole: [.123, .387, -.93], poleL: [-.026, .687, -.93] } },
    japan:    { name: 'Japan', pts: 170, cr: .113, lean: .227, tilt: .247, twist: -1.197, hips: -.254, open: [.646, .282], L: [-.181, .403, -.205, .628, -1.414, -.477], R: [-.309, .432, .185, .252, -1.383, .028], pole: [-.014, .514, -.93], hr: ['L', -1, -.06],
      by: { L: [-.18, -.171, .05, .38, .516, -.764], R: [-.311, .057, -.041, .193, .26, -.16], open: [.742, .082], hand: [.172, -.134, .112] },
      tw: { cr: 0, lean: .059, tilt: .37, twist: -1.084, hips: -.641, open: [2.035, -.499], L: [-.3, .391, -.231, .956, -.763, -.603], R: [-.401, .371, -.045, -.501, -.73, -1.386], pole: [-.316, 1.267, -.93] } },
    critical: { name: 'Critical', pts: 180, cr: .237, lean: .299, tilt: .295, twist: .606, hips: -.016, open: [2.131, .568], L: [-.037, .341, .295, -.637, -.668, -1.094], R: [-.033, .149, .009, .07, .747, .227], pole: [.016, .742, -.93], hr: ['L', -1, .42], arm: [.28, 1, .1],
      by: { L: [-.027, -.001, .104, -.012, -.005, -.264], R: [-.007, -.036, .027, .172, .005, .013], open: [.229, -.01], hand: [.15, .02, .009] },
      tw: { cr: .497, lean: .081, tilt: .372, twist: 1.209, hips: .164, open: [2.048, .064], L: [.545, .113, .547, -.552, -.36, .294], R: [.307, .195, -.094, .219, .719, .402], pole: [.117, .591, -.93] } },
    nose:     { name: 'Nose', pts: 150, cr: .563, lean: .277, tilt: .206, twist: .722, hips: -.031, open: [-.793, 2.204], L: [.113, .056, .365, -.696, .367, .427], R: [-.08, .194, .543, -1.028, .338, .461], pole: [.199, .43, -.93], hr: ['R', 1, .87],
      by: { L: [-.002, -.003, .003, .021, -.036, .003], R: [.048, -.037, .143, -.047, .041, .526], open: [.008, .936], hand: [.068, .013, .03] },
      tw: { cr: .832, lean: .11, tilt: .327, twist: .897, hips: -.465, open: [-.731, 2.294], L: [.026, -.088, .307, -.581, -.155, .333], R: [-.227, .109, .62, -.927, .038, .276], pole: [.192, .381, -.93] } },
    truck:    { name: 'Truck driver', pts: 260, cr: 1.083, lean: -.111, tilt: -.312, twist: -.52, hips: .061, open: [2.24, 1.043], L: [.099, .295, .576, -1.519, .185, -.131], R: [-.098, .282, .594, -1.565, -.045, .194], pole: [.096, .271, -.93], poleL: [.051, .463, -.93], hr: ['R', 1, .87], hl: ['L', 1, .87],
      by: { L: [.004, .005, .141, -.121, -.152, -.435], R: [.017, -.032, .203, -.046, .201, .506], open: [.794, 1.198], hand: [.068, .029, .036] },
      tw: { cr: .821, lean: .225, tilt: -.003, twist: -.14, hips: -.607, open: [2.296, .631], L: [-.247, .397, .621, -1.633, .127, -.632], R: [-.458, .362, .55, -1.444, -.017, -.19], pole: [.187, .223, -.93], poleL: [.124, .489, -.93] } },
    tail:     { name: 'Tail', pts: 140, cr: .37, lean: -.47, tilt: .19, twist: -.5, hips: -.02, open: [0, .01], L: [.15, .19, -.31, .73, .3, -.04], R: [-.12, .19, -.41, .94, .19, -.22], pole: [-.08, .36, -.93], hr: ['R', 1, -.72],
      by: { L: [-.003, -.009, -.005, -.01, .002, .003], R: [.004, -.054, .026, .337, .035, -.043], open: [-.001, .036], hand: [.075, -.041, .041] },
      tw: { cr: 1.024, lean: -.741, tilt: .179, twist: -.482, hips: -.309, open: [-.325, .53], L: [-.21, .29, -.556, 1.383, -.091, -.342], R: [-.472, .273, -.606, 1.235, -.336, -.597], pole: [-.567, .269, -.93] } },
    dubtail:  { name: 'Double tail', pts: 250, cr: .3, lean: -.48, tilt: .13, twist: -.26, hips: .298, open: [.039, -.009], L: [.198, .289, -.36, 1.113, .27, -.012], R: [-.069, .245, -.407, 1.051, .281, -.199], hr: ['R', 1, -.72], hl: ['L', 1, -.72],
      by: { L: [-.005, -.058, .036, .273, .078, .019], R: [.007, -.058, .021, .322, .054, -.046], open: [-.013, .03], hand: [.052, -.065, .03] },
      tw: { cr: .777, lean: -.562, tilt: .012, twist: .149, hips: .106, open: [-.151, .057], L: [-.315, .355, -.509, 1.111, -.386, -.566], R: [-.538, .438, -.529, 1.178, -.47, -.427] } },
    blunt:    { name: 'Blunt', pts: 170, cr: .58, lean: -.49, tilt: .17, twist: -.51, hips: -.06, open: [0, -.01], L: [.15, .2, -.33, .91, .26, .02], R: [-.06, .26, -.5, 1.14, .19, -.12], hr: ['R', 1, -.9],
      by: { L: [-.001, -.007, -.005, -.01, -.014, .002], R: [.064, .011, -.007, .701, -.255, -.004], open: [-.011, -.064], hand: [.026, -.051, -.001] },
      tw: { cr: .267, lean: -.142, tilt: .107, twist: -.545, hips: -.335, open: [-.332, .362], L: [-.239, .591, -.357, 1.316, -.331, -.343], R: [-.44, .523, -.438, 1.212, -.071, -.106] } },
    dubblunt: { name: 'Double blunt', pts: 290, cr: .28, lean: -.47, tilt: 0, twist: -.26, hips: .28, open: [0, 0], L: [.18, .37, -.43, 1.24, .2, 0], R: [-.08, .36, -.42, 1.23, .26, -.14], pole: [-.08, .36, -.93], poleL: [-.08, .36, -.93], hr: ['R', 1, -.9], hl: ['L', 1, -.9],
      by: { L: [-.013, -.074, -.057, .25, .306, -.036], R: [-.093, 0, -.013, .277, .235, .031], open: [-.194, .086], hand: [.032, -.136, .038] },
      tw: { cr: .892, lean: -.691, tilt: .01, twist: -.303, hips: .032, open: [-.084, .322], L: [-.291, .329, -.57, 1.269, -.254, -.615], R: [-.496, .359, -.531, 1.268, -.306, -.481], pole: [.117, .257, -.93], poleL: [.187, .322, -.93] } },
    cuban:    { name: 'Cuban', pts: 210, cr: .217, lean: -.336, tilt: .256, twist: -.488, hips: -.291, open: [.031, -.004], L: [.06, .204, -.61, 1.032, .266, -.013], R: [-.16, .3, -.216, .928, -.096, -.159], pole: [-.08, .36, -.93], hr: ['L', -1, -.94],
      by: { L: [.025, -.079, .016, .252, -.009, .037], R: [-.015, -.036, .055, .038, .04, -.113], open: [.172, -.083], hand: [.071, -.138, .03] },
      tw: { cr: .314, lean: -.108, tilt: .147, twist: -.449, hips: .196, open: [.211, .378], L: [-.126, .578, -.609, 1.313, -.677, -.537], R: [-.493, .564, -.337, 1.196, -.433, -.423], pole: [-.763, .52, -.93] } },
    stale:    { name: 'Stalefish', pts: 230, cr: .001, lean: -.03, tilt: .398, twist: -.629, hips: -.443, open: [-.305, .56], L: [.339, -.038, -.499, .927, .258, .348], R: [-.258, .303, -.198, .702, -.024, -.388], pole: [-.426, 1.127, -.93], hr: ['L', 1, -.46],
      by: { L: [-.096, -.151, -.188, .192, .91, .087], R: [-.118, .04, -.161, .613, -.709, .352], open: [.124, .009], hand: [.345, .033, -.029] },
      tw: { cr: .38, lean: .035, tilt: .091, twist: -.548, hips: -.204, open: [-.26, .662], L: [-.333, .368, -.613, 1.195, -.088, -.51], R: [-.517, .577, -.338, 1.021, -.34, -.44], pole: [-.569, .87, -.93] } }
  },
  board: {
    shifty:   { name: 'Shifty', pts: 60, cr: .49, lean: 0, tilt: 0, twist: -.68, hips: .42, open: [.11, 0], B: [.11, .09, .02, .09, .94, -.04], free: 1.15 },
    nose:     { name: 'Nose', pts: 140, cr: .45, lean: -.564, tilt: -.811, twist: .031, hips: .176, open: [.289, .043], B: [.268, -.584, .448, .21, .29, .316], front: [0, .97],
      by: { B: [-.011, .033, -.024, .113, .222, .303], open: [-.218, -.012], hand: [.064, .005, .027] },
      tw: { cr: 1.1, lean: -.628, tilt: -.408, twist: .629, hips: .587, open: [-.713, .641], B: [.438, -.529, -.299, .339, .389, .734] } },
    rocket:   { wring: 1, name: 'Rocket', pts: 250, cr: 1.032, lean: -1.055, tilt: -.793, twist: .04, hips: .192, open: [-.845, -.851], B: [-.195, .007, -.476, -.089, .882, .834], front: [-1, .88], back: [1, .88],
      by: { B: [.401, .021, -.373, -.269, .041, .782], open: [-1.202, .254], hand: [.066, -.158, .08] },
      tw: { cr: .379, lean: -1.138, tilt: -1.14, twist: .773, hips: .25, open: [-.83, .774], B: [.313, -.106, -.528, -.213, 1.344, 1.055] } },
    crail:    { name: 'Crail', pts: 180, cr: 1.089, lean: .135, tilt: .321, twist: 1.231, hips: -.167, open: [1.56, 2.3], B: [.363, -.199, .614, -.642, -.582, .2], back: [1, .62],
      by: { B: [.018, -.156, .328, -.361, -.436, -.022], open: [-.31, 1.167], hand: [.059, .123, .002] },
      tw: { cr: .996, lean: .054, tilt: .582, twist: 1.801, hips: .588, open: [2.052, 2.3], B: [.559, -.09, .391, -.652, -.506, .539] } },
    indy:     { name: 'Indy', pts: 100, cr: .81, lean: .14, tilt: .14, twist: 1.26, hips: .149, open: [2.201, 2.2], B: [.04, -.049, .46, -.71, -.05, .051], back: [1, -.04], arm: [.17, .56, .24],
      by: { B: [.041, -.212, .128, -.258, -.169, .075], open: [.702, 1.185], hand: [.061, .246, -.031] },
      tw: { cr: 1.029, lean: -.341, tilt: .621, twist: .97, hips: .417, open: [2.3, 2.3], B: [-.576, -.052, .52, -1.012, -.356, -.696] } },
    truck:    { name: 'Truck driver', pts: 260, cr: .314, lean: -1.158, tilt: -1.121, twist: 1.12, hips: -.528, open: [-.079, 1.332], B: [.198, .295, -.445, .413, -.506, .325], front: [-1, .1], back: [1, -.1],
      by: { B: [.032, -.099, -.194, .28, -.218, .145], open: [.101, 1.202], hand: [.157, .043, .208] },
      tw: { cr: .204, lean: -1.071, tilt: -.944, twist: 1.192, hips: -.5, open: [.739, 2.113], B: [.117, .47, -.597, .517, -.723, .194] } },
    stale:    { name: 'Stalefish', pts: 170, cr: .046, lean: -.431, tilt: 1.02, twist: -.616, hips: .567, open: [-.018, -.448], B: [-.052, -.56, .155, .441, .316, -.395], back: [-1, -.094], arm: [-.12, .1, .3],
      by: { B: [.069, .058, -.056, .285, .11, -.175], open: [-.072, -.895], hand: [.21, .019, -.047] },
      tw: { cr: 1, lean: -.661, tilt: .613, twist: -1.333, hips: -.267, open: [.049, .205], B: [-.622, -.171, -.516, .765, -.804, -.26], arm: [.22, 1.2, -.02] } },
    tail:     { name: 'Tail', pts: 130, cr: .034, lean: -.357, tilt: .794, twist: -.035, hips: -.22, open: [.07, .263], B: [-.321, -.586, .603, .203, -.297, -.319], back: [0, -.97],
      by: { B: [.009, .053, -.029, .068, -.207, -.311], open: [-.011, -.169], hand: [.061, .004, .018] },
      tw: { cr: .821, lean: -.682, tilt: .347, twist: -.169, hips: -.264, open: [.934, -.483], B: [-.62, -.105, -.033, -.122, -.549, -.928] } },
    method:   { name: 'Method', pts: 190, cr: .035, lean: -.796, tilt: -.673, twist: .562, hips: .303, open: [-.656, .666], B: [-.055, .442, -.514, 1.29, -.42, .143], front: [-1, .142], arm: [.14, 1.65, 0],
      by: { B: [.008, -.043, -.095, .25, .003, .078], open: [-.12, .215], hand: [.092, -.039, .002] },
      tw: { cr: 0, lean: -.622, tilt: -.61, twist: 1.06, hips: -.036, open: [-.653, .919], B: [-.103, .306, -.62, 1.317, -.595, .187] } },
    melon:    { name: 'Melon', pts: 110, cr: .658, lean: -.858, tilt: -.587, twist: .925, hips: -.358, open: [.805, .448], B: [.237, .034, -.617, .338, -.363, .218], front: [-1, .125],
      by: { B: [.008, -.008, -.085, .672, .01, .326], open: [-.225, .208], hand: [.098, .033, .033] },
      tw: { cr: 0, lean: -.477, tilt: -.662, twist: 1.016, hips: .098, open: [1.397, .525], B: [.312, .57, -.582, .423, .305, .028] } },
    mute:     { name: 'Mute', pts: 110, cr: .127, lean: .611, tilt: -.536, twist: -1.454, hips: .286, open: [2.3, 2.3], B: [.329, -.44, .464, -.471, -.223, .358], front: [1, .128],
      by: { B: [.005, .052, .093, -.206, .26, .066], open: [.234, .047], hand: [.279, -.206, .086] },
      tw: { cr: .821, lean: -.161, tilt: -.658, twist: -.999, hips: .072, open: [2.24, 2.219], B: [.62, -.047, .451, -.826, .79, .712] } }
  }
};
/* A hand that holds a ski has the grip of its pole lying on top of it, under the palm. The pole leaves past the little finger and a little up, off the ski.
   This is that way out seen from the hand: [toward the palm (-) or the back of the hand (+), toward the wrist, toward the thumb]. `pole` in GRABS changes it, `poleL` for the left hand. */
const LAID = [-.08, .36, -.93];
// A grab somewhere between just held (0) and tweaked all the way (1), towards its `tw` pose.
function boned(g, k) {
  if (!g.tw || k < .002) return g; const t = g.tw, to = (a, b) => a.map((v, i) => mix(v, b[i], k)), out = { ...g, open: to(g.open || [0, 0], t.open) };
  for (const n of ['cr', 'lean', 'tilt', 'twist', 'hips']) out[n] = mix(g[n] || 0, t[n], k);
  for (const n of ['L', 'R', 'B']) if (g[n]) out[n] = to(g[n], t[n]);
  if (t.arm) out.arm = to(g.arm || FREE[+!!g.B], t.arm);
  for (const n of ['pole', 'poleL']) if (g[n] || t[n]) out[n] = to(g[n] || LAID, t[n] || g[n]);
  return out;
}
/* The same ski grab done with the other hand, for when the right one is busy with a camera pole: the picture in a mirror. */
const flipped = new Map(), other = { L: 'R', R: 'L' };
function mirrored(g) {
  if (!g.L) return g; if (flipped.has(g)) return flipped.get(g);
  const m = ([x, y, z, pitch, yaw, roll]) => [-x, y, z, pitch, -yaw, -roll], h = a => a && [other[a[0]], a[1], a[2]], turn = o => ({ ...o, tilt: -o.tilt, twist: -o.twist, hips: -o.hips, open: [o.open[1], o.open[0]], L: m(o.R), R: m(o.L), pole: o.poleL || o.pole, poleL: o.pole }), out = turn(g);
  if (g.by) out.by = { ...g.by, L: m(g.by.R), R: m(g.by.L), open: [g.by.open[1], g.by.open[0]] };
  delete out.hl; delete out.hr; if (g.hr) out.hl = h(g.hr); if (g.hl) out.hr = h(g.hl); if (g.tw) out.tw = turn(g.tw); flipped.set(g, out); return out;
}
/* The grab dial, clockwise from the top, and what a double tap turns each one into. In the middle a third tap gives one more. */
const DIAL = {
  ski: { rest: ['eagle', 'daffy', 'scratch'], ring: [['nose', 'truck'], ['seaman', 'genie'], ['safety', 'liukang'], ['tail', 'dubtail'], ['blunt', 'dubblunt'], ['cuban', 'stale'], ['japan', 'critical'], ['mute', 'octo']] },
  board: { rest: ['shifty', 'shifty'], ring: [['nose', 'rocket'], ['crail', 'crail'], ['indy', 'truck'], ['stale', 'stale'], ['tail', 'tail'], ['method', 'method'], ['melon', 'method'], ['mute', 'mute']] }
};
// The pole and the little camera on its end. It telescopes: the thick part stays in the hand and the thin part slides out.
function selfieStick(H) {
  const mats = [new THREE.MeshLambertMaterial({ color: '#16181b' }), new THREE.MeshLambertMaterial({ color: '#3a3f45' }), new THREE.MeshLambertMaterial({ color: '#7fa6c9', emissive: '#10202c' })];
  const geos = [new THREE.CylinderGeometry(.0125, .0135, 1, 10), new THREE.CylinderGeometry(.0065, .0085, 1, 8), new THREE.BoxGeometry(.047, .115, .024), new THREE.SphereGeometry(.0185, 14, 10)];
  const group = new THREE.Group(), add = (g, m) => { const x = new THREE.Mesh(geos[g], mats[m]); group.add(x); return x; }, handle = add(0, 0), rod = add(1, 1), box = add(2, 0), lenses = [add(3, 2), add(3, 2)], q = new THREE.Quaternion(), d = V();
  lenses.forEach((m, i) => m.scale.set(1, 1, .55)); group.visible = false;
  return { group, geos, mats,
    lay(a, b, len) {
      d.subVectors(b, a).normalize(); q.setFromUnitVectors(UP, d); const grip = Math.min(.24, len * .6);
      const put = (m, from, to) => { m.quaternion.copy(q); m.scale.y = to - from; m.position.copy(a).addScaledVector(d, (from + to) / 2); };
      put(handle, -.07, grip - .07); put(rod, grip - .08, len - .055); box.quaternion.copy(q); box.position.copy(b);
      lenses.forEach((m, i) => { m.quaternion.copy(q); m.position.set(0, .028, i ? -.012 : .012).applyQuaternion(q).add(b); });
    },
    // In its own footage the pole and camera are not there. Their shadow on the snow is.
    ghost(on) { mats.forEach(m => { m.colorWrite = m.depthWrite = !on; }); } };
}
/* The phones, open and ready to film. The origin is where the hand has them, +y is up and +z is the side with the main lens. `lens` is how far up that is,
   and `front` says it has a second one above the screen, so for a selfie the screen faces you. */
function cellPhones(look = {}) {
  const group = new THREE.Group(), geos = [], mats = [], M = (color, glow) => { const m = new THREE.MeshLambertMaterial({ color, emissive: glow || '#000000' }); mats.push(m); return m; };
  const dark = M('#15181c'), own = c => M(look.shell || c), silver = own('#b9c0c8'), metal = own('#8d3f5c'), navy = own('#27406e'), sage = own('#a9bfa4'), snow = own('#15181c'), skin = look.skin ? M(look.skin) : null, green = M('#8ea35c', '#3c4a20'), glass = M('#0c1118', '#1c3350'), keys = M('#d9e2ea', '#39424a'), blue = M('#33435a');
  const slab = (w, h, d, r, m, x, y, z, to, tip = 0) => {
    const a = w / 2 - r, b = h / 2 - r, s = new THREE.Shape(); s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -d / 2); geos.push(g); const x_ = new THREE.Mesh(g, m); x_.position.set(x, y, z); x_.rotation.x = tip; to.add(x_); return x_;
  };
  const lens = (r, x, y, z, to) => { const g = new THREE.CylinderGeometry(r, r, .003, 14); g.rotateX(Math.PI / 2); geos.push(g); const m = new THREE.Mesh(g, glass); m.position.set(x, y, z); to.add(m); };
  const pad = (y, z, w, to) => { for (let r = 0; r < 4; r++) for (let c = -1; c < 2; c++) slab(w, .0085, .0015, .002, keys, c * (w + .0025), y - r * .0115, z, to); };
  const flip = new THREE.Group(), lid = new THREE.Group(), slide = new THREE.Group(), smart = new THREE.Group(), brick = new THREE.Group(), droid = new THREE.Group();
  slab(.049, .09, .013, .009, silver, 0, 0, 0, flip); pad(.016, -.0068, .0115, flip); slab(.02, .014, .0015, .006, dark, 0, .033, -.0068, flip);
  lid.position.set(0, .046, 0); lid.rotation.x = -.24; flip.add(lid); slab(.049, .086, .011, .009, silver, 0, .044, 0, lid); slab(.037, .05, .0015, .002, glass, 0, .046, -.0058, lid); slab(.026, .018, .0015, .003, blue, 0, .032, .0058, lid); lens(.0052, 0, .062, .0066, lid); slab(.007, .034, .007, .003, dark, .019, .1, 0, lid);
  slab(.051, .098, .007, .006, metal, 0, 0, .0036, slide); pad(-.012, -.0004, .0125, slide); slab(.051, .098, .007, .006, metal, 0, .05, -.0036, slide); slab(.046, .024, .001, .005, dark, 0, .082, .0002, slide); slab(.041, .056, .0015, .002, glass, 0, .064, -.0072, slide); lens(.0048, 0, .082, .001, slide);
  slab(.072, .15, .008, .011, skin || snow, 0, .036, 0, smart); slab(.067, .144, .001, .009, glass, 0, .036, -.0042, smart); slab(.03, .034, .0025, .008, blue, .017, .088, .005, smart); for (const [x, y] of [[.024, .096], [.024, .08], [.01, .088]]) lens(.0058, x, y, .0068, smart);
  slab(.05, .115, .019, .013, skin || navy, 0, .02, 0, brick); slab(.036, .03, .0015, .003, green, 0, .05, -.0098, brick); pad(.022, -.0098, .0105, brick); slab(.009, .018, .009, .003, dark, .016, .083, 0, brick); lens(.0045, 0, .06, .0098, brick);
  slab(.075, .152, .008, .007, skin || sage, 0, .036, 0, droid); slab(.071, .147, .001, .005, glass, 0, .036, -.0042, droid); slab(.074, .02, .0025, .003, dark, 0, .09, .005, droid); for (const x of [.022, .006]) lens(.0062, x, .09, .0068, droid);
  const all = { brick, flip, slide, droid, smart }, raise = { brick: .02, flip: .026, slide: .036, droid: .018, smart: .018 }; for (const k in all) { all[k].visible = false; all[k].position.y = raise[k]; /* held low down, so the glove doesn't hide it */ group.add(all[k]); } group.visible = false;
  return { group, geos, mats, up: { brick: .105, flip: .133, slide: .118, droid: .118, smart: .118 }, front: k => k === 'smart' || k === 'droid',
    show(k) { group.visible = !!k; for (const n in all) all[n].visible = n === k; },
    ghost(on) { mats.forEach(m => { m.colorWrite = m.depthWrite = !on; }); } };
}
export const grabInfo = (board, id) => GRABS[board ? 'board' : 'ski'][id];
export const grabIds = board => Object.keys(GRABS[board ? 'board' : 'ski']);
export const dial = board => DIAL[board ? 'board' : 'ski'];

/* Body rotation in the air. The flip axis stays fixed in space while the rider twists about their own length, as a real somersault with twist does.
   `axis` turns the flip axis: 0 goes straight over, more dips a shoulder. */
const dip = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
export const orient = (r, yaw, pitch, axis = 0) => r.spin.quaternion.copy(qa.setFromAxisAngle(dip.set(Math.cos(axis), 0, Math.sin(axis)), pitch)).multiply(qb.setFromAxisAngle(UP, yaw));

/* Sets the rider down on the hill: `bend` follows the trail round, `lie` is the pitch of the snow, and `lean` tips the
   whole body about the skis, which point `turn` away from straight down. `dig` tips it back against the way you are going. */
const qc = new THREE.Quaternion(), FWD = V(0, 0, 1), SIDE = V(1, 0, 0);
// Down on the ground the whole body turns: `lay` onto the back or front, `roll` onto a side, `over` head over heels the way it was going. `front` is how far the chest is turned from the skis or board.
/* Lying the way physics left you. `doll` holds the joints, measured from `at`, and `k` is how much of them you see: the rest is `put`, the pose for
   getting up. `limp` turns the joints into a pose the rider can take, and gives back what turns the whole rider the same way afterwards. */
const LIMP = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), un: new THREE.Quaternion(), key: new THREE.Quaternion(), e: new THREE.Euler(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), hip: new THREE.Vector3() };
export function limp(r, doll, put, k) {
  const x = read(doll), t = trunk(x), H = r.H, board = r.board && !r.afoot, mid = (a, b) => a.map((v, i) => (v + b[i]) / 2), org = mid(x[HL], x[HR]), { m, q, un, a, b, c } = LIMP;
  q.setFromRotationMatrix(m.makeBasis(a.set(...t.left), b.set(...t.up), c.set(...t.front))); un.copy(q).invert(); const chest = q.clone();
  const y0 = put.hip[1] * H, into = (p, add = true) => { a.set(p[0] - (add ? org[0] : 0), p[1] - (add ? org[1] : 0), p[2] - (add ? org[2] : 0)).applyQuaternion(un); return [a.x + (add ? put.hip[0] * H : 0), a.y + (add ? y0 : 0), a.z + (add ? put.hip[2] * H : 0)]; };
  const at = x.map(p => into(p)), sub = (p, o) => p.map((v, i) => v - o[i]), sh = sub(at[SL], at[SR]), neck = sub(at[HD], mid(at[SL], at[SR])), mixed = (p, o) => p.map((v, i) => v + (o[i] - v) * k);
  // Each boot points where its ski does and stands square to the shin. The ends of a board give its line, and the shins which side is up.
  const boot = i => { const f = at[FL + i], shin = sub(at[KL + i], f); let X, Y, Z;
    if (board) { X = a.set(...sub(at[FL], at[FR])).normalize().clone(); const s2 = mid(shin, sub(at[KL + 1 - i], at[FL + 1 - i])); Y = b.set(...s2); Y.addScaledVector(X, -Y.dot(X)).normalize(); Z = c.crossVectors(X, Y); }
    else { Z = c.set(...sub(at[TL + i], f)).normalize(); Y = b.set(...shin); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); X = a.crossVectors(Y, Z); }
    LIMP.e.setFromRotationMatrix(m.makeBasis(X, Y, Z)); const under = board ? sub(mid(at[FL], at[FR]), [Y.x * r.sole, Y.y * r.sole, Y.z * r.sole]) : [0, 1, 2].map(n => f[n] - Y.getComponent(n) * r.sole + Z.getComponent(n) * .035);
    const was = put.feet[i], near = (v, o) => o + (v - o - Math.round((v - o) / (2 * Math.PI)) * 2 * Math.PI) * k;
    const to = mixed(was.slice(0, 3), under.map(v => v / H)), leg = Math.hypot(...sub(to, put.hip)); if (k < 1 && leg < .24) to.forEach((v, n) => { to[n] = put.hip[n] + (v - put.hip[n]) * .24 / (leg || 1); });
    return [...to, near(LIMP.e.x, was[3]), near(LIMP.e.y, was[4]), near(LIMP.e.z, was[5])]; };
  const feet = [boot(0), boot(1)], e = 1 - k;
  const out = { ...put, lean: put.lean * e, tilt: put.tilt * e, lay: put.lay, look: put.look * e, twist: put.twist * e + k * Math.atan2(-sh[2], sh[0]), nod: put.nod * e + k * clamp(Math.atan2(neck[2], Math.max(.05, neck[1])) - .2, -.7, .7), knee: put.knee * e,
    hands: [0, 1].map(i => mixed(put.hands[i], at[WL + i].map(v => v / H))), feet, bend: k, knees: [at[KL], at[KR]], elbows: [at[EL], at[ER]] };
  return { put: out, settle(where) {
    const turn = body => LIMP.b.copy(body).applyAxisAngle(UP, r.body.rotation.y), b0 = r.body.rotation.y, hl = LIMP.hip.set(put.hip[0] * H, put.hip[1] * H + r.body.position.y, put.hip[2] * H);
    turn(hl); hl.copy(LIMP.b); const inner = hl.clone().add(r.inner.position), Q = chest.multiply(LIMP.q.setFromAxisAngle(UP, -b0)), rootQ = r.root.quaternion, key = LIMP.key.copy(rootQ).multiply(r.spin.quaternion);
    const from = inner.clone().applyQuaternion(r.spin.quaternion).add(r.spin.position).applyQuaternion(rootQ).add(r.root.position), to = LIMP.c.set(org[0] + where[0], org[1] + where[1], org[2] + where[2]);
    /* Getting up, both ends of this blend turn. It keeps going round the way it started, or half way it would snap to the other way round. */
    const was = r.rolling; if (k < 1 && was ? key.dot(was) < 0 : key.dot(Q) < 0) key.set(-key.x, -key.y, -key.z, -key.w); (r.rolling ||= new THREE.Quaternion()).copy(key); if (k === 1) r.rolling = null;
    { const d = clamp(key.dot(Q), -1, 1), t = Math.acos(d), s = Math.sin(t), a = s < 1e-3 ? 1 - k : Math.sin((1 - k) * t) / s, b = s < 1e-3 ? k : Math.sin(k * t) / s; key.set(key.x * a + Q.x * b, key.y * a + Q.y * b, key.z * a + Q.z * b, key.w * a + Q.w * b).normalize(); }
    from.lerp(to, k); r.root.quaternion.identity(); r.spin.quaternion.copy(key); r.root.position.copy(from).sub(r.spin.position).sub(inner.applyQuaternion(key));
  } };
}
/* Skis or a board you have put down, as a thing in the world: `g` from rider.leave(), standing at its place and already turned the way the snow slopes there (`slope`).
   `kit` says how it rests (restingPlace in handling.js). It eases from one way to the other, so nothing falls over in a single frame. */
const tipQ = new THREE.Quaternion(), LEVEL = new THREE.Quaternion();
export function restAs(g, kit, slope, yaw, dt = 1) {
  const u = g.userData, k = 1 - Math.exp(-9 * dt); if (u.up === undefined) { u.up = kit.up || 0; u.over = kit.over || 0; } u.up += ((kit.up || 0) - u.up) * k; u.over += ((kit.over || 0) - u.over) * k;
  const at = u.up * u.up * (3 - 2 * u.up);
  g.quaternion.copy(slope).slerp(LEVEL, at).multiply(tipQ.setFromAxisAngle(UP, yaw)).multiply(tipQ.setFromAxisAngle(SIDE, -(Math.PI / 2 - (kit.lean || 0)) * at)).multiply(tipQ.setFromAxisAngle(FWD, Math.PI * u.over));
  g.position.y += at * (u.tails - (kit.wall ? .0 : .13)) + .1 * u.over * (1 - at);
}
export const laid = (r, yaw, front, way, put) => { const w = put.w; r.spin.quaternion.setFromAxisAngle(UP, yaw + front).multiply(qb.setFromAxisAngle(SIDE, put.lay * w)).multiply(qb.setFromAxisAngle(FWD, put.roll * w)).multiply(qb.setFromAxisAngle(UP, -front)); };
// Whatever `laid` tipped, tip it about the soles on the snow and not about the hips.
export const footed = r => r.spin.position.set(0, r.pivot, 0).applyQuaternion(r.spin.quaternion);
// The whole body tipped forward (+) or back about its own middle, on top of whatever turn it already has.
export const tipped = (r, front, angle) => r.spin.quaternion.multiply(qb.setFromAxisAngle(UP, front)).multiply(qb.setFromAxisAngle(SIDE, angle)).multiply(qb.setFromAxisAngle(UP, -front));
const WAY = new THREE.Vector3();
// Rolled off to one side of the way you are going, so a turning body tips back, over and forward as it comes round.
export const corked = (r, way, angle) => r.spin.quaternion.premultiply(qb.setFromAxisAngle(WAY.set(Math.sin(way), 0, Math.cos(way)), angle));
export const lay = (r, bend, lie, turn, lean, dig = 0, wall = 0) => r.root.quaternion.setFromAxisAngle(UP, bend).multiply(qc.setFromAxisAngle(SIDE, lie)).multiply(qc.setFromAxisAngle(FWD, wall)).multiply(qc.setFromAxisAngle(UP, turn)).multiply(qc.setFromAxisAngle(FWD, lean)).multiply(qc.setFromAxisAngle(SIDE, -dig)).multiply(qc.setFromAxisAngle(UP, -turn));

/* ---------- body ---------- */
// The parts of the back from the bottom up: bone, share of the bend, share of the twist.
// Where every bone sits in the pose the draped clothes were cut in: legs a little apart, arms half out.
const ONE = new THREE.Vector3(1, 1, 1);
export const bindPose = (L, R) => { const at = (x, y, a) => new THREE.Matrix4().makeRotationZ(a).setPosition(x, y, 0), up = y => new THREE.Matrix4().setPosition(0, y, 0), leg = .2, arm = .85, sh = R.sh * 1.12, S = Math.sin, K = Math.cos;
  return [up(0), up(0), at(R.hipW, 0, leg), at(-R.hipW, 0, -leg), ...[1, -1].map(s => at(s * (R.hipW + S(leg) * L.thigh), -K(leg) * L.thigh, s * leg)), ...[1, -1].map(s => at(s * sh, L.sho, s * arm)), ...[1, -1].map(s => at(s * (sh + S(arm) * L.up), L.sho - K(arm) * L.up, s * arm)), up(SPINE[1] * L.torso), up(SPINE[2] * L.torso), up(L.torso)]; };
const BACK = [[0, 0, 0], [10, .4, .18], [11, .72, .6], [1, 1, 1]];
const HELMET = H => ({ bone: 12, a: [0, .085 * H, 0], b: [0, .1 * H, -.004 * H], ra: [.076 * H, .076 * H], rb: [.076 * H, .076 * H] });
// The inside of an open jacket: the outfit's second color if it has one, or a darker shade of the outside.
const liningOf = o => { const a = new THREE.Color(o.jacket), b = o.second && o.second !== o.jacket && o.cut !== 'flannel' ? new THREE.Color(o.second) : null; return b ? b.multiplyScalar(.85) : a.multiplyScalar(.55); };
/* A T-shirt hangs from the shoulders: its sleeves follow the arms down instead of standing out like a box, and below the ribs it falls straight instead of flaring. */
function teeFit(geo, H) { const p = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  for (let i = 0; i < p.count; i++) { let x = p.getX(i) / H, y = p.getY(i) / H, z = p.getZ(i) / H, arm = 0; for (let j = 0; j < 4; j++) { const b = si.getComponent(i, j); if (b > 5 && b < 10) arm += sw.getComponent(i, j); } const s = x < 0 ? -1 : 1; x *= s;
    const a = -.2 * arm * ease(.1, .17, x), dx = x - .105, dy = y - .27, c = Math.cos(a), n = Math.sin(a); x = .105 + dx * c - dy * n; y = .27 + dx * n + dy * c; // the sleeve swings down about the shoulder
    const high = ease(.14, .2, x) * ease(.2, .26, y) * (1 - arm); y -= .02 * high; x -= .008 * high; // and the corner over the shoulder is rounded off
    const low = 1 - ease(-.06, .09, y); x *= 1 - .13 * low * (1 - arm); z *= 1 - .1 * low * (1 - arm);
    p.setXYZ(i, x * s * H, y * H, z * H); }
  // Open edges: each sleeve's hem is laid flat across the arm, and the collar is drawn in to the neck.
  const key = i => Math.round(p.getX(i) / H * 4e3) + ',' + Math.round(p.getY(i) / H * 4e3) + ',' + Math.round(p.getZ(i) / H * 4e3), at = new Map(), one = []; for (let i = 0; i < p.count; i++) { const k = key(i); if (!at.has(k)) at.set(k, i); one.push(at.get(k)); }
  const idx = geo.index, n = idx ? idx.count : p.count, v = t => one[idx ? idx.getX(t) : t], edges = new Map(); for (let t = 0; t < n; t += 3) for (let e = 0; e < 3; e++) { const a = v(t + e), b = v(t + (e + 1) % 3), k = a < b ? a + '_' + b : b + '_' + a; edges.set(k, (edges.get(k) || 0) + 1); }
  const rim = [new Set(), new Set(), new Set()]; for (const [k, c] of edges) if (c === 1) for (const i of k.split('_').map(Number)) { const x = p.getX(i) / H, y = p.getY(i) / H; if (Math.abs(x) > .15 && y > .1) rim[x < 0 ? 0 : 1].add(i); else if (y > .26 && Math.abs(x) < .09) rim[2].add(i); }
  const mean = set => { const c = [0, 0, 0]; for (const i of set) { c[0] += p.getX(i) / H; c[1] += p.getY(i) / H; c[2] += p.getZ(i) / H; } return c.map(x => x / (set.size || 1)); };
  for (const side of [0, 1]) { if (rim[side].size < 6) continue; const c = mean(rim[side]), s = side ? 1 : -1, ax = c[0] - .105 * s, ay = c[1] - .27, l = Math.hypot(ax, ay), ux = ax / l, uy = ay / l;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / H, y = p.getY(i) / H; if (x * s < .13) continue; const d = (x - c[0]) * ux + (y - c[1]) * uy, k = rim[side].has(one[i]) ? 1 : d > 0 ? 1 : Math.max(0, 1 + d / .02) * .6; if (k > 0) p.setXY(i, (x - ux * d * k) * H, (y - uy * d * k) * H); } }
  if (rim[2].size > 6) { const c = mean(rim[2]); for (let i = 0; i < p.count; i++) { const x = p.getX(i) / H, y = p.getY(i) / H, z = p.getZ(i) / H, r = Math.hypot(x - c[0], z - c[2]), f = (1 - ease(.055, .1, r)) * ease(c[1] - .05, c[1] - .01, y); if (f > 0) p.setXYZ(i, (c[0] + (x - c[0]) * (1 - NECK_IN * f)) * H, y * H, (c[2] + (z - c[2]) * (1 - NECK_IN * .8 * f)) * H); } } }
const NECK_IN = .23;
export function makeRider(o) {
  const fig = figure(o.cm || 175, clamp(o.kg || 74, 15, 200), o.body), { H, g, real, s: own_ } = fig, board = o.sport === 'board';
  const mats = {}, mat = (c, k) => mats[c + (k || '')] ||= new THREE.MeshLambertMaterial({ color: c, flatShading: !!k }), geos = [];
  const mesh = (geo, c, parent) => { geos.push(geo); const m = new THREE.Mesh(geo, mat(c)); parent.add(m); return m; };
  const root = new THREE.Group(), spin = new THREE.Group(), inner = new THREE.Group(), body = new THREE.Group();
  const pivot = .52 * H; spin.rotation.order = 'YXZ'; spin.position.y = pivot; inner.position.y = -pivot;
  root.add(spin); spin.add(inner); inner.add(body);
  body.rotation.y = board ? (o.goofy ? Math.PI / 2 : -Math.PI / 2) : 0;
  const C = { ...LOOK, H }; for (const k of [...Object.keys(LOOK), 'second', 'strap', 'cuffs', 'hair', 'pack', 'sling', 'phones', 'scarf', 'trim', 'head', 'mark', 'flag', 'under', 'hatInk', 'curb', 'scan', 'open', 'beneath', 'inner', 'boom', 'style', 'wisps', 'tuck', 'binds']) if (o[k] || o[k] === 0) C[k] = o[k];
  const caked = makeCaked(), painted = mats.painted = cake(gear(), caked, 'head'), soled = mats.soled = cake(gear(), caked, 'boot'), gloved = mats.gloved = cake(gear(), caked, 'hand'), solid = (geo, parent, m = painted) => { geos.push(geo); const x = new THREE.Mesh(geo, m); parent.add(x); return x; };
  let L = cutBones(H), R = { leg: .047 * H * g, arm: .034 * H * g, hipW: .052 * H * g, sh: .092 * H * Math.sqrt(g) };
  // Draped clothes, if this outfit has them and they have loaded. Anything else wears the older sculpted ones.
  const tee = !!C.under && C.cut === 'knit', lined = beneath(C), vest = VESTS.includes(C.cut), cowled = C.hat === 'hood' && !tee && !lined?.hood && !vest, [topCut, sewn] = onRack(topOf(C.cut, cowled, tee)) || [], lowCut = LOWS[o.leg] || (o.fit === 'baggy' ? 'wide' : 'baggy'), draped = o.draped !== false && topCut && ready(topCut, lowCut); if (draped) R.sh = .1 * H * Math.sqrt(g);
  // The clothes are cut for one simple body of this height and build, then moved onto the rider's own skeleton and shape.
  const cutFor = [L, R], bind0 = bindPose(L, R); [L, R] = bonesOf(fig, R); const worn = geo => reshape(geo, fig, cutFor[0], L, bind0, bindPose(L, R)); C.neck = L.torso / H - .3; C.yoke = [(L.sho - cutFor[0].sho * L.torso / cutFor[0].torso) / H * .8, R.sh / cutFor[1].sh]; /* where a strap crosses the shoulder: how much higher and further out than on the cutting body */
  const shirt = draped && lined && ready(lined.piece[0]) ? lined : null, ajar = !!shirt && opens(C), barearms = tee || vest && shirt?.cut === 'knit';
  const hooded = draped && (cowled || !!shirt?.hood), fleshed = ready('body') && !(o.lite && !barearms); C.fleshed = fleshed;

  const onFeet = fitted(o, o.fitted, board);
  const isBoard = board, kit = [], kept = m => (kit.push(m), m), gearG = [new THREE.Group(), new THREE.Group()], base = board ? .075 : .085, foot = clamp((o.bsl || 310) / 1000, .2, .38);
  /* The rider's own skis or board (shapes.js). A friend's comes as a short tag that says which kind it is, never how long. */
  const own = typeof o.ride === 'string' ? fromTag(o.ride, board) : o.ride || null, plankOf = build(board ? own : { nose: clamp(o.tip || 116, 60, 200), waist: clamp(o.waist || 88, 50, 150), tail: clamp(o.tail || 110, 55, 190), mount: o.mount ?? -2, ...(o.twin === false ? { shape: 'flattail' } : {}), ...own }, board, board ? clamp(o.boardLen || real * 100 * .88, 90, 200) / 100 : clamp(o.skiLen || real * 100 * .95, 70, 220) / 100);
  // Cache the unloaded profile once. Flex only the shovel and tail outside
  // the binding zone so the boots, bindings and deck still move as one.
  const runners = [], FLAT = [0, 0], one = !!plankOf.mono, together = V(), way_ = new THREE.Quaternion(), wayE = new THREE.Euler();
  function flexible(mesh, len) {
    const attr = mesh.geometry.attributes.position, profile = new Float32Array(attr.count * 2), slack = plankOf.plain ? null : new Float32Array(attr.count), flat = attr.array.slice(), shade = mesh.geometry.attributes.normal, lit = shade.array.slice();
    for (let i = 0; i < attr.count; i++) {
      const t = attr.getZ(i) * 2 / len;
      profile[2*i] = attr.getY(i); if (slack) slack[i] = plankOf.slack(t);
      profile[2*i+1] = Math.sign(t) * Math.max(0, (Math.abs(t) - .36) / .64) ** 2;
    }
    attr.setUsage(THREE.DynamicDrawUsage); shade.setUsage(THREE.DynamicDrawUsage);
    runners.push({attr, profile, slack, flat, shade, lit, bent:false, curled:false});
  }
  /* A press on skis. The ski stays straight under the boot, which is stiff, then curves towards the loaded end until that end lies
     flat on the snow. The end in the air keeps a little of the same curve, so the whole ski reads as one long smile.
     `from` to `to` is the part that curves, measured from the boot. Given how steeply the ski stands, `standAt` says how high that
     holds the boot and how far along the ski, ahead or behind, it meets the snow. */
  const curve = end => { const from = foot * .5 + .02, tip = half + end * mid; return { from, to: from + (tip - from) * .62 }; };
  const standAt = (a, end) => { const { from, to } = curve(end), l = to - from; if (a < 1e-4) return { up: 0, out: 0 }; return { up: from * Math.sin(a) + l * (1 - Math.cos(a)) / a, out: from * Math.cos(a) + l * Math.sin(a) / a }; };
  // The chest goes first and the skis follow. Coming down, the skis drop first and the chest comes up last. `end` is 1 on the nose, -1 on the tail.
  const pressOf = p => { const w = board ? 0 : clamp(p.press || 0, -1, 1) * (1 - (p.crossRail || 0)), k = Math.abs(w), end = w < 0 ? -1 : 1, deep = end < 0 ? clamp(p.sitBack || 0) : 0; return { end, deep, fold: 1 - (1 - k) ** 1.7, angle: skiBend(w, deep) }; };
  function curl(runner, a, end, other = a * .22) {
    const { attr, flat, shade, lit } = runner;
    for (let i = 0; i < attr.count; i++) {
      const z = flat[3 * i + 2] + mid, way = z < 0 ? -1 : 1, { from, to } = curve(way), l = to - from, u = z * way - from; if (u <= 0) continue;
      const bend = way === end ? a : other; if (Math.abs(bend) < 1e-4) continue; const turn = bend * Math.min(1, u / l), over = Math.max(0, u - l), c = Math.cos(turn), s = Math.sin(turn), y = attr.getY(i), ny = lit[3 * i + 1], nz = lit[3 * i + 2] * way;
      attr.setY(i, l * (1 - c) / bend + over * s + y * c);
      attr.setZ(i, way * (from + l * s / bend + over * c - y * s) - mid);
      shade.setY(i, ny * c + nz * s); shade.setZ(i, way * (nz * c - ny * s));
    }
    shade.needsUpdate = true;
  }
  /* A snowboard on steel, stood on at one end. Under the loaded boot it lies flat, and from there it comes up in one long curve past the other boot.
     `arc` is how far it has turned at the far end, + with the nose loaded. `bowAt(x)` says where a point of the deck goes, x along the board
     towards the rider's left: [along, up, turned about the edge-to-edge line]. */
  const bow_ = [0, 0, 0], bowAt = (x, arc, up = 1) => { // `up` is -1 when it has sprung past straight
    const a = Math.abs(arc), L = (o.goofy ? -1 : 1) * Math.sign(arc), from = stance * .9, u = from - L * x, l = from + half * .82;
    if (a < 1e-4 || u <= 0) { bow_[0] = x; bow_[1] = bow_[2] = 0; return bow_; }
    const t = a * Math.min(1, u / l), over = Math.max(0, u - l), c = Math.cos(t), n = Math.sin(t);
    bow_[0] = L * (from - l * n / a - over * c); bow_[1] = up * (l * (1 - c) / a + over * n); bow_[2] = -L * t * up; return bow_;
  };
  function bowed(runner, arc, way) {
    const { attr, shade, lit } = runner, F = o.goofy ? -1 : 1;
    for (let i = 0; i < attr.count; i++) {
      const [x, up, turn] = bowAt(F * (attr.getZ(i) + plankOf.ahead), arc, way); if (!turn) continue;
      const c = Math.cos(turn), n = Math.sin(turn), y = attr.getY(i), ny = lit[3 * i + 1], nz = F * lit[3 * i + 2];
      attr.setY(i, up + y * c); attr.setZ(i, F * (x - y * n) - plankOf.ahead); shade.setY(i, ny * c + nz * n); shade.setZ(i, F * (nz * c - ny * n));
    }
    shade.needsUpdate = true;
  }
  // How far a bent board has to come up so that its loaded part just rests on what is under it: anything along that end, or across a rail the part under the boot.
  function boardRest(arc, tip, across) {
    const { attr, flat } = runners[0], L = Math.sign(arc) * (o.goofy ? -1 : 1), F = o.goofy ? -1 : 1, c = Math.cos(tip), n = Math.sin(tip); let all = 9, under = 9, base = 9;
    for (let i = 0; i < attr.count; i++) {
      const x = F * (attr.getZ(i) + plankOf.ahead), y = attr.getY(i) * c + x * n, out = L * x * c; base = Math.min(base, flat[3 * i + 1]);
      if (y < all) all = y; if (out > .2 && out < .36 && y < under) under = y;
    }
    return base - mix(all, under, across);
  }
  // `contour` is how far each end [tail, tip] is pushed up by the shape of the snow it lies on.
  // `hung` is how much of the weight is off, 0 to 1: that is when camber shows, because standing on it presses it flat.
  function deflect(press, vibration, flexion, curls, end, contour, hung = FLAT, arc = 0, whip = null, way = 1) {
    runners.forEach((runner, j) => {
      const {attr, profile, slack} = runner, free = slack ? hung[j] ?? hung[0] ?? 0 : 0, buzz = vibration?.[j] || 0, flex = flexion?.[j] || 0, a = curls?.[j] || 0, [tail, tip] = contour?.[j] || FLAT;
      if (runner.curled) { attr.array.set(runner.flat); runner.shade.array.set(runner.lit); attr.needsUpdate = runner.shade.needsUpdate = true; runner.curled = false; }
      const m = whip ? whip.m : 0, other = mix(a * .22, whip?.others?.[j] ?? 0, m), bow = mix(a, whip?.curls?.[j] ?? 0, m);
      if (!runner.bent && !press && !buzz && !flex && !a && !tail && !tip && !free && !arc && !m) return;
      for (let i = 0; i < attr.count; i++) {
        const weight = profile[2*i+1], loaded = weight * press > 0;
        const bend = loaded ? .073 * (whip ? mix(Math.abs(press), whip.bend * whip.share, m) : Math.abs(press)) * half + buzz * .25 : buzz;
        attr.setY(i, profile[2*i] + Math.abs(weight) * (bend + flex + (weight > 0 ? tip : tail)) + (free ? slack[i] * free : 0));
      }
      if (Math.abs(bow) > 1e-4 || Math.abs(other) > 1e-4) { curl(runner, bow, end, other); runner.curled = true; }
      if (Math.abs(arc) > 1e-4) { bowed(runner, arc, way); runner.curled = true; }
      attr.needsUpdate = true;
      runner.bent = !!(press || buzz || flex || tail || tip || free);
    });
  }
  let deck = null;
  if (board) {
    const len = plankOf.L;
    deck = new THREE.Group(); const m = solid(plank(plankOf, o.goofy), deck, mats.deck = graphic(C, len, 0, true)); m.rotation.y = Math.PI / 2 * (o.goofy ? -1 : 1); m.position.set((o.goofy ? -1 : 1) * plankOf.ahead, .02, 0); flexible(m, len); kept(m); body.add(deck);
  }
  /* Boots and bindings (boots.js), and how they ride (fitted.js). */
  const into = { on: false, w: [0, 0], shut: [1, 1], at: [new THREE.Matrix4(), new THREE.Matrix4()] }, intoM = new THREE.Matrix4(), intoQ = new THREE.Quaternion();
  const markers = [], binds = [], shells = [], unbound = new THREE.Matrix4(), strapped = new THREE.Matrix4(); let loosed = -1;
  const boots = [1, -1].map((s, i) => {
    const G = gearG[i]; body.add(G);
    if (!board) {
      const len = plankOf.L; if (!one || !i) { const m = solid(plank(plankOf), G, mats['ski' + i] = graphic(C, len, i)); m.position.set(one ? -APART : 0, .02, plankOf.ahead); flexible(m, len); kept(m); } // a mono board hangs on the left boot, and the right one stands on it too
      const marker = mesh(new THREE.BoxGeometry(.038, .022, len * .78), '#ff3800', G);
      marker.position.set(-s * .04, .047, 0);
      marker.visible = false;
      markers.push(marker);
    }
    binds.push(kept(solid(binding(board, foot, C, draped, o.lite, onFeet.bind, s, { base, waist: one ? .09 : plankOf.waist, lean: board ? onFeet.set.lean * Math.PI / 180 : 0 }), G, soled))); shells.push(solid(boot(board, foot, base, C, o.lite, onFeet.boot, s), G, soled));
    return G;
  });

  /* one smooth body, bent by bones */
  const air = { value: new THREE.Vector4() }, within = { value: 0 }, cling = { value: Array.from({ length: 19 }, () => V()) }, fall = { value: V(0, -1, 0) }, tuck = { value: 0 }, fold = { value: [0, 0, 0, 0, 0] }, glow = {};
  const snowy = m => cake(m, caked, 'cloth', H, (L.thigh + L.shin) / H);
  const easeOf = k => Number.isInteger(o[k]) ? clamp(o[k], -10, 10) : o.fit === 'baggy' ? 10 : 0;
  const topEase = easeOf('topEase') - (C.under && C.cut === 'knit' ? 6 : 0), legEase = easeOf('legEase'), padded = C.cut === 'puffer' || C.cut === 'vest';
  const motion = (type, amount) => {
    const f = handle(type), t = amount / 10;
    return { ...f, spring: f.spring * (1 - .17*t), calm: f.calm * (1 - .12*t),
      air: f.air * (1 + .4*t), give: f.give * (1 + .36*t), flap: f.flap * (1 + .32*t) };
  };
  const made_ = [motion(clothOf(C), topEase), motion(clothOf(C, true), legEase)], packed = ['pack', 'cape', 'wings', 'bib', 'teddy'].some(k => C.extras.includes(k));
  const feel = { gust: { value: V() }, buried: { value: new THREE.Vector2() }, wring: { value: 0 }, feel: { value: made_.map((f, i) => V(f.flap, f.fine, i || packed ? 0 : f.give)) } };
  const bones = [...BONES, 'head'].map(() => new THREE.Bone()); bones.forEach(b => body.add(b)); let coat = null, sheet = null, meets_ = null, skin = null, skeleton, skinHem = -.09;
  const resting = draped ? restOn(limbsOf(fig, L), H) : null;
  if (draped) {
    skeleton = new THREE.Skeleton(bones, bindPose(L, R).map(m => m.invert()));
    const carried = ['cape', 'wings', 'teddy', 'pack', 'sling', 'bib', 'bumbag'].some(k => C.extras.includes(k)), sized = (geo, top) => reshape(geo, garmentFit(fig, top, carried, top ? topEase : legEase, top && padded, ajar), cutFor[0], L, bind0, bindPose(L, R)); // a few sizes up, if the outfit is worn that way
    const fitted = name => { const c = cutCloth(name.trim(), H, g, o.lite); c.geo = name.endsWith(' ') ? worn(c.geo) : sized(c.geo, false); return c; }, cutTop = cutCloth(topCut, H, g, o.lite), strapped = ['pack', 'sling', 'cape', 'wings'].some(k => C.extras.includes(k)); if (vest) vestFit(cutTop.geo, H, Math.sqrt(g)); if (tee) teeFit(cutTop.geo, H); if (ajar) { if (strapped) skin = sized(cutTop.geo, true); cutTop.geo = cutOpen(cutTop.geo, cutTop.hem, padded ? .013 * Math.max(0, topEase) : 0); } cutTop.geo = sized(cutTop.geo, true);
    if (ajar) { const net = netOf(cutTop.geo, H, { held: strapped, cape: C.extras.includes('cape'), stiff: padded ? 1.52 : 1, vest, padded, ease: topEase / 10 }), board_ = isBoard ? [{ bone: 13, a: [-.72, .03, 0], b: [.72, .03, 0], ra: [.05, .05], rb: [.05, .05] }] : [13, 14].map(bone => ({ bone, a: [0, .03, -.75], b: [0, .03, .8], ra: [.045, .045], rb: [.045, .045] }));
      coat = dangle([net], [...limbsOf(fig, L), HELMET(H), ...(['jacket', 'hoodie'].includes(topCut) ? [{ bone: 1, a: [-.045 * H, .265 * H, -.09 * H], b: [.045 * H, .265 * H, -.09 * H], ra: [.045 * H, .045 * H], rb: [.045 * H, .045 * H] }] : []), ...board_, ...(!isBoard && o.poles ? [15, 16].map(bone => ({ bone, a: [0, .33 * H, 0], b: [0, -.33 * H, 0], ra: [.005 * H, .005 * H], rb: [.005 * H, .005 * H] })) : [])], H); sheet = sheetOf(net.nodes); meets_ = [...bones, ...(isBoard ? [deck] : boots)]; }
    insulate(cutTop.geo, C.cut, H, cutTop.hem, o.lite);
    const over = skinHem = Math.min(cutTop.hem, shirt ? shapeOf(shirt.piece[0]).hem : 9); for (const name of [lowCut, topCut, ...(shirt ? [shirt.piece[0] + ' '] : [])]) { const low_ = name === lowCut, in_ = name.endsWith(' '), piece = name === topCut ? cutTop : fitted(name), m = snowy(clothe(in_ ? { ...C, cut: shirt.cut, under: shirt.cut === 'knit' ? shirt.color : null, jacket: shirt.color, second: shirt.color, print: 'none', mark: undefined, flag: undefined, scan: {} } : C, C.mask, piece.kind === 'top' ? 'core' : 'hips', air, within, cling, fall, tuck, { ...piece, tee: name === 'tee' || name === 'tee ', fold, over, rest: resting, picture: pictureOf(name === topCut ? sewn : in_ ? shirt.piece[1] : name), under: in_ && shirt.hide, layered: low_ && !!shirt, sheet: !low_ && !in_ && sheet?.sheet, lining: liningOf(C) }, feel)), x = new THREE.SkinnedMesh(piece.geo, m); mats['draped' + name] = m; geos.push(piece.geo); if (piece === cutTop && !skin || in_ && ajar && !strapped) skin = piece.geo; if (piece === cutTop && sheet) x.customDepthMaterial = mats.shade = shadeOf(sheet.sheet);
      for (const k of piece.kind === 'top' ? ['core', 'shoulders', 'arms'] : ['hips', 'thighs', 'knees', 'shins']) (glow[k] ||= []).push(m); x.frustumCulled = false; body.add(x); x.bind(skeleton, new THREE.Matrix4()); }
  }
  if (!draped) { const made = sculpt(H, g, ...cutFor, C.cut, C.legs); skin = worn(made.geo); geos.push(skin);
    { const dress = made.kinds.map(k => { const m = mats['b' + k] = snowy(clothe(C, C.mask, k, air, within, cling, fall, tuck, null, feel)); (glow[k] ||= []).push(m); return m; }), suit = new THREE.SkinnedMesh(skin, dress); suit.frustumCulled = false; body.add(suit);
      skeleton = new THREE.Skeleton(bones.slice(0, BONES.length), bindPose(L, R).slice(0, BONES.length).map(m => m.invert())); suit.bind(skeleton, new THREE.Matrix4()); } }
  /* The body itself. `o.base` leaves the clothes off and shows it in its base layer, to look at the shape. */
  const rolled = { value: new THREE.Vector2() }; let flesh = null, frame = null; const tone = { value: new Float32Array(COUNT * 2) }; let tense = null;
  if (fleshed) { // the base layer takes the color of the top, so a fold that opens at the armpit shows more of the same and never a hole
    const geo = worn(cutBody(H, g, o.base ? {} : { top: 1, sleeve: barearms ? SLEEVE : 2.4, open: topCut === 'shirt' && !shirt }, o.lite)), own = frame = draped ? skeleton : new THREE.Skeleton(bones, bindPose(L, R).map(m => m.invert()));
    if (o.base) body.traverse(m => { if (m.isSkinnedMesh) m.visible = false; });
    flesh = new THREE.SkinnedMesh(geo, mats.flesh = bodyOf(o.base ? { ...C, base: true, layer: o.layer } : topCut === 'shirt' && !shirt ? C : { ...C, layered: !!shirt, layer: new THREE.Color(shirt?.color || C.jacket).multiplyScalar(.8) }, { turn: rolled, within, tone, elbow: { value: new THREE.Vector2(R.sh * 1.12 + Math.sin(.85) * L.up, L.sho - Math.cos(.85) * L.up) } })); geos.push(geo); flesh.frustumCulled = false; body.add(flesh); flesh.bind(own, new THREE.Matrix4());
    if (!o.lite) tense = tensed(H, bind0, bindPose(L, R), bones, tone.value); // the muscles under the skin follow the joints
    if (o.anatomy) { flesh.visible = false; const bare = new THREE.SkinnedMesh(worn(anatomyGeo(H)), anatomyOf(tone)); geos.push(bare.geometry); bare.frustumCulled = false; body.add(bare); bare.bind(own, new THREE.Matrix4()); } // the anatomy itself, without skin
  }
  const torso = new THREE.Group(); body.add(torso);
  const windows=[V(),V()];
  const head = new THREE.Group(); torso.add(head); head.position.y = L.torso + SKULL * H * own_.head; head.scale.setScalar(.80 * own_.head); head.updateMatrix(); const upright_ = head.matrix.clone(), neckBend = { value: new THREE.Matrix4() };
  const made = makeHead(H, { ...C, draped }, soft(C), o.lite), over = hat(H, C); if (over && C.hat !== 'hood') { made.lid.dispose(); made.lid = over; } else if (C.hat === 'none') { made.lid.dispose(); made.lid = new THREE.BufferGeometry(); } if (soft(C)) { made.pads.dispose(); made.pads = new THREE.BufferGeometry(); }
  const face = solid(made.face, head), photo = print(C.scan?.hat), lid = solid(made.lid, head, photo ? (sideways(made.lid, C.helmet), mats.lid = gear({ key: 'shot', more: sideOn(photo) })) : painted), gog = solid(made.frame, head), ears = solid(made.pads, head), tube = solid(made.tube, head), lens = solid(made.lens, head, mats.lens = mirror(C.lens));
  // Everything of the head itself: skin, brows and lashes, hair, beard and eyes. There is one for each way of losing a hat or goggles, made when it happens.
  const hatted = C.hat === 'none' ? 0 : soft(C) ? 1 : 2, locks = (bare_, only) => hairdo(H, C, { hatted: bare_ ? 0 : hatted, covered: !bare_ && (COVERS.includes(C.hat) || COVERS.includes(C.face)), lite: !!o.lite, only });
  const wearFace = (who, bare_ = false) => { const parts = [], put = (geo, m, flat) => { if (!geo) return; const x = solid(geo, head, m()); parts.push(x); if (geo.attributes.nape) x.customDepthMaterial = mats.nape ||= napeShade(neckBend); if (flat) x.castShadow = false; };
    put(who.skin, () => mats.skin ||= skinOf(C, soft(C), neckBend, o.lite)); put(who.hairs, () => mats.fine ||= bristleOf(), true); put(who.hair, () => mats.hair ||= furOf(C.hair || '#2a1d16', .12, neckBend)); put(who.beard, () => mats.beard ||= furOf(ownHair(C.hair) || '#3a261a', .55, neckBend)); put(who.eyes, () => mats.eyes ||= eyesOf(C, H), true); put(locks(bare_).still, () => painted); return { who, parts }; };
  const heads = [wearFace(made.who)], bare = heads[0].parts, flies = !!over && soft(C); // a helmet stays on, whatever is stretched over it
  const ink = made.ink ? solid(made.ink, head, mats.ink = decal()) : null; if (ink) ink.castShadow = false;
  if (C.eyes === 'none') { gog.visible = lens.visible = false; made.ink?.userData.show(true, false); }
  if (over && cowled && !hooded) solid(over, head, mats.cowl = gear({ side: THREE.DoubleSide }));
  // The neck as you see it from your own eyes, when the head and collar around it are not drawn.
  const neck_ = new THREE.SphereGeometry(1, 20, 14); neck_.scale(.105 * H, .03 * H, .09 * H); neck_.translate(0, L.torso - .01 * H, .004 * H);
  const scarf = solid(neck_, torso, mats.scarf = new THREE.MeshStandardMaterial({ color: new THREE.Color(C.jacket).multiplyScalar(.62), roughness: 1, side: THREE.DoubleSide, shadowSide: THREE.BackSide })); scarf.position.y = -.02 * H; scarf.visible = false; // under the chin, out of the view down at the hands
  if (!draped) (glow.shoulders ||= []).push(solid(hood(H, L.torso / H, C), torso, mats.hood = gear({ side: THREE.DoubleSide })).material);
  // what they carry: some of it fixed to the chest or hat, some of it swinging behind
  const strings = draped && C.cut === 'hoodie' && !ajar && !tee && !o.lite, hung = [L.torso / H + .02, -.118 * Math.sqrt(g) * own_.chest, -.055, -.115 * g * own_.hips];
  const load = (C.extras.length || strings) && !o.base ? extras(H, L.torso / H, { ...C, draped, hang: hung, lite: !strings }, skin) : {}, carried = [];
  if (load.body) { const x = new THREE.SkinnedMesh(load.body, mats.worn = gear({ key: 'worn', more: m => { m.uniforms.lean = { get value() { return draped ? fold.value[4] : 0; } }; m.vertexShader = 'attribute vec3 dpos;uniform float lean;\n' + m.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+dpos*lean;'); } })); geos.push(load.body); x.frustumCulled = false; body.add(x); x.bind(skeleton, new THREE.Matrix4()); carried.push(x); } if (load.head) solid(load.head, head); const onHat = load.cap ? solid(load.cap, head) : null; // a camera goes where the hat goes
  // Whatever hangs, bounces or flaps by itself, and the loose parts of the hat.
  // Long hair under a mask that hides the whole head waits out of sight until the mask is knocked off
  const under = COVERS.includes(C.hat), tresses = o.base ? [] : locks(under, 'loose').loose, wild = [...(load.loose || []), ...tresses, ...(over && !o.base && over.userData.loose || [])], flakes_ = { much: { gear: { value: 0 } } }; let loose = null, hatBits = null, hid = null;
  if (wild.length) {
    const worn = load.loose?.length || 0, own = worn + tresses.length; loose = dangle(wild, [...limbsOf(fig, L), HELMET(H)], H); for (const b of loose.bones) body.add(b); mats.loose = cake(gear({ side: THREE.DoubleSide, key: 'loose', more: twoFaced(H) }), flakes_, 'gear');
    for (const [lo, hi, k] of [...(under ? [[0, worn, 0], [worn, own, 1]] : [[0, own, 0]]), [own, wild.length, 2]]) { const geo = loose.geometry(join, lo, hi); if (!geo) continue; const x = new THREE.SkinnedMesh(geo, mats.loose); geos.push(geo); x.frustumCulled = false; x.castShadow = true; body.add(x); x.bind(loose.skeleton, new THREE.Matrix4()); carried.push(x); if (k === 2) hatBits = x; if (k === 1) { hid = x; x.layers.mask = 0; } }
  }
  // How the bones have moved a spot on the resting jacket, or on the head.
  const sewn_ = [0, 1, 10, 11].map(() => new THREE.Matrix4()), hatAt = new THREE.Matrix4(), shift_ = new THREE.Matrix4();
  function readBones() { [0, 1, 10, 11].forEach((b, i) => sewn_[i].compose(bones[b].position, bones[b].quaternion, ONE).multiply(skeleton.boneInverses[b])); torso.updateMatrix(); head.updateMatrix(); hatAt.multiplyMatrices(torso.matrix, head.matrix); }
  function ridesOn(on, m, n) {
    if (on === 'head') return m.copy(hatAt); const e = m.elements; for (let i = 0; i < 16; i++) { let v = 0; for (let k = 0; k < 4; k++) v += on[k] * sewn_[k].elements[i]; e[i] = v; }
    const lean = draped ? fold.value[4] : 0; if (n.move && lean) m.multiply(shift_.makeTranslation(n.move[0] * lean, n.move[1] * lean, n.move[2] * lean)); return m; }

  // the stiff cuff of the boot, mostly hidden by the pants
  const cuffs = [4, 5].map((n, i) => { const c = new THREE.Group(); solid(shaft(board, C, o.lite, onFeet.boot, i ? -1 : 1), c, soled); bones[n].add(c); c.scale.set(H / 1.82, 1, H / 1.82); c.position.y = -L.shin; return c; });
  const camera = o.selfie?.on ? selfieStick(H) : null; if (camera) { body.add(camera.group); geos.push(...camera.geos); camera.mats.forEach((m, i) => { mats['selfie' + i] = m; }); }
  // A phone. `handy` riders have empty hands but may be given one, in a replay.
  const cell = o.selfie?.on || o.cell?.on || o.handy ? cellPhones(o.cell || {}) : null; if (cell) { body.add(cell.group); geos.push(...cell.geos); cell.mats.forEach((m, i) => { mats['cell' + i] = m; }); }
  // `fold` closes a hand: first round the edge of a ski or board, then all the way on a pole. hands[0] is the left one.
  const hands = [0, 1].map(n => { const m = new THREE.Group(), x = solid(mitt(H, n ? -1 : 1, C), m, gloved), k = x.morphTargetInfluences; m.userData.fold = (hook, shut) => { if (k) { k[1] = shut; k[0] = hook * (1 - shut); } }; body.add(m); const wide = cuff(H, C); if (wide) { const x = solid(wide, bones[8 + n]); x.position.y = -L.fore; carried.push(x); m.userData.cuff = x; } return m; });
  const poles = !board && o.poles ? [1, -1].map(() => solid(pole(H * .66, C), body)) : []; meets_?.push(...poles);
  // The boombox (carry.js). `by` is the hand it is in, + the left one, `way` how it is held, and `k` how far each arm has gone to it.
  const boom = C.extras.includes('boombox') && !o.base ? (() => { const g = new THREE.Group(), made = boombox(C), m = mats.boom = gear(), bail = new THREE.Mesh(made.bail, m); geos.push(made.box, made.bail); g.add(new THREE.Mesh(made.box, m), bail); bail.position.y = made.hinge; g.traverse(x => { x.castShadow = x.receiveShadow = true; }); body.add(g);
    return { group: g, bail, by: 1, way: 'low', k: [0, 0], want: [0, 0], live: false, swing: makeSwing(), perch: makePerch(), from: V(), fromQ: new THREE.Quaternion(), fade: 1, get knock() { return this.way === 'low' ? this.swing.knock : 0; } }; })() : null;

  const q = new THREE.Quaternion(), d = V(), place = (m, a, b) => { d.subVectors(b, a); m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
  // Puts a bone at joint `a`, running to `b`, with its front turned toward `face`.
  const bx = V(), by = V(), bz = V(), M4 = new THREE.Matrix4(), setBone = (n, a, b, face) => { by.subVectors(a, b).normalize(); bz.copy(face).addScaledVector(by, -face.dot(by)); if (bz.lengthSq() < 1e-6) bz.set(0, 0, 1).addScaledVector(by, -by.z); bz.normalize(); bx.crossVectors(by, bz); bones[n].quaternion.setFromRotationMatrix(M4.makeBasis(bx, by, bz)); bones[n].position.copy(a); };
  const joint = (a, b, l1, l2, hint) => { // two-bone elbow or knee
    const ab = V().subVectors(b, a), len = clamp(ab.length(), Math.abs(l1 - l2) + .02, l1 + l2 - .002), n = ab.normalize(), x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const side = hint.clone().addScaledVector(n, -hint.dot(n)).normalize(); return a.clone().addScaledVector(n, x).addScaledVector(side, h);
  };
  // The middle of each open palm and the front of each fist, on the glove that is worn, from the wrist
  const meetAt = [0, 1].map(i => { const s = i ? -1 : 1, g = hands[i].children[0].geometry, P = g.attributes.position, F = g.morphAttributes.position?.[1]; let palm = 0, fist = 0; for (let k = 0; k < P.count; k++) { const x = P.getX(k) * s / H, y = P.getY(k) / H, z = P.getZ(k) / H; if (y < -.036 && y > -.062 && Math.abs(z) < .016) palm = Math.min(palm, x); if (F) fist = Math.min(fist, y + F.getY(k) / H); } return { palm: V(s * palm * H, -.05 * H, .002 * H), fist: V(-s * .008 * H, (fist || -.075) * H, .004 * H) }; });
  // What meet.js says, in the space the hands live in. A hand's own axes: its back (the other way round on the right hand), away from the fingers, and the thumb.
  const meeting = meet => { root.updateMatrixWorld(true); const within = new THREE.Matrix4().copy(body.matrixWorld).invert(), way = v => V(...v).transformDirection(within);
    return meet.map((m, i) => { if (!m) return null; const y = way(m.tips).negate(), x = way(m.palm).multiplyScalar(i ? 1 : -1); x.addScaledVector(y, -x.dot(y)).normalize(); return { ...m, at: V(...m.at).applyMatrix4(within), turn: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y))) }; }); };
  const flatOn = (s, palm, elbow, { down, out }) => { const y = V().subVectors(palm, elbow).normalize().addScaledVector(out, .9), x = down.clone().multiplyScalar(-s); y.addScaledVector(down, -y.dot(down)).normalize().negate(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y))); };
  const reach = (a, b, l) => { const v = V().subVectors(b, a), n = v.length(); return n > l ? a.clone().addScaledVector(v, l / n) : b; };

  const size = H / 1.75, half = plankOf.half, mid = board ? 0 : plankOf.ahead;
  // A smaller body on the same skis takes hold nearer the boots, where its hands can get to.
  const stance = plankOf.stance ? clamp(plankOf.stance, .19 * H / 1.78, .32 * H / 1.78) : .25 * H / 1.78, angled = plankOf.plain || !board ? [.18, .18] : [plankOf.turned[0], -plankOf.turned[1]]; // how far apart the boots are on a board, and which way they point
  const holdAt = half * Math.min(1, H / real), ofHalf = holdAt / half, shape = plankOf, steep = t => (shape.lift(t + .01) - shape.lift(t - .01)) / (.02 * half), front = o.goofy ? -1 : 1, flipX = board && o.goofy ? -1 : 1, touch = { gap: [0, 0], leg: [0, 0], off: [0, 0] };
  // On foot a leg swings from the hip like a pendulum: the knee points ahead of a hanging leg and up from one held out in front, and never flicks round.
  // Going over something, a leg folded up close to the hips has its knee out to the side, and ahead of you too when it comes through in a vault (`over`).
  const kneeAt = V(), swungKnee = (h, an, s, fold, over = 0) => { const far = kneeAt.subVectors(an, h).length() / (L.thigh + L.shin * .82), f = fold * ease((.92 - far) / .4); kneeAt.normalize(); return kneeAt.set(s * (.16 + mix(.9, .25, over) * f), kneeAt.z * (1 - f) + .1 + mix(.25, .38, over) * f, Math.max(.05, -kneeAt.y) * (1 - f) + mix(.35, .65, over) * f).normalize(); };
  // While someone pushes themselves up, a knee or elbow goes round to its new side instead of flicking across: `a` to `b` is the limb it bends.
  const lofty_ = (d, out) => ease((d.y / (d.length() || 1) + .55) / .95) * (1 - ease((d.dot(out) / (d.length() || 1) - .45) / .4)); // how far up a hand is, for an elbow that goes out to the side
  const bows = [0, 1, 2, 3].map(() => ({ at: V(), k: 0 })), axisL = V(), offL = V(), turning = (n, put, a, b, hint) => { const m = bows[n], k = put?.bend || 0; if (!k) { m.k = 0; return hint; }
    axisL.subVectors(b, a).normalize(); hint.addScaledVector(axisL, -hint.dot(axisL)).normalize(); m.at.addScaledVector(axisL, -m.at.dot(axisL));
    if (k < 1 && m.k && Math.abs(m.k - k) < .3 && m.at.lengthSq() > 1e-4) { m.at.normalize(); const far = Math.atan2(offL.crossVectors(m.at, hint).dot(axisL), m.at.dot(hint)), most = 5 * Math.abs(k - m.k) + .02; hint.copy(m.at).applyAxisAngle(axisL, clamp(far, -most, most)); }
    m.at.copy(hint); m.k = k; return hint; };
  /* p.holds weighs grabs, so one can melt into the next: {mute:.4, blunt:.6} */
  // Attach the diagram to the same local IK points used to place the meshes.
  // Allocate it lazily so other riders never pay for the study view.
  let overlay;
  function diagram(on){
    if(!overlay && on){
      const layer=new THREE.Group();
      body.add(layer);
      const bone=new THREE.CylinderGeometry(.009*H,.009*H,1,8);
      const dot=new THREE.SphereGeometry(.019*H,10,8);
      geos.push(bone,dot);
      const piece=(geo,key,color)=>{
        const material=mats[key] ||= new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false});
        const part=new THREE.Mesh(geo,material);
        part.renderOrder=geo===dot?102:101;
        layer.add(part);return part;
      };
      const bars=Array.from({length:6},(_,i)=>i<2?piece(bone,'upper','#0055ff'):piece(bone,'lower','#ff7210'));
      const points=Array.from({length:8},()=>piece(dot,'joint','#fffabe'));
      overlay={layer,bars,points};
    }
    if(overlay) overlay.layer.visible=on;
  }
  /* Skis or board carried on foot, the way handling.js says and on the side that isn't holding a camera. Skis go base to base.
     `k` runs from 0, lying at your feet or stood in the snow in front of you, to 1, carried. */
  const packs = (isBoard || one ? [0] : [0, 1]).map(() => new THREE.Group()), lying = isBoard || one ? [V(0, .05, 0)] : [V(.13, .05, 0), V(-.13, .05, 0)], grips = [V(), V()], gripK = [0, 0], carryQ = new THREE.Quaternion(), rollQ = new THREE.Quaternion(), carryAt = V(), carryE = new THREE.Euler(0, 0, 0, 'YXZ'); let bearer = -1, swapPoles = false, carry_ = null, stickHand = 0;
  const holdsIt = [0, 1].map(() => ({ at: V(), q: new THREE.Quaternion(), roll: 1, off: [V(), V()], has: [0, 0] })), WAYS = GRIPS[isBoard ? 'board' : 'ski'], tails = half - mid, middle = V(), midQ = new THREE.Quaternion();
  const withSide = g => stickHand ? wayOf(g) * 2 + (stickHand < 0 ? 1 : 0) : g, bears = c => { const g = withSide(c ? c.gripT < .5 ? c.gripA : c.gripB : 0); return sideOf(g) > 0 ? 0 : 1; };
  // One way of holding it: where it is, which way it lies and where on it each hand goes.
  function holdFor(g, at, out) {
    const o = WAYS[wayOf(g)], s = sideOf(g), own = s > 0 ? 0 : 1, leapt = carry_?.act === 1 ? Math.sin(Math.PI * carry_.actT) : 0; // over a rail it comes along with you and up, clear of your legs
    out.q.setFromEuler(carryE.set(o.turn[0], s * o.turn[1], 0)).premultiply(rollQ.identity().slerp(torso.quaternion, mix(o.with, .95, leapt))); out.roll = o.roll;
    // Long gear keeps its own angle: it only half follows when you bend or twist, the way it does when it lies on a shoulder with a hand on it.
    if (o.ground) out.at.set(hipAt.x * .5 + s * (R.sh * o.sh + o.at[0] * H), tails + .015, o.at[2] * H); else out.at.copy(at(s * (R.sh * o.sh + o.at[0] * H), L.sho + (o.at[1] + .1 * leapt) * H, o.at[2] * H)).addScaledVector(swingD.set(0, 0, 1).applyQuaternion(out.q), (o.slide || 0) * H);
    [[own, o.own], [1 - own, o.other]].forEach(([i, h]) => { out.has[i] = h ? 1 : 0; if (h) out.off[i].set(s * h[0] * H, h[1] * H, o.nose ? half + h[2] * H : o.ground ? h[2] * H - tails : h[2] * H); });
  }
  function bearIt(k, c, at) {
    const t = ease(clamp(k)), T = c ? c.gripT ?? 1 : 1, [a, b] = holdsIt, ga = withSide(c?.gripA || 0), gb = withSide(c?.gripB || 0), m = ease(T), low = c?.fix && c.fix.time < 1;
    holdFor(gb, at, b); if (T < 1 && ga !== gb) holdFor(ga, at, a);
    const from = T < 1 && ga !== gb ? a : b, round = WAYS[wayOf(ga)].round || WAYS[wayOf(gb)].round, out = Math.sin(Math.PI * m) * (from === b ? 0 : 1), nosed_ = isBoard && (WAYS[wayOf(ga)].nose || WAYS[wayOf(gb)].nose);
    middle.copy(from.at).lerp(b.at, m); carryQ.copy(from.q).slerp(b.q, m); // it passes in front of you, or round your side to get behind your back
    const tall_ = !round && WAYS[wayOf(ga)].at[1] > -.25 && WAYS[wayOf(gb)].at[1] > -.25; // from shoulder to shoulder or arm to arm it stands up as it crosses, clear of your face
    if (round) middle.x += sideOf(gb) * .13 * H * out; else middle.addScaledVector(swingD.set(0, tall_ ? isBoard ? .1 : -.21 : .02, tall_ ? .27 : .15).applyQuaternion(torso.quaternion), H * out);
    const upright = tall_ && out ? ease(Math.min(T, 1 - T) / .28) : 0;
    if (upright) { const over = mix(from.at.x, b.at.x, ease((T - .28) / .44)); const aside = clamp(over / (.12 * H), -1, 1); if (!isBoard) middle.addScaledVector(swingD.set(0, .06, .12).applyQuaternion(torso.quaternion), H * upright * (1 - aside * aside)); middle.x = over + aside * (isBoard ? .02 : .09) * H * out; carryQ.slerp(midQ.setFromAxisAngle(SIDE, -1.5).premultiply(rollQ.identity().slerp(torso.quaternion, .4)), upright); }
    const turned_ = mix(from.roll, b.roll, m) * Math.PI / 2;
    const s = sideOf(gb);
    // From the snow: lying at your feet, or stood up in front of you.
    if (t < 1) { if (low) midQ.setFromAxisAngle(SIDE, -1.5); else midQ.setFromAxisAngle(FWD, isBoard && c?.kit?.over ? Math.PI * s : 0); middle.lerpVectors(low ? swingD.set(0, tails - .1, .42) : swingD.set(s * BESIDE, .06, .06), middle, t); if (low) middle.x = mix(0, middle.x / Math.max(t, 1e-4) + s * .14 * H * Math.sin(Math.PI * clamp((t - .15) / .8)), ease(t / .45)); // out to your side first, and only then over: not through your leg
      carryQ.slerp(midQ, 1 - (low ? ease((t - .3) / .7) : t)); } // stood up, they tip over as they rise, not above your head
    const apart = (isBoard ? 0 : mix(low ? .07 : .13, .006, ease(t * 2.5))), edge = low ? mix(.0, 1, ease(t * 2)) : t;
    packs.forEach((x, n) => { const w = isBoard || one ? s : n ? -1 : 1; x.position.copy(middle).add(swingD.set(w * (isBoard || one ? 0 : apart), 0, 0).applyQuaternion(carryQ)); x.quaternion.setFromAxisAngle(swingD.set(0, 0, 1), -w * turned_ * edge).premultiply(carryQ); });
    // Each hand holds on to the thing itself, so it stays on it all the way across. The new one takes it before the old one lets go.
    [0, 1].forEach(i => { const wa = from.has[i] * (from === b ? 1 : 1 - ease((T - .5) / .35)), wb = b.has[i] * (from === b ? 1 : ease((T - .08) / .34)), sum = wa + wb; gripK[i] = Math.min(1, Math.max(wa, wb)) * ease(k * 5);
      if (sum > 0) grips[i].copy(from.off[i]).multiplyScalar(from.has[i] ? wa / sum : 0).addScaledVector(b.off[i], b.has[i] ? wb / sum : 0).multiply(swingD.set(1, 1, 1 - .75 * upright));
      // On to or off a board's nose the glove slides up the edge, never through the middle.
      if (sum > 0 && from !== b && wa && wb && nosed_) { const z_ = (WAYS[wayOf(gb)].nose ? wa : wb) / sum, edge_ = ease(Math.min((1 - z_) * 4, z_ * 9)), turn_ = mix(from.roll, b.roll, m) * Math.PI / 2; grips[i].x = mix(grips[i].x, -s * Math.cos(turn_) * .105 * H, edge_); grips[i].y = mix(grips[i].y, Math.sin(turn_) * .105 * H, edge_); }
      if (sum > 0) grips[i].applyQuaternion(carryQ).add(middle); });
  }
  /* Two poles in one hand, while `main` has a camera or a boombox. They lie side by side in the fist and fan out a little towards the tips.
     With a time step each one swings, touches the snow and drags by itself. */
  const partner = makePartner(), pairDir = V(), pairX = V(), pairTip = V(), pairAt = V(), BESIDE = .0155; let paired = false;
  function twoPoles(main, dt = 0, snow = null) {
    const keep = 1 - main, len = H * .66, f = fist(keep), a = pairAt.copy(f), dir = pairDir.set(0, 1, 0).applyQuaternion(poles[keep].quaternion); // the shape points at its tip
    pairX.set(1, 0, 0).applyQuaternion(hands[keep].quaternion); pairX.addScaledVector(dir, -pairX.dot(dir)).normalize(); if (pairX.x * (keep ? -1 : 1) < 0) pairX.negate(); // the second one is the outer one
    partner.follow(dir, pairX, dt, pairTip); const second = pairTip.multiplyScalar(len).addScaledVector(pairX, BESIDE).add(a).clone(), first = dir.clone().multiplyScalar(len).addScaledVector(pairX, -BESIDE).add(a);
    if (snow) { const p1 = a.clone().addScaledVector(pairX, BESIDE).applyMatrix4(body.matrixWorld), t = second.applyMatrix4(body.matrixWorld); clearOfSnow(p1, t, len, snow); prods[main].at.copy(t); prods[main].hit = 0; prods[main].on = t.y - snow(t.x, t.z) < .01 ? 1 : 0; second.applyMatrix4(un); }
    place(poles[keep], swingD.copy(a).addScaledVector(pairX, -BESIDE), first); place(poles[main], swingD.copy(a).addScaledVector(pairX, BESIDE), second);
  }
  /* ---------- the boombox ---------- */
  const perchC = V(), perchQ = new THREE.Quaternion(), to_ = V(), boomAt = V(), boomQ = new THREE.Quaternion(), barDir = V(), faceDir = V(), limbs_ = boom ? limbsOf(fig, L) : [], shins = [[], []];
  // Which hand has it and how. Hands that are needed for something else, like a vault or a crawl, get it strapped to the back.
  function boomFor(p, stick) {
    if (!boom) return; const c = p.carry, both = p.haul != null && (isBoard ? wayOf(c?.gripB || 0) === 2 : false), was = boom.way, had = boom.by; boom.on = !stick; boom.group.visible = boom.on;
    boom.by = p.haul != null ? -sideOf(c?.gripB || 0) : isBoard && o.goofy ? -1 : 1; boom.way = p.stowed || both ? 'back' : C.boom === 'high' && p.haul == null ? 'high' : 'low';
    if (boom.live && (was !== boom.way || had !== boom.by)) { boom.from.copy(boom.group.position); boom.fromQ.copy(boom.group.quaternion); boom.fade = 0; boom.swing.reset(); boom.perch.reset(); }
    boom.want = [0, 1].map(i => boom.on && boom.way !== 'back' && (boom.by > 0 ? 0 : 1) === i ? 1 : 0); if (!boom.live) { boom.k = [...boom.want]; boom.fade = 1; }
  }
  // On the shoulder, long side forward and the speakers out, or on the back with the speakers behind.
  function perchAt(at, s) {
    if (boom.way === 'back') { perchC.copy(at(0, L.sho - .13 * H, -.115 * H - BOX.x)); perchQ.setFromAxisAngle(UP, Math.PI / 2).premultiply(torso.quaternion); }
    else { perchC.copy(at(s * (R.sh * 1.12 + .034 * H), L.sho + .052 * H + BOX.y, .012 * H)); perchQ.setFromEuler(carryE.set(s > 0 ? -.1 : .1, s > 0 ? 0 : Math.PI, 0)).premultiply(rollQ.identity().slerp(torso.quaternion, .45)); }
    perchC.add(swingD.copy(boom.perch.off)); perchQ.premultiply(boom.perch.q);
  }
  // The hand holds it by its front corner, so the elbow stays down and the arm never crosses the face.
  const perchHand = out => { const front = boom.by > 0 ? 1 : -1; return out.set(BOX.x + .012, -.045, front * (BOX.z + .004)).applyQuaternion(perchQ).add(perchC).add(swingD.set(0, -.022 * H, 0)); }; // that is the fist, and the wrist is a little below it
  function layBoom(at, q_) { const g = boom.group; if (boom.fade < 1) { const k = ease(boom.fade); g.position.copy(boom.from).lerp(at, k); g.quaternion.copy(boom.fromQ).slerp(q_, k); } else { g.position.copy(at); g.quaternion.copy(q_); } }
  const barFor = () => { barDir.set(isBoard && !p_.foot ? 1 : .0, 0, isBoard && !p_.foot ? .25 : 1); return barDir; }, faceFor = () => faceDir.set(isBoard && !p_.foot ? 0 : boom.by, 0, isBoard && !p_.foot ? 1 : 0);
  // The forearm rolls and the wrist gives until the thing in the fist lies along `dir`.
  function turnTo(i, dir, k) {
    const hand = hands[i], arm_ = swingB.set(0, 1, 0).applyQuaternion(hand.quaternion), z = swingC.set(0, 0, 1).applyQuaternion(hand.quaternion), want = gripZ.copy(dir); if (want.dot(z) < 0) want.negate();
    gripA.copy(want).addScaledVector(arm_, -want.dot(arm_)); if (gripA.length() > .05) hand.quaternion.premultiply(gripQ.setFromAxisAngle(arm_, clamp(Math.atan2(gripD.crossVectors(z, gripA).dot(arm_), z.dot(gripA)), -1.5, 1.5) * k));
    z.set(0, 0, 1).applyQuaternion(hand.quaternion); const off = z.angleTo(want); if (off > .01) hand.quaternion.premultiply(gripQ.setFromAxisAngle(gripD.crossVectors(z, want).normalize(), Math.min(off, .6) * k));
  }
  function boomStill() { // no time passing: it hangs straight, or sits where it sits
    const i = boom.by > 0 ? 0 : 1; boom.bail.rotation.z = boom.way === 'low' ? 0 : 2.9; if (boom.way !== 'low') { if (boom.way === 'back') perchAt(boneAt, 1); else turnTo(i, barDir.set(0, 1, 0).applyQuaternion(perchQ), boom.k[i]); layBoom(perchC, perchQ); return; }
    if (boom.live) return; turnTo(i, barFor(), 1); boom.swing.hang(barFor(), faceFor()); layBoom(boom.swing.middle(fist(i), boomAt), boom.swing.q);
  }
  const boneAt = (x, y, z) => V(x, y, z).applyMatrix4(trunk);
  function boomMoves(dt, sky) {
    boom.live = true; boom.fade = Math.min(1, boom.fade + dt / .32); [0, 1].forEach(i => { boom.k[i] += (boom.want[i] - boom.k[i]) * (1 - Math.exp(-dt * 12)); if (Math.abs(boom.want[i] - boom.k[i]) < .002) boom.k[i] = boom.want[i]; });
    const i = boom.by > 0 ? 0 : 1;
    if (boom.way !== 'low') { spot_.copy(perchC).sub(boom.perch.off).applyMatrix4(body.matrixWorld); boom.perch.step(spot_, unturn, dt); boomStill(); return; }
    turnTo(i, barFor(), .75); barDir.set(0, 0, 1).applyQuaternion(hands[i].quaternion).lerp(isBoard && !p_.foot ? V(Math.sign(barDir.x) || 1, 0, 0) : V(0, 0, 1), .35).normalize().applyQuaternion(full);
    const legs = shins[0]; let n = 0; for (const l of limbs_) { if (l.bone === 6 + i || l.bone === 8 + i || l.bone === 7 - i || l.bone === 9 - i || l.bone === 12) continue; const b = bones[l.bone], e = legs[n] ||= { a: V(), b: V(), a0: V(), b0: V(), r: 0, out: V(), on: false }; n++;
      e.a0.copy(e.a); e.b0.copy(e.b); e.a.fromArray(l.a).applyQuaternion(b.quaternion).add(b.position).applyMatrix4(body.matrixWorld); e.b.fromArray(l.b).applyQuaternion(b.quaternion).add(b.position).applyMatrix4(body.matrixWorld); if (!e.on || e.a0.distanceTo(e.a) > 2.5) { e.a0.copy(e.a); e.b0.copy(e.b); e.on = true; } e.r = (l.ra[0] + l.ra[1] + l.rb[0] + l.rb[1]) / 4 + .012; e.out.set(boom.by, 0, 0).applyQuaternion(full); }
    const f = fist(i).clone(); boom.swing.step(dt, f.clone().applyMatrix4(body.matrixWorld), barDir, faceFor().applyQuaternion(full), legs, sky?.snow, sky?.wind);
    boomQ.copy(unturn).multiply(boom.swing.q); turnTo(i, barDir.set(0, 0, 1).applyQuaternion(boomQ), .8); f.copy(fist(i)); boomAt.set(0, -DROP, 0).applyQuaternion(boomQ).add(f); layBoom(boomAt, boomQ);
  }
  // The free hand takes both ski poles. If it holds a camera, they ride along the skis. When the skis change hands, so do the poles.
  // Tells the clothes where the poles are, so cloth gives way to them.
  const poleEnd = V(); function pressPoles() { if (resting) poles.forEach((m, i) => { const w = resting.press.value, on = m.visible && m.layers.mask ? 1 : 0; for (const e of [0, 1]) { poleEnd.set(0, (e ? -.33 : .33) * H, 0).applyQuaternion(m.quaternion).add(m.position); w[6 + i * 2 + e].set(poleEnd.x, poleEnd.y, poleEnd.z, e ? on : .013 * H); } }); }
  const bundleP = V(), bundleQ = new THREE.Quaternion();
  function stowPoles(c) {
    if (bearer < 0 || !poles.length) return;
    if (swapPoles) { poles.forEach((m, n) => { const top = ground_.set((n ? -1 : 1) * .05, .07, .3).applyQuaternion(carryQ).add(middle).clone(); place(m, top, near.set(0, 0, -H * .66).applyQuaternion(carryQ).add(top)); }); return; }
    const was = sideOf(c?.gripA || 0) > 0 ? 1 : 0, now = sideOf(c?.gripB || 0) > 0 ? 1 : 0, m = was === now ? 1 : ease(((c.gripT ?? 1) - .3) / .4);
    bundleP.copy(poles[was].position).lerp(poles[now].position, m); bundleQ.copy(poles[was].quaternion).slerp(poles[now].quaternion, m);
    poles.forEach((x, n) => { x.quaternion.copy(bundleQ); x.position.copy(bundleP).add(ground_.set(n * .014, 0, n * .014)); });
  }
  // How far each joint is trailing behind the pose. `STILL` is none at all.
  const pair = () => [V(), V()], slackness = () => ({ hand: pair(), elbow: pair(), bend: pair(), knee: pair(), foot: pair(), dangle: [0, 0], hip: V(), lean: 0, twist: 0, tilt: 0, look: 0, nod: 0, poles: false });
  /* A pole runs through the closed hand from the little finger side, so the hand turns with it: the forearm rolls, the wrist gives a little,
     and what is left the pole takes up in the grip. `tip` is where the pole wants to end. It first moves off anything of yours in the way,
     so it goes round your legs and hips and not through them. Returns where the tip ended up. */
  const LEGS_ = [[.082, .078], [.066, .062], [.055, .055], [.115, .115]] /* thighs, shins, boots, ribs */, LEGGED = [0, 1], POLED = [0, 1, 2, 3], gripE = V(), ribLow = V(), ribTop = V(), gripZ = V(), gripD = V(), gripA = V(), gripB = V(), gripC = V(), gripQ = new THREE.Quaternion(), gripR = new THREE.Quaternion(), tipOut = V();
  function clearOfLegs(from, dir, len, s, thin = 1) { // thin < 1 only moves a pole that is in the body itself, not one that brushes the pants
    for (let n = 0; n < 6; n++) {
      let short = .002, found = false;
      for (const i of [0, 1]) for (const low of thin < 1 ? POLED : LEGGED) {
        if (low === 3 && i) continue;
        const a = low === 3 ? ribLow : low === 2 ? gripA.set(0, .09, -.07).applyMatrix4(boots[i].matrix) : low ? knees[i] : gripA.copy(hipAt).addScaledVector(side, (i ? -1 : 1)), b = low === 3 ? ribTop : low === 2 ? gripE.set(0, .09, .1).applyMatrix4(boots[i].matrix) : low ? feetAt[i] : knees[i], thick = LEGS_[low];
        for (let k = 0; k <= 4; k++) { // points down the leg, each as wide as the pants are there
          const t = k / 4, at = gripB.copy(a).lerp(b, t), along_ = clamp(gripC.subVectors(at, from).dot(dir), 0, len); if (along_ < (thin < 1 ? .09 : .1) * len) continue;
          gripC.copy(dir).multiplyScalar(along_).add(from).sub(at); const gap = gripC.length(), need = (thick[0] + (thick[1] - thick[0]) * t) * H * g * own_.legs * thin - gap;
          if (need / along_ > short) { short = need / along_; found = true; gripD.copy(gripC).divideScalar(gap || 1); gripD.x += (thin < 1 ? 1.2 : .6) * s; gripD.z -= .25; gripD.normalize(); }
        }
      }
      if (!found) break; dir.addScaledVector(gripD, Math.min(.6, short * 1.1)).normalize();
    }
    return dir;
  }
  // A hand on the edge of a ski holds its pole too: the pole leaves on that side of the ski, never through it.
  function clearOfSki(from, dir) {
    for (const b of boots) { gripQ.copy(b.quaternion).invert(); gripA.copy(from).sub(b.position).applyQuaternion(gripQ); const near_ = ease(clamp((.16 - Math.abs(gripA.y)) / .06)) * ease(clamp((.2 - Math.abs(gripA.x)) / .06)); if (!near_ || Math.abs(gripA.z) > half + .05) continue;
      const away = gripA.x < 0 ? -1 : 1; gripB.copy(dir).applyQuaternion(gripQ); const need = .42 - away * gripB.x; if (need <= 0) continue; gripB.x += away * need * near_; dir.copy(gripB.normalize()).applyQuaternion(b.quaternion); }
    return dir;
  }
  /* Nobody's arm goes through their own legs or ribs. Once the legs are where they are going, the forearm is moved off whatever it has sunk into:
     the hand goes round the outside, and the elbow swings out of the way. A hand can still rest on a knee. `free` is 1 for a hand that can move and
     0 for one that holds something, whose elbow does it all. Every pose goes through this. `to` is moved, and the elbow comes back. */
  const ARM_ = { fore: .022, up: .026, thigh: [.046, .04], shin: [.038, .036], ribs: .068 }, BAGGY = .038 /* sleeve on baggy pants */, offA = V(), offB = V(), offC = V(), offD = V(), offE = V(), offU = V(), offW = V(), offR = V(), offH = V();
  function between(a, b, c, d) { // the nearest points of two lines: how far along each
    offU.subVectors(b, a); offW.subVectors(d, c); offR.subVectors(a, c); const A = offU.dot(offU) || 1e-9, E = offW.dot(offW) || 1e-9, F = offW.dot(offR), C = offU.dot(offR), B = offU.dot(offW), den = A * E - B * B;
    let u = den > 1e-9 ? clamp((B * F - C * E) / den) : 0, v = (B * u + F) / E; if (v < 0) { v = 0; u = clamp(-C / A); } else if (v > 1) { v = 1; u = clamp((B - C) / A); } return [u, v];
  }
  /* Nor does it jump from one side of a knee to the other: the way round takes a few pictures. One memory for the exact pose, one for the loose one. */
  /* On a stretched arm the elbow has nowhere to point, and a small move of the hand could throw it to the other side. While a hand holds or lets go,
     the elbow swings round the arm instead, no faster than a shoulder turns. */
  const elbowWas = [0, 1].map(() => ({ at: V(), v: 0, on: 0 })), elA = V(), elB = V(), elC = V(), elQ = new THREE.Quaternion();
  function steady(i, sh, to, bent, last) {
    const m = elbowWas[i], u = elA.subVectors(to, sh).normalize(), want = elB.copy(bent).addScaledVector(u, -bent.dot(u)); if (want.lengthSq() < 1e-6) return; want.normalize(); let v = 0;
    if (m.on) { const old = elC.copy(m.at).applyQuaternion(torso.quaternion).addScaledVector(u, -elC.dot(u)); if (old.lengthSq() > 1e-4) { old.normalize(); const a = Math.atan2(old.cross(want).dot(u), elC.copy(m.at).applyQuaternion(torso.quaternion).addScaledVector(u, -elC.dot(u)).normalize().dot(want));
      v = clamp(a * 16, -8, 8); v = clamp(v, m.v - 90 * tick, m.v + 90 * tick); const gone = Math.abs(v * tick) > Math.abs(a) ? a : v * tick; if (Math.abs(a) > .02) bent.copy(elC.applyAxisAngle(u, gone)); else v = 0; } }
    if (last) { m.at.copy(bent).addScaledVector(u, -bent.dot(u)).normalize().applyQuaternion(elQ.copy(torso.quaternion).invert()); m.v = v; m.on = 1; }
  }
  const eased = [0, 1].map(() => [0, 1].map(() => ({ to: V(), turn: V(), toV: V(), turnV: V() }))), offT = V(), offS = V(), offN = V(), offM = V(), offK = V(), NONE = [0, 0, 0], melts = [0, 1].map(() => ({ hand: melt(75 * H, .4 * H), foot: melt(75 * H, .35 * H), turn: melt(320, 1.2), knee: melt(260, 1.6, 16) })); melts.hip = melt(60 * H, .2 * H); let tick = 0, roomy = 1; // roomy: 1 when riding, 0 once a hand is on its way to a grab, which has its own way round
  // It picks up speed and slows down like an arm does, and is never faster than `most`.
  const nearer = (want, was_, v, keep, most, dt) => {
    const w = 34, e = Math.exp(-w * dt), d = offN.subVectors(was_, want), k = offM.copy(v).addScaledVector(d, w).multiplyScalar(dt), step = offK.copy(d).add(k).multiplyScalar(e).add(want).sub(was_), far = step.length(); if (far > most * dt) step.multiplyScalar(most * dt / far);
    if (keep) v.copy(step).divideScalar(dt); return want.copy(was_).add(step); };
  function clearOfBody(i, sh, to, e, hint, free, pass, last) {
    const out = i ? -1 : 1, arm = L.up + L.fore - .004, turn = offH.copy(hint).normalize(); offT.copy(to); offS.copy(turn);
    const low = ease(clamp((.2 - (sh.y - knees[i].y) / H) / .07)) * free; // folded right down over your knees, the arms go round the outside of them
    if (low) { to.x = mix(to.x, out * Math.max(out * to.x, out * knees[i].x + .07 * H), low); turn.lerp(offD.set(out, .2, -.2), .8 * low).normalize(); const far = offR.subVectors(to, sh).length(); if (far > arm) to.copy(sh).addScaledVector(offR, arm / far); e = joint(sh, to, L.up, L.fore, turn); }
    ribLow.set(0, .3 * L.torso, 0).applyMatrix4(torso.matrix); ribTop.set(0, .8 * L.torso, 0).applyMatrix4(torso.matrix);
    for (let n = 0; n < 8; n++) {
      let sunk = false;
      for (let k = 0; k < 9; k++) { // the forearm against each thigh, each shin and the ribs, then the upper arm against the legs
        const fore = k < 5, ribs_ = k === 4, m = fore ? k : k - 5, leg = m >> 1, low = m & 1, a = fore ? offD.copy(e) : offD.copy(sh).lerp(e, .4), b = fore ? offE.copy(e).lerp(to, 1.12) : offE.copy(e); // as far as the fist
        const c = ribs_ ? ribLow : low ? knees[leg] : offC.copy(hipAt).addScaledVector(side, leg ? -1 : 1).lerp(knees[leg], .3), d = ribs_ ? ribTop : low ? feetAt[leg] : knees[leg], [u, v] = between(a, b, c, d);
        const need = ((ribs_ ? ARM_.ribs * g : (mix(...ARM_[low ? 'shin' : 'thigh'], v) + BAGGY * roomy) * g * own_.legs) + (fore ? ARM_.fore : ARM_.up)) * H; offA.copy(a).lerp(b, u).sub(offB.copy(c).lerp(d, v));
        const short = need - offA.length(); if (short < .001) continue; sunk = true;
        offA.x += out * .25 * need; offA.z += .12 * need; offA.normalize(); // right through the middle, the way out is to its own side
        if (fore) to.addScaledVector(offA, short * .7 * free * (.25 + .75 * u)); offA.x = out * Math.max(.2, out * offA.x); turn.addScaledVector(offA, short / H * 9 * (1 - .6 * u * free * fore)); // the elbow goes out, never in across the lap
      }
      if (!sunk) break; const far = offR.subVectors(to, sh).length(); if (far > arm) to.copy(sh).addScaledVector(offR, arm / far); e = joint(sh, to, L.up, L.fore, turn);
    }
    if (!tick) return p_.foot ? joint(sh, to.copy(offT), L.up, L.fore, turn.copy(offS)) : e; const m = eased[pass][i], a = nearer(offD.subVectors(to, offT), m.to, m.toV, last, 2.6, tick), b = nearer(offE.subVectors(turn, offS), m.turn, m.turnV, last, 18, tick); if (last) { m.to.copy(a); m.turn.copy(b); }
    if (a.lengthSq() + b.lengthSq() < 1e-8) return e; to.copy(offT).addScaledVector(a, free); const far = offR.subVectors(to, sh).length(); if (far > arm) to.copy(sh).addScaledVector(offR, arm / far); return joint(sh, to, L.up, L.fore, turn.copy(offS).add(b));
  }
  // The arm that carries skis or a board goes round them: the elbow turns out until neither half of the arm is in them.
  const gearN = V(), gearP = V();
  function clearOfGear(i, sh, to, e, hint) {
    const s = i ? -1 : 1, w = isBoard ? .125 : .046, r = .026 * H;
    for (let n = 0; n < 10; n++) {
      let deep = 0; gearN.set(0, 0, 0);
      for (const g of packs) for (let k = 0; k < 7; k++) {
        const fore = k < 4, u = fore ? .15 + k * .2 : .4 + (k - 4) * .3; gearP.copy(fore ? e : sh).lerp(fore ? to : e, u).sub(g.position).applyQuaternion(q.copy(g.quaternion).invert());
        const x = w + r - Math.abs(gearP.x), y = .015 + r - Math.abs(gearP.y - .02), z = half + r - Math.abs(gearP.z - mid); if (Math.min(x, y, z) <= .002) continue;
        const d = Math.min(x, y); deep = Math.max(deep, d); gearP.set(x < y ? Math.sign(gearP.x) : 0, x < y ? 0 : Math.sign(gearP.y - .02), 0).applyQuaternion(g.quaternion); if (gearP.x * s < -.2) gearP.negate(); gearN.addScaledVector(gearP, d);
      }
      if (!deep) break; hint.normalize().addScaledVector(gearN.normalize(), Math.min(.5, deep / H * 7) * gripK[i]); e = joint(sh, to, L.up, L.fore, hint);
    }
    return e;
  }
  const lays = [0, 1].map(() => ({ w: 0, dir: V() })), lain = V();
  // Puts pole i in its hand. On a ski the knob is close behind the thumb, and the strap hangs toward the wrist, so neither goes into the ski.
  function polesIn(m, i, tip) {
    place(m, fist(i), tip); const w = lays[i].w; if (w < .001) return; const up = gripA.set(0, 1, 0).applyQuaternion(hands[i].quaternion), along = gripB.set(0, 1, 0).applyQuaternion(m.quaternion);
    m.position.addScaledVector(along, .034 * w).addScaledVector(up, .004 * w); const strap = gripC.set(0, 0, -1).applyQuaternion(m.quaternion); up.addScaledVector(along, -up.dot(along));
    m.quaternion.premultiply(gripQ.setFromAxisAngle(along, Math.atan2(gripD.crossVectors(strap, up).dot(along), strap.dot(up)) * w));
  }
  const gripped = [0, 1].map(() => ({ dir: null, turn: new THREE.Quaternion() }));
  const swung = (had, dir, most, s) => { const far = had.angleTo(dir); if (far > most) { gripD.crossVectors(had, dir); if (gripD.lengthSq() < 1e-8) gripD.set(s, 0, 0); dir.copy(had).applyAxisAngle(gripD.normalize(), most); } return dir; };
  // Turning the hand moves the pole a little, and it may have been held back on its way round: once more off the legs, still without a jump.
  const lastly = (i, dir, len, s, dt) => { const had = gripped[i]; if (!(p_.push && driven[i] > .5)) clearOfLegs(fist(i), dir, len, s, .85); if (letGo[i] < .5) clearOfSki(fist(i), dir); const lay = lays[i]; if (lay.w > .001) { lain.set(s * lay.dir.x, lay.dir.y, lay.dir.z).applyQuaternion(hands[i].quaternion); swung(dir, lain, Math.max(0, dir.angleTo(lain) * lay.w), s); dir.copy(lain); } if (dt > 0) { if (had.drawn) swung(had.drawn, dir, 20 * dt, s); (had.drawn ||= V()).copy(dir); } return tipOut.copy(dir).multiplyScalar(len).add(fist(i)); };
  function grip(i, tip, loose, dt = 0, planted = false) {
    const s = i ? -1 : 1, len = H * .66, hand = hands[i], had = gripped[i], dir = swingA.subVectors(tip, fist(i)).normalize(), arm0 = gripR.copy(hand.quaternion); 
    if (!p_.push && loose && !planted) { dir.x = s * Math.max(-.12, s * dir.x); dir.z = Math.min(.3, dir.z); } if (!p_.push || !loose) { clearOfLegs(fist(i), dir.normalize(), len, s); }
    // Nothing jumps: the pole and the wrist both take a moment to get there.
    if (had.dir && dt > 0) swung(had.dir, dir, (planted ? 28 : 17) * dt, s);
    if (!loose) { if (dt > 0) had.dir = (had.dir || V()).copy(dir); return lastly(i, dir, len, s, dt); } // a hand on a ski lets its pole hang
    const arm_ = swingB.set(0, 1, 0).applyQuaternion(hand.quaternion), z = swingC.set(0, 0, 1).applyQuaternion(hand.quaternion);
    gripZ.copy(dir).negate().addScaledVector(arm_, dir.dot(arm_)); const flat = gripZ.length(); // the part of it a rolling forearm can follow
    if (flat > .05) { const roll = Math.atan2(gripD.crossVectors(z, gripZ).dot(arm_), z.dot(gripZ)); hand.quaternion.premultiply(gripQ.setFromAxisAngle(arm_, 1.15 * Math.tanh(roll / 1.15) * ease(clamp((flat - .1) / .45)) * loose)); }
    z.set(0, 0, 1).applyQuaternion(hand.quaternion); gripD.copy(dir).negate(); const off = z.angleTo(gripD);
    if (off > .01) { gripZ.crossVectors(z, gripD).normalize(); hand.quaternion.premultiply(gripQ.setFromAxisAngle(gripZ, Math.min(off * .7, .5) * loose)); }
    gripQ.copy(arm0).invert().multiply(hand.quaternion); if (dt > 0) { if (had.dir) had.turn.slerp(gripQ, 1 - Math.exp(-14 * dt)); else had.turn.copy(gripQ); hand.quaternion.copy(arm0).multiply(had.turn); had.dir = (had.dir || V()).copy(dir); }
    return lastly(i, dir, len, s, dt);
  }
  let p_ = {}; const letGo = [1, 1], claspQ = new THREE.Quaternion(), edgeOut = V(), edgeUp = V(), wristQ = new THREE.Quaternion(), wristT = new THREE.Quaternion(), bow = V(), toward = (at_, a, b, z) => { bow.set(...at_).addScaledVector(a, -.5).addScaledVector(b, -.5); bow.z += z; const l = bow.length(); return l > .004 ? bow.divideScalar(l) : bow.set(0, 0, 1); };
  const fist = i => palm.set((i ? -1 : 1) * HOLD[0] * H, HOLD[1] * H, HOLD[2] * H).applyQuaternion(hands[i].quaternion).add(hands[i].position); // the middle of the closed hand
  const STRAIGHT = new THREE.Quaternion(), swingA = V(), swingB = V(), swingC = V(), swingD = V(), palm = V(), STILL = slackness(), aim = {}, tips = pair(), driven = [0, 0], hipAt = V(), trunk = new THREE.Matrix4(), bent = new THREE.Euler(0, 0, 0, 'YXZ'), stem = V(), wrist = new THREE.Euler(); let solve = null, last = 0;
  const side = V(R.hipW, 0, 0), hipJoint = i => hipAt.clone().addScaledVector(side, i ? -1 : 1), ONE = V(1, 1, 1), girdle = V(), chestTurn = new THREE.Quaternion();
  function pose(p) { p_ = p;
    const board = isBoard && !p.foot; // off the board you walk like anyone else
    body.rotation.y = board ? (o.goofy ? Math.PI / 2 : -Math.PI / 2) : 0;
    markers.forEach((m,i) => { m.visible = p.outside === (i ? -1 : 1); });
    const stick = p.stick && (p.stick.cell ? cell : camera) ? p.stick : null, busy = [0, 1].map(i => stick ? ease(1 + (i ? -1 : 1) * stick.poleHand) : 0), swapped = !!stick && stick.poleHand < 0; held_.p = stick; paired = false; boomFor(p, stick); const swapped_ = boom?.on && !stick ? boom.by < 0 && boom.way !== 'back' : false; if (camera) camera.group.visible = !!stick && !stick.cell; cell?.show(stick?.cell || '');
    const holds = Object.entries(p.holds || (p.grab ? { [p.grab]: p.grabK || 0 } : {})).filter(([k, w]) => w > .002 && grabInfo(board, k)).map(([k, w]) => [boned(!!(swapped || swapped_) !== (k === 'daffy' && !!p.rightFirst) ? mirrored(grabInfo(board, k)) : grabInfo(board, k), clamp(p.bone || 0) * clamp(w * 2.5 - 1.5)), w]);
    const sum = holds.reduce((n, h) => n + h[1], 0), over = Math.max(1, sum), K = sum / over; roomy = 1 - ease(clamp(K * 3)); holds.forEach(h => h[1] /= over);
    const blend = (rest, get) => holds.reduce((v, [g, w]) => v + w * (get(g) ?? rest), rest * (1 - K));
    const cr = clamp(blend(clamp(p.crouch ?? .35), g => g.cr), 0, 1.1), wide = board ? stance : mix(.112, .17, (p.wide ?? .4) + .12 * clamp(p.back || 0)) * size, steps = p.steps, strokes = p.strokes, fz = [0, 1].map(i => (p.footZ?.[i] || 0) + (steps?.[i].z || 0)), lift = p.lift || [0, 0];
    // Pitch about a point on the running surface near the loaded end.
    // The board runs across the body, so its local roll is ski pitch.
    const press = p.press || 0, stood = pressOf(p), across = p.crossRail || 0, rigid = board ? press : press * across, arc = board ? p.arc || 0 : 0, angle = (board ? .25 - .2 * clamp(Math.abs(arc) * 3) : .205) * rigid + (board ? .33 * (p.loft || 0) : 0); // what the board does by bending it doesn't do by tipping
    // Let go, the ski or board has its own swing, and your legs no longer say how it is bent (recoil.js). `rigid` only says which end is meant.
    const spring = p.whip?.m ? { ...p.whip, share: board ? 1 : across } : null, arcUp = p.arcUp || 1;
    const plantedRise = Math.abs(Math.sin(angle)) * half * .76 + Math.sin(angle) * mid - .027 * half * Math.abs(rigid);
    // The two skis never stand quite the same: one rides a little higher than the other.
    // `dangling` is how far each ski is off the steel on its own. Nothing presses on that one, so it keeps the shape it was built with, and the other carries you.
    const hangs = p.dangling || FLAT, tilts = [1, -1].map((s, i) => stood.angle * (1 + .07 * s) * (1 - hangs[i])), leans = tilts.map((a, i) => stood.end < 0 ? mix(a, stood.angle * .9, hangs[i]) : a) /* on the tails both boots lean back alike, whether their ski is bent or not */, stands = tilts.map(a => standAt(a, stood.end));
    if (hangs[0] + hangs[1]) { const on = hangs[0] > hangs[1] ? 1 : 0; stands[1 - on] = { up: mix(stands[1 - on].up, stands[on].up, hangs[1 - on]), out: mix(stands[1 - on].out, stands[on].out, hangs[1 - on]) }; } // the hips are over the ski that is down
    // How high you stand over it comes from the press as your legs leave it, not from the swing, or the whole rider would bounce with it.
    const bends = [tilts, stood.end, p.contour, hangs.map(k => Math.max(k, p.hung || 0))], lie = spring && board ? p.rest || 0 : arc, restOf = () => lie ? boardRest(lie, -front * (angle + (p.pitch?.[0] || 0)), across) : 0; let rests = 0;
    if (spring && lie) { deflect(rigid, p.vibration, p.flexion, ...bends, lie); rests = restOf(); }
    deflect(spring ? spring.end * Math.max(1e-3, Math.abs(rigid)) : rigid, p.vibration, p.flexion, tilts, spring ? spring.end : stood.end, p.contour, hangs.map(k => Math.max(k, p.hung || 0)), arc, spring, arcUp);
    if (!spring) rests = restOf();
    const flatRise = mix(mix(plantedRise, Math.abs(Math.sin(angle)) * (board ? .31 : .225) * Math.abs(rigid), across),
      rests, clamp(Math.abs(lie) * 6)), rise = flatRise + (stands[0].up + stands[1].up) / 2;
    // feet: x y z pitch yaw roll
    const toe = board ? clamp(p.edge || 0, -1, 1) : 0, back_ = clamp(p.back || 0), ptc = p.pitch || [0, 0]; // toe is + on the toe edge, - on the heels
    const own = [1, -1].map((s, i) => board ? [0, rise + (p.heave || 0) + .12 * Math.abs(Math.sin(p.deck || 0)), 0, p.deck || 0, 0, -front * (angle + ptc[0])] : [s * (wide + (steps?.[i].x || 0)), flatRise + stands[i].up + (lift[i] || 0) + (steps?.[i].lift || 0), fz[i], angle + stood.end * leans[i] + (p.tips || 0) + ptc[i] + (steps?.[i].pitch || 0), s * ((steps?.[i].yaw || 0) - (p.wedge || 0)), (p.cross || 0) * (i ? 0 : 1) + s * ((steps?.[i].edge || 0) + (p.dig || 0)) + (p.cant || 0)]);
    // `tweak` is how far a grab is pushed past just holding on. It scales the turning of the body and the skis, not where they are.
    const push = p.tweak ?? 1, bone = n => n > 3 ? mix(.65, 1, push) : 1;
    const planted = own.map((f, i) => f.map((v, n) => blend(v, g => { const q = board ? g.B[n] * ([0, 4, 5].includes(n) ? flipX : 1) : g[i ? 'R' : 'L'][n]; return n < 3 ? q * size : q * bone(n); })));
    // The way round, for grabs that need one: nothing at rest or once the hand is on, all of it half way.
    const swerve = 4 * (1 - K); if (K && K < 1) for (const [g, w] of holds) if (g.by) planted.forEach((f, i) => f.forEach((v, n) => { f[n] = v + swerve * w * (board ? g.by.B[n] * ([0, 4, 5].includes(n) ? flipX : 1) : g.by[i ? 'R' : 'L'][n]) * (n < 3 ? size : 1); }));
    // On the way in and out of a grab the skis swing a little wide, so the shins pass each other: mostly the one no hand is on.
    if (!board && K) { const apart = clamp((planted[0][0] - planted[1][0]) / .1, -1, 1) * .025 * size * Math.sin(Math.PI * K), had = [0, 1].map(i => holds.reduce((v, [g, w]) => v + w * [g.hl, g.hr].some(h => h && h[0] === 'LR'[i]), 0)); planted[0][0] += apart * (1 - had[0] + had[1]); planted[1][0] -= apart * (1 - had[1] + had[0]); }
    // Down in the snow, crawling or strapping in, moves.js says where everything goes: `put.w` is how much of that you see.
    const put = p.put && p.put.w > .001 ? p.put : null, W = put ? put.w : 0; if (put && !put.stood) planted.forEach((f, i) => f.forEach((v, n) => { f[n] = mix(v, put.feet[i][n] * (n < 3 ? H : 1), W); }));
    // Skis can cross, but only one over the other: where they do, the higher one is lifted clear.
    if (!board && !one && K < 1 && !p.foot) {
      const [f, g_] = planted, let_ = 1 - K ** 8, ax = Math.sin(f[4]), az = Math.cos(f[3]) * Math.cos(f[4]), bx = Math.sin(g_[4]), bz = Math.cos(g_[3]) * Math.cos(g_[4]), den = ax * bz - az * bx;
      for (const end of [mid + half - .03, mid - half + .03]) { // side by side, tips and tails need room for their width
        const beside = f[0] - g_[0] + (ax - bx) * end, over_ = Math.abs(f[1] - g_[1] - Math.sin(f[3]) * end + Math.sin(g_[3]) * end), need = (.1 * Math.cos(Math.min(Math.abs(f[5]), Math.abs(g_[5]))) - beside) * clamp((beside + .06) / .06) * clamp((.06 - over_) / .03) * let_ / 2;
        if (need > 0) { f[0] += need; g_[0] -= need; } }
      if (Math.abs(den) > .02) { const dx = g_[0] - f[0], dz = g_[2] - f[2], u = (dx * bz - dz * bx) / den, v = (dx * az - dz * ax) / den, inside = Math.min(1, (half - Math.abs(u - mid)) / .12, (half - Math.abs(v - mid)) / .12);
        if (inside > 0) { const gap = f[1] - Math.sin(f[3]) * Math.cos(f[4]) * u - g_[1] + Math.sin(g_[3]) * Math.cos(g_[4]) * v, need = .05 - Math.abs(gap); if (need > 0) planted[gap >= 0 ? 0 : 1][1] += need * inside * let_; } }
    }
    // Standing on snow, the pose is solved the way a body has to do it. The ankle flexes only as far as the boot lets it, that
    // sets the knee, the knee sets the hips, and the back folds forward just enough to keep your weight over your feet.
    const stand = (1 - K) * (1 - clamp(p.float || 0));
    const ankleY = base + .07, hipY = mix(base + (L.thigh + L.shin) * (1 - .46 * cr) * .985, ankleY + (L.thigh + L.shin) * (.98 - .16 * cr - .3 * cr * cr), stand), midFoot = ((fz[0] + fz[1]) / 2 + (p.shift || 0)) * (1 - K), flexed = rad(board ? 12 + 27 * cr * onFeet.soft : Math.min(31 * onFeet.soft, 15 + 24 * cr * onFeet.soft));
    const kneeY = ankleY + L.shin * Math.cos(flexed), kneeZ = -.035 + L.shin * Math.sin(flexed), back = kneeZ - Math.sqrt(Math.max(.002, L.thigh ** 2 - clamp(hipY - kneeY, -L.thigh, L.thigh) ** 2));
    const hip0 = V((p.hipX || 0) * H * (1 - K), hipY + flatRise * .65, mix(-(.03 + .15 * cr) * H * (board ? .8 : 1), back, stand) + midFoot + toe * stand * (toe > 0 ? .085 : .075) * H + stand * ((p.drive || 0) * .075 - (p.sit || 0) * .02) * H), hold = p.push || p.skate ? .35 : 1;
    // Up on the nose the legs carry on almost straight out of the boots, so the hips end up high and over the bend in the skis.
    if (stood.end > 0 && stood.fold > .001) {
      const a = stood.angle, shin = a + .1, thigh = .03 + .2 * cr, y = base + .07;
      hip0.lerp(V(hip0.x, rise + .035 * Math.sin(a) + y * Math.cos(a) + L.shin * Math.cos(shin) + L.thigh * Math.cos(thigh),
        (fz[0] + fz[1]) / 2 - .035 * Math.cos(a) + y * Math.sin(a) + L.shin * Math.sin(shin) - L.thigh * Math.sin(thigh)), stood.fold * stand);
    } else if (stood.fold > .001) {
      // Back on the tail you lean against the boots and sit, with the hips far enough behind them to be over the bend. Pulling further back sinks them.
      const a = stood.angle, shin = a - .32 + .2 * stood.deep, y = base + .07, knee = -.035 * Math.cos(a) - y * Math.sin(a) - L.shin * Math.sin(shin);
      const over = (stands[0].out + stands[1].out) / 2 + (.1 + .06 * stood.deep) * H, sit = clamp((over + knee) / L.thigh, .5 + .1 * cr, .95), up = Math.sqrt(1 - sit * sit);
      hip0.lerp(V(hip0.x, rise - .035 * Math.sin(a) + y * Math.cos(a) + L.shin * Math.cos(shin) + L.thigh * up, (fz[0] + fz[1]) / 2 + knee - L.thigh * sit), stood.fold * stand);
    }
    /* Walking, the hips ride over the standing leg like the top of a wheel: as high as it is long when it is under you, lower with the feet apart. */
    if (p.march) { const long = (L.thigh + L.shin * .82) * (1 - .05 * p.march) - .01; let top = 9; planted.forEach((f, i) => { const c = Math.cos(f[3]), n = Math.sin(f[3]), y = f[1] + (base + .16) * c + .035 * n, z = f[2] + (base + .16) * n - .035 * c, x = Math.abs(f[0]) - R.hipW, far = Math.hypot(z - hip0.z, x), k = lift[i] > .12 ? .06 : 0; top = Math.min(top, y + k + Math.sqrt(Math.max(.05, long * long - far * far))); }); hip0.y = Math.min(hip0.y, top); }
    // Standing tall in the air (form.js): `long` is how nearly straight the legs are, whatever stance the feet are in.
    if (p.long && K < 1) { const leg = (L.thigh + L.shin * .82) * .992, x = wide - R.hipW, y = base + .16; hip0.z += (midFoot - .01 * H - hip0.z) * p.long * (1 - K); hip0.y = mix(hip0.y, y + Math.sqrt(Math.max(.05, leg * leg - x * x - (hip0.z - midFoot + .035) ** 2)), p.long * (1 - K)); }
    if (put) hip0.lerp(V(put.hip[0] * H, put.hip[1] * H, put.hip[2] * H), W);
    const legsZ = .2 * (kneeZ + back) / 2 + .1 * (kneeZ - .035) / 2, armsZ = .1 * (.17 + .12 * (p.tuck || 0)) * H, upright = Math.asin(clamp((.068 + .03 * (p.tuck || 0) - legsZ - armsZ - .68 * back) / (.68 * .64 * L.torso), .08, .94));
    // in the air the hips stay put and the legs fold up under them
    body.position.y = (p.float || 0) * (pivot - hipY - .05 * H) + (p.up || 0);
    const lean0 = mix(mix((.12 + .72 * Math.min(1, cr)) * (board ? .72 : 1), upright * hold + (1 - hold) * .35, stand), stood.end > 0 ? 1.06 : .44 - .16 * stood.deep, stood.fold * stand) + blend((p.lean || 0) - stand * (toe > 0 ? .46 * toe : .16 * toe) - .1 * back_, g => g.lean || 0) - stand * (.06 * (p.drive || 0));
    const leanR = p.real ? mix(lean0, p.real.lean, p.real.w * (1 - K)) : lean0, leanA = put ? mix(leanR, put.lean, W) : leanR, twist0 = blend(p.twist || 0, g => (g.twist || 0) * flipX * bone(4)), twist = put ? mix(twist0, put.twist, W) : twist0, roll0 = blend((p.tilt || 0) * (1 - .7 * (stood.end > 0) * stood.fold * stand), g => (g.tilt || 0) * flipX * bone(4)), // folded right over, a side bend would swing the chest round instead
      roll = put ? mix(roll0, put.tilt, W) : roll0, swivel = holds.reduce((v, [g, w]) => v + w * (g.hips || 0) * flipX * bone(4), 0) + (put ? (put.hips || 0) * W : 0), dropped = put ? (put.drop || 0) * W : 0,
      look = mix(clamp((p.look || 0) - .8 * K * (twist - (p.twist || 0)), -1.35, 1.35), put ? put.look : 0, W), free = 1 - K, hung = clamp(p.float || 0);
    aim.lean = leanA; aim.twist = twist; aim.tilt = roll; aim.look = look; aim.K = K; aim.push = p.push || p.reach || 0; aim.hung = hung;
    /* Everything from here on is solved twice when the rider is moving: once for the exact pose, then again with the looseness added. */
    solve = slack => {
    const o = slack || STILL, live = slack && tick > 0, soft = live && (!W || (p.aloft || put.stood) && !put.limp), up_ = p.aloft ?? (hung > .01 ? hung : 0), feet = planted.map((f, i) => { const m = melts[i]; if (live && !soft) { m.foot.reset(); m.turn.reset(); } if (!up_) { m.foot.hush(); m.turn.hush(); } const a = soft ? m.foot.follow(f[0], f[1], f[2], tick, true) : NONE, b = soft ? m.turn.follow(f[3], f[4], f[5], tick, true) : NONE; return f.map((v, n) => v + (n < 3 ? a[n] : b[n - 3]) * up_ * (1 - K * K) + (n < 3 ? [o.foot[i].x, o.foot[i].y, o.foot[i].z][n] * hung * free : n === 3 ? o.dangle[i] * hung * free : 0)); });
    const hip = hip0.clone().addScaledVector(o.hip, free * (1 - hung)); if (soft) hip.addScaledVector(swingA.fromArray(melts.hip.follow(hip0.x, hip0.y, hip0.z, tick, true)), 1 - K * K); else if (live) melts.hip.reset();
    const lean = leanA + o.lean * free, turned = twist + o.twist * free, tip = roll + o.tilt * free; hipAt.copy(hip);
    trunk.compose(hip, q.setFromEuler(bent.set(lean, turned, tip)), ONE); // the straight line from hips to neck, which the arms are placed by
    /* The back is a curve, not a plank. The pelvis stays with the legs and follows only part of the way, each part above bends a little
       further, and the chest goes past the line so the shoulders end up where the pose wants them. Low down it bends, higher up it twists. */
    stem.copy(hip);
    BACK.forEach(([n, k, turn], i) => {
      bent.set(lean * (.62 + .62 * k), mix(turned * .3 * (1 - K) + swivel, turned, turn), tip * (.45 + .9 * k) + ((p.sway || 0) - dropped) * (1 - k));
      if (i) stem.add(swingD.set(0, (SPINE[i] - SPINE[i - 1]) * L.torso, 0).applyQuaternion(bones[last].quaternion));
      last = n; bones[n].position.copy(stem); bones[n].quaternion.setFromEuler(bent);
    });
    torso.rotation.copy(bent); torso.position.copy(stem).sub(swingD.set(0, SPINE[3] * L.torso, 0).applyQuaternion(torso.quaternion)); bones[1].position.copy(torso.position);
    head.rotation.set(clamp(-lean * .96, -1.05, .8) + mix(p.nod || 0, put ? put.nod : 0, W) - o.nod, look + o.look, -tip * .8 + 2 * (p.level || 0) * (1 - K) + (put ? (put.cock || 0) * W : 0));
    head.updateMatrix(); neckBend.value.copy(head.matrix).invert().multiply(upright_);
    { const b = bones[12]; b.quaternion.copy(torso.quaternion).multiply(head.quaternion); b.position.copy(head.position).applyQuaternion(torso.quaternion).add(torso.position).sub(swingD.set(0, head.position.y - L.torso, 0).applyQuaternion(b.quaternion)); }
    torso.updateMatrix(); chestTurn.copy(torso.quaternion).invert();
    const at = (x, y, z) => V(x, y, z).applyMatrix4(trunk), arm = L.up + L.fore - .004;
    // The shoulder blade slides on the ribs, so the shoulder goes with the hand: forward and down on a long reach, up when the arm lifts.
    const shoulder = (s, to) => { const at_ = V(s * R.sh * 1.12, L.sho, 0).applyMatrix4(torso.matrix); if (to) { const v = girdle.subVectors(to, at_), far = ease((v.length() / arm - .45) / .55); v.normalize().applyQuaternion(chestTurn);
        at_.add(v.set(-s * .008 * Math.max(0, v.z) * far, .026 * Math.max(0, v.y + .25) * far - .01 * Math.max(0, -v.y - .5) * far, (v.z > 0 ? .024 : .012) * v.z * far).multiplyScalar(H).applyQuaternion(torso.quaternion)); }
      return at_.addScaledVector(o.hand[s > 0 ? 0 : 1], .16 * free); };
    { const drop = dropped - (p.level || 0) * (1 - K); side.set(R.hipW * Math.cos(swivel), -R.hipW * Math.sin(drop), -R.hipW * Math.sin(swivel)); } // leaning into a turn the hip joints tip with the pelvis
    // On a mono board both boots are screwed to the same thing, so whatever moves one moves the other: the middle of the two is where the board is.
    const join = () => { const [a, b] = feet, m = a.map((v, n) => (v + b[n]) / 2); way_.setFromEuler(wayE.set(m[3], m[4], m[5])); feet.forEach((f, i) => { together.set(i ? -APART : APART, 0, 0).applyQuaternion(way_); f[0] = m[0] + together.x; f[1] = m[1] + together.y; f[2] = m[2] + together.z; f[3] = m[3]; f[4] = m[4]; f[5] = m[5]; }); };
    const setFeet = () => { if (one && !p.foot) join(); boots.forEach((G, i) => { const s = i ? -1 : 1, f = feet[i];
      G.rotation.set(f[3], f[4], f[5]); G.position.set(f[0], f[1], f[2]);
      if (board) { const at = bowAt(s * wide, arc, arcUp); G.position.add(V(at[0], at[1], 0).applyQuaternion(G.quaternion)); if (!i) { deck.position.set(f[0], f[1], f[2]); deck.quaternion.copy(G.quaternion); } if (at[2]) G.quaternion.multiply(q.setFromAxisAngle(swingD.set(0, 0, 1), at[2])); G.quaternion.multiply(q.setFromAxisAngle(UP, s * angled[s === front ? 0 : 1])); }
      // Skating along with one foot out: that boot goes where it likes and its binding stays on the board.
      if (board) { const out = p.free && s === -front ? p.free : null; if (out) { if (out.w > .02) binds[i].geometry.userData.open?.(clamp(out.w * 3)); G.updateMatrix(); strapped.copy(G.matrix); G.position.lerp(swingD.set(out.x * front * H, out.y * H, out.z * H), out.w); G.quaternion.slerp(q.setFromAxisAngle(UP, front * out.yaw), out.w); G.updateMatrix(); binds[i].matrixAutoUpdate = false; binds[i].matrix.multiplyMatrices(unbound.copy(G.matrix).invert(), strapped); binds[i].matrixWorldNeedsUpdate = true; loosed = i; } else if (loosed === i) { loosed = -1; binds[i].matrixAutoUpdate = true; } }
      G.updateMatrix(); }); };
    // Stepping into bindings that lie in the snow, or just out of them: the boot goes to its own binding, toe or heel first, the way that kind works.
    const intoThem = () => { if (p.foot && into.on && (into.w[0] > .001 || into.w[1] > .001)) boots.forEach((G, i) => { const w = into.w[i]; if (w < .001) return;
      intoM.copy(body.matrixWorld).invert().multiply(into.at[i]).decompose(swingD, q, swingC); const tip = (isBoard ? onFeet.bind === 'cleat' ? -.22 : 0 : .3) * (1 - into.shut[i]);
      swingD.y += .1 * Math.sin(Math.PI * w) + .15 * Math.abs(Math.sin(tip)); G.position.lerp(swingD, w); G.quaternion.slerp(q.multiply(intoQ.setFromAxisAngle(swingC.set(1, 0, 0), tip)), w); G.updateMatrix(); }); };
    // where a hand belongs for grab g: s is +1 left, -1 right
    const spot = (g, s) => {
      if (board) { const h = s === front ? g.front : g.back; if (!h) return null; deck.updateMatrix(); return [V(front * (h[1] * holdAt + plankOf.ahead), .02 + shape.lift(front * h[1] * ofHalf), h[0] * shape.wide(front * h[1] * ofHalf) / 2).applyMatrix4(deck.matrix), 0]; }
      const h = s > 0 ? g.hl : g.hr; if (!h) return null; const i = h[0] === 'L' ? 0 : 1; return [V(one ? (i ? -1 : 1) * ((h[1] ? shape.wide(h[2] * ofHalf) / 2 : 0) - APART) : (i ? -1 : 1) * h[1] * shape.wide(h[2] * ofHalf) / 2, .02 + shape.lift(h[2] * ofHalf), h[2] * holdAt + mid).applyMatrix4(boots[i].matrix), i];
    };
    /* How a hand takes hold of an edge. It comes in the way the arm does, anywhere from down the outside, palm to the edge, to straight across
       the top, palm down. The fingers hook under, slanted if the arm is, and the thumb stays on top. Returns the turn of the hand, or null if this hand holds nothing. */
    const clasp = (s, from, to = claspQ) => {
      let some = 0; edgeOut.set(0, 0, 0); edgeUp.set(0, 0, 0);
      for (const [g, w] of holds) { const h = board ? s === front ? g.front : g.back : s > 0 ? g.hl : g.hr; if (!h) continue; some += w; const i = h[0] === 'L' ? 0 : 1, turned = board ? deck.quaternion : boots[i].quaternion;
        const along = board ? front * h[1] : h[2], rise = steep(along * ofHalf), end = board && !h[0]; // the ends curve up, and the hand turns with them
        edgeOut.add(swingC.set(...(board ? end ? [front * Math.sign(h[1]), Math.abs(rise), 0] : [0, 0, h[0]] : [(i ? -1 : 1) * (one ? Math.abs(h[1]) : h[1]), 0, 0])).normalize().applyQuaternion(turned).multiplyScalar(w)); edgeUp.add(swingC.set(...(board ? [-rise, 1, 0] : [0, 1, -rise])).normalize().applyQuaternion(turned).multiplyScalar(w)); }
      if (!some || edgeOut.lengthSq() < 1e-4) return null; edgeOut.normalize(); edgeUp.addScaledVector(edgeOut, -edgeUp.dot(edgeOut)).normalize();
      const come = Math.atan2(from.dot(edgeOut), -from.dot(edgeUp)), under = ease((Math.abs(come) - 2) / 1.14), a = mix(clamp(come, -.2, 1.7), .75, under), c = Math.cos(a), d = Math.sin(a);
      bx.copy(edgeOut).multiplyScalar(c).addScaledVector(edgeUp, d).multiplyScalar(s); by.copy(edgeUp).multiplyScalar(c).addScaledVector(edgeOut, -d); bz.crossVectors(bx, by); const slant = clamp(-Math.atan2(from.dot(bz), Math.max(.15, -from.dot(by))), -.75, .75); swingC.copy(by); by.multiplyScalar(Math.cos(slant)).addScaledVector(bz, Math.sin(slant)); bz.crossVectors(bx, by); return to.setFromRotationMatrix(M4.makeBasis(bx, by, bz));
    };
    setFeet(); intoThem();
    for (let n = 0; n < 6 && holds.length; n++) { // bring the equipment to the hand
      const pull = [V(), V()], count = [0, 0];
      for (const s of [1, -1]) for (const [g, w] of holds) { const t = spot(g, s); if (!t) continue; const v = V().subVectors(shoulder(s, t[0]), t[0]), far = v.length() - arm * .985; if (far > 0) { pull[t[1]].addScaledVector(v.normalize(), far * w * w); count[t[1]]++; } }
      if (!count[0] && !count[1]) break;
      (board ? [0, 1] : [0, 1]).forEach(i => { const v = pull[board ? 0 : i]; feet[i][0] += v.x; feet[i][1] += v.y; feet[i][2] += v.z; });
      setFeet();
    }
    // A hand is a hand's length long, so what it holds hangs that much further from the wrist. Each hand lowers its own ski, or both if it is the only one.
    if (K > .02 && holds.length) { const off = [V(), V()], n = [0, 0];
      for (const s of [1, -1]) if (!busy[s > 0 ? 0 : 1]) for (const [g, w] of holds) { const t = spot(g, s); if (t && clasp(s, swingB.subVectors(t[0], shoulder(s, t[0])).normalize())) { off[t[1]].add(swingC.set(s * EDGE[0] * H, EDGE[1] * H, EDGE[2] * H).applyQuaternion(claspQ).multiplyScalar(w)); n[t[1]] += w; } }
      const [a, b] = off.map((v, i) => n[i] ? v.multiplyScalar(glide((through(K) - .15) / .85) / Math.max(n[i], K)) : null); [a || b, b || a].forEach((v, i) => { if (v) { feet[i][0] += v.x; feet[i][1] += v.y; feet[i][2] += v.z; } }); setFeet(); }
    // No leg gets longer than it is: what it can't reach comes up to it, and the arm holding on bends instead.
    if (K > .02 && holds.length) for (let n = 0; n < 3; n++) { const back = [0, 1].map(i => { const v = hipJoint(i).sub(V(0, base + .16, -.035).applyMatrix4(boots[i].matrix)), d = v.length(); return v.multiplyScalar(Math.max(0, 1 - (L.thigh + L.shin * .82) * 1.07 / d) * glide((through(K) - .1) / .7)); });
      if (back[0].lengthSq() + back[1].lengthSq() < 1e-8) break; if (board) back[0].add(back[1]), back[1] = back[0]; back.forEach((v, i) => { feet[i][0] += v.x; feet[i][1] += v.y; feet[i][2] += v.z; }); setFeet(); }
    [0, 1].forEach(i => { const s = i ? -1 : 1, h = hipJoint(i), an = V(0, base + .16, -.035).applyMatrix4(boots[i].matrix); touch.leg[i] = an.distanceTo(h) / (L.thigh + L.shin * .82);
      const k = joint(h, an, L.thigh, L.shin * .82, turning(i, put, h, an, V(s * ((board ? .5 : .16 - .1 * back_ - .7 * Math.abs(p.wedge || 0)) + holds.reduce((v, [g, w]) => v + w * ((g.open ? g.open[board && flipX < 0 ? 1 - i : i] : 0) + (g.by ? swerve * g.by.open[board && flipX < 0 ? 1 - i : i] : 0)), 0)), .1 + (board ? 1.1 * K : 0), 1).lerp(swingD.set(0, .3, 1).applyQuaternion(boots[i].quaternion), board ? 0 : .45 * K).lerp(swingD.set(s * .3, 1, .25), put ? put.knee * W : 0).lerp(swingD.set(s, .3, .25), put?.splay ? put.splay[i] * W : 0).lerp(put?.bend ? toward(put.knees[i], h, an, .035) : swingD, put?.bend || 0).lerp(swungKnee(h, an, s, Math.max(0, (put?.swing || 0) - 1), put?.over || 0), Math.min(1, put?.swing || 0))).addScaledVector(o.knee[i], 5 - 4.6 * Math.max(K, W))); if (live) { const c = swingA.subVectors(an, h).normalize(), d = swingB.subVectors(k, h); d.addScaledVector(c, -d.dot(c)); if (d.lengthSq() > 1e-6) { d.normalize(); const m = melts[i].knee.follow(d.x, d.y, d.z, tick, true); if (m[0] || m[1] || m[2]) k.copy(joint(h, an, L.thigh, L.shin * .82, d.add(swingC.fromArray(m)))); } }
      const foot = V(0, base + .07, -.035).applyMatrix4(boots[i].matrix), ahead = V().subVectors(k, h.clone().lerp(foot, .5)); if (ahead.z < .02) ahead.z = .02;
      const toe = V(0, 0, 1).applyQuaternion(boots[i].quaternion); ahead.normalize().lerp(toe, .35);
      if (!i) tuck.value = 0; tuck.value += .5 * ease((.3 + V().subVectors(k, h).normalize().dot(V(0, 1, 0).applyQuaternion(bones[0].quaternion))) / .7); setBone(2 + i, h, k, ahead); setBone(4 + i, k, foot, ahead); knees[i].copy(k); feetAt[i].copy(foot);
      if(overlay?.layer.visible){
        const pts=overlay.points;
        pts[i].position.copy(shoulder(s));pts[i+2].position.copy(h);
        pts[i+4].position.copy(k);pts[i+6].position.copy(foot);
      } });
    if(overlay?.layer.visible){
      const pts=overlay.points;
      overlay.bars.forEach((bar,i)=>{
        const a=pts[i<2?2*i:i].position,b=pts[i<2?2*i+1:i+2].position;
        place(bar,a,b);bar.scale.y=a.distanceTo(b);
      });
    }
    const flap = p.arms ?? .35, held = [false, false], load_ = p.haul ?? null; carry_ = p.carry; stickHand = stick ? stick.poleHand || 1 : 0; bearer = load_ === null ? -1 : bears(p.carry); swapPoles = !!stick;
    packs.forEach(x => { if (bearer < 0) x.removeFromParent(); else if (!x.parent) body.add(x); }); if (bearer >= 0) bearIt(load_, carry_, at);
    [0, 1].forEach(i => {
      const s = i ? -1 : 1;
      // Hands rest low and in front, elbows out and bent, one always a little ahead of the other. Nobody relaxed holds both arms the same.
      const lead = board ? (s === front ? 1 : -1) : 0, uneven = s * .5;
      let to = p.foot ? at(s * (R.sh + (.035 + .17 * flap) * H), L.torso * (-.07 + .6 * flap) + uneven * .012 * H, .045 * H)
        : board ? at(s * (R.sh + (.045 + .05 * flap + .15 * flap * flap + .035 * lead) * H), L.torso * (.1 + .11 * lead + .15 * flap + .5 * flap * flap), (.1 + .035 * lead - .06 * flap - .05 * Math.min(0, toe) - .05 * Math.max(0, toe)) * H)
        : at(s * (R.sh + (.03 + .05 * flap + .18 * flap * flap) * H), L.torso * (.28 + .1 * flap + .36 * flap * flap) + uneven * .03 * H, (.2 - .1 * flap * flap + uneven * .025) * H);
      // Balanced on one end the arms go out wide: on the nose with one ahead and one trailing, on the tail both reaching forward against the hips.
      const out = stood.fold * stand * (1 - clamp(p.reach || 0)); if (out) to.lerp(at(s * R.sh * 1.12, L.sho, 0).add(stood.end > 0 ? swingD.set(s * .255 * H, (-.075 + .035 * s) * H, (.03 + .05 * s) * H) : swingD.set(s * .19 * H, (-.09 + .045 * s) * H, (.14 + .035 * s + .03 * stood.deep) * H)), out);
      if (back_) { // riding backwards: the shoulder you look over opens and that hand hangs low beside the hip, a little behind. The other stays in front of you.
        const near = s * (p.over || 1) > 0, sway_ = .05 * (p.turnBack || 0) * s;
        to.lerp(near ? at(s * (R.sh + (.055 + .1 * flap) * H), L.torso * (.02 + .3 * flap * flap), (-.13 + sway_) * H) : at(s * (R.sh + (.075 + .1 * flap) * H), L.torso * (.12 + .3 * flap * flap), (.12 + sway_) * H), back_ * .94 * (1 - out));
      }
      // A hanging arm points at the ground, not along the back, however far the rider is folded over.
      if (p.hang) to.lerp(at(s * R.sh * 1.12, L.sho, 0).add(swingD.set(s * ((board && s === front ? .05 : .09) + .25 * (p.spread || 0)) * H, (-.28 + .16 * (p.spread || 0)) * H, (!board ? .07 + s * .02 : s === front ? .06 : .015) * H)), p.hang);
      // Arms out on steel, measured from the shoulder in body heights.
      const out_ = p.hands?.[i]; if (out_) to.lerp(at(s * R.sh * 1.12, L.sho, 0).add(swingD.set(s * out_.x * H, out_.y * H, out_.z * H)), out_.w * (1 - K));
      if (p.drape || p.sweep) {
        const bias = s * (p.drape || 0), sweep = s * (p.sweep || 0);
        to.y += H * (.075 * bias - .034 * sweep);
        to.z += H * (.083 * bias + .055 * sweep);
        to.x += s * H * (.042 * Math.abs(bias) + .034 * Math.abs(sweep));
      }
      const sticks_ = !board && o.poles; // you stand tall, so the hands that carry poles ride a touch lower: that keeps the tips on the snow
      // Hands in a carve, measured from the shoulder. `ready` carries poles in front, `loose` has none to carry, `glide` is a snowboarder's.
      const tiltS = Math.sin(p.slope || 0), tiltC = Math.cos(p.slope || 0), carving = (n, x, y, z) => { if (n > .001) to.lerp(at(s * R.sh * 1.12, L.sho - (sticks_ ? .03 : .012) * H, 0).add(swingD.set((s * x * tiltC - y * tiltS) * H, (y * tiltC + s * x * tiltS) * H, z * H)), n); }, inside = s * (p.turnSide || 0);
      carving(p.ready || 0, .18 - .01 * inside, -.15 + .03 * inside, .17 + .01 * inside); // the hand on the inside is higher and further ahead, the outside one low over its ski
      carving(p.loose || 0, .16 - .02 * inside, -.19 + .03 * inside, .13 + .01 * inside);
      if (board && p.glide) lead > 0 ? carving(p.glide, .19, -.14, .06) : toe > 0 ? carving(p.glide, .11, -.2, .1) : carving(p.glide, .19, -.13, -.02);
      const live_ = p.live?.[i]; if (live_) carving(live_.w * (1 - K), live_.x, live_.y, live_.z); // alive.js
      const low_ = p.drag?.[i]; if (low_) to.lerp(at(s * R.sh * 1.12, L.sho, 0).add(swingD.set(s * low_.x * H, low_.y * H, low_.z * H)), low_.w); // down on the snow, laid right over
      const flung = p.fling?.[i]; if (flung) to.lerp(at(s * R.sh * 1.12, L.sho, 0).add(swingD.set(s * flung.x * H, flung.y * H, flung.z * H)), flung.w); // thrown up over the head, or out low against it
      if (p.throw) { to.y += s * p.throw * .13 * H; to.x += s * .03 * H * Math.abs(p.throw); to.z -= s * p.throw * .06 * H; }
      if (p.wind) { const [a, b, c, d] = handOf(p.wind, s === p.wind.way, board); to.lerp(at(s * (R.sh * a + b * H), L.torso * c, d * H), p.wind.w * (1 - (p.wind.low?.[i] || 0))); } // takeoff.js
      if(p.counter){
        to.y+=s*p.counter*.11;
        to.z-=p.counter*H*(.12+s*.035);
        to.x+=s*Math.abs(p.counter)*.07;
      }
      // Arms swing back to load and up through the pop, and drop when the snow comes up.
      if(p.balance){
        to.y+=s*p.balance*.12*H;
        to.z-=s*p.balance*.10*H;
      }
      if (p.swing) { const swung = p.swing * (1 - .75 * (p.hang || 0)); to.y += .12 * H * swung; to.z += (swung > 0 ? .08 : .13) * H * swung; }
      // Nothing to do with it: the arm hangs loose, lies on the thigh, carries a pole or goes behind the back (easy.js).
      const loose_ = p.easy; if (loose_) {
        const v = loose_.sway[i], from = at(s * R.sh * 1.12, L.sho, 0), spot = swingC.set(0, 0, 0), add = (w, x, y, z) => { if (w > .001) spot.addScaledVector(swingD.set(x, y, z), w); }, reach_ = L.up + L.fore;
        // Down is the snow's down: leaned into a turn, the arms hang beside you, not into your lap.
        const near = (w, x, y, z) => add(w, from.x + x * tiltC - y * tiltS, from.y + y * tiltC + x * tiltS, from.z + z);
        near(loose_.hang, s * .03 * H + v[0] * H, -.95 * reach_ + v[1] * H, .015 * H + v[2] * H);
        near(loose_.square, s * .08 * H + v[0] * H, -L.up * .98 - .04 * H + v[1] * H, L.fore * .82 + v[2] * .5 * H);
        if (loose_.thigh > .001) { const h_ = hipJoint(i), k_ = knees[i]; swingB.subVectors(k_, h_).normalize(); swingA.set(s * .35, .8, .5); swingA.addScaledVector(swingB, -swingA.dot(swingB)).normalize(); swingD.copy(h_).lerp(k_, .78).addScaledVector(swingA, .062 * H); add(loose_.thigh, swingD.x, swingD.y + v[1] * .3 * H, swingD.z + v[2] * .3 * H); }
        if (loose_.behind > .001) { const b = at(s * .02 * H, L.torso * (.1 + s * .015), -(.122 + s * .01) * H); add(loose_.behind, b.x, b.y, b.z); }
        to.lerp(spot, loose_.w * (1 - K));
      }
      // Something small to do with this hand (habits.js): the goggles, a cuff, a knee, a fist in the air.
      const own = p.habit?.[i]; if (own) {
        if (own.w > .002) { const v = spotOn([own.x, own.y, own.z], s, leanA, twist), m = at(0, L.sho, 0); to.lerp(swingD.set(m.x + v[0] * H, m.y + v[1] * H, m.z + v[2] * H), own.w * (1 - K)); }
        if (own.knee > .002) { const h_ = hipJoint(i), k_ = knees[i]; swingB.subVectors(k_, h_).normalize(); swingA.set(s * .25, .8, .5); swingA.addScaledVector(swingB, -swingA.dot(swingB)).normalize(); to.lerp(swingD.copy(h_).lerp(k_, .92).addScaledVector(swingA, .07 * H), own.knee * (1 - K)); }
        if (own.boot > .002) to.lerp(swingD.copy(boots[i].position).add(swingB.set(s * .07 * H, .2 * H, .04 * H)), own.boot * (1 - K));
        to.x += (s * own.sx * Math.cos(twist) + own.sz * Math.sin(twist)) * H * (1 - K); to.y += own.sy * H * (1 - K); to.z += (own.sz * Math.cos(twist) - s * own.sx * Math.sin(twist)) * H * (1 - K);
      }
      const plant = p.plant ? p.plant[i] : 0; if (plant) to.addScaledVector(at(s * .02 * H, .01 * H, .11 * H).sub(hip), plant);
      const work = strokes?.[i], planted_ = work ? work.on * p.push * (1 - back_) : 0, tall_ = H / 1.78; // poling.js says where the hand and the tip are
      if (p.push) {
        const swing=(p.beat+1)*.5, a=at(s*R.sh*(1.5-.2*swing),L.torso*(.12+.4*swing),H*(.36-.2*swing)); // backwards you plant in front of your toes and push yourself away
        if (work) a.lerp(swingD.set(s*Math.max(mix(.29,.25,work.on)*tall_+s*(p.hipX||0)*H*.6,s*knees[i].x+.075*H),work.y*tall_,work.z*tall_),1-back_);
        to.lerp(a,p.push);
      } else if(p.skate) to.z-=s*p.skate*mix(.32,.1,back_);
      if (poles[i] && back_ && p.tuck) { const k = p.tuck * back_ * H; to.x += s * .05 * k; to.y += .03 * k; } // tucked backwards, the hands stay outside the knees so the poles have room
      if (p.reach) to.lerp(V(s * (wide + .05), base + .2, .05), p.reach);
      if (K) { // the free arm is thrown up and back, against the grab
        // The legs come up first, then the hand goes round the outside of the knee and down to the ski. Letting go runs the other way.
        const H1 = glide((through(K) - .1) / .9), bow = Math.sin(Math.PI * H1), rest = to.multiplyScalar(1 - H1); let miss = 0; held[i] = holds.some(([g]) => spot(g, s));
        for (const [g, w] of holds) { const t = spot(g, s); rest.addScaledVector(t ? t[0] : g.reach ? at(s * (R.sh + g.reach[+(s < 0)][0] * H), L.torso * g.reach[+(s < 0)][1], g.reach[+(s < 0)][2] * H) : g.free ? at(s * (R.sh + .27 * H), L.torso * g.free, -.03 * H) : at(s * (R.sh + (g.arm || FREE[+board])[0] * H), L.torso * (g.arm || FREE[+board])[1], (g.arm || FREE[+board])[2] * H), w / K * H1); if (t) { const b = g.by?.hand || AROUND; rest.add(swingD.set(s * b[0], b[1], b[2]).multiplyScalar(bow * w * H).applyQuaternion(torso.quaternion)); } if (t) miss += w * Math.max(0, t[0].distanceTo(shoulder(s, t[0])) - arm); }
        touch.gap[i] = miss;
        if (p.past && !held[i]) to.lerp(at(s * R.sh * 1.12, L.sho, 0).add(swingD.set(s * .13 * H, .45 * H, -.03 * H)), p.past); // upside down on a grab: the other arm goes long past the head
      } else touch.gap[i] = 0;
      // An arm up between you and what you are about to brush past.
      if (p.guard?.[i]) to.lerp(at(s * R.sh * 1.15, L.torso * 1.02, .2 * H), p.guard[i]);
      if (p.whip?.[i]) to.lerp(at(s * (R.sh + .1 * H), L.torso * 1.55, .05 * H), p.whip[i]);
      if (put) to.lerp(swingD.set(put.hands[i][0] * H, put.hands[i][1] * H, put.hands[i][2] * H), W);
      const glove = !held[i] && p.glove?.[i] || null; if (glove) to.lerp(at(s * R.sh * 1.05, L.sho, 0).add(swingD.set(s * glove.x * H, glove.y * H, glove.z * H)), glove.w); // straight at a lens
      if (p.toss?.s === s) to.lerp(at(s * (R.sh + p.toss.at[0] * H), L.torso * p.toss.at[1], p.toss.at[2] * H), p.toss.w); // throwing a snowball
      if (busy[i]) { // this arm carries the camera: half stretched the way the pole points, whatever the other one is doing
        const x = stick.poleX, y = stick.poleY, z = stick.poleZ; swingD.set(x, y - .42 + .2 * Math.max(0, y), Math.max(z, -.12) + .22).normalize();
        const far = stick.cell ? (swingD.set(x, y, z).normalize(), clamp(stick.poleLen, .3, .97)) : .66 + .16 * Math.max(0, y); // a phone goes straight where the arm points
        to.lerp(swingC.copy(swingD).multiplyScalar(arm * far).add(shoulder(s)), busy[i]); held[i] = false; touch.gap[i] *= 1 - busy[i];
      }
      if (boom && boom.k[i]) { const low = boom.way !== 'high', k = boom.k[i]; // the weight pulls the arm down straight beside the leg, or the hand steadies it on the shoulder
        if (low) { const hang_ = at(s * R.sh * 1.12, L.sho, 0).add(swingD.set(s * (board ? .1 : .085) * H, -.3 * H, (board ? .05 : .015) * H)); if (put) hang_.lerp(to, .15); if (!board) { hang_.z = Math.min(hang_.z, hipAt.z + .1 * H); hang_.x = s * Math.max(s * hang_.x, s * knees[i].x + .1 * H, s * hipAt.x + .17 * H); } hang_.y = Math.max(hang_.y, DROP + BOX.y + .06 + Math.abs(Math.sin(p.slope || 0)) * .2); to.lerp(hang_, k); }
        else { perchAt(at, s); to.lerp(perchHand(to_), k); } held[i] = false; touch.gap[i] *= 1 - k; }
      if (bearer >= 0 && gripK[i]) to.lerp(grips[i], gripK[i] * (1 - busy[i]));
      // An elbow only folds one way: back when the arm hangs, down when it reaches out. Without that it can flip as the hand swings past the hip. The loose swing (`o.elbow`) stays smaller than that pull, or in a fast spin it wins and the elbow jumps across.
      // A hand that meets somebody else's (meet.js) goes to that spot and turns to it. The palm or the knuckles get there, so the wrist stays behind.
      // One that stands on something lies flat on it, its fingers pointing on past the elbow and mostly to `flat.out`.
      const pinned = (put?.pin?.[i] || 0) * W, met = put?.meet?.[i] || (pinned && put.flat ? { at: to.clone(), turn: flatOn(s, to, elbows[i], put.flat), w: pinned } : null), join_ = met ? met.w * (1 - busy[i]) : 0, own_ = met && to.clone();
      const meeting = turned => swingC.copy(met.fist ? meetAt[i].fist : meetAt[i].palm).applyQuaternion(turned).negate().add(met.at).sub(own_).multiplyScalar(join_).add(own_);
      if (met) to.copy(meeting(met.turn));
      // On its way up to the face a hand goes round the front of its own shoulder, not through it.
      if (p.lofty && !busy[i]) { const v = swingB.subVectors(to, shoulder(s, to)).divideScalar(H), near_ = Math.exp(-v.lengthSq() / .0081) * (1 - pinned) * (1 - ease((v.y - .01) / .07)) * (1 - K); if (near_ > .002) to.addScaledVector(swingC.set(s * .45, 0, 1).applyQuaternion(torso.quaternion), .13 * H * near_); }
      if (held[i]) to.lerp(reach(shoulder(s, to), to, arm), 1 - glide((through(K) - .3) / .58)); // the arm is only so long, and it leaves that end smoothly
      if (live) { const l = swingA.copy(to).sub(torso.position).applyQuaternion(chestTurn), m = melts[i].hand.follow(l.x, l.y, l.z, tick, true), let_ = (1 - planted_) * (1 - join_) * (1 - pinned) /* exactly there, never a moment late */ * (1 - busy[i]) * (boom ? 1 - boom.k[i] : 1) * (held[i] ? 1 - glide((through(K) - .3) / .58) : 1) * (bearer < 0 ? 1 : 1 - gripK[i]); to.add(swingA.set(m[0], m[1], m[2]).applyQuaternion(torso.quaternion).multiplyScalar(let_)); }
      to.addScaledVector(o.hand[i], free * (1 - planted_) * (1 - join_) * (1 - pinned)); const sh = shoulder(s, to), taking = held[i] ? glide((through(K) - .3) / .58) * (1 - busy[i]) : 0, boomed = boom ? boom.k[i] * (boom.way === 'high' ? 1 : 0) : 0;
      // The wrist stays back so that the fingers are what reaches the edge. Where it goes depends on how far it can turn, so it takes a few tries.
      const edge = to.clone(), back = to_ => to_.copy(edge).sub(swingC.set(s * EDGE[0] * H, EDGE[1] * H, EDGE[2] * H).applyQuaternion(claspQ).multiplyScalar(taking)); let e;
      if (taking && clasp(s, swingC.subVectors(to, sh).normalize().clone())) back(to);
      for (let tries = taking || met ? 4 : 1; tries--;) {
      to = reach(sh, to, arm); const bent = turning(2 + i, put, sh, to, V(s * (.3 + .35 * flap * flap), -.8, -.7).lerp(V(s * .24, -.85, -.6), Math.max(K, busy[i])).lerp(swingC.set(s * .8, -.75, -.1), boomed).add(swingD.subVectors(to, sh).normalize().set(0, -swingD.z, swingD.y).multiplyScalar(.9 * clamp(1 - 2 * swingD.y) + 1.6 * free * clamp(swingD.y * 2))).lerp(loose_ ? swingC.set(s * (.3 * loose_.hang + .2 * loose_.square + .75 * loose_.thigh + 1.3 * loose_.behind), -.25 * loose_.hang - loose_.square - .4 * loose_.thigh - .15 * loose_.behind, -loose_.hang - .35 * loose_.square - .55 * loose_.thigh - .35 * loose_.behind) : swingC, loose_ ? loose_.w * (1 - K) : 0).lerp(swingC.set(s * .25, .3, -.8), out).lerp(put?.bend ? toward(put.elbows[i], sh, to, -.035) : swingC, put?.bend || 0).lerp(swingC.set(s * 1.2, -.05, -.45), bearer < 0 ? 0 : .8 * gripK[i])).lerp(swingC.set(s * .95, -.4, -.12).applyQuaternion(torso.quaternion), p.lofty ? p.lofty * lofty_(swingD.subVectors(to, sh), swingA.set(s, 0, 0).applyQuaternion(torso.quaternion)) * (1 - K) * (1 - busy[i]) : 0).addScaledVector(o.elbow[i], free * Math.min(7, .2 / (o.elbow[i].length() || 1)));
      // In a carve the elbows are carried out to the side and behind the hands. Out and down are the slope's, not the leaned body's: otherwise the outside elbow tucks in under the ribs and the forearm swings out sideways.
      const held_ = board ? 0 : Math.max(p.ready || 0, p.loose || 0) * (1 - K) * (1 - busy[i]) * (1 - join_) * (1 - out) * (1 - (put?.bend || 0)) * (1 - back_) * (bearer < 0 ? 1 : 1 - gripK[i]);
      if (held_ > .001) { const S = Math.sin(p.slope || 0), C_ = Math.cos(p.slope || 0), x = s * (.72 - .2 * inside), y = -.5 - .2 * inside; bent.normalize().lerp(swingC.set(x * C_ - y * S, y * C_ + x * S, -.5), held_); }
      if (pinned && put.bow) bent.normalize().lerp(swingC.set(...put.bow), pinned); // the arm you stand on keeps its elbow on one side all the way round
      if (held[i] && tick) steady(i, sh, to, bent, !tries); else if (!tries) elbowWas[i].on = 0;
      e = joint(sh, to, L.up, L.fore, bent); if (bearer >= 0 && gripK[i] > .01) e = clearOfGear(i, sh, to, e, bent); if (!(p.pocket > .5) && (p.foot || !(put?.bend > .999))) e = clearOfBody(i, sh, to = to.clone(), e, bent, (1 - taking) * (loose_ ? 1 - loose_.w * (.9 * loose_.behind + .7 * loose_.thigh) : 1) * (1 - (p.hands?.[i]?.w || 0)) * (1 - (put?.hold || 0)) * (bearer < 0 ? 1 : 1 - gripK[i]) * (met ? 1 - join_ : 1), slack ? 1 : 0, !tries); const away = V().subVectors(sh.clone().lerp(to, .5), e); if (away.lengthSq() < 1e-5) away.set(0, .3, 1); 
      /* The upper arm swings without twisting. The turn toward the elbow is then shared down the arm and never goes past what a sleeve
         can follow, so the jacket folds at the shoulder and elbow instead of wringing. */
      { const from = swingA.set(s * .7513, -.66, 0), u = swingB.subVectors(e, sh).normalize(), local = swingD.copy(u).applyQuaternion(q.copy(torso.quaternion).invert());
        const rest = swingC.set(0, 0, 1).applyQuaternion(q.setFromUnitVectors(from, local)).applyQuaternion(torso.quaternion); rest.addScaledVector(u, -rest.dot(u)).normalize();
        away.addScaledVector(u, -away.dot(u)); const a = Math.atan2(swingD.crossVectors(rest, away).dot(u), rest.dot(away)), turn = Math.sign(a) * Math.min(Math.abs(a), .8 * (Math.PI - Math.abs(a)));
        away.copy(rest).applyAxisAngle(u, turn).applyQuaternion(q.setFromUnitVectors(u, swingD.subVectors(to, e).normalize())); setBone(6 + i, sh, e, rest.applyAxisAngle(u, turn * .4)); }
       const clasped = loose_ ? loose_.behind * loose_.w * (1 - K) : 0; // palms turned out, fingers along the back
       setBone(8 + i, e, to, away); hands[i].position.copy(to); hands[i].quaternion.copy(bones[8 + i].quaternion).multiply(q.setFromEuler(wrist.set((glove ? .8 * glove.w : 0) + free * (.12 + clamp(o.bend[i].x, -.8, .8)) - (poles.length ? 0 : .4 * clasped), poles.length ? 0 : s * 1.5 * clasped - s * (.38 * free - 1.9 * (put?.palm?.[i] || 0) * W), free * (-s * .1 + clamp(o.bend[i].z, -.6, .6))))); elbows[i].copy(e); shoulders[i].copy(sh);
       if (taking && clasp(s, swingC.subVectors(to, e).normalize().multiplyScalar(.4).addScaledVector(swingD.subVectors(edge, sh).normalize(), .6).normalize().clone())) { // the forearm rolls and the wrist bends, but no further than a real one
         const arm0 = bones[8 + i].quaternion; wristQ.copy(arm0).invert().multiply(claspQ); if (wristQ.w < 0) wristQ.set(-wristQ.x, -wristQ.y, -wristQ.z, -wristQ.w); const long = Math.hypot(wristQ.y, wristQ.w) || 1; wristT.set(0, wristQ.y / long, 0, wristQ.w / long);
         let roll_ = s * 2 * Math.atan2(wristT.y, wristT.w); if (roll_ < (holds.some(([g]) => g.wring) ? -1 : -2.35)) roll_ += Math.PI * 2; roll_ *= s * taking; // always rolls the same way round, so it can't flip halfway into a grab (`wring`: the rocket's hands roll further)
         wristQ.multiply(wristT.invert()); const bent_ = 2 * Math.acos(clamp(wristQ.w, -1, 1)); wristQ.slerp(STRAIGHT, 1 - taking * Math.min(1, 1.15 / (bent_ || 1))); const rest_ = q.copy(arm0).invert().multiply(hands[i].quaternion).slerp(STRAIGHT, taking); hands[i].quaternion.copy(arm0).multiply(rest_).multiply(wristQ).multiply(wristT.set(0, Math.sin(roll_ / 2), 0, Math.cos(roll_ / 2))); }
       if (taking && tries) { claspQ.copy(hands[i].quaternion); back(to); }
       if (met) { // the forearm rolls as far as it needs to, and the wrist bends no further than a real one
         const arm0 = bones[8 + i].quaternion; wristQ.copy(arm0).invert().multiply(met.turn); if (wristQ.w < 0) wristQ.set(-wristQ.x, -wristQ.y, -wristQ.z, -wristQ.w); const long = Math.hypot(wristQ.y, wristQ.w) || 1; wristT.set(0, wristQ.y / long, 0, wristQ.w / long); const roll_ = q.copy(wristT).clone(); wristQ.multiply(wristT.invert());
         const bent_ = 2 * Math.acos(clamp(wristQ.w, -1, 1)); wristQ.slerp(STRAIGHT, 1 - Math.min(1, 1.2 / (bent_ || 1))); hands[i].quaternion.slerp(wristQ.premultiply(arm0).multiply(roll_), join_); if (tries) to.copy(meeting(hands[i].quaternion)); }
      }
      { const t = q.copy(bones[8 + i].quaternion).invert().multiply(hands[i].quaternion); let a = 2 * Math.atan2(t.y, t.w); if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI; rolled.value.setComponent(i, a); } // the skin of the forearm twists with the hand
       touch.off[i] = taking ? swingC.set(s * EDGE[0] * H, EDGE[1] * H, EDGE[2] * H).applyQuaternion(hands[i].quaternion).add(to).distanceTo(edge) : 0; if (taking) touch.gap[i] = mix(touch.gap[i], touch.off[i], taking); // how far the fingers are from what they hold
       hands[i].userData.fold(Math.max(taking, bearer >= 0 ? gripK[i] : 0), Math.max(poles.length ? 1 - taking : boom ? boom.k[i] : 0, mix((put?.fold?.[i] || 0) * W, met?.fist ? 1 : met?.fold || 0, join_)));
      windows[i].copy(e).lerp(to,.4+.45*(g-1)).lerp(at(s*R.sh*1.8,L.torso*.09,H*(.2+.17*(g-1))),.43);
      if (poles[i]) { const len = H * .66, tilted = p.slope || 0, down = Math.min(len - .02, to.y - .02), rz = Math.sqrt(Math.max(0, len * len - down * down));
        tips[i].set(to.x + s * .05, to.y - down, to.z - rz * (1 - 1.35 * plant));
        // Pushing: the tip stays where it bit the snow while the hands drive past it, then lifts clear on the way forward again.
        if (work && p.push) { tips[i].lerp(swingC.set(s * Math.max(.43 * tall_, s * feetAt[i].x + .1 * H), work.ty * tall_, work.tz * tall_), p.push * (1 - back_)); swingC.subVectors(tips[i], to).normalize().multiplyScalar(len); if (planted_ < 1) tips[i].lerp(swingC.add(to), 1 - planted_); }
        driven[i] = planted_;
        // Leaned over, the snow is no longer square to the body: the pole trails behind the hand, its tip just off the real ground.
        if (tilted) { const S = Math.sin(tilted), C_ = Math.cos(tilted), high = to.y * C_ - to.x * S, drop = Math.min(len * mix(.45, .96, plant), Math.max(.02, high - .03)); { const flat = Math.sqrt(Math.max(.001, len * len - drop * drop)), out_ = .62 * (1 - plant); swingD.set(S * drop + s * C_ * flat * out_, -C_ * drop + s * S * flat * out_, -flat * Math.sqrt(1 - out_ * out_) * (1 - 1.35 * plant)).setLength(len); } tips[i].lerp(swingC.copy(to).add(swingD), Math.min(1, Math.abs(tilted) * 5)); }
        if (out) { swingD.subVectors(tips[i], to).normalize().lerp(swingC.set(s * .8, -.2 + .08 * s, -.5).normalize(), out).setLength(len); tips[i].copy(to).add(swingD); } 
        // The poles never leave the hands. In a grab the grabbing hand's pole sticks out to the side and the free one follows the arm.
        const wave = Math.max(K, .75 * (p.flare || 0) * (1 - plant)); if (wave) { swingD.subVectors(tips[i], to).normalize().lerp(swingC.set(s, K ? .1 : -.3, -.65).normalize().addScaledVector(swingB.subVectors(to, e).normalize(), .6 * K * (held[i] ? 0 : 1)), wave).setLength(len); tips[i].copy(to).add(swingD); }
        const lay = lays[i]; lay.w = taking; if (taking) { lay.dir.set(0, 0, 0); for (const [g, w] of holds) if (spot(g, s)) lay.dir.addScaledVector(swingC.fromArray((s > 0 && g.poleL) || g.pole || LAID), w); lay.dir.normalize(); }
        letGo[i] = 1 - Math.max(held[i] ? K : 0, busy[i], boom ? boom.k[i] : 0, bearer >= 0 ? gripK[i] : 0); if (!slack || !o.poles) polesIn(poles[i], i, tips[i].copy(grip(i, tips[i], letGo[i]))); }
    });
    if (draped) { const f = fold.value, a = (u, v, w) => Math.PI - swingA.subVectors(u, v).angleTo(swingB.subVectors(w, v)); [0, 1].forEach(i => { f[i] = clamp((a(hipJoint(i), knees[i], feetAt[i]) - .42) / 1.3, -.2, .9); f[2 + i] = clamp((a(shoulders[i], elbows[i], hands[i].position) - .4) / .85, -.2, 1); }); f[4] = clamp((lean - .16) / .69, -.2, 1.15); }
    resting?.settle(bones); if (resting) { const w = resting.press.value; // what presses on the jacket from inside or on top of it
      [0, 1].forEach(i => { const a = elbows[i], b = hands[i].position; w[i * 2].set(a.x + (b.x - a.x) * .55, a.y + (b.y - a.y) * .55, a.z + (b.z - a.z) * .55, .034 * H); w[i * 2 + 1].set(b.x + (b.x - a.x) * .18, b.y + (b.y - a.y) * .18, b.z + (b.z - a.z) * .18, p.pocket || 0); });
      const on = bearer >= 0 && !isBoard && !swapPoles ? ease(((p.haul ?? 0) - .7) / .3) : 0; swingD.set(0, 0, .3 * H).applyQuaternion(carryQ); w[4].set(middle.x - swingD.x, middle.y - swingD.y, middle.z - swingD.z, .036 * H); w[5].set(middle.x + swingD.x, middle.y + swingD.y, middle.z + swingD.z, on); }
    }; solve(null);
    if (stick) aimStick(0); else if (boom && poles.length && Math.max(...boom.k) > .5) twoPoles(boom.by > 0 ? 0 : 1); stowPoles(p.carry); if (boom?.on) boomStill(); pressPoles();
    measure(leanA, twist, roll);
    if (loose) { body.updateWorldMatrix(true, false); readBones(); loose.follow(body.matrixWorld, ridesOn, bones); }
    if (coat) { body.updateWorldMatrix(true, false); readBones(); coat.follow(body.matrixWorld, ridesOn, meets_); sheet.move(coat.now); }
    return touch;
    if (tense) tense();
  }
  /* The camera pole. It runs from the fist the way the player holds it, turns aside before it would pass through the body, and its far end
     stays above the snow. `tick` lets the far end trail a little, as a metre of carbon with a camera on it does. Call after posing. */
  const held_ = { p: null, snow: null }, tipLag = weight(9, .55, .1 * H), eye = V(), handAt = V(), along = V(), near = V(), ground_ = V(), ribs = V();
  function aimStick(dt, snow = held_.snow) {
    const p = held_.p; if (!p) return null; held_.snow = snow; body.updateWorldMatrix(true, false); if (p.cell) return aimPhone(p);
    const main = p.poleHand >= 0 ? 0 : 1, part = clamp(Math.abs(p.poleHand)), len = clamp(p.poleLen, .3, 3); handAt.copy(fist(main)); if (part < 1) handAt.lerp(ground_.copy(fist(1 - main)), .5 * (1 - part));
    along.set(p.poleX, p.poleY, p.poleZ).normalize(); torso.updateMatrix(); const chest = ribs.set(0, L.torso * .5, 0).applyMatrix4(torso.matrix), top = near.set(0, L.torso + .1 * H, 0).applyMatrix4(torso.matrix).clone();
    const away = [[top, .135], [chest, .15], [hipAt, .13], [knees[0], .085], [knees[1], .085]];
    for (let n = 0; n < 6; n++) for (const [at, wide] of away) { const t = clamp(near.subVectors(at, handAt).dot(along), 0, len); near.copy(along).multiplyScalar(t).add(handAt).sub(at); const gap = near.length(), short = wide * H - gap; if (short > 0 && t > .02) along.addScaledVector(near.divideScalar(gap || 1), short / Math.max(t, .22)).normalize(); }
    eye.copy(along).multiplyScalar(len).add(handAt).applyMatrix4(body.matrixWorld); if (dt > 0) eye.addScaledVector(tipLag.follow(eye, dt), .8);
    ribs.copy(handAt).applyMatrix4(body.matrixWorld); near.subVectors(eye, ribs).setLength(len);
    if (snow) for (let n = 0; n < 3; n++) { const low = snow(ribs.x + near.x, ribs.z + near.z) + .22 - ribs.y; if (near.y >= low) break; const flat = Math.hypot(near.x, near.z) || 1, y = Math.min(low, len * .98), k = Math.sqrt(len * len - y * y) / flat; near.set(near.x * k, y, near.z * k); }
    eye.addVectors(ribs, near); near.copy(eye); body.worldToLocal(near); camera.lay(handAt, near, len);
    freeHand(main, part); return eye;
  }
  function freeHand(main, part) {
    hands[main].userData.fold(0, 1); hands[1 - main].userData.fold(0, poles.length || part < 1 ? 1 : 0);
    // The other hand carries both ski poles.
    if (poles.length && !paired) twoPoles(main);
    stowPoles(carry_);
  }
  // A phone in the hand: turned to your face for a selfie, or out along the way you ride. Gives back where its lens is.
  const upright = V(), aside = V(), turned_ = new THREE.Matrix4();
  function aimPhone(p) {
    const main = p.poleHand >= 0 ? 0 : 1, part = clamp(Math.abs(p.poleHand)), selfie = p.poleHold !== 'pov'; handAt.copy(fist(main)); if (part < 1) handAt.lerp(ground_.copy(fist(1 - main)), .5 * (1 - part));
    torso.updateMatrix(); if (selfie) along.set(0, L.torso + .12 * H, 0).applyMatrix4(torso.matrix).sub(handAt); else along.set(board ? o.goofy ? -.85 : .85 : 0, -.06, board ? .5 : 1); along.normalize();
    const back = selfie && cell.front(p.cell) ? -1 : 1; near.copy(along).multiplyScalar(back); aside.crossVectors(UP, near).normalize(); upright.crossVectors(near, aside);
    cell.group.quaternion.setFromRotationMatrix(turned_.makeBasis(aside, upright, near)); cell.group.position.copy(handAt);
    eye.copy(handAt).addScaledVector(upright, cell.up[p.cell]).addScaledVector(along, .02).applyMatrix4(body.matrixWorld);
    freeHand(main, part); return eye;
  }
  /* What a coach would read off the picture, in degrees. Straight legs are 0. */
  const knees = [V(), V()], feetAt = [V(), V()], elbows = [V(), V()], shoulders = [V(), V()], angle = (a, b, c) => 180 - V().subVectors(a, b).angleTo(V().subVectors(c, b)) * 180 / Math.PI;
  function measure(lean, twist, tilt) {
    const deg = 180 / Math.PI, up = V(0, 1, 0), each = f => [0, 1].map(f), hips = hipJoint, long = V(0, L.torso, 0).applyMatrix4(torso.matrix);
    touch.body = { ankles: each(i => V().subVectors(knees[i], feetAt[i]).angleTo(up.clone().applyQuaternion(boots[i].quaternion)) * deg), knees: each(i => angle(hips(i), knees[i], feetAt[i])), hips: each(i => angle(long, hips(i), knees[i])), back: lean * deg, shoulders: twist * deg, tilt: tilt * deg, head: head.rotation.y * deg };
  }
  // Where the joints ended up, in body space, for the marks on the lesson stills. Pairs are left then right.
  const joints = () => ({ neck: V(0, L.torso, 0).applyMatrix4(torso.matrix), hip: hipAt, hips: [0, 1].map(hipJoint), knees, feet: feetAt, elbows, shoulders, hands: hands.map(h => h.position) });
  /* Where you could be touching the snow, in the world: [what, which one, x, y of its underside, z, the way it points]. Call after posing. */
  const under_ = V(), ahead_ = V(), SOLE = board ? .028 : .042;
  function parts(which) {
    body.updateWorldMatrix(true, false); const out = [], put = (kind, i, at, drop, way) => { const w = under_.copy(at).applyMatrix4(body.matrixWorld); ahead_.copy(way).transformDirection(body.matrixWorld); out.push([kind, i, w.x, w.y - drop, w.z, Math.atan2(ahead_.x, ahead_.z)]); };
    for (const i of [0, 1]) {
      if (which.feet) put(isBoard ? 'board' : 'ski', i, V(0, SOLE, .025).applyMatrix4(boots[i].matrix), 0, V(0, 0, 1).applyQuaternion(boots[i].quaternion));
      if (which.knees) put('knee', i, knees[i], .055 * H / 1.75, V(0, 0, 1));
      if (which.hands) put('hand', i, hands[i].position, .035, V(0, 0, 1));
    }
    if (which.seat) put('seat', 0, hipAt, .1 * H, V(0, 0, 1));
    if (which.side) { const top = V(0, L.torso, 0).applyMatrix4(torso.matrix); put('side', 0, top.clone().lerp(hipAt, .55), .1 * H, top.sub(hipAt)); }
    return out;
  }
  const soles = () => boots.map(b => V(0, 1, 0).transformDirection(b.matrixWorld));
  const HEAD = [face, lid, gog, ears, tube, ...bare.slice(0, 1), ...(ink ? [ink] : [])];
  /* Lights up one part of the body for the lessons: head, shoulders, arms, core, hips, thighs, knees, ankles, skis. */
  function show(part) {
    const on = { shoulders: ['shoulders'], arms: ['arms'], core: ['core'], hips: ['hips'], knees: ['knees'], ankles: ['shins'] }[part] || [];
    for (const k in glow) glow[k].forEach(m => { m.emissive.set(on.includes(k) ? '#ffd400' : '#000000'); m.emissiveIntensity = on.includes(k) ? .9 : 0; });
    const lit = new Set(part === 'head' ? HEAD : part === 'ankles' ? cuffs.flatMap(c => c.children) : []); [...HEAD, ...cuffs.flatMap(c => c.children)].forEach(m => { m.userData.own ||= m.material; if (lit.has(m)) { m.material = mats['lit' + m.id] ||= Object.assign(m.userData.own.clone(), { emissive: new THREE.Color('#ffd400'), onBeforeCompile: m.userData.own.onBeforeCompile, customProgramCacheKey: m.userData.own.customProgramCacheKey }); } else m.material = m.userData.own; });
  }
  // Seen from inside the helmet, the head, neck and hood are out of the way.
  /* Lifts a glove to the goggles in first person: `k` how far up, `x` where across the picture, 1 is right. The body is already posed, so this only
     moves one arm and its pole. */
  const wipeAt=V(), wipeTurn=new THREE.Quaternion(), wipeTip=V(), wipeFace=[-1,1].map(s=>{ // palm on the lens, fingers across it and up, thumb on top
    const x=V(0,0,s), y=V(s*.8,-.6,0);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,V().crossVectors(x,y)));
  });
  /* Which hand can reach the goggles: on skis either, so null. Sideways on a board only the one on the side you look toward. */
  const wiper=cam=>{if(!board)return null;body.updateWorldMatrix(true,false);const [l,r]=shoulders.map(v=>body.localToWorld(wipeTip.copy(v)).distanceToSquared(wipeAt.set(0,0,-.19).applyQuaternion(cam.quaternion).add(cam.position)));return l<r?0:1;};
  function wipeLens(cam,i,k,x){
    if(!within.value||!(k>0))return;
    body.updateWorldMatrix(true,false);const hand=hands[i], s=i?1:-1;
    wipeAt.set(x*.085+s*.03,-.05+.03*(1-x*x),-.19).applyQuaternion(cam.quaternion).add(cam.position);
    // The arm goes from where it is to the lens, bending at the elbow: shoulder, elbow and hand stay as far apart as they really are.
    const sh=shoulders[i], to=reach(sh,V().copy(hand.position).lerp(body.worldToLocal(wipeAt),k),L.up+L.fore-.01), bend=V().copy(elbows[i]).sub(sh).normalize();
    bend.lerp(body.worldToLocal(wipeTip.set(s*.5,-.38,-.12).applyQuaternion(cam.quaternion).add(cam.position)).sub(sh).normalize(),k); // the elbow points down and out on its own side
    const e=joint(sh,to,L.up,L.fore,bend), away=V().copy(sh).lerp(to,.5).sub(e);if(away.lengthSq()<1e-5)away.set(0,.3,1);
    hand.position.copy(to);elbows[i].copy(e);setBone(6+i,sh,e,away);setBone(8+i,e,to,away);
    body.getWorldQuaternion(wipeTurn).invert().multiply(cam.quaternion).multiply(wipeFace[i]);hand.quaternion.slerp(wipeTurn,k);
    hand.userData.fold(0,poles.length?1-k:0); // the fingers open out on the lens
    // The pole hangs from its strap, outside the middle of the picture. With a camera in the other hand, this one has both.
    poles.forEach((m,n)=>{
      if(n!==i&&!held_.p)return;
      wipeTip.set(s*.35,-1,.1).applyQuaternion(cam.quaternion).transformDirection(wipeInverse.copy(body.matrixWorld).invert()).multiplyScalar(H*.66);
      // The loop is round the wrist, so the grip dangles behind it, off the palm.
      const f=fist(i).clone();f.lerp(wipeAt.set(s*.015,-.05,-.075).applyQuaternion(cam.quaternion).transformDirection(wipeInverse).multiplyScalar(.09).add(hand.position),k);if(n!==i)f.x+=.014;place(m,f,wipeTip.add(f));
    });
  }
  const wipeInverse=new THREE.Matrix4();
  /* Snowed in while you stand about (snowman.js): `k` is how far, 0 to 1, and `wind` which way it blows in the world. Made the first time it is needed.
     Call after posing. `burst` gives back where the snow was, for the pieces that fly off. */
  let snowed = null; const ice_ = { hip: hipAt, neck: V(), head: V(), turn: 0, look: 0, wind: V(), goggles: true }, iceWay = V(), iceTurn = new THREE.Quaternion();
  function ice(k, wind) {
    if (!(k > .015)) { if (snowed?.on) snowed.show(0); return; }
    if (!snowed) { snowed = makeSnowman(H); body.add(snowed.group); snowed.head.visible = head.visible; }
    const b = bones[12], yaw = q => { iceWay.set(0, 0, 1).applyQuaternion(q); return Math.atan2(iceWay.x, iceWay.z); };
    torso.updateMatrix(); ice_.neck.set(0, L.torso, 0).applyMatrix4(torso.matrix); ice_.head.copy(head.position).applyMatrix4(torso.matrix); ice_.turn = yaw(torso.quaternion); ice_.look = yaw(b.quaternion);
    ice_.wind.set(0, 0, 0); if (wind) ice_.wind.copy(wind).applyQuaternion(body.getWorldQuaternion(iceTurn).invert()); ice_.goggles = !(gone & 16) && C.eyes !== 'none';
    snowed.show(k, ice_); caked.cover(k * 2.4);
  }
  const burst = () => { const at = snowed?.on ? snowed.lumps() : []; snowed?.show(0); return at; };
  function inside(on) { head.visible = !on; if (snowed) snowed.head.visible = !on; scarf.visible = !!on; within.value = on ? 1 : 0; glow.neck?.forEach(m => { m.visible = !on; }); if (mats.hood) mats.hood.visible = !on; carried.forEach(m => { m.visible = !on; }); }
  /* Moves a point that sits inside the rider's legs, or closer to them than `room` metres, out to where it is clear. World space, in place.
     Folded over a grab or a nose press, a knee can come right up to the eyes. */
  const limbA = V(), limb = V(), out_ = V();
  function clear(eye, room) {
    body.updateWorldMatrix(true, false); un.copy(body.matrixWorld).invert(); eye.applyMatrix4(un);
    for (let n = 0; n < 8; n++) {
      let worst = 1e-4, found = false;
      for (const i of [0, 1]) for (const low of [0, 1]) {
        const a = low ? knees[i] : limbA.copy(hipAt).addScaledVector(side, i ? -1 : 1), b = limb.copy(low ? feetAt[i] : knees[i]).sub(a);
        b.multiplyScalar(clamp(swingD.subVectors(eye, a).dot(b) / b.lengthSq())).add(a);
        const far = b.distanceTo(eye), deep = .078 * H * g * own_.legs + room - far; if (deep > worst) { worst = deep; found = true; out_.subVectors(eye, b).divideScalar(far || 1); }
      }
      if (!found) break; eye.addScaledVector(out_, worst);
    }
    return eye.applyMatrix4(body.matrixWorld);
  }
  /* Lets the clothes feel the ride. Call once a frame after posing: it works out the speed and the spin from how the rider moved.
     `sky` is what is around them: the `wind`, and `snow(x, z)`, how high the snow stands at a spot. Without it the air is still. */
  const was = { p: V(), q: new THREE.Quaternion(), on: false, vy: 0, load: 1 }, spun = new THREE.Quaternion();
  const past = V(), blowing = V(), around = { wind: null, time: 0, snow: 0 };
  function cloth(dt, sky) {
    if (!(dt > 0)) return; const a = air.value, k = 1 - Math.exp(-dt * 7);
    spun.copy(was.q).invert().multiply(spin.quaternion); if (spun.w < 0) spun.set(-spun.x, -spun.y, -spun.z, -spun.w);
    const v = was.on ? Math.min(30, root.position.distanceTo(was.p) / dt) : 0, turn = was.on ? clamp(2 * spun.y / dt, -9, 9) : 0, drop = was.on ? clamp((was.p.y - root.position.y) / dt, -7, 7) : 0;
    // How heavy the cloth feels: nothing in the air, where it floats up and fills, and double as the snow pushes back.
    const pull = was.on ? clamp(1 + (-drop - was.vy) / dt / 9.81, 0, 2.2) : 1; was.vy = was.on ? -drop : 0; was.load += (pull - was.load) * (1 - Math.exp(-dt * 11));
    past.set(0, 0, 0); if (was.on && v < 30) past.subVectors(was.p, root.position).divideScalar(dt); if (sky?.wind) past.add(sky.wind); blowing.lerp(past, 1 - Math.exp(-dt * 9)); const u = Math.min(30, blowing.length());
    was.p.copy(root.position); was.q.copy(spin.quaternion); was.on = true;
    a.x += (.12 + Math.min(1, u / 18) - a.x) * k; a.y += (turn / 9 - a.y) * k; a.z += (clamp(drop / 14 + 1 - was.load, -.6, 1) - a.z) * k; a.w = (a.w + dt * (.4 + Math.min(1.2, u / 14))) % 1000;
    if (loose) { body.updateWorldMatrix(true, false); readBones(); loose.step(Math.min(dt, .1), body.matrixWorld, ridesOn, bones, sky); flakes_.much.gear.value = Math.max(caked.much.gear.value, caked.much.head.value * .8, loose.snowy * .75); }
    if (coat) { body.updateWorldMatrix(true, false); readBones(); coat.step(Math.min(dt, .1), body.matrixWorld, ridesOn, meets_, sky); sheet.move(coat.now); }
    loosen(Math.min(dt, .05), sky);
  }
  /* The loose layer. Shoulders, elbows, wrists, hips, knees and poles each trail the pose on their own spring, and so do the cuffs, hem and sleeves. */
  const slack = slackness(), lag = cling.value, soft_ = { hand: [weight(11, .5, .09 * H), weight(10, .48, .09 * H)], elbow: [weight(9.5, .45, .07 * H), weight(8.8, .45, .07 * H)], knee: [weight(12, .4, .05 * H), weight(11, .4, .05 * H)], foot: [weight(10, .35, .06 * H), weight(9, .35, .06 * H)], hip: weight(12, .45, .035 * H), bag: weight(9, .3, .03 * H) };
  const turn = { lean: chase(12, .42), twist: chase(10, .4), tilt: chase(10, .4), look: chase(15, .75) }, hang = [pendulum(), pendulum()];
  const spot_ = V(), hold_ = V(), unturn = new THREE.Quaternion(), full = new THREE.Quaternion(), un = new THREE.Matrix4();
  // Where the loose edges are tied: round the hem on the pelvis, round the bottom of each shin, and one on each forearm.
  const rim = [edge(8), edge(4), edge(4), edge(1), edge(1)], tied = rim.map(r => [new Float64Array(r.o.length), new Float64Array(r.o.length)]), hemAt = (draped ? skinHem : -.09) * H, rise = Math.max(.004, (-.04 - hemAt / H) * .2) * H /* the hem never lifts clear of the pants */, belted = C.extras.includes('bumbag') ? .3 : 1;
  function hems(dt, sky) {
    around.wind = sky?.wind || null; around.time = air.value.w; const put = (k, i, p, face) => { const [at, out] = tied[k]; p.applyMatrix4(body.matrixWorld).toArray(at, i * 3); face?.applyQuaternion(full).toArray(out, i * 3); };
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = bones[0], x = Math.sin(a), z = Math.cos(a); put(0, i, spot_.set(x * .13 * H, hemAt, z * .1 * H).applyQuaternion(b.quaternion).add(b.position), hold_.set(x, 0, z).applyQuaternion(b.quaternion)); }
    for (const s of [0, 1]) { const b = bones[4 + s]; for (let i = 0; i < 4; i++) { const x = [0, 1, 0, -1][i] * (s ? -1 : 1), z = [1, 0, -1, 0][i]; put(1 + s, i, spot_.set(x * .06 * H, -L.shin * .92, z * .06 * H).applyQuaternion(b.quaternion).add(b.position), hold_.set(x, 0, z).applyQuaternion(b.quaternion)); }
      put(3 + s, 0, spot_.copy(elbows[s]).lerp(hands[s].position, .3)); }
    let from = 0; rim.forEach((r, k) => {
      const low = k === 1 || k === 2, m = made_[low ? 1 : 0], [at, out] = tied[k]; around.snow = 0;
      if (low && sky?.snow) { const deep = sky.snow(at[0], at[2]) - at[1]; around.snow = deep > 0 && deep < 1.6 ? clamp(deep / .22) : 0; feel.buried.value.setComponent(k - 1, deep < 1.6 ? clamp((deep - .03) / L.shin, 0, 1.6) : 0); }
      const o = r.follow(at, k < 3 ? out : null, dt, m, (k > 2 ? .036 : low ? .052 : .07 * belted) * H * m.give, around);
      for (let i = 0; i < o.length; i += 3) { const l = local_(lag[from++].fromArray(o, i)); if (!k && l.y > rise) l.y = rise + (l.y - rise) * .1; }
    });
    feel.gust.value.copy(blowing).applyQuaternion(unturn); around.snow = 0;
    // how far the chest is turned from the hips, which wrings the jacket between them
    q.copy(bones[0].quaternion).invert().multiply(bones[1].quaternion); feel.wring.value += (clamp(2 * Math.atan2(q.y, q.w), -1.5, 1.5) - feel.wring.value) * (1 - Math.exp(-dt * 14));
  }
  const local_ = v => v.applyQuaternion(unturn);
  const prods = [makeProd(), makeProd()], going = V(0, 0, 1), goingP = V(), goingV = V(), outward = V();
  function loosen(dt, sky) {
    if (!solve) return; tick = dt > 0 && dt < .1 ? dt : 0; body.updateWorldMatrix(true, false); un.copy(body.matrixWorld).invert(); full.setFromRotationMatrix(body.matrixWorld); unturn.copy(full).invert();
    const world = (p, to = spot_) => to.copy(p).applyMatrix4(body.matrixWorld), local = v => v.applyQuaternion(unturn);
    for (const k in turn) slack[k] = turn[k].follow(aim[k], dt); slack.lean = clamp(slack.lean, -.35, .35); slack.twist = clamp(slack.twist, -.6, .6); slack.tilt = clamp(slack.tilt, -.4, .4);
    local(slack.hip.copy(soft_.hip.follow(world(hipAt), dt))); slack.hip.y *= .5; slack.nod = clamp(slack.hip.y / H * 7, -.2, .2);
    for (const i of [0, 1]) {
      local(slack.hand[i].copy(soft_.hand[i].follow(world(hands[i].position), dt))); local(slack.elbow[i].copy(soft_.elbow[i].follow(world(elbows[i]), dt))); local(slack.knee[i].copy(soft_.knee[i].follow(world(knees[i]), dt))); slack.knee[i].z = 0;
      local(slack.foot[i].copy(soft_.foot[i].follow(world(feetAt[i]), dt))); slack.dangle[i] = clamp(-slack.foot[i].y / H * 5, -.3, .3) * (board ? 0 : 1);
      slack.bend[i].copy(soft_.hand[i].at).applyQuaternion(unturn).applyQuaternion(q.copy(hands[i].quaternion).invert()).multiplyScalar(-6 / H);  slack.bend[i].set(-slack.bend[i].z, 0, slack.bend[i].x);
    }
    // the hood on your back bounces, and fills with air when you go fast
    { const a = air.value, puff = H * a.x * clamp(blowing.length() / 2), b = local(lag[18].copy(soft_.bag.follow(world(spot_.set(0, .26 * H, -.11 * H).applyQuaternion(bones[1].quaternion).add(bones[1].position)), dt))); b.y += puff * (.007 + .005 * Math.sin(a.w * 13) + .003 * Math.sin(a.w * 21)); b.x += puff * .004 * Math.sin(a.w * 8.3); }
    fall.value.set(0, -1, 0).applyQuaternion(unturn).multiplyScalar(clamp(.25 + .75 * was.load, .25, 1.35));
    slack.poles = poles.length > 0; solve(slack);
    if (sky?.snow) { const v = goingV.subVectors(world(hipAt), goingP).divideScalar(dt); goingP.copy(spot_); v.y = 0; const fast = v.length(); if (fast > 40 || fast < .4) going.set(0, 0, 1).applyQuaternion(full); else going.lerp(v.divideScalar(fast), 1 - Math.exp(-dt * 10)); going.y = 0; going.normalize(); }
    const both = boom && !held_.p && Math.max(...boom.k) > .5 ? boom.by > 0 ? 0 : 1 : held_.p && !held_.p.cell ? held_.p.poleHand >= 0 ? 0 : 1 : held_.p ? stickHand >= 0 ? 0 : 1 : -1; // the hand that is taken, so the other one has both poles
    poles.forEach((m, i) => { const len = H * .66, h = world(fist(i), hold_), t = hang[i].follow(h, world(tips[i]), len, dt, aim.push > .1 ? 300 : aim.hung > .2 ? 26 : 60), prod = prods[i], snow = bearer < 0 && i !== both ? sky?.snow : null;
      if (snow) prod.settle(h, t, len, dt, snow, { plant: p_.plant?.[i] || 0, ahead: going, out: outward.set(going.z * (i ? -1 : 1), 0, -going.x * (i ? -1 : 1)).multiplyScalar(p_.sw ? 1 : 1), firm: driven[i] });
      hold_.copy(t).applyMatrix4(un); if (driven[i]) hold_.lerp(tips[i], driven[i]); else if (!snow && aim.hung < .2 && hold_.y < .02) { hold_.y = .02; } hold_.copy(grip(i, hold_, letGo[i], dt, !!snow && prod.on > 0));
      // The wrist has turned and moved the fist a little: once more to where the snow is.
      if (snow && driven[i]) { hold_.copy(clearOfSnow(world(fist(i), goingV), hold_.applyMatrix4(body.matrixWorld), len, (x, z) => snow(x, z) - .035)).applyMatrix4(un); }
      else if (snow) { const f = world(fist(i), goingV); prod.at.copy(clearOfSnow(f, hold_.applyMatrix4(body.matrixWorld), len, snow, prod.on > .5)); hold_.applyMatrix4(un); }
      polesIn(m, i, hold_); });
    if (boom?.on) boomMoves(dt, sky); if (poles.length && both >= 0) { twoPoles(both, dt, bearer < 0 ? sky?.snow : null); paired = true; }
    stowPoles(carry_); pressPoles(); hems(dt, sky);
  }
  /* The joints physics takes over in a fall, in the world: hips, shoulders, head, elbows, hands, knees, feet and a point near the tip of each ski. */
  function bones15() {
    root.updateWorldMatrix(true, false); body.updateWorldMatrix(true, false); body.updateMatrixWorld(true); const w = v => v.clone().applyMatrix4(body.matrixWorld).toArray(), two = f => [w(f(0)), w(f(1))];
    return [...two(hipJoint), ...two(i => shoulders[i]), V(0, .02 * H, 0).applyMatrix4(head.matrixWorld).toArray(), ...two(i => elbows[i]), ...two(i => hands[i].position), ...two(i => knees[i]), ...two(i => feetAt[i]), ...[0, 1].map(i => V(0, .04, .585).applyMatrix4(boots[i].matrixWorld).toArray())];
  }
  /* Gear that has come off. `lost` has a bit for each piece (yard.js). `piece` gives a copy of one to lie in the snow. */
  let gone = 0; const naked = [null, null];
  function strip(lost) {
    if (lost === gone) return; gone = lost; if (!isBoard) [0, 1].forEach(i => packs[0].children.length && kit.forEach(m => { if (m.parent === gearG[i]) m.layers.mask = lost >> (one ? 0 : i) & 1 ? 0 : 1; }));
    poles.forEach((m, i) => { m.layers.mask = lost >> 2 + i & 1 ? 0 : 1; }); gog.layers.mask = lens.layers.mask = lost & 16 ? 0 : 1; ink?.geometry.userData.show(!(lost & 128), !(lost & 16) && C.eyes !== 'none');
    // The skin and hair under a hat or goggles are cut away to save work, so the first time one comes off, a head without it is made: with hair, and a whole crown
    const hatless = lost & 128 && flies, which = (hatless ? 2 : 0) | (lost & 16 ? 1 : 0);
    if (bare[0]) { if (which && !heads[which]) { const h = makeHead(H, { ...C, ...(hatless ? { hat: 'none' } : {}), ...(lost & 16 || COVERS.includes(C.hat) ? { eyes: true } : {}) }, soft(C), o.lite); heads[which] = wearFace(h.who, !!hatless); for (const k of ['lid', 'pads', 'frame', 'lens', 'face', 'tube', 'ink']) h[k]?.dispose?.(); } heads.forEach((l, i) => l.parts.forEach(m => { m.layers.mask = i === which ? 1 : 0; })); }
    if (flies) for (const m of [lid, hatBits, onHat]) if (m) m.layers.mask = lost & 128 ? 0 : 1;
    if (hid) hid.layers.mask = lost & 128 ? 1 : 0;
    [0, 1].forEach(i => { const off = lost >> 5 + i & 1; if (off && !naked[i]) { const m = naked[i] = solid(mitt(H, i ? -1 : 1, { ...C, hands: 'bare' }), hands[i]), was = hands[i].userData.fold, k = m.morphTargetInfluences; m.castShadow = true; if (k) { const on = hands[i].children[0].morphTargetInfluences; if (on) { k[0] = on[0]; k[1] = on[1]; } hands[i].userData.fold = (hook, shut) => { was(hook, shut); k[1] = shut; k[0] = hook * (1 - shut); }; } } if (hands[i].userData.cuff) hands[i].userData.cuff.layers.mask = off ? 0 : 1; hands[i].children.forEach(m => { m.layers.mask = (m === naked[i]) === !!off ? 1 : 0; }); });
  }
  function piece(i) {
    const g = new THREE.Group(), m = i < 2 ? isBoard ? null : packs[i] : i < 4 ? poles[i - 2] : i === 4 ? gog : i < 7 ? hands[i - 5].children[0] : flies ? lid : null; if (!m) return g;
    const c = i === 4 ? new THREE.Group().add(gog.clone(), lens.clone()) : m.clone(); c.position.set(0, 0, 0); c.quaternion.identity(); c.traverse(x => { x.layers.mask = 1; x.visible = true; if (x.isMesh) x.castShadow = true; });
    if (i > 1) { const box = new THREE.Box3().setFromObject(c); box.getCenter(c.position).negate(); if (i < 4) { const p = new THREE.Group(); p.add(c); p.rotation.x = Math.PI / 2; g.add(p); return g; } }
    g.add(c); return g;
  }
  /* A face for this moment, from feelings.js. Hidden behind a neck tube it costs nothing. */
  let moved_ = false;
  function emote(o) {
    const now = o || feeling(0, 0), u = mats.eyes?.userData.u; if (!o && !moved_) return; moved_ = !!o;
    if (u) { u.gaze.value.set(now.gaze[0], now.gaze[1]); u.squint_.value = now.cross; u.jaw.value = Math.max(0, now.face.open || 0) + .38 * (now.face.part || 0); const f = now.face; u.lips.value = clamp(((f.open || 0) + .8 * (f.part || 0) + .5 * Math.max(f.smile || 0, f.grin || 0, f.teeth || 0, f.bare || 0) - .06) / .3); } // teeth only catch the light once the lips are apart
    for (const { who: w } of heads.filter(Boolean)) if (w.move) w.move(now.face, now.gaze);
  }
  // Skis or board on or off, and the cuffs done up or hanging open. `leave` gives copies to lie in the snow where you stepped out.
  function equip(on) { kit.forEach(m => { m.visible = on; }); }
  function rest() { melts.forEach(m => { m.hand.reset(); m.foot.reset(); m.turn.reset(); m.knee.reset(); }); melts.hip.reset(); tipLag.reset(); prods.forEach(x => x.reset()); partner.reset(); if (boom) { boom.live = false; boom.swing.reset(); boom.perch.reset(); boom.k = [...boom.want]; boom.fade = 1; } gripped.forEach(x => { x.dir = x.drawn = null; }); loose?.reset(); coat?.reset(); for (const x of [...soft_.hand, ...soft_.elbow, ...soft_.knee, ...soft_.foot, soft_.hip, soft_.bag, ...rim, ...hang, ...Object.values(turn)]) x.reset(); lag.forEach(v => v.set(0, 0, 0)); }
  function buckles(tight) { doUp([+tight, +tight]); }
  // Under pants the cuff's buckles stay flat, or they would come through the cloth.
  function doUp(k) { cuffs.forEach((c, i) => { const t = k[i]; c.scale.set(H / 1.82 * mix(1.16, 1, t), 1, H / 1.82 * mix(1.24, 1, t)); c.rotation.x = -.07 * (1 - t); c.children[0].geometry.userData.open?.(draped ? 0 : 1 - t); shells[i].geometry.userData.open?.((draped ? .5 : 1) * (1 - t)); }); }
  // Each binding on its own, shut (1) or open (0). The copy lying in the snow or flying off is the same shape, so it opens too.
  function clamps({ bind, boot: done }) { binds.forEach((m, i) => m.geometry.userData.open?.(1 - bind[i])); doUp(done); }
  // The skis or board on their own, lying flat with the tips along z.
  function leave() { const g = new THREE.Group(); g.userData.tails = tails; packs.forEach((x, i) => { const c = x.clone(); c.position.copy(lying[i]); c.quaternion.identity(); g.add(c); }); return g; }
  pose({}); root.updateMatrixWorld(true);
  packs.forEach((x, i) => { un.copy((isBoard ? deck : gearG[i]).matrixWorld).invert(); if (isBoard) un.premultiply(new THREE.Matrix4().makeRotationY(Math.PI / 2 * (o.goofy ? 1 : -1))); if (one) un.premultiply(new THREE.Matrix4().makeTranslation(APART, 0, 0)); kit.forEach(m => { if (!isBoard && !one && m.parent !== gearG[i]) return; const c = new THREE.Mesh(m.geometry, m.material); c.matrixAutoUpdate = false; c.matrix.multiplyMatrices(un, m.matrixWorld); c.castShadow = c.receiveShadow = true; if (binds.includes(m)) c.userData.bind = binds.indexOf(m); x.add(c); }); });
  // How far ahead of the boots the skis meet the snow in a press, or behind them on the tail. The rest of the ski and the rider turn about that spot.
  const bite = p => { const n = pressOf(p); return n.fold ? n.end * standAt(n.angle, n.end).out * n.fold : 0; }; // the weight moves there as the chest does
  // A contest bib over whatever is worn (bib.js), or none. An open jacket goes over the front of it, so the shirt underneath carries that half.
  const bib = id => Object.entries(mats).forEach(([k, m]) => { const u = MARKS.get(m), in_ = k.endsWith(' '); if (u) { u.mark.value = printOf(in_ ? ajar ? id : undefined : id || C.mark, in_ ? undefined : C.flag); u.bibbed.value = id ? 1 : 0; } });
  return { plank: plankOf, ride: ridesBoth(rides(plankOf, real), onFeet.ride), onFeet, into, clamps, binds, shells, cuffs, bib, boots, packs, coat, get deck() { return deck; }, meeting, meetAt, driven, tips, prods, boom, stick: aimStick, camera, cell, bite, root, spin, inner, body, head, windows, joints, bones15, strip, piece, feel: emote, sole: base + .07, soles, parts, caked, ice, burst, poles, pose, diagram, inside, clear, wipeLens, wiper, equip, buckles, leave, touch, show, cloth, rest, hands, kit, half, board, H, pivot, o, get limbs() { return limbsOf(fig, L); }, dispose() { snowed?.dispose(); geos.forEach(x => x.dispose()); Object.values(mats).forEach(x => x.dispose()); skeleton.dispose(); sheet?.sheet.value.dispose(); frame?.dispose(); root.removeFromParent(); } };
}

/* ---------- features: height of the ground or rail at distance d along the run-up ---------- */
export const RUN = { jump: 30, rail: 27, drop: 28 };
export const JUMP = { lip: 10, h: 1.25, table: .85, knuckle: 14.6, land: 17.6, end: 23.5 }, RAIL = { hop: 8, on: 9.4, off: 16.8, down: 18.6, h: .5 };
export const jumpGround = d => d < 6 || d > JUMP.end ? 0 : d <= JUMP.lip ? JUMP.h * ((d - 6) / 4) ** 1.7 : d < 10.3 ? 0 : d < JUMP.knuckle ? JUMP.table : JUMP.table * (1 - ease((d - JUMP.knuckle) / (JUMP.end - JUMP.knuckle)));
export const mogul = (x, z) => .24 * (Math.cos(z * 1.75) * Math.cos(x * 1.5) + 1) / 2 * 1.3;

/* Where the eyes are while the body turns from `a` to `b` and is now at `at`, all in whole turns with 0 facing down the hill.
   They wait on the hill as long as the neck allows, whip round ahead of the shoulders, then hold the landing while the body
   catches up. Up to a half turn they never leave it. `hold` is how far round the body is when the last landing comes into view. */
export function gaze(at, a, b, hold) {
  const way = Math.sign(b - a) || 1, from = Math.floor(a * way + .501), to = Math.ceil(b * way - .501);
  if (Math.abs(b - a) < .51 || to <= from) return from * way;
  hold ??= to - from > 1 ? .88 : .82;
  const u = at * way; if (u <= from) return from * way; if (u >= to) return to * way;
  const i = Math.floor(u), start = Math.max(i + .02, i === from ? a * way + .02 : 0), end = Math.min(i + (i === to - 1 ? hold : .92), i === to - 1 ? b * way : 9e9);
  return way * (i + clamp((u - start) / (end - start)));
}
/* How far a demo travels per second, so that time in the air matches the height under real gravity. */
const RISE = m => m.kind === 'pipe' ? 1.6 + Math.max(0, (m.spin || 180) - 180) / 620 : 1.15 + (Math.abs(m.spin || 0) + Math.abs(m.flip || 0)) / 560;
export const pace = m => m.kind === 'skin' ? 1.1 : m.kind === 'jump' ? (JUMP.land - JUMP.lip) / Math.sqrt(8 * RISE(m) / 9.8) : m.kind === 'pipe' ? (PIPE.land - PIPE.lip) / Math.sqrt(8 * RISE(m) / 9.8) :
  m.kind === 'rail' && Math.max(Math.abs(m.in || 0), Math.abs(m.out || 0)) > 180 ? 4.4 : 6.6;
/* Where a rail trick lands on and off: bigger spins stay in the air longer. */
export const railOn = m => RAIL.on + Math.max(0, Math.abs(m.in || 0) - 90) / 150, railDown = m => RAIL.down + Math.max(0, Math.abs(m.out || 0) - 90) / 140;
/* Halfpipe wall: flat, then a curve of radius `r` up to `top` radians. `s` is the distance across the snow from the middle. */
export const PIPE = { flat: 2.4, r: 3, top: 1.35, in: 3, lip: 11, land: 17, out: 25 };
export const pipeAt = s => { const a = clamp((s - PIPE.flat) / PIPE.r, 0, PIPE.top); return [Math.min(s, PIPE.flat) + PIPE.r * Math.sin(a), PIPE.r * (1 - Math.cos(a)), a]; };

// First the hand finds the ski or board, then the grab is pushed further until the top of the jump, and let back in to land.
const tweaked = k => ease(Math.sin(Math.PI * clamp((k - .12) / .72)) * 1.15);

/* Put rider r at distance d of the motion. `t` is seconds, for rhythm. Returns {x, y} on the slope and whether snow should spray. */
export function perform(r, m, d, t, dir = 1) {
  const p = { crouch: .35, arms: .3 }, out = { x: 0, y: 0, yaw: 0, roll: 0, spray: 0 };
  let pitch = 0, slope = 0, tilt = 0; // slope is the ramp's angle, seen from downhill
  const goofy = r.o.goofy ? -1 : 1, B = r.board;
  const sway = (amp, freq, hard) => { const w = freq * .3, a = d * w; out.x = Math.sin(a) * amp; const turn = Math.sin(a); out.yaw = Math.atan(Math.cos(a) * amp * w) * .95; out.roll = turn * (hard ? .66 : .44) * Math.min(1, amp / 2.2); p.crouch = .34 + .3 * Math.abs(turn) * (hard ? 1.15 : 1); out.spray = Math.abs(turn); if (!B) { if (m.guide && Math.abs(turn) > .17) p.outside = Math.sign(turn);
      p.lift = [0,1].map(i => -(i ? -1 : 1) * .117 * Math.tan(out.roll) * Math.cos(out.yaw));
      p.tilt = -out.roll * .55; p.twist = -out.yaw * .5; p.hipX = out.roll * -.035; } else p.edge = clamp(out.roll * 1.9, -1, 1) * goofy * (m.kind === 'switch' ? -1 : 1); p.footZ = B ? null : [turn * .06, -turn * .06]; };
  const air = (from, to, y0, y1, up) => { const k = clamp((d - from) / (to - from)); return [k, mix(y0, y1, k) + 4 * up * k * (1 - k)]; };
  const sw = m.sw ? 180 : 0, face = m.sw ? -1 : 1, full = 2 * Math.PI, turns = a => (a * (B ? goofy : 1) + sw) / 360; let eyes = null; // eyes: where the rider looks, in turns
  switch (m.kind) {
    case 'jump': case 'drop': {
      const isDrop = m.kind === 'drop', from = isDrop ? 9.4 : JUMP.lip, to = isDrop ? 17 : JUMP.land, big = Math.max(Math.abs(m.spin || 0), Math.abs(m.flip || 0)), way = Math.sign(m.spin || 0) * (B ? goofy : 1);
      const [k, y] = isDrop ? air(from, to, 2.6, 0, .7) : air(from, to, JUMP.h, jumpGround(JUMP.land), RISE(m));
      const turn = clamp((k - .02) / .93), kk = mix(turn, ease(turn), big > 700 ? .25 : .45), open = m.grab ? .9 : big > 200 ? .6 : .55; // most of the turn at a steady rate, like the real thing
      if (d < from) { out.y = isDrop ? 2.6 : jumpGround(d); p.crouch = mix(.35, .72, ease((d - from + 5) / 3.4)) - .6 * ease((d - from + 1.2) / 1.2); p.arms = mix(.3, open, ease((d - from + 2) / 2)); slope = isDrop ? 0 : -.32 * ease((d - 7) / 3); }
      else if (k < 1) { out.y = y; out.yaw = (rad(m.spin || 0) * kk + rad(90 * (m.across || 0)) * ease(clamp(k * 6)) * ease(clamp((.92 - k) * 4))) * (B ? goofy : 1); pitch = rad(m.flip || 0) * kk * face; slope = mix(isDrop ? 0 : -.32, isDrop ? .02 : .12, k); tilt = Math.sign(m.spin || 1) * rad(m.cork || 0) * Math.sin(Math.PI * k);
        const tuck = Math.sin(Math.PI * clamp((k - .05) / .85)); p.crouch = mix(.12, big || m.grab || isDrop ? .86 : .5, tuck); p.arms = !m.grab && big > 200 ? mix(open, .22, tuck) : open; p.grab = m.grab; p.grabK = m.grab ? clamp(Math.sin(Math.PI * clamp((k - .12) / .72)) * 2.2) : 0; p.tweak = tweaked(k); p.float = Math.sin(Math.PI * k) ** .5; out.air = 1; }
      else { out.y = isDrop ? 0 : jumpGround(d); out.yaw = rad(m.spin || 0) * (B ? goofy : 1); p.crouch = mix(mix(.12, .86, ease((d - to) / 1.1)), .35, ease((d - to - 1.1) / 3.4)); slope = isDrop ? 0 : .12 * (1 - ease((d - to) / 4)); out.spray = d < to + 2 ? 1 : 0; p.arms = mix(open, .5, ease((d - to) / 3)); }
      // Wind up on the ramp, unwind through the lip so the shoulders lead the skis, and square up to land.
      p.twist = way * (-.5 * ease((d - from + 4) / 2.8) + .98 * ease((d - from + 1.2) / 2)) * (1 - ease((k - .35) / .55));
      const at = turns(m.spin || 0) - turns(0), now = (out.yaw / full) + sw / 360; eyes = gaze(now, sw / 360, sw / 360 + at);
      if (m.flip && k < 1) p.nod = clamp((gaze(kk * m.flip / 360, 0, m.flip / 360, m.flip < 0 ? .84 : .92) - kk * m.flip / 360) * full, -.75, .6) * Math.cos(out.yaw) * Math.min(1, k * 8, (1 - k) * 8);
      break; }
    case 'pipe': {
      // Up the wall, out of the pipe, and back down it. An alley-oop turns uphill, so the skis go the long way round.
      const side = (m.side || 1) * (B ? goofy : 1), S = PIPE.flat + PIPE.r * PIPE.top, run = clamp((d - PIPE.in) / (PIPE.lip - PIPE.in)), back = 1 - clamp((d - PIPE.land) / (PIPE.out - PIPE.land)), k = clamp((d - PIPE.lip) / (PIPE.land - PIPE.lip));
      const heading = q => Math.atan(S * 1.4 / 8 * q ** .4), edge = heading(1), extra = rad((m.spin || 180) - 180), goal = full - edge + extra;
      const up = d < PIPE.lip, flying = !up && k < 1, [x, y, wall] = pipeAt(S * (up ? run : flying ? 1 : back) ** 1.4), a = wall - (flying ? .3 * Math.sin(Math.PI * k) : 0), tuck = Math.sin(Math.PI * clamp((k - .05) / .85));
      out.yaw = side * (up ? heading(run) : flying ? mix(edge, goal, mix(k, ease(k), .45)) : full + extra - heading(back));
      const h = r.pivot, lift = .07 * Math.min(1, a * 4); // straight skis on a curved wall touch at tip and tail
      out.x = side * (x - (h + lift) * Math.sin(a)); out.y = y + lift * Math.cos(a) + (flying ? 4 * RISE(m) * k * (1 - k) : 0) + h * (Math.cos(a) - 1); out.wall = side * a;
      p.crouch = up ? .35 + .38 * ease((d - 6) / 2.5) - .6 * ease((d - 9.4) / 1.6) : flying ? mix(.13, .82, tuck) : mix(mix(.13, .75, ease((d - PIPE.land) / 1.3)), .35, ease((d - PIPE.land - 1.6) / 4));
      p.arms = flying ? mix(.6, .3, tuck) : .5; p.twist = side * (-.45 * ease((d - 7) / 3) + .93 * ease((d - PIPE.lip + 1) / 1.8)) * (1 - ease((k - .35) / .55));
      if (flying) { out.air = 1; p.float = Math.sin(Math.PI * k) ** .5; if (m.grab) { p.grab = m.grab; p.grabK = clamp(Math.sin(Math.PI * clamp((k - .12) / .72)) * 2.2); p.tweak = tweaked(k); } } else out.spray = d >= PIPE.land && d < PIPE.land + 2 ? 1 : .2;
      eyes = up ? 0 : gaze(out.yaw / full, side * edge / full, side * goal / full);
      break; }
    case 'rail': {
      const a = m.in || 0, b = m.out || 0, f = B ? goofy : 1, [k1, y1] = air(RAIL.hop, railOn(m), m.side?0:.34, RAIL.h, m.side ? .53 :.32 + Math.max(0, Math.abs(a) - 90) / 420), [k3, y3] = air(RAIL.off, railDown(m), RAIL.h, 0, .22 + Math.max(0, Math.abs(b) - 90) / 420);
      const roll = (k, v) => mix(k, ease(k), Math.abs(v) > 180 ? .35 : 1), lift = Math.max(0, d - railDown(m)); // big spins turn at a steady rate
      if(m.side) out.x=-m.side*f*1.13*(1-ease(clamp((k1-.24)/.76)));
      out.yaw = rad(a * roll(clamp((k1 - .12)/.88), a) + b * roll(k3, b)) * f; const sideways = Math.abs(a) > 0 ? 1 : 0;
      if (d < RAIL.hop) { out.y = m.side?0:.34 * ease((d - 6) / 2); p.crouch = mix(.35, .7, ease((d - 4) / 3)) - .45 * ease((d - 7.2) / .8); p.arms = mix(.3, .8, ease((d - 6.2) / 1.8)); }
      else if (k1 < 1) { out.y = y1; p.crouch = mix(.25,.55,k1); p.arms = .8; out.air = 1; }
      else if (d < RAIL.off) {
        out.y = RAIL.h; p.crouch = .55; p.arms = .85; p.wide = 1; out.grind = 1;
        for (const [angle, start] of [[m.swap, m.second ? 10.7 : 12], [m.second, 13.75]]) {
          if (!angle) continue;
          const k = clamp((d - start) / 1.65);
          out.yaw += rad(angle) * ease(k);
          if (k > 0 && k < 1) {
            out.y += 1.24 * k * (1-k); out.air = 1; out.grind = 0;
            p.crouch = .55 + .2 * Math.sin(Math.PI*k);
          }
        }
      } else if (k3 < 1) { out.y = y3; p.crouch = .52; p.arms = mix(.85, .65, k3); out.air = 1; }
      else { p.crouch = mix(mix(.52, .82, ease(lift / .9)), .35, ease((lift - .9) / 2.6)); p.arms = mix(.65, .45, ease(lift / 3)); }
      if (d >= RAIL.off) out.yaw += rad((m.swap || 0) + (m.second || 0));
      if (sideways && !B) {
        const face = -Math.sin(out.yaw);
        p.twist = .86 * face; p.look = .66 * face;
        // On a big spin the shoulders lead the skis round instead of staying square to the rail.
        if (Math.abs(a) > 180 && d < railOn(m)) p.twist = mix(Math.sign(a) * (-.4 * ease((d - 4) / 3) + .88 * ease((d - 7.2) / 1.4)), p.twist, ease((k1 - .55) / .45));
        if (Math.abs(b) > 180 && k3 > 0) p.twist = mix(p.twist, Math.sign(b) * .48, ease(k3 * 3.5)) * (1 - ease((k3 - .5) / .5));
        p.wide = .4 + .6 * Math.min(k1, 1-k3);
      }
      if (B && out.grind && sideways) p.look = .001;
      { const on = turns(a), off = on + turns((m.swap || 0) + (m.second || 0)) - sw / 360, now = (out.yaw + rad(sw)) / full;
        if (Math.abs(a) > 180 && d < railOn(m)) eyes = gaze(now, sw / 360, on, .92);
        else if (Math.abs(b) > 180 && d >= RAIL.off) eyes = gaze(now, off, off + turns(b) - sw / 360, .95); }
      break; }
    case 'carve': sway(m.amp || 3, m.freq || 1.5, m.hard); break;
    case 'short': sway(m.amp || 1, m.freq || 3); out.yaw *= 1.25; if (m.hop) { const h = Math.max(0, Math.cos(d * m.freq * .6)); out.y = h * .34; p.crouch = .6 - .35 * h; out.air = h > .3; } break;
    case 'gates': sway(m.amp || 2, m.freq || 2, 1); p.crouch += .12; break;
    case 'powder': sway(m.amp || 2.2, m.freq || 1.5); out.y = -.1 + .07 * Math.cos(d * (m.freq || 1.5) * .6); out.roll *= .6; p.crouch = .35 + .25 * (1 - Math.cos(d * (m.freq || 1.5) * .6)) / 2; out.spray = 1.4; p.tips = -.06; break;
    case 'bumps': { sway(m.amp || 1, m.freq || 2); const h = mogul(out.x, d); out.y = h; p.crouch = .28 + h * 2; out.roll *= .55; break; }
    case 'wedge': if (B) { sway(1.4, 1.5); break; } if (m.amp) { sway(m.amp, m.freq); out.roll *= .35; } p.footZ = null; p.wedge = .3; p.wide = 1.9; p.crouch = .4; out.spray = .5; break;
    case 'slip': out.yaw = rad(B ? (m.toe ? -90 : 90) * goofy : 82); out.roll = 0; p.crouch = .42 + .08 * Math.sin(d * 1.2); pitch = B ? (m.toe ? .06 : -.1) : 0; if (B) p.edge = m.toe ? .7 : -.8; if (!B) p.twist = -.9; p.arms = .55; out.spray = .6 + .5 * Math.sin(d * 1.2); if (m.bumps) { out.y = mogul(0, d); p.crouch = .3 + out.y * 1.6; } break;
    case 'leaf': out.yaw = rad(90) * goofy; out.x = Math.sin(d * .42) * 3; tilt = Math.cos(d * .42) * .09; p.crouch = .45; p.arms = .6; p.look = Math.cos(d * .42) * .9; out.spray = .7; break;
    case 'stop': { const k = ease((d - 10) / 2.6); out.yaw = rad(86) * k * (B ? goofy : 1); p.crouch = .4 - .32 * Math.sin(Math.PI * clamp((d - 9) / 2.4)) + .42 * k; pitch = -.2 * k; if (B) p.edge = -k; if (!B) p.twist = -.95 * k; out.spray = k > .3 && d < 16 ? 2 : 0; out.halt = 15.5; break; }
    case 'switch': if (m.still) { p.crouch = .3; p.arms = .7; break; } sway(m.amp || 1.6, m.freq || 1.5); out.yaw += Math.PI; if (p.tilt) { p.tilt *= -1; p.hipX *= -1; } p.twist = .5; p.back = 1; p.look = 1.1; break;
    case 'flat': if (m.pop) { const [k, y] = air(10, 14, 0, 0, .62); out.y = y; pitch = 0; tilt = 0; out.ollie = Math.sin(2 * Math.PI * k); p.crouch = d < 10 ? mix(.35, .75, ease((d - 6) / 3.4)) : k < 1 ? .2 + .6 * Math.sin(Math.PI * k) : mix(.75, .35, ease((d - 14) / 3)); break; }
      { const k = ease((d - 8) / (Math.abs(m.spin) > 200 ? 9 : 5)); out.yaw = rad(m.spin || 180) * k * (B ? goofy : 1); p.crouch = .4 - .25 * Math.sin(Math.PI * clamp((d - 8) / 5)); p.arms = .6; eyes = gaze(out.yaw / full, 0, turns(m.spin || 180)); } break;
    case 'butter': { const k = ease((d - 6) / 3) * (1 - ease((d - 15) / 3)); out.press = .3 * k; p.hipX = .1 * k * goofy; p.arms = .35 + .5 * k; p.crouch = .4; out.yaw = m.spin ? rad(m.spin) * ease((d - 9) / 6) * goofy : 0; break; }
    case 'skin': { const a = t * 3.4; p.footZ = [Math.sin(a) * .2, -Math.sin(a) * .2]; p.crouch = .16; p.lean = .12; p.arms = .3; out.yaw = Math.PI; out.climb = 1; break; }
  }
  if (sw) { out.yaw += Math.PI; p.look = d < 10 ? 1.1 : 0; }
  if (dir < 0) { out.x *= -1; }
  if (B && !p.look && !out.air) p.look = 1.05 * goofy; // boarders look over the front shoulder
  else if (B && p.look && ['switch', 'jump', 'rail'].includes(m.kind)) p.look *= -goofy;
  // The neck covers what it can of the way from the chest to where the rider is looking.
  if (eyes !== null) { const rel = eyes * full - out.yaw; p.look = (B ? Math.atan2(Math.sin(rel + goofy * Math.PI / 2), Math.cos(rel + goofy * Math.PI / 2)) : rel) - (p.twist || 0); }
  if(m.guide)out.support=out.air||out.ollie?'Airborne':out.grind?(B?'Flat base':'Flat skis'):out.press?'Nose pressure':
    p.outside&&['carve','gates','short','wedge'].includes(m.kind)?(p.outside>0?'Left ski':'Right ski'):
    m.kind==='carve'&&!B?'Edge change':'';
  r.pose(p); r.root.position.y = out.y;
  r.spin.rotation.set(pitch + slope * Math.cos(out.yaw), out.yaw, tilt); r.inner.rotation.set(0, 0, 0); r.inner.position.set(0, -r.pivot, 0);
  // corks tip back over one shoulder and come upright again (bios go forward), flips carry on round
  if (out.air && (m.kind === 'jump' || m.kind === 'drop')) { const way = Math.sign(m.flip || -(m.cork || 0)) || 1, turn = Math.sign(m.spin || m.dir || 0);
    orient(r, out.yaw, m.flip ? pitch + slope : slope + way * face * Math.abs(tilt) * 1.25, -way * turn * (m.over ? 1.05 : m.flip ? .5 : m.cork ? .62 : 0)); }
  if (m.kind === 'pipe') r.spin.quaternion.copy(qa.setFromAxisAngle(FWD, out.wall)).multiply(qb.setFromAxisAngle(UP, out.yaw));
  // leaning, ollies and presses pivot at the snow, not the hips
  const L = out.air ? 0 : out.roll;
  r.root.rotation.set((out.ollie || 0) * -.28 + (out.press || 0), 0, L);
  if (out.press) r.root.position.y += Math.sin(out.press) * .5;
  return out;
}

