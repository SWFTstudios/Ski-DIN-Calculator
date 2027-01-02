// Serves public/ straight from the Worker bundle (imported as text or bytes, see wrangler.jsonc).
import langJs from '../public/lang.js';
import langFr from '../public/lang-fr.js';
import langDe from '../public/lang-de.js';
import langEs from '../public/lang-es.js';
import langJa from '../public/lang-ja.js';
import motion from '../public/motion.js';
import moves from '../public/moves.js';
import onfoot from '../public/onfoot.js';
import handling from '../public/handling.js';
import ragdoll from '../public/ragdoll.js';
import yard from '../public/yard.js';
import bodyShape from '../public/cloth/body.cloth';
import poling from '../public/poling.js';
import feetJs from '../public/feet.js';
import tailor from '../public/tailor.js';
import steez from '../public/steez.js';
import shape from '../public/shape.js';
import anatomy from '../public/anatomy.js';
import musclesJs from '../public/muscles.js';
import drape from '../public/drape.js';
import dangle from '../public/dangle.js';
import carry from '../public/carry.js';
import bootsJs from '../public/boots.js';
import fittedJs from '../public/fitted.js';
import openfront from '../public/openfront.js';
import vestCloth from '../public/cloth/vest.cloth';
import vestSewn from '../public/cloth/vest.webp';
import workvestCloth from '../public/cloth/workvest.cloth';
import workvestSewn from '../public/cloth/workvest.webp';
import decals from '../public/decals.js';
import hairJs from '../public/hair.js';
import stuff from '../public/stuff.js';
import face from '../public/face.js';
import faceShape from '../public/cloth/face.cloth';
import moodShapes from '../public/cloth/moods.cloth';
import handShapes from '../public/cloth/hands.cloth';
import fabricScans from '../public/fabrics.webp';
import faceSkin from '../public/cloth/face.webp';
import baggy from '../public/cloth/baggy.cloth';
import wide from '../public/cloth/wide.cloth';
import shell from '../public/cloth/shell.cloth';
import hoodie from '../public/cloth/hoodie.cloth';
import hoodup from '../public/cloth/hoodup.cloth';
import puffer from '../public/cloth/puffer.cloth';
import jacket from '../public/cloth/jacket.cloth';
import shirt from '../public/cloth/shirt.cloth';
import tee from '../public/cloth/tee.cloth';
import baggySewn from '../public/cloth/baggy.webp';
import wideSewn from '../public/cloth/wide.webp';
import shellSewn from '../public/cloth/shell.webp';
import hoodieSewn from '../public/cloth/hoodie.webp';
import hoodupSewn from '../public/cloth/hoodup.webp';
import anorakSewn from '../public/cloth/anorak.webp';
import zipupSewn from '../public/cloth/zipup.webp';
import fleeceSewn from '../public/cloth/fleece.webp';
import flannelSewn from '../public/cloth/flannel.webp';
import teeSewn from '../public/cloth/tee.webp';
import pufferSewn from '../public/cloth/puffer.webp';
import academy from '../public/academy.js';
import howto from '../public/howto.js';
import trickrun from '../public/trickrun.js';
import trickrunui from '../public/trickrunui.js';
import onboard from '../public/onboard.js';
import onboardCss from '../public/onboard.css';
import lookCss from '../public/look.css';
import barCss from '../public/bar.css';
import pauseMenuCss from '../public/pausemenu.css';
import frostIce from '../public/frost.webp';
import rimeGrain from '../public/rime.webp';
import playMode from '../public/playmode.js';
import demoJs from '../public/demo.js';
import squadJs from '../public/squad.js';
import squadUi from '../public/squadui.js';
import pauseDeck from '../public/pausedeck.js';
import rideHudCss from '../public/ridehud.css';
import rideHud from '../public/ridehud.js';
import bar from '../public/bar.js';
import statsJs from '../public/stats.js';
import stats from './stats.js';
import tally from './tally.js';
import keysCss from '../public/keys.css';
import menuCss from '../public/menu.css';
import keys from '../public/keys.js';
import setups from '../public/setups.js';
import controlsui from '../public/controlsui.js';
import rumble from '../public/rumble.js';
import replay from '../public/replay.js';
import studio from '../public/studio.js';
import callouts from '../public/callouts.js';
import filmModel from '../public/film.js';
import storyboard from '../public/storyboard.js';
import looks from '../public/looks.js';
import soundtrack from '../public/soundtrack.js';
import procut from '../public/procut.js';
import darkroom from '../public/darkroom.js';
import develop from '../public/develop.js';
import retouch from '../public/retouch.js';
import darkroomCss from '../public/darkroom.css';
import timeline from '../public/timeline.js';
import padEdit from '../public/padedit.js';
import studioCss from '../public/studio.css';
import video from '../public/video.js';
import crew from '../public/crew.js';
import views from '../public/views.js';
import actioncam from '../public/actioncam.js';
import selfie from '../public/selfie.js';
import cell from '../public/cell.js';
import scan from '../public/scan.js';
import scanned from '../public/scanned.js';
import shapesJs from '../public/shapes.js';
import rigJs from '../public/rig.js';
import rigCss from '../public/rig.css';
import modelsJs from '../public/models.js';
import scanCss from '../public/scan.css';
import filmers from '../public/filmers.js';
import angles from '../public/angles.js';
import actionview from '../public/actionview.js';
import camui from '../public/camui.js';
import pov from '../public/pov.js';
import headcam from '../public/headcam.js';
import neck from '../public/neck.js';
import sight from '../public/sight.js';
import chop from '../public/chop.js';
import needle from '../public/needle.js';
import rocks from '../public/rocks.js';
import goggles from '../public/goggles.js';
import wet from '../public/wet.js';
import save from '../public/save.js';
import footing from '../public/footing.js';
import catch_ from '../public/catch.js';
import freespin from '../public/freespin.js';
import stills from '../public/stills.js';
import lessons from '../public/lessons.js';
import home from '../public/home.html';
import homeCss from '../public/home.css';
import homeJs from '../public/home.js';
import homeData from '../public/homedata.js';
import homeJump from '../public/homejump.js';
import homeCoach from '../public/homecoach.js';
import homeSame from '../public/homesame.js';
import homeDrop from '../public/homedrop.js';
import homeApp from '../public/homeapp.js';
import homeFlight from '../public/homeflight.js';
import trainPage from '../public/train.html';
import trainJs from '../public/train.js';
import index from '../public/index.html';
import gearPage from '../public/gear.html';
import hubCss from '../public/hub.css';
import css from '../public/styles.css';
import hub from '../public/hub.js';
import app from '../public/app.js';
import din from '../public/din.js';
import gear from '../public/gear.js';
import tricks from '../public/tricks.js';
import find from '../public/find.js';
import clips from '../public/clips.js';
import rider from '../public/rider.js';
import freeride from '../public/freeride.js';
import takeoff from '../public/takeoff.js';
import real from '../public/real.js';
import takes from '../public/takes.js';
import walks from '../public/walks.js';
import sweep from '../public/sweep.js';
import huck from '../public/huck.js';
import sideflip from '../public/sideflip.js';
import whip from '../public/whip.js';
import hopon from '../public/hopon.js';
import recoil from '../public/recoil.js';
import tremor from '../public/tremor.js';
import surfaces from '../public/surfaces.js';
import airForm from '../public/form.js';
import alive from '../public/alive.js';
import habits from '../public/habits.js';
import easy from '../public/easy.js';
import parkski from '../public/parkski.js';
import fluid from '../public/fluid.js';
import world from '../public/world.js';
import sound from '../public/sound.js';
import course from '../public/course.js';
import ruka from '../public/ruka.js';
import tremblant from '../public/tremblant.js';
import resorts from '../public/resorts.js';
import { PACKS } from './packs.js';
import joins from '../public/joins.js';
import forks from '../public/forks.js';
import tremblantmap from '../public/tremblantmap.js';
import trailmap from '../public/trailmap.js';
import places from '../public/places.js';
import painted from '../public/painted.js';
import loungeJs from '../public/lounge.js';
import feelingsJs from '../public/feelings.js';
import gesturesJs from '../public/gestures.js';
import smalltalkJs from '../public/smalltalk.js';
import needsJs from '../public/needs.js';
import contactsJs from '../public/contacts.js';
import talksJs from '../public/talks.js';
import hangoutJs from '../public/hangout.js';
import reachJs from '../public/reach.js';
import digJs from '../public/dig.js';
import shovelViewJs from '../public/shovelview.js';
import sledJs from '../public/sled.js';
import sledCallJs from '../public/sledcall.js';
import convoyJs from '../public/convoy.js';
import sledViewJs from '../public/sledview.js';
import footPad from '../public/footpad.js';
import footPadCss from '../public/footpad.css';
import insideJs from '../public/inside.js';
import insideviewJs from '../public/insideview.js';
import shoppingJs from '../public/shopping.js';
import shopviewJs from '../public/shopview.js';
import shopArt from '../public/shopart.webp';
import hangviewJs from '../public/hangview.js';
import hanguiJs from '../public/hangui.js';
import walletJs from '../public/wallet.js';
import findsJs from '../public/finds.js';
import findsView from '../public/findsview.js';
import findsUi from '../public/findsui.js';
import findsCss from '../public/finds.css';
import chimesJs from '../public/chimes.js';
import lodgeJs from '../public/lodge.js';
import lodgeRack from '../public/lodge.webp';
import pickerJs from '../public/picker.js';
import pickerCss from '../public/picker.css';
import reliefJs from '../public/relief.js';
import rangesJs from '../public/ranges.js';
import { RELIEFS } from './reliefs.js';
import contours from '../public/contours.js';
import { LANDS } from './lands.js';
import mountain from '../public/mountain.js';
import powder from '../public/powder.js';
import prints from '../public/prints.js';
import caked from '../public/caked.js';
import snowman from '../public/snowman.js';
import body from '../public/body.js';
import kit from '../public/kit.js';
import gloves from '../public/gloves.js';
import wear from '../public/wear.js';
import headgear from '../public/headgear.js';
import flow from '../public/flow.js';
import helpJs from '../public/help.js';
import helpUi from '../public/helpui.js';
import wardrobe from '../public/wardrobe.js';
import racks from '../public/wardrobe.webp';
import coach from '../public/coach.js';
import coachView from '../public/coachview.js';
import sw from '../public/sw.js';
import three from '../public/vendor/three-0.170.0.module.min.js';
import manifest from '../public/manifest.webmanifest';
import sync from '../public/sync.js';
import cloud from '../public/cloud.js';
import project from '../public/project.js';
import mark from '../public/mark.js';
import offer from '../public/offer.js';
import proPage from '../public/pro.html';
import proJs from '../public/pro.js';
import dealCss from '../public/deal.css';
import getPage from '../public/get.html';
import getJs from '../public/get.js';
import privacy from '../public/privacy.html';
import countPage from '../public/count.html';
import terms from '../public/terms.html';
import strip from '../public/strip.js';
import account from '../public/account.js';
import storyJs from '../public/story.js';
import storyUi from '../public/storyui.js';
import storyCss from '../public/story.css';
import inkJs from '../public/ink.js';
import inkCss from '../public/ink.css';
import callsJs from '../public/calls.js';
import clockJs from '../public/clock.js';
import clockUi from '../public/clockui.js';
import callsUi from '../public/callsui.js';
import favorsJs from '../public/favors.js';
import favorsUi from '../public/favorsui.js';
import savesJs from '../public/saves.js';
import savesUi from '../public/savesui.js';
import closedJs from '../public/closed.js';
import patrolJs from '../public/patrol.js';
import newsJs from '../public/news.js';
import liveJs from '../public/live.js';
import updatesText from '../public/updates.json';
import { versions, live } from './updates.js';
import newsPatrol from '../public/art/news-patrol.webp';
import newsRoam from '../public/art/news-roam.webp';
import photoEditorArt from '../public/art/photo-editor.webp';
import loadingJs from '../public/loading.js';
import loadingCss from '../public/loading.css';
import startSki from '../public/art/start-ski.webp';
import startBoard from '../public/art/start-board.webp';
import loadFilm from '../public/art/load-film.webp';
import loadHollow from '../public/art/load-hollow.webp';
import loadNewyork from '../public/art/load-newyork.webp';
import loadRider from '../public/art/load-rider.webp';
import loadFoundry from '../public/art/load-foundry.webp';
import loadLeviathan from '../public/art/load-leviathan.webp';
import newsPeople from '../public/art/news-people.webp';
import newsHands from '../public/art/news-hands.webp';
import newsLive from '../public/art/news-live.webp';
import patrolUi from '../public/patrolui.js';
import patrolView from '../public/patrolview.js';
import patrolCss from '../public/patrol.css';
import phoneKit from '../public/phonekit.js';
import phoneKitCss from '../public/phonekit.css';
import phoneSound from '../public/phonesound.js';
import airJs from '../public/air.js';
import voicesJs from '../public/voices.js';
import callsCss from '../public/calls.css';
import contestJs from '../public/contest.js';
import arenaJs from '../public/arena.js';
import bibJs from '../public/bib.js';
import contestView from '../public/contestview.js';
import contestUi from '../public/contestui.js';
import contestCss from '../public/contest.css';
import online from '../public/online.js';
import palsJs from '../public/pals.js';
import palsCss from '../public/pals.css';
import sharingJs from '../public/sharing.js';
import sharingCss from '../public/sharing.css';
import onlineCss from '../public/online.css';
import net from '../public/net.js';
import ghostLine from '../public/ghostline.js';
import marker from '../public/marker.js';
import crowdJs from '../public/crowd.js';
import herdJs from '../public/herd.js';
import crowdView from '../public/crowdview.js';
import solidBump from '../public/bump.js';
import socialMemory from '../public/social.js';
import snowballFlight from '../public/snowball.js';
import chatterLines from '../public/chatter.js';
import readyJs from '../public/ready.js';
import blocksJs from '../public/blocks.js';
import crowdLifeJs from '../public/crowdlife.js';
import peopleUiJs from '../public/peopleui.js';
import handsUiJs from '../public/handsui.js';
import population from '../public/population.js';
import people from '../public/people.js';
import baseFolk from '../public/basefolk.js';
import closeUp from '../public/closeup.js';
import meetUp from '../public/meet.js';
import baseView from '../public/baseview.js';
import ghostsJs from '../public/ghosts.js';
import guestsJs from '../public/guests.js';
import styleJs from '../public/style.js';
import parks from '../public/parks.js';
import realm from '../public/realm.js';
import realmFit from '../public/realmfit.js';
import realmView from '../public/realmview.js';
import realmBuilder from '../public/realmbuilder.js';
import realmCrew from '../public/realmcrew.js';
import firstWorld from '../public/firstworld.js';
import galleryJs from '../public/gallery.js';
import myLibrary from '../public/mylibrary.js';
import raceJs from '../public/race.js';
import racingJs from '../public/racing.js';
import raceView from '../public/raceview.js';
import bendJs from '../public/bend.js';
import parkFit from '../public/parkfit.js';
import parkFlow from '../public/parkflow.js';
import scoreSheet from '../public/scoresheet.js';
import parkCrew from '../public/parkcrew.js';
import askJs from '../public/ask.js';
import lessonJs from '../public/lesson.js';
import firstPark from '../public/firstpark.js';
import parkView from '../public/parkview.js';
import builderJs from '../public/builder.js';
import builderCss from '../public/builder.css';
import pipe from '../public/pipe.js';
import hall from '../public/hall.js';
import roam from '../public/roam.js';
import graphics from '../public/graphics.js';
import rich from '../public/rich.js';
import roamView from '../public/roamview.js';
import wildsJs from '../public/wilds.js';
import wildView from '../public/wildview.js';
import summitsJs from '../public/summits.js';
import arrivalJs from '../public/arrival.js';
import helicopterJs from '../public/helicopter.js';
import hoodsJs from '../public/hoods.js';
import cabinsJs from '../public/cabins.js';
import liftlineJs from '../public/liftline.js';
import liftsoundJs from '../public/liftsound.js';
import chairsJs from '../public/chairs.js';
import rideupJs from '../public/rideup.js';
import villageJs from '../public/village.js';
import villageView from '../public/villageview.js';
import wildJs from '../public/wild.js';
import beamsJs from '../public/beams.js';
import lightingJs from '../public/lighting.js';
import artworkJs from '../public/artwork.js';
import artCometSki from '../public/art/comet-ski.webp';
import artCometBoard from '../public/art/comet-board.webp';
import artTideSki from '../public/art/tide-ski.webp';
import artTideBoard from '../public/art/tide-board.webp';
import artSpraySki from '../public/art/spray-ski.webp';
import artSprayBoard from '../public/art/spray-board.webp';
import artKoiSki from '../public/art/koi-ski.webp';
import artKoiBoard from '../public/art/koi-board.webp';
import artSerpentSki from '../public/art/serpent-ski.webp';
import artSerpentBoard from '../public/art/serpent-board.webp';
import artMothSki from '../public/art/moth-ski.webp';
import artMothBoard from '../public/art/moth-board.webp';
import artRidgeSki from '../public/art/ridge-ski.webp';
import artRidgeBoard from '../public/art/ridge-board.webp';
import artBloomSki from '../public/art/bloom-ski.webp';
import artBloomBoard from '../public/art/bloom-board.webp';
import artXraySki from '../public/art/xray-ski.webp';
import artXrayBoard from '../public/art/xray-board.webp';
import artChromeSki from '../public/art/chrome-ski.webp';
import artChromeBoard from '../public/art/chrome-board.webp';
import artKioskSki from '../public/art/kiosk-ski.webp';
import artKioskBoard from '../public/art/kiosk-board.webp';
import artCorvidSki from '../public/art/corvid-ski.webp';
import artCorvidBoard from '../public/art/corvid-board.webp';
import artDaybreakSki from '../public/art/daybreak-ski.webp';
import artDaybreakBoard from '../public/art/daybreak-board.webp';
import artTimberSki from '../public/art/timber-ski.webp';
import artTimberBoard from '../public/art/timber-board.webp';
import artFirstLight from '../public/art/firstlight.webp';
import texturelightprints from '../public/art/lightprints.webp';
import texturedawn from '../public/art/dawn.webp';
import texturesnowgrain from '../public/art/snowgrain.webp';
import texturebrushed from '../public/art/brushed.webp';
import artPark from '../public/art/park.webp';
import aspensWebp from '../public/aspens.webp';
import grassWebp from '../public/grass.webp';
import scansJs from '../public/scans.js';
import scansWebp from '../public/scans.webp';
import reliefWebp from '../public/relief.webp';
import roomsWebp from '../public/rooms.webp';
import firsWebp from '../public/firs.webp';
import boughWebp from '../public/bough.webp';
import spruces from '../public/spruces.bin';
import foley from '../public/foley.js';
import foleyMap from '../public/foleymap.js';
import foleySound from '../public/foley.mp3';
import vistaJs from '../public/vista.js';
import bigbearView from '../public/ranges/bigbear.webp';
import breckenridgeView from '../public/ranges/breckenridge.webp';
import buttermilkView from '../public/ranges/buttermilk.webp';
import copperView from '../public/ranges/copper.webp';
import keystoneView from '../public/ranges/keystone.webp';
import mammothView from '../public/ranges/mammoth.webp';
import parkcityView from '../public/ranges/parkcity.webp';
import rukaView from '../public/ranges/ruka.webp';
import tremblantView from '../public/ranges/tremblant.webp';
import minimap from '../public/minimap.js';
import waypointJs from '../public/waypoint.js';
import wayArrow from '../public/wayarrow.js';
import jibs from '../public/jibs.js';
import city from '../public/city.js';
import stairSet from '../public/stairset.js';
import signaturesJs from '../public/signatures.js';
import cityView from '../public/cityview.js';
import roomsJs from '../public/rooms.js';
import edgesJs from '../public/edges.js';
import roomsView from '../public/roomsview.js';
import newYork from '../public/newyork.js';
import newYorkView from '../public/newyorkview.js';
import townJs from '../public/town.js';
import townView from '../public/townview.js';
import townJibs from '../public/townjibs.js';
import lodgeRooms from '../public/lodgerooms.js';
import steel from '../public/steel.js';
import wallrideJs from '../public/wallride.js';
import urbanJs from '../public/urban.js';
import urbanView from '../public/urbanview.js';
import jamJs from '../public/jam.js';
import peaks from '../public/peaks.js';
import peaksView from '../public/peaksview.js';
import worlds from '../public/worlds.js';
import levelJs from '../public/level.js';
import leviathan from '../public/leviathan.js';
import cloudbreakJs from '../public/cloudbreak.js';
import cloudseaJs from '../public/cloudsea.js';
import heliskiJs from '../public/heliski.js';
import helibaseJs from '../public/helibase.js';
import radioJs from '../public/radio.js';
import heliCss from '../public/heli.css';
import toybox from '../public/toybox.js';
import toyview from '../public/toyview.js';
import stockJs from '../public/stock.js';
import mallJs from '../public/mall.js';
import mallview from '../public/mallview.js';
import worldsView from '../public/worldsview.js';
import weather from '../public/weather.js';
import snowfall from '../public/snowfall.js';
import marks from '../public/marks.js';
import kiosk from '../public/kiosk.js';
import flagsJs from '../public/flags.js';
import flagSheet from '../public/flags.webp';
import kioskPrint from '../public/kioskprint.js';
import kioskPrints from '../public/kiosk.webp';
import kioskRack from '../public/kioskrack.webp';
import line from './kiosk.js';
import split from '../public/split.js';
import phone from '../public/phone.js';
import cursor from '../public/cursor.js';
import qrScan from '../public/qrscan.js';
import qrRead from '../public/qrread.js';
import party from '../public/party.js';
import votes from '../public/votes.js';
import seatmenu from '../public/seatmenu.js';
import partyCss from '../public/party.css';
import link from '../public/link.js';
import qr from '../public/qr.js';
import padPage from '../public/pad.html';
import padJs from '../public/pad.js';
import padCss from '../public/pad.css';
import { api } from './api.js';
import { rooms, strangers } from './room.js';
import { lobby } from './lobby.js';
import { ghosts } from './ghosts.js';
import { guests } from './guests.js';
export { Room } from './room.js';
import safety from '../public/safety.js';
import entryJs from '../public/entry.js';
import sharedPage from '../public/shared.html';
import parentPage from '../public/parent.html';
import parentJs from '../public/parent.js';
import libraryPage from '../public/library.html';
import libFind from '../public/libfind.js';
import libraryJs from '../public/library.js';
import libraryCss from '../public/library.css';
import moveList from '../public/movelist.js';
import showroomJs from '../public/showroom.js';
import teachJs from '../public/teach.js';
import teachCss from '../public/teach.css';
import trickMoves from '../public/trickmoves.js';
import trickCoach from '../public/trickcoach.js';
import review from '../public/review.html';
import reviewJs from '../public/review.js';
import icon from '../public/icon.png';
import iconMask from '../public/icon-mask.png';
import favicon from '../public/favicon.png';

const HTML = 'text/html; charset=utf-8', CSS = 'text/css; charset=utf-8', JS = 'text/javascript; charset=utf-8', CLOTH = 'application/octet-stream';
const FILES = {
  '/deal.css': [dealCss, CSS], '/get.html': [getPage, HTML], '/get.js': [getJs, JS],
  '/howto.js': [howto, JS],
  '/trickrun.js': [trickrun, JS], '/trickrunui.js': [trickrunui, JS],
  '/lang.js': [langJs, JS],
  '/pals.js': [palsJs, JS], '/pals.css': [palsCss, CSS], '/stats.js': [statsJs, JS],
  '/sharing.js': [sharingJs, JS], '/sharing.css': [sharingCss, CSS],
  '/lang-fr.js': [langFr, JS],
  '/lang-de.js': [langDe, JS],
  '/lang-es.js': [langEs, JS],
  '/lang-ja.js': [langJa, JS],
  '/entry.js': [entryJs, JS], '/shared.html': [sharedPage, HTML], '/parent.html': [parentPage, HTML], '/parent.js': [parentJs, JS],
  '/library': [libraryPage, HTML], '/library.html': [libraryPage, HTML], '/library.js': [libraryJs, JS], '/libfind.js': [libFind, JS], '/library.css': [libraryCss, CSS], '/movelist.js': [moveList, JS],
  '/showroom.js': [showroomJs, JS], '/teach.js': [teachJs, JS], '/teach.css': [teachCss, CSS], '/trickmoves.js': [trickMoves, JS], '/trickcoach.js': [trickCoach, JS],
  '/': [home, HTML], '/home.css': [homeCss, CSS], '/home.js': [homeJs, JS], '/homedata.js': [homeData, JS], '/homeapp.js': [homeApp, JS], '/homejump.js': [homeJump, JS], '/homecoach.js': [homeCoach, JS], '/homeflight.js': [homeFlight, JS], '/homedrop.js': [homeDrop, JS], '/homesame.js': [homeSame, JS], '/train.html': [trainPage, HTML], '/train.js': [trainJs, JS], '/play': [index, HTML], '/demo': [index, HTML], '/demo.js': [demoJs, JS], '/index.html': [index, HTML], '/gear.html': [gearPage, HTML], '/hub.css': [hubCss, CSS], '/styles.css': [css, CSS],
  '/story.js': [storyJs, JS], '/storyui.js': [storyUi, JS], '/story.css': [storyCss, CSS], '/ink.js': [inkJs, JS], '/ink.css': [inkCss, CSS],
  '/art/start-ski.webp': [startSki, 'image/webp'], '/art/start-board.webp': [startBoard, 'image/webp'],
  '/loading.js': [loadingJs, JS], '/loading.css': [loadingCss, CSS], '/art/load-film.webp': [loadFilm, 'image/webp'], '/art/load-hollow.webp': [loadHollow, 'image/webp'], '/art/load-newyork.webp': [loadNewyork, 'image/webp'], '/art/load-rider.webp': [loadRider, 'image/webp'], '/art/load-foundry.webp': [loadFoundry, 'image/webp'], '/art/load-leviathan.webp': [loadLeviathan, 'image/webp'],
  '/calls.js': [callsJs, JS], '/clock.js': [clockJs, JS], '/clockui.js': [clockUi, JS], '/saves.js': [savesJs, JS], '/savesui.js': [savesUi, JS], '/favors.js': [favorsJs, JS], '/favorsui.js': [favorsUi, JS], '/closed.js': [closedJs, JS], '/patrol.js': [patrolJs, JS], '/news.js': [newsJs, JS], '/live.js': [liveJs, JS], '/art/news-patrol.webp': [newsPatrol, 'image/webp'], '/art/news-roam.webp': [newsRoam, 'image/webp'], '/art/photo-editor.webp': [photoEditorArt, 'image/webp'], '/art/news-people.webp': [newsPeople, 'image/webp'], '/art/news-hands.webp': [newsHands, 'image/webp'], '/art/news-live.webp': [newsLive, 'image/webp'], '/patrolui.js': [patrolUi, JS], '/patrolview.js': [patrolView, JS], '/patrol.css': [patrolCss, CSS], '/callsui.js': [callsUi, JS], '/voices.js': [voicesJs, JS], '/air.js': [airJs, JS], '/phonekit.js': [phoneKit, JS], '/phonesound.js': [phoneSound, JS], '/phonekit.css': [phoneKitCss, CSS], '/calls.css': [callsCss, CSS], '/wallet.js': [walletJs, JS], '/finds.js': [findsJs, JS], '/findsview.js': [findsView, JS], '/findsui.js': [findsUi, JS], '/finds.css': [findsCss, CSS], '/chimes.js': [chimesJs, JS],
  '/academy.js': [academy, JS], '/onboard.js': [onboard, JS], '/onboard.css': [onboardCss, CSS], '/look.css': [lookCss, CSS], '/bar.css': [barCss, CSS], '/bar.js': [bar, JS],
  '/motion.js': [motion, JS], '/ragdoll.js': [ragdoll, JS], '/yard.js': [yard, JS], '/moves.js': [moves, JS], '/marker.js': [marker, JS], '/tailor.js': [tailor, JS], '/steez.js': [steez, JS], '/shape.js': [shape, JS], '/anatomy.js': [anatomy, JS], '/muscles.js': [musclesJs, JS], '/drape.js': [drape, JS], '/ghosts.js': [ghostsJs, JS], '/ghostline.js': [ghostLine, JS], '/crowd.js': [crowdJs, JS], '/population.js': [population, JS], '/people.js': [people, JS], '/basefolk.js': [baseFolk, JS], '/baseview.js': [baseView, JS], '/crowdview.js': [crowdView, JS], '/stuff.js': [stuff, JS], '/scan.js': [scan, JS], '/scanned.js': [scanned, JS], '/scan.css': [scanCss, CSS], '/face.js': [face, JS], '/cloth/face.cloth': [faceShape, CLOTH], '/cloth/body.cloth': [bodyShape, CLOTH], '/cloth/face.webp': [faceSkin, 'image/webp'], '/cloth/baggy.cloth': [baggy, CLOTH], '/cloth/wide.cloth': [wide, CLOTH], '/cloth/shell.cloth': [shell, CLOTH], '/cloth/hoodie.cloth': [hoodie, CLOTH], '/cloth/jacket.cloth': [jacket, CLOTH], '/cloth/shirt.cloth': [shirt, CLOTH], '/cloth/tee.cloth': [tee, CLOTH], '/cloth/puffer.cloth': [puffer, CLOTH], '/cloth/baggy.webp': [baggySewn, 'image/webp'], '/cloth/wide.webp': [wideSewn, 'image/webp'], '/cloth/shell.webp': [shellSewn, 'image/webp'], '/cloth/hoodie.webp': [hoodieSewn, 'image/webp'], '/cloth/zipup.webp': [zipupSewn, 'image/webp'], '/cloth/fleece.webp': [fleeceSewn, 'image/webp'], '/cloth/flannel.webp': [flannelSewn, 'image/webp'], '/cloth/tee.webp': [teeSewn, 'image/webp'], '/cloth/anorak.webp': [anorakSewn, 'image/webp'], '/cloth/puffer.webp': [pufferSewn, 'image/webp'], '/keys.css': [keysCss, CSS], '/menu.css': [menuCss, CSS], '/keys.js': [keys, JS], '/setups.js': [setups, JS], '/controlsui.js': [controlsui, JS], '/rumble.js': [rumble, JS], '/views.js': [views, JS], '/crew.js': [crew, JS], '/selfie.js': [selfie, JS], '/filmers.js': [filmers, JS], '/actioncam.js': [actioncam, JS], '/actionview.js': [actionview, JS], '/camui.js': [camui, JS], '/replay.js': [replay, JS], '/studio.js': [studio, JS], '/studio.css': [studioCss, CSS], '/video.js': [video, JS], '/cell.js': [cell, JS],
  '/wilds.js': [wildsJs, JS], '/wildview.js': [wildView, JS], '/summits.js': [summitsJs, JS],
  '/flags.js': [flagsJs, JS], '/flags.webp': [flagSheet, 'image/webp'], '/hoods.js': [hoodsJs, JS], '/cabins.js': [cabinsJs, JS], '/help.js': [helpJs, JS], '/helpui.js': [helpUi, JS], '/jam.js': [jamJs, JS], '/village.js': [villageJs, JS], '/villageview.js': [villageView, JS], '/minimap.js': [minimap, JS], '/waypoint.js': [waypointJs, JS], '/wayarrow.js': [wayArrow, JS], '/parks.js': [parks, JS], '/level.js': [levelJs, JS], '/leviathan.js': [leviathan, JS], '/cloudbreak.js': [cloudbreakJs, JS], '/cloudsea.js': [cloudseaJs, JS], '/heliski.js': [heliskiJs, JS], '/helibase.js': [helibaseJs, JS], '/radio.js': [radioJs, JS], '/heli.css': [heliCss, CSS], '/liftline.js': [liftlineJs, JS], '/shapes.js': [shapesJs, JS], '/rig.js': [rigJs, JS], '/rig.css': [rigCss, CSS], '/models.js': [modelsJs, JS], '/chairs.js': [chairsJs, JS], '/rideup.js': [rideupJs, JS], '/realm.js': [realm, JS], '/realmfit.js': [realmFit, JS], '/realmview.js': [realmView, JS], '/realmbuilder.js': [realmBuilder, JS], '/realmcrew.js': [realmCrew, JS], '/firstworld.js': [firstWorld, JS], '/gallery.js': [galleryJs, JS], '/mylibrary.js': [myLibrary, JS], '/race.js': [raceJs, JS], '/racing.js': [racingJs, JS], '/raceview.js': [raceView, JS], '/parkfit.js': [parkFit, JS], '/bend.js': [bendJs, JS], '/parkflow.js': [parkFlow, JS], '/scoresheet.js': [scoreSheet, JS], '/parkview.js': [parkView, JS], '/builder.js': [builderJs, JS], '/builder.css': [builderCss, CSS], '/marks.js': [marks, JS], '/weather.js': [weather, JS], '/snowfall.js': [snowfall, JS], '/kiosk.js': [kiosk, JS], '/kioskprint.js': [kioskPrint, JS], '/kiosk.webp': [kioskPrints, 'image/webp'], '/kioskrack.webp': [kioskRack, 'image/webp'], '/jibs.js': [jibs, JS], '/steel.js': [steel, JS], '/wallride.js': [wallrideJs, JS], '/urban.js': [urbanJs, JS], '/urbanview.js': [urbanView, JS], '/peaks.js': [peaks, JS], '/peaksview.js': [peaksView, JS], '/worlds.js': [worlds, JS], '/worldsview.js': [worldsView, JS], '/online.js': [online, JS], '/online.css': [onlineCss, CSS], '/net.js': [net, JS], '/pipe.js': [pipe, JS], '/hall.js': [hall, JS], '/roam.js': [roam, JS], '/roamview.js': [roamView, JS], '/graphics.js': [graphics, JS], '/rich.js': [rich, JS], '/ridehud.css': [rideHudCss, CSS], '/ridehud.js': [rideHud, JS], '/cloth/hands.cloth': [handShapes, CLOTH],
  '/angles.js': [angles, JS], '/ranges.js': [rangesJs, JS], '/places.js': [places, JS], '/painted.js': [painted, JS], '/picker.js': [pickerJs, JS], '/picker.css': [pickerCss, CSS], '/relief.js': [reliefJs, JS],
  '/arrival.js': [arrivalJs, JS], '/helicopter.js': [helicopterJs, JS],
  '/liftsound.js': [liftsoundJs, JS],
  '/herd.js': [herdJs, JS],
  '/ready.js': [readyJs, JS], '/blocks.js': [blocksJs, JS], '/bump.js': [solidBump, JS], '/social.js': [socialMemory, JS], '/snowball.js': [snowballFlight, JS], '/chatter.js': [chatterLines, JS], '/crowdlife.js': [crowdLifeJs, JS], '/peopleui.js': [peopleUiJs, JS], '/handsui.js': [handsUiJs, JS], '/contest.js': [contestJs, JS], '/contestview.js': [contestView, JS], '/contestui.js': [contestUi, JS], '/contest.css': [contestCss, CSS],
  '/cloth/moods.cloth': [moodShapes, CLOTH], '/feelings.js': [feelingsJs, JS], '/gestures.js': [gesturesJs, JS], '/closeup.js': [closeUp, JS], '/meet.js': [meetUp, JS], '/lounge.js': [loungeJs, JS], '/smalltalk.js': [smalltalkJs, JS], '/needs.js': [needsJs, JS], '/contacts.js': [contactsJs, JS], '/talks.js': [talksJs, JS], '/hangout.js': [hangoutJs, JS], '/hangview.js': [hangviewJs, JS], '/hangui.js': [hanguiJs, JS],
  '/dangle.js': [dangle, JS], '/cloth/hoodup.cloth': [hoodup, CLOTH], '/cloth/hoodup.webp': [hoodupSewn, 'image/webp'],
  '/reach.js': [reachJs, JS], '/dig.js': [digJs, JS], '/shovelview.js': [shovelViewJs, JS], '/sled.js': [sledJs, JS], '/sledcall.js': [sledCallJs, JS], '/convoy.js': [convoyJs, JS], '/sledview.js': [sledViewJs, JS], '/footpad.js': [footPad, JS], '/footpad.css': [footPadCss, CSS], '/lounge.js': [loungeJs, JS], '/smalltalk.js': [smalltalkJs, JS], '/needs.js': [needsJs, JS], '/contacts.js': [contactsJs, JS], '/talks.js': [talksJs, JS], '/hangout.js': [hangoutJs, JS], '/hangview.js': [hangviewJs, JS], '/hangui.js': [hanguiJs, JS], '/lodge.js': [lodgeJs, JS], '/lodge.webp': [lodgeRack, 'image/webp'],
  '/angles.js': [angles, JS], '/village.js': [villageJs, JS], '/villageview.js': [villageView, JS], '/minimap.js': [minimap, JS], '/waypoint.js': [waypointJs, JS], '/wayarrow.js': [wayArrow, JS], '/parks.js': [parks, JS], '/parkfit.js': [parkFit, JS], '/bend.js': [bendJs, JS], '/parkflow.js': [parkFlow, JS], '/scoresheet.js': [scoreSheet, JS], '/parkcrew.js': [parkCrew, JS], '/ask.js': [askJs, JS], '/lesson.js': [lessonJs, JS], '/firstpark.js': [firstPark, JS], '/parkview.js': [parkView, JS], '/builder.js': [builderJs, JS], '/builder.css': [builderCss, CSS], '/marks.js': [marks, JS], '/weather.js': [weather, JS], '/snowfall.js': [snowfall, JS], '/kiosk.js': [kiosk, JS], '/kioskprint.js': [kioskPrint, JS], '/kiosk.webp': [kioskPrints, 'image/webp'], '/kioskrack.webp': [kioskRack, 'image/webp'], '/jibs.js': [jibs, JS], '/steel.js': [steel, JS], '/online.js': [online, JS], '/online.css': [onlineCss, CSS], '/net.js': [net, JS], '/pipe.js': [pipe, JS], '/hall.js': [hall, JS], '/roam.js': [roam, JS], '/roamview.js': [roamView, JS], '/graphics.js': [graphics, JS], '/rich.js': [rich, JS], '/ridehud.css': [rideHudCss, CSS], '/ridehud.js': [rideHud, JS], '/cloth/hands.cloth': [handShapes, CLOTH], '/arrival.js': [arrivalJs, JS], '/helicopter.js': [helicopterJs, JS], '/liftline.js': [liftlineJs, JS], '/liftsound.js': [liftsoundJs, JS], '/chairs.js': [chairsJs, JS], '/rideup.js': [rideupJs, JS],
  '/decals.js': [decals, JS], '/hair.js': [hairJs, JS], '/scans.js': [scansJs, JS], '/wild.js': [wildJs, JS], '/lighting.js': [lightingJs, JS],
  '/pausemenu.css': [pauseMenuCss, CSS], '/playmode.js': [playMode, JS], '/squad.js': [squadJs, JS], '/squadui.js': [squadUi, JS], '/pausedeck.js': [pauseDeck, JS],
  '/frost.webp': [frostIce, 'image/webp'], '/rime.webp': [rimeGrain, 'image/webp'],
  '/openfront.js': [openfront, JS], '/cloth/vest.cloth': [vestCloth, CLOTH], '/cloth/vest.webp': [vestSewn, 'image/webp'], '/cloth/workvest.cloth': [workvestCloth, CLOTH], '/cloth/workvest.webp': [workvestSewn, 'image/webp'],
  '/arena.js': [arenaJs, JS], '/bib.js': [bibJs, JS],
  '/contest.js': [contestJs, JS], '/cloth/moods.cloth': [moodShapes, CLOTH], '/feelings.js': [feelingsJs, JS], '/gestures.js': [gesturesJs, JS], '/contestview.js': [contestView, JS], '/contestui.js': [contestUi, JS], '/contest.css': [contestCss, CSS], '/motion.js': [motion, JS], '/closeup.js': [closeUp, JS], '/meet.js': [meetUp, JS], '/ragdoll.js': [ragdoll, JS], '/yard.js': [yard, JS], '/moves.js': [moves, JS], '/marker.js': [marker, JS], '/tailor.js': [tailor, JS], '/steez.js': [steez, JS], '/shape.js': [shape, JS], '/anatomy.js': [anatomy, JS], '/drape.js': [drape, JS], '/ghosts.js': [ghostsJs, JS], '/ghostline.js': [ghostLine, JS], '/herd.js': [herdJs, JS], '/crowd.js': [crowdJs, JS], '/population.js': [population, JS], '/people.js': [people, JS], '/basefolk.js': [baseFolk, JS], '/baseview.js': [baseView, JS], '/crowdview.js': [crowdView, JS], '/stuff.js': [stuff, JS], '/scan.js': [scan, JS], '/scanned.js': [scanned, JS], '/scan.css': [scanCss, CSS], '/face.js': [face, JS], '/cloth/face.cloth': [faceShape, CLOTH], '/cloth/body.cloth': [bodyShape, CLOTH], '/cloth/face.webp': [faceSkin, 'image/webp'], '/cloth/baggy.cloth': [baggy, CLOTH], '/cloth/wide.cloth': [wide, CLOTH], '/cloth/shell.cloth': [shell, CLOTH], '/cloth/hoodie.cloth': [hoodie, CLOTH], '/cloth/jacket.cloth': [jacket, CLOTH], '/cloth/shirt.cloth': [shirt, CLOTH], '/cloth/tee.cloth': [tee, CLOTH], '/cloth/puffer.cloth': [puffer, CLOTH], '/cloth/baggy.webp': [baggySewn, 'image/webp'], '/cloth/wide.webp': [wideSewn, 'image/webp'], '/cloth/shell.webp': [shellSewn, 'image/webp'], '/cloth/hoodie.webp': [hoodieSewn, 'image/webp'], '/cloth/zipup.webp': [zipupSewn, 'image/webp'], '/cloth/fleece.webp': [fleeceSewn, 'image/webp'], '/cloth/flannel.webp': [flannelSewn, 'image/webp'], '/cloth/tee.webp': [teeSewn, 'image/webp'], '/cloth/anorak.webp': [anorakSewn, 'image/webp'], '/cloth/puffer.webp': [pufferSewn, 'image/webp'], '/keys.css': [keysCss, CSS], '/menu.css': [menuCss, CSS], '/keys.js': [keys, JS], '/setups.js': [setups, JS], '/controlsui.js': [controlsui, JS], '/rumble.js': [rumble, JS], '/views.js': [views, JS], '/crew.js': [crew, JS], '/selfie.js': [selfie, JS], '/filmers.js': [filmers, JS], '/actioncam.js': [actioncam, JS], '/actionview.js': [actionview, JS], '/camui.js': [camui, JS], '/replay.js': [replay, JS], '/studio.js': [studio, JS], '/studio.css': [studioCss, CSS], '/video.js': [video, JS], '/cell.js': [cell, JS], '/places.js': [places, JS], '/painted.js': [painted, JS], '/picker.js': [pickerJs, JS], '/lounge.js': [loungeJs, JS], '/smalltalk.js': [smalltalkJs, JS], '/needs.js': [needsJs, JS], '/contacts.js': [contactsJs, JS], '/talks.js': [talksJs, JS], '/hangout.js': [hangoutJs, JS], '/hangview.js': [hangviewJs, JS], '/hangui.js': [hanguiJs, JS], '/picker.css': [pickerCss, CSS], '/relief.js': [reliefJs, JS], '/ranges.js': [rangesJs, JS], '/dangle.js': [dangle, JS], '/openfront.js': [openfront, JS], '/cloth/vest.cloth': [vestCloth, CLOTH], '/cloth/vest.webp': [vestSewn, 'image/webp'], '/cloth/workvest.cloth': [workvestCloth, CLOTH], '/cloth/workvest.webp': [workvestSewn, 'image/webp'], '/decals.js': [decals, JS], '/hair.js': [hairJs, JS], '/cloth/hoodup.cloth': [hoodup, CLOTH], '/cloth/hoodup.webp': [hoodupSewn, 'image/webp'], '/angles.js': [angles, JS], '/pausemenu.css': [pauseMenuCss, CSS], '/pausedeck.js': [pauseDeck, JS], '/frost.webp': [frostIce, 'image/webp'], '/rime.webp': [rimeGrain, 'image/webp'], '/village.js': [villageJs, JS], '/villageview.js': [villageView, JS], '/minimap.js': [minimap, JS], '/waypoint.js': [waypointJs, JS], '/wayarrow.js': [wayArrow, JS], '/parks.js': [parks, JS], '/parkfit.js': [parkFit, JS], '/bend.js': [bendJs, JS], '/parkflow.js': [parkFlow, JS], '/scoresheet.js': [scoreSheet, JS], '/parkcrew.js': [parkCrew, JS], '/ask.js': [askJs, JS], '/lesson.js': [lessonJs, JS], '/firstpark.js': [firstPark, JS], '/parkview.js': [parkView, JS], '/builder.js': [builderJs, JS], '/builder.css': [builderCss, CSS], '/marks.js': [marks, JS], '/weather.js': [weather, JS], '/snowfall.js': [snowfall, JS], '/lodge.js': [lodgeJs, JS], '/lodge.webp': [lodgeRack, 'image/webp'], '/kiosk.js': [kiosk, JS], '/kioskprint.js': [kioskPrint, JS], '/kiosk.webp': [kioskPrints, 'image/webp'], '/kioskrack.webp': [kioskRack, 'image/webp'], '/jibs.js': [jibs, JS], '/steel.js': [steel, JS], '/online.js': [online, JS], '/online.css': [onlineCss, CSS], '/net.js': [net, JS], '/pipe.js': [pipe, JS], '/hall.js': [hall, JS], '/roam.js': [roam, JS], '/roamview.js': [roamView, JS], '/graphics.js': [graphics, JS], '/rich.js': [rich, JS], '/ridehud.css': [rideHudCss, CSS], '/ridehud.js': [rideHud, JS], '/cloth/hands.cloth': [handShapes, CLOTH], '/scans.js': [scansJs, JS], '/wild.js': [wildJs, JS], '/beams.js': [beamsJs, JS], '/lighting.js': [lightingJs, JS], '/arrival.js': [arrivalJs, JS], '/helicopter.js': [helicopterJs, JS], '/liftline.js': [liftlineJs, JS], '/liftsound.js': [liftsoundJs, JS], '/chairs.js': [chairsJs, JS], '/rideup.js': [rideupJs, JS],
  '/inside.js': [insideJs, JS], '/insideview.js': [insideviewJs, JS], '/shopping.js': [shoppingJs, JS], '/shopview.js': [shopviewJs, JS], '/shopart.webp': [shopArt, 'image/webp'],
  '/onfoot.js': [onfoot, JS], '/foley.js': [foley, JS], '/foleymap.js': [foleyMap, JS], '/foley.mp3': [foleySound, 'audio/mpeg'], '/city.js': [city, JS], '/stairset.js': [stairSet, JS], '/signatures.js': [signaturesJs, JS], '/cityview.js': [cityView, JS], '/rooms.js': [roomsJs, JS], '/edges.js': [edgesJs, JS], '/roomsview.js': [roomsView, JS], '/newyork.js': [newYork, JS], '/newyorkview.js': [newYorkView, JS], '/town.js': [townJs, JS], '/townview.js': [townView, JS], '/lodgerooms.js': [lodgeRooms, JS], '/townjibs.js': [townJibs, JS],
  '/stock.js': [stockJs, JS], '/mall.js': [mallJs, JS], '/mallview.js': [mallview, JS], '/toybox.js': [toybox, JS], '/toyview.js': [toyview, JS],
  '/handling.js': [handling, JS], '/carry.js': [carry, JS], '/boots.js': [bootsJs, JS], '/fitted.js': [fittedJs, JS], '/peaks.js': [peaks, JS], '/peaksview.js': [peaksView, JS], '/worlds.js': [worlds, JS], '/level.js': [levelJs, JS], '/leviathan.js': [leviathan, JS], '/worldsview.js': [worldsView, JS],
  '/guests.js': [guestsJs, JS], '/style.js': [styleJs, JS],
  '/split.js': [split, JS], '/votes.js': [votes, JS], '/seatmenu.js': [seatmenu, JS], '/phone.js': [phone, JS], '/cursor.js': [cursor, JS], '/qrscan.js': [qrScan, JS], '/qrread.js': [qrRead, JS], '/callouts.js': [callouts, JS], '/looks.js': [looks, JS], '/soundtrack.js': [soundtrack, JS], '/procut.js': [procut, JS], '/darkroom.js': [darkroom, JS], '/develop.js': [develop, JS], '/retouch.js': [retouch, JS], '/darkroom.css': [darkroomCss, CSS], '/timeline.js': [timeline, JS], '/padedit.js': [padEdit, JS], '/party.js': [party, JS], '/party.css': [partyCss, CSS], '/link.js': [link, JS], '/qr.js': [qr, JS], '/pad.html': [padPage, HTML], '/pad.js': [padJs, JS], '/pad.css': [padCss, CSS], '/poling.js': [poling, JS], '/feet.js': [feetJs, JS], '/film.js': [filmModel, JS], '/storyboard.js': [storyboard, JS],
  '/pov.js': [pov, JS], '/headcam.js': [headcam, JS], '/neck.js': [neck, JS], '/sight.js': [sight, JS], '/chop.js': [chop, JS], '/needle.js': [needle, JS], '/rocks.js': [rocks, JS], '/goggles.js': [goggles, JS], '/wet.js': [wet, JS], '/save.js': [save, JS], '/footing.js': [footing, JS], '/catch.js': [catch_, JS], '/freespin.js': [freespin, JS], '/stills.js': [stills, JS], '/lessons.js': [lessons, JS], '/hub.js': [hub, JS], '/app.js': [app, JS], '/din.js': [din, JS], '/gear.js': [gear, JS], '/tricks.js': [tricks, JS], '/find.js': [find, JS], '/clips.js': [clips, JS],
  '/fluid.js': [fluid, JS], '/parkski.js': [parkski, JS], '/surfaces.js': [surfaces, JS], '/alive.js': [alive, JS], '/snowman.js': [snowman, JS], '/habits.js': [habits, JS], '/easy.js': [easy, JS], '/walks.js': [walks, JS], '/sweep.js': [sweep, JS], '/tremor.js': [tremor, JS], '/sync.js': [sync, JS], '/safety.js': [safety, JS], '/review.html': [review, HTML], '/review.js': [reviewJs, JS], '/cloud.js': [cloud, JS], '/project.js': [project, JS], '/mark.js': [mark, JS], '/offer.js': [offer, JS], '/pro.html': [proPage, HTML], '/pro.js': [proJs, JS], '/privacy.html': [privacy, HTML], '/count.html': [countPage, HTML], '/terms.html': [terms, HTML], '/strip.js': [strip, JS], '/account.js': [account, JS], '/rider.js': [rider, JS], '/freeride.js': [freeride, JS], '/takeoff.js': [takeoff, JS], '/real.js': [real, JS], '/takes.js': [takes, JS], '/form.js': [airForm, JS], '/huck.js': [huck, JS], '/world.js': [world, JS], '/sound.js': [sound, JS], '/course.js': [course, JS], '/ruka.js': [ruka, JS], '/tremblant.js': [tremblant, JS], '/resorts.js': [resorts, JS], '/joins.js': [joins, JS], '/forks.js': [forks, JS], '/tremblantmap.js': [tremblantmap, JS], '/trailmap.js': [trailmap, JS], '/contours.js': [contours, JS], '/mountain.js': [mountain, JS], '/powder.js': [powder, JS], '/prints.js': [prints, JS], '/caked.js': [caked, JS], '/body.js': [body, JS], '/kit.js': [kit, JS], '/gloves.js': [gloves, JS], '/wear.js': [wear, JS], '/headgear.js': [headgear, JS], '/flow.js': [flow, JS], '/wardrobe.js': [wardrobe, JS], '/coach.js': [coach, JS], '/coachview.js': [coachView, JS], '/sw.js': [sw, JS], '/vendor/three-0.170.0.module.min.js': [three, JS], '/sideflip.js': [sideflip, JS], '/whip.js': [whip, JS], '/hopon.js': [hopon, JS], '/recoil.js': [recoil, JS],
  '/art/corvid-ski.webp': [artCorvidSki, 'image/webp'],
  '/art/corvid-board.webp': [artCorvidBoard, 'image/webp'],
  '/art/daybreak-ski.webp': [artDaybreakSki, 'image/webp'],
  '/art/daybreak-board.webp': [artDaybreakBoard, 'image/webp'],
  '/art/timber-ski.webp': [artTimberSki, 'image/webp'],
  '/art/timber-board.webp': [artTimberBoard, 'image/webp'],
  '/art/firstlight.webp': [artFirstLight, 'image/webp'],
  '/art/lightprints.webp': [texturelightprints, 'image/webp'],
  '/art/dawn.webp': [texturedawn, 'image/webp'],
  '/art/snowgrain.webp': [texturesnowgrain, 'image/webp'],
  '/art/brushed.webp': [texturebrushed, 'image/webp'],
  '/artwork.js': [artworkJs, JS], '/art/comet-ski.webp': [artCometSki, 'image/webp'], '/art/comet-board.webp': [artCometBoard, 'image/webp'], '/art/tide-ski.webp': [artTideSki, 'image/webp'], '/art/tide-board.webp': [artTideBoard, 'image/webp'], '/art/spray-ski.webp': [artSpraySki, 'image/webp'], '/art/spray-board.webp': [artSprayBoard, 'image/webp'], '/art/koi-ski.webp': [artKoiSki, 'image/webp'], '/art/koi-board.webp': [artKoiBoard, 'image/webp'], '/art/serpent-ski.webp': [artSerpentSki, 'image/webp'], '/art/serpent-board.webp': [artSerpentBoard, 'image/webp'], '/art/moth-ski.webp': [artMothSki, 'image/webp'], '/art/moth-board.webp': [artMothBoard, 'image/webp'], '/art/ridge-ski.webp': [artRidgeSki, 'image/webp'], '/art/ridge-board.webp': [artRidgeBoard, 'image/webp'], '/art/bloom-ski.webp': [artBloomSki, 'image/webp'], '/art/bloom-board.webp': [artBloomBoard, 'image/webp'], '/art/xray-ski.webp': [artXraySki, 'image/webp'], '/art/xray-board.webp': [artXrayBoard, 'image/webp'], '/art/chrome-ski.webp': [artChromeSki, 'image/webp'], '/art/chrome-board.webp': [artChromeBoard, 'image/webp'], '/art/kiosk-ski.webp': [artKioskSki, 'image/webp'], '/art/kiosk-board.webp': [artKioskBoard, 'image/webp'], '/art/park.webp': [artPark, 'image/webp'],
  '/vista.js': [vistaJs, JS], '/ranges/bigbear.webp': [bigbearView, 'image/webp'], '/ranges/breckenridge.webp': [breckenridgeView, 'image/webp'], '/ranges/buttermilk.webp': [buttermilkView, 'image/webp'], '/ranges/copper.webp': [copperView, 'image/webp'], '/ranges/keystone.webp': [keystoneView, 'image/webp'], '/ranges/mammoth.webp': [mammothView, 'image/webp'], '/ranges/parkcity.webp': [parkcityView, 'image/webp'], '/ranges/ruka.webp': [rukaView, 'image/webp'], '/ranges/tremblant.webp': [tremblantView, 'image/webp'],
  '/manifest.webmanifest': [manifest, 'application/manifest+json'], '/icon.png': [icon, 'image/png'], '/icon-mask.png': [iconMask, 'image/png'], '/favicon.png': [favicon, 'image/png'], '/favicon.ico': [favicon, 'image/png'], '/wardrobe.webp': [racks, 'image/webp'], '/fabrics.webp': [fabricScans, 'image/webp'], '/scans.webp': [scansWebp, 'image/webp'], '/relief.webp': [reliefWebp, 'image/webp'], '/rooms.webp': [roomsWebp, 'image/webp'], '/firs.webp': [firsWebp, 'image/webp'], '/bough.webp': [boughWebp, 'image/webp'], '/spruces.bin': [spruces, 'application/octet-stream'], '/aspens.webp': [aspensWebp, 'image/webp'], '/grass.webp': [grassWebp, 'image/webp'],
  ...RELIEFS,
  ...Object.fromEntries(Object.entries(LANDS).map(([name, land]) => [`/land/${name}.js`, [land, JS]]))
};
const SHARED = new Set(['/shared.html', '/parent.html', '/parent.js']); // only there while the shared mountain is open (docs/shared-mountain.md)
/* The landing page's film and pictures are kept in the laps-clips bucket under landing/ (copied from site/media by tools/landing/upload.sh), so they don't count towards the Worker's size limit.
   iPhones only play a video if they can ask for pieces of it. */
async function media(req, env) {
  const name = /^\/media\/([\w-]+\.[a-z0-9]+)$/.exec(new URL(req.url).pathname)?.[1], key = 'landing/' + name;
  if (name && !env.CLIPS) return Response.redirect('https://ski-din-calculator.elombe.workers.dev/media/' + name, 302); // branch previews have no bucket, so they show the public films
  const o = name && await env.CLIPS.head(key); if (!o) return new Response('Not found', { status: 404 });
  const n = o.size, h = { 'content-type': o.httpMetadata?.contentType || 'application/octet-stream', 'cache-control': 'public, max-age=86400', 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''), part = !!m && !!(m[1] || m[2]);
  const from = !part ? 0 : m[1] ? +m[1] : Math.max(0, n - +m[2]), to = part && m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (from > to || from >= n) return new Response(null, { status: 416, headers: { ...h, 'content-range': `bytes */${n}` } });
  if (part) h['content-range'] = `bytes ${from}-${to}/${n}`;
  h['content-length'] = String(to - from + 1);
  const body = req.method === 'HEAD' ? null : (await env.CLIPS.get(key, { range: { offset: from, length: to - from + 1 } }))?.body;
  return new Response(body, { status: part ? 206 : 200, headers: h });
}
/* The ground and trail maps of the resorts made by tools/resort.mjs: a piece of that resort's file in the bucket. See tools/pack.mjs. */
const PIECES = new Map(Object.entries(PACKS).flatMap(([id, p]) => { let at = p.map; return [...p.map ? [[`/maps/${id}.js`, [p.key, 0, p.map]]] : [], ...Object.entries(p.land).map(([name, n]) => { const piece = [`/land/${name}.js`, [p.key, at, n]]; at += n; return piece; })]; }));
async function ground(req, env, [key, offset, length]) {
  const tag = `"${key.slice(7, -4)}"`, h = { 'content-type': JS, 'cache-control': 'no-cache', etag: tag, 'x-content-type-options': 'nosniff' };
  if (req.headers.get('if-none-match')?.includes(tag)) return new Response(null, { status: 304, headers: h });
  const o = await env.CLIPS.get(key, { range: { offset, length } }); if (!o) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  return new Response(req.method === 'HEAD' ? null : o.body, { headers: h });
}
export default {
  async fetch(req, env) {
    const at = new URL(req.url).pathname;
    if (at === '/api/kiosk') return line(req);
    if (at === '/api/stats') return stats(req, env);
    if (at === '/api/tally') return tally(req, env);
    if (at === '/api/live' || at === '/updates.json') {
      const all = versions(updatesText, sw, env.LIVE?.timestamp);
      return at === '/api/live' ? live(all, new URL(req.url).searchParams.get('v')) : Response.json(all, { headers: { 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' } });
    }
    if (at.startsWith('/api/')) {
      try { return await (/^\/api\/room(\/|$)/.test(at) ? rooms : /^\/api\/lobby(\/|$)/.test(at) ? lobby : /^\/api\/ghost(\/|$)/.test(at) ? (r, e) => ghosts(r, e) : /^\/api\/guest(\/|$)/.test(at) ? (r, e) => guests(r, e) : api)(req, env); } catch (e) { console.error(e?.message); return Response.json({ error: 'server' }, { status: 500, headers: { 'cache-control': 'no-store' } }); }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    if (at.startsWith('/media/')) return media(req, env);
    if (PIECES.has(at)) return ground(req, env, PIECES.get(at));
    const path = at, f = FILES[path];
    if (!f || SHARED.has(path) && !strangers(env)) return new Response('Not found', { status: 404 });
    // The game shows the gear page inside itself, and stats.js an empty one for Google's script; nothing else may be framed.
    const cache = path.startsWith('/vendor/') ? 'public, max-age=31536000, immutable' : 'no-cache';
    return new Response(req.method === 'HEAD' ? null : f[0], { headers: { 'content-type': f[1], 'cache-control': cache, 'x-content-type-options': 'nosniff', 'x-frame-options': path === '/count.html' || path === '/gear.html' ? 'SAMEORIGIN' : 'DENY', 'referrer-policy': 'strict-origin-when-cross-origin' } });
  }
};
