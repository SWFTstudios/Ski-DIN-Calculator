{
const $ = id => document.getElementById(id), KEY = 'laps-v1', GEARKEY = 'ski-din-v1';
const CAMEBACK = SAVES.start(localStorage); // a save you went back to, or a new game, before anything reads the old one
/* Trying the phones on a preview address: play#try-phones starts you with every phone, some cash and Pip about to call. It never runs on the live address. */
if (location.hash === '#try-phones' && /^(pr-|localhost)/.test(location.hostname)) { try {
  const old = JSON.parse(localStorage.getItem(KEY)) || {}, got = 'crack number crew sponsor hi new seen dares tuck added job paid wall'.split(' ').map((id, i) => ({ id, read: true, at: Date.now() - 1e6 + i }));
  localStorage.setItem(KEY, JSON.stringify({ name: 'Rider', ...old, intro: true, calls: { got, model: 'smart', n: { runs: 12, lands: 34, slams: 2, over: 0 } } }));
  localStorage.setItem('steez-wallet', JSON.stringify({ cash: 500, own: ['brick', 'flip', 'slide', 'droid', 'smart'].map(k => 'phone:' + k) })); history.replaceState(null, '', DEMO.PATH + '#ride');
} catch {} }
// The same for the story crew: play#try-crew has the film lap done, so they ride with you.
if (location.hash === '#try-crew' && /^(pr-|localhost)/.test(location.hostname)) { try {
  const old = JSON.parse(localStorage.getItem(KEY)) || {};localStorage.setItem(KEY, JSON.stringify({ name: 'Rider', ...old, intro: true, crew: { ...old.crew, met: 1 } })); history.replaceState(null, '', DEMO.PATH + '#ride');
} catch {} }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
// The start: one phone, and one lap from now it breaks. play#try-broken, on a preview address too.
if (location.hash === '#try-broken' && /^(pr-|localhost)/.test(location.hostname)) { try {
  const { cell, ...old } = JSON.parse(localStorage.getItem(KEY)) || {};
  localStorage.setItem(KEY, JSON.stringify({ name: 'Rider', ...old, intro: true, calls: { got: [], n: { runs: 2, lands: 3, slams: 0, over: 0 } } }));
  localStorage.setItem('steez-wallet', JSON.stringify({ cash: 0, own: [] })); history.replaceState(null, '', DEMO.PATH + '#ride');
} catch {} }
// The competition in act one: play#try-jam has the free roam behind you, so after one run to the bottom somebody asks if you are entering. On a preview address too.
if (location.hash === '#try-jam' && /^(pr-|localhost)/.test(location.hostname)) { try {
  const old = JSON.parse(localStorage.getItem(KEY)) || {}, at = { done: { warm: 1, foot: 1 }, past: 0 };
  localStorage.setItem(KEY, JSON.stringify({ name: 'Rider', ...old, intro: true, run: 'laps', story: { ski: at, board: structuredClone(at) } })); sessionStorage.setItem('steez-in-story', '1'); history.replaceState(null, '', DEMO.PATH + '#ride');
} catch {} }
const { DISC, LEVELS, all, byId } = TRICKS, DISCS = { all: 'All-round', ...DISC };
const KITS = WARDROBE.KITS;
const WEAR = ['jacket', 'pants', 'helmet', 'skin', 'flag'], pickWear = o => Object.fromEntries(WEAR.filter(k => o?.[k]).map(k => [k, o[k]]));
// Riders saved before outfits: the old starting colours move to the new starting outfit, colours someone chose are kept.
const dressed = p => !p || p.kit || !p.jacket ? p : p.jacket === '#ff5a2b' && p.pants === '#101a3c' && p.helmet === '#f4f6ff' ? { ...p, ...pickWear(KITS.night), kit: 'night' } : { ...p, kit: 'plain' };
// A rider is a skin, the colours changed on it, and the pieces swapped in from the wardrobe.
let trying = {}; // what you are holding up in the lodge shop, not yours yet
const lookOf = p => { const w = pickWear(p), on = p === S ? { ...p.wear, ...trying } : p.wear; return WARDROBE.dress({ ink: w.jacket, ...WARDROBE.kit(p.kit), ...w, ...WARDROBE.clean(on) }); };
const BLANK = { name: '', sport: 'ski', disc: 'park', goofy: false, voice: '', kit: 'night', wear: {}, scan: {}, ...pickWear(KITS.night), skin: '#c98d62', boardLen: null, level: '', simple: false, intro: false, status: {}, dates: {}, pick: '', ready: false };
function loadProfile(data){
  const profile={ ...structuredClone(BLANK), ...dressed(data) };
  if(data&&data.intro===undefined)profile.intro=true; // played before there was a welcome
  if(profile.cam==='filmer')profile.cam='mid';
  return profile;
}
const came=location.hash; let sentPark=/^#(park|world)-/.test(came)?came:''; // before an invite tidies it away
const HOMES = {}; // how you met each of your story crew (squad.js), filled in below with BOTS
let S = SQUADS.mend(loadProfile(read(KEY)), HOMES), SQUAD = null;
const own = () => S.self || S; // you, also while you ride as one of the crew
if (!read(KEY)) for (const [k, v] of Object.entries(read(GEARKEY)?.tricks || {})) if (byId[k]) S.status[k] = v; // progress from the first version
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }, save = () => { keep(); ACCOUNT.changed(); };
const gear = () => read(GEARKEY) || {};
const mine = (g, ...k) => k.some(x => g.mine?.[x]);
const LOCAL = ['tab', 'tricks', 'goal', 'age']; // stays out of the account. Age is only for the binding setting
const ACCOUNT = makeAccount({
  esc, data: () => ({ p: SQUADS.asYourself(JSON.parse(JSON.stringify(S)), HOMES), g: Object.fromEntries(Object.entries(gear()).filter(([k]) => !LOCAL.includes(k))) }), blank: () => ({ p: structuredClone(BLANK), g: {} }),
  apply(d) { const g = gear(), as = S.asFor === 'ride' ? S.as : ''; S = SQUADS.mend(loadProfile(d.p), HOMES); if (as) SQUADS.become(S, as, HOMES); CALLS?.swap(); SPEED.use(S.speed); HUD.signs(S.signs); keep(); try { localStorage.setItem(GEARKEY, JSON.stringify({ ...Object.fromEntries(LOCAL.filter(k => k in g).map(k => [k, g[k]])), ...d.g })); } catch {} redrawAll(); },
  redraw: () => redrawAll(), sheet: h => openSheet(h), close: () => shut(), home: () => {}, signedIn: () => { if (!S.intro) { S.intro = true; save(); } if (location.hash === '#me') route(); else location.hash = 'me'; OFFER.again(); },
  claim: async (from, to) => { SCAN.claim(from, to); await CLIPS.claim(from, to); clips.forEach(c => { if ((c.owner || '') === from) c.owner = to; }); }, cloud: () => { CLOUD.refresh(); PALS.refresh().then(openPals); }, safety: () => SAFETY.banner(), wipe: () => [KEY, GEARKEY].forEach(k => localStorage.removeItem(k))
});
DEMO.full = () => ACCOUNT.full?.() ?? true; // demo.js: whoever may not play everything plays the demo
let demoWas = DEMO.on; document.addEventListener('steez-full', () => { if (DEMO.on === demoWas) return; demoWas = DEMO.on; if (view === 'ride' || W) { save(); location.reload(); } }); // bought or signed in: the hill, the menu and the story all start from here, so begin again
const PALS = makePals({ esc, user: () => ACCOUNT.user(), call: (...a) => ACCOUNT.call(...a), signIn: () => ACCOUNT.signIn('Sign in to add friends.'), flag: f => FLAGS.attr(f), name: c => clipName(c) || 'Clip', report: id => SAFETY.pal(id), reportPal: id => SAFETY.pal('', id) });
const SHARING = makeSharing({ user: () => ACCOUNT.user(), tester: on => ACCOUNT.tester(on), signIn: () => ACCOUNT.signIn('', true), call: (...a) => ACCOUNT.call(...a), invite: () => ONLINE.invite() });
const STAT = ['Not yet', 'Learning', 'Landed'];
const st = id => S.status[id] || 0, sportTricks = () => all.filter(t => t.sport === S.sport);

/* Riding with friends. online.js does the work; this is what it may use from here. */
const ENTRY = makeEntry({ esc, sheet: h => openSheet(h), call: (...a) => ACCOUNT.call(...a) });
const ONLINE = makeOnline({
  gate: go => ENTRY.ask(go),
  esc, world: () => W, name: n => { if (n !== undefined && n !== S.name) { S.name = n; save(); if (W) W.meTag.firstChild.textContent = n; } return S.name; },
  me: () => PARTY.on ? PARTY.me() : ({ name: S.name, sport: own().sport, goofy: own().goofy, poles: polesOn(), run: W?.currentRun() || S.run || 'laps', look: { ...pickWear(own()), kit: own().kit, wear: WARDROBE.clean(own().wear) } }),
  flag: () => S.flag, dress: c => ({ sport: c.sport, goofy: c.goofy, poles: c.poles, ...lookOf(dressed({ ...pickWear(BLANK), ...c.look })) }), lines: () => W?.hang.lines,
  riding: () => view === 'ride', paused: () => paused, run: r => goRun(r), places: () => places(), place: r => placeOf_(r), split: () => PARTY.on ? PARTY : null, voted: () => { PARTY.voted(); PHONE.fresh(); },
  ride: () => { clearPads(); if (sheet.open) shut(); if (view !== 'ride') location.hash = 'ride'; setPaused(false); PARTY.ride(); }, clear: () => clearPads(),
  ghost: id => GHOSTS.got(id), guest: id => GUESTS.got(id), sheet: h => overRide(h), contest: id => CONTEST?.find(id), enter: (id, x) => CONTEST.among(id, x), back: () => { goOn = true; if (sheet.open) shut(); if (view === 'ride') setPaused(false); },
  race: o => RACE?.ask(o), raced: m => RACE?.heard(m), racing: () => !!RACE?.on, races: () => RACE_?.racesOn(W?.currentRun() || '') || [], clock: ms => RACE_?.clockText(ms) || '', up: o => ARRIVE.go(o), shared: () => ACCOUNT.shared(), signedIn: () => !!ACCOUNT.user(), signIn: n => ACCOUNT.signIn(n), call: (...a) => ACCOUNT.call(...a)
});
// A sheet over the ride: it waits, and carries on when the sheet shuts.
function overRide(h) { const resume = view === 'ride' && !paused; if (view === 'ride') setPaused(true); openSheet(h); sheet.addEventListener('close', () => { if (view === 'ride' && resume) setPaused(false); }, { once: true }); }
/* Friends' lines, and sending yours: ghosts.js. */
const GHOSTS = makeGhostBook({
  esc, world: () => W, name: n => { if (n !== undefined && n !== S.name) { S.name = n; save(); if (W) W.meTag.firstChild.textContent = n; } return S.name; },
  card: () => ({ name: S.name || 'Rider', run: '', look: { ...pickWear(S), kit: S.kit, wear: WARDROBE.clean(S.wear) } }),
  dress: c => ({ sport: c.sport, goofy: c.goofy, poles: c.poles, ...lookOf(dressed({ ...pickWear(BLANK), ...c.look })) }),
  run: r => goRun(r), sheet: h => overRide(h), takes: () => STUDIO.takes(), group: { get code() { return ONLINE.private; }, ghost: id => ONLINE.ghost(id) },
  ride: () => { goOn = false; clearPads(); if (sheet.open) shut(); if (view !== 'ride') location.hash = 'ride'; setTimeout(() => setPaused(false)); }
});

/* Computer riders in your friends' style, and sending yours: guests.js. */
const GUESTS = makeGuestBook({
  esc, world: () => W, name: n => { if (n !== undefined && n !== S.name) { S.name = n; save(); if (W) W.meTag.firstChild.textContent = n; } return S.name; }, sport: () => S.sport,
  card: () => ({ name: S.name || 'Rider', goofy: S.goofy, poles: polesOn(), look: { ...pickWear(S), kit: S.kit, wear: WARDROBE.clean(S.wear) } }),
  dress: c => ({ sport: c.sport, goofy: c.goofy, poles: c.poles, ...lookOf(dressed({ ...pickWear(BLANK), ...c.look })) }),
  sheet: h => overRide(h), group: { get code() { return ONLINE.private; }, guest: id => ONLINE.guest(id) },
  alone: () => SCHOOL.busy ? 'Finish the lesson first.' : PARTY.on ? 'Not with a split screen.' : '',
  ride: () => { goOn = false; clearPads(); if (sheet.open) shut(); if (view !== 'ride') location.hash = 'ride'; setTimeout(() => setPaused(false)); }
});

/* Your own parks (builder.js) and your own worlds (realmbuilder.js). A link to one opens on top of the ride. */
let BUILD = null, REALM = null, GALLERY = null, WORLDART = null, RACE = null, RACE_ = null, meetId = '';
async function openBuilder() {
  const app = {
    esc, world: () => W, speed: v => SPEED.text(v), sheet: h => overRide(h), shut: () => { goOn = false; if (sheet.open) shut(); }, run: r => goRun(r),
    here: r => { S.run = r; S.spot = ''; keep(); }, hush: () => { paused = true; clearPads(); drawRide(); },
    ride: () => { goOn = false; clearPads(); if (sheet.open) shut(); if (view !== 'ride') location.hash = 'ride'; setTimeout(() => setPaused(false)); },
    no: () => SCHOOL.busy ? 'Finish your lesson first.' : PARTY.on ? 'Leave split screen first.' : ONLINE.code ? 'Leave your group to build. You can ride what you built together afterwards.' : ''
  };
  BUILD = (await import('./builder.js')).makeBuilder({ ...app, el: $('builder'), mountain: a => { REALM.ask(a); rideOptions('worlds'); } }); const m = await import('./realmbuilder.js'); REALM = m.makeRealmBuilder({ ...app, el: $('realm') }); WORLDART = m.art;
  // Worlds other people built: your library, the gallery, races on them, and riding there with whoever is about.
  (await import('./mylibrary.js')).loadLibrary(); RACE_ = await import('./race.js');
  RACE = (await import('./racing.js')).makeRacing({ ...app, box: $('v-ride'), user: () => ACCOUNT.user(), card: () => ({ name: S.name || 'Rider', look: { ...pickWear(S), kit: S.kit, wear: WARDROBE.clean(S.wear) } }), lastTake: () => STUDIO.takes().find(t => t.id === lastTake), rivals: l => GHOSTS.rivals(l),
    board: (...a) => GALLERY.board(...a), group: { get code() { return ONLINE.code; }, send: m => ONLINE.send(m), me: () => ONLINE.me(), names: () => ONLINE.names(), flags: () => ONLINE.flags() }, flag: () => S.flag });
  GALLERY = (await import('./gallery.js')).makeGallery({ ...app, call: (...a) => ACCOUNT.call(...a), user: () => ACCOUNT.user(), realm: REALM, park: BUILD, race: RACE, meet: (...a) => ONLINE.meet(...a), here: () => ONLINE.pub?.id });
}
function openPark() { if (!sentPark || !BUILD || !W || SCHOOL.busy || PARTY.on) return; if (DEMO.on) { sentPark = ''; return toFull(); } const h = sentPark, to = h.startsWith('#world-') ? REALM : BUILD; sentPark = ''; if (view !== 'ride') { location.hash = 'ride'; setTimeout(() => to.got(h), 60); } else to.got(h); }
// A link to a world in the gallery opens its page, where you can join whoever is riding there.
async function openMeet() { if (!meetId || !GALLERY || !W || SCHOOL.busy || PARTY.on) return; const id = meetId; meetId = ''; if (DEMO.on) return toFull(); if (view !== 'ride') { location.hash = 'ride'; await new Promise(ok => setTimeout(ok, 60)); }
  if (await GALLERY.invited(id)) { rideOptions('gallery'); } else overRide('<div class="rideSettings"><div class="brand"><h2>Nobody’s home</h2><button data-shut>Done</button></div><p>This world isn’t in the gallery any more, or you have no signal.</p></div>'); }
const meetLink = () => { const m = location.hash.match(/^#meet-([0-9a-f-]{36})$/); if (!m) return; meetId = m[1]; history.replaceState(null, '', DEMO.PATH + '#ride'); };
meetLink(); addEventListener('hashchange', () => { meetLink(); setTimeout(openMeet); });
const parkLink = () => { if (!/^#(park|world)-/.test(location.hash)) return; sentPark = location.hash; history.replaceState(null, '', DEMO.PATH + '#ride'); };
parkLink(); addEventListener('hashchange', () => { parkLink(); setTimeout(openPark); });

/* The story: storyui.js. #story opens its page. It ends when you pick a place yourself, because that is Free Ride. */
let STORY = null, toStory = false;
const storyLink = () => { if (location.hash !== '#story') return; toStory = true; history.replaceState(null, '', DEMO.PATH + '#ride'); };
storyLink(); addEventListener('hashchange', () => { storyLink(); setTimeout(openStory); });
let toPals = PALS.came(); if (toPals) history.replaceState(null, '', '/play#ride'); // a friend's link (pals.js)
addEventListener('hashchange', () => { if (PALS.came()) { toPals = true; history.replaceState(null, '', '/play#ride'); setTimeout(openPals); } });
function openPals() { if (!toPals && !(PALS.waiting() && ACCOUNT.user() && view === 'me') || !W || SCHOOL.busy || sheet.open) return; toPals = false; if (view !== 'ride') { location.hash = 'ride'; setTimeout(() => rideOptions('pals'), 60); } else rideOptions('pals'); }
function openStory() { if (!toStory || !STORY || !W || !S.intro) return; toStory = false; if (view !== 'ride') { location.hash = 'ride'; setTimeout(() => rideOptions('story'), 60); } else rideOptions('story'); }
// What the story needs to know about the rest of the game: your phone, contests you rode, and people you met.
function storyFacts() {
  const c = CALLS?.state, read = k => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }, contests = CONTEST?.places() || {};
  return { sponsor: c?.sponsor || '', job: c?.job || null, lands: c?.n.lands || 0, runs: c?.n.runs || 0, marks: c ? Object.values(c.dares).reduce((n, d) => n + d.tier, 0) : 0, met: Math.max(Object.keys(read('steez-friends')).length, +localStorage.getItem('steez-met') || 0) /* starting over with everyone (peopleui.js) never sets the story back */, contests };
}
async function loadStory() {
  STORY = (await import('./storyui.js')).makeStoryScreen({
    demo: { get on() { return DEMO.on; }, next() { const t = DEMO.left(demoNow()).find(t => t.id !== 'act'); return t ? [t.title, t.how] : ['Ride on', 'You’ve tried it all. The rest is in the full game.']; } },
    esc, choice, xp: n => HUD.xp(n), earn: asked => !!S.earn && (!!asked || !S.as), world: () => W, phone: () => CALLS?.state, saved: () => S.story && typeof S.story === 'object' ? S.story : S.story = {}, keep, save, sport: () => own().sport === 'board' ? 'board' : 'ski', run: r => { SQUAD?.me(); return goRun(r); }, over: () => CALLS?.crew(),
    outside: storyFacts, scene: (lines, last, then, more) => CALLS?.talk(lines, last, then, more), jam: async between => !!CONTEST && CONTEST.jam(between), asks: () => !alone() && view === 'ride' && !paused, hat: () => CALLS?.gift(), trip: () => W?.trip(), shut: () => { if (sheet.open) shut(); }, page: k => { if (sheet.open) shut(); setTimeout(() => rideOptions(k)); }, enter: id => CONTEST ? CONTEST.start(id, storyFacts().contests[id] ? undefined : 'easy', null, { size: 'race' }) : 'Contests are still loading. Try again in a moment.',
    no: () => CONTEST?.on && !CONTEST.inJam ? 'Leave the contest first.' : RACE?.on ? 'Finish your race first.' : REALM?.on ? 'Close the world builder first.' : SCHOOL.busy ? 'Finish your lesson first.' : PARTY.on ? 'Leave split screen first.' : ONLINE.code ? 'Leave your group first. The story is just you.' : BUILD?.on ? 'Close the park builder first.' : '',
    ride: () => { goOn = false; clearPads(); if (sheet.open) shut(); if (view !== 'ride') location.hash = 'ride'; setTimeout(() => setPaused(false)); }, clock: () => gameTime(), now: () => S.clock ?? null, rest: t => TIME?.until(t), news: (...a) => tidings(...a)
  });
}
// A card for a moment, over the ride: who, what, and a line. False when something else is up.
function tidings(small, title, line) { const el = $('storyNews'); if (!el.hidden || sheet.open || paused) return false; el.innerHTML = `<i aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M7 17l6 6L25 9"/></svg></i><p data-crew><small>${esc(small)}</small><b>${esc(title)}</b><span>${esc(line)}</span></p>`; el.hidden = false; const mine = el.firstChild; setTimeout(() => { if (mine.isConnected) el.hidden = true; }, 6500); return true; }
/* Favors, jobs at the bottom, and people who throw you a dollar: favorsui.js. */
let FAVORS = null;
async function loadFavors() {
  const w = await import('./wallet.js');
  FAVORS = (await import('./favorsui.js')).makeFavors({
    esc, host: $('v-ride'), world: () => W, course: () => COURSE, saved: () => S.favors, put: o => { S.favors = o; }, keep, save, clock: () => gameTime(), sheet: h => overRide(h), shut: () => { if (sheet.open) shut(); }, page: k => rideOptions(k), news: tidings, phone: () => !!PHONE.host(), fresh: () => PHONE.fresh(),
    no: () => alone(),
    pass: (h, t) => TIME?.pass(h, t), pay: (n, why) => w.earn(n, why), treat: () => w.treat(), tire: n => w.tire(n), has: id => w.owns('gear:' + id), give: id => { w.own('gear:' + id); return LODGE.items[id].name; },
    crew: () => CALLS?.state.got.some(g => g.id === 'added') ? ['Pip', 'Moss', 'Juno', 'Tuck'] : [], placeName: () => COURSE.MOUNTAINS.find(m => m.id === COURSE.mountainOf(W.currentRun()))?.name || 'SWFT Mountain',
    run: async r => { if (!await goRun(r)) return false; W.resetRun(); goOn = false; clearPads(); if (sheet.open) shut(); setTimeout(() => setPaused(false)); return true; }
  });
  Object.assign(W.hang, { scene: FAVORS.scene, work: FAVORS.work });
}

/* What is new: news.js. Once for everybody who has played before, when they come into the game, and always on its page in the menu. */
let NEWS = null;
async function loadNews() {
  NEWS = await import('./news.js');
  if (!cameBack) return NEWS.seen(localStorage); // all of it is new to a new player, who only wants to pick and ride
  if (!NEWS.unseen(localStorage) || !NEWS.comesFirst(came)) return;
  const free = () => /^(ride|start)$/.test(view) && !SCHOOL.busy && !STORY?.opening, ready = () => view === 'start' || window.lapsReady || !$('no3d').hidden;
  // Something else may be up first, such as your name. This waits for it, and gives up when you go somewhere else.
  const t = setInterval(() => { if (!free()) return clearInterval(t); if (sheet.open || !ready()) return; clearInterval(t); showNews(); }, 300);
}
function showNews(resume) {
  overRide(NEWS.deck(NEWS.slidesFor(k => !!MENU[k], byKeys() && !padOn), esc)); NEWS.wire(sheet.firstElementChild, () => shut());
  sheet.addEventListener('close', () => { NEWS.seen(localStorage); if (resume && view === 'ride') setPaused(false); }, { once: true });
}

/* May we count how you play? Asked once, stats.js. Not on a first visit, not together with the news, and not when you came by a link. */
const askCount = () => STATS.ask({ open: h => { sheet.open ? openSheet(h) : overRide(h); return sheet; }, shut });
async function offerCount() {
  await STATS.ready; if (!STATS.open || !S.intro || !NEWS?.comesFirst(came) || NEWS.unseen(localStorage)) return;
  const t = setInterval(() => { if (view !== 'ride' || SCHOOL.busy || STORY?.opening || !STATS.open) return clearInterval(t); if (sheet.open || !window.lapsReady) return; clearInterval(t); askCount(); }, 300);
}

/* Versions that go live while you play: live.js. A card over the ride, a dot on Menu, and "New update" at the top of the pause menu. */
let LIVE = null, toldOf = 0, renew = () => location.reload(), freshen = () => {};
async function loadLive() {
  const m = await import('./live.js'), list = await (await fetch('/updates.json')).json();
  const told = () => {
    $('rideHelp').classList.toggle('isNew', LIVE.fresh.length > 0); if (LIVE.waiting) $('newer').hidden = false;
    const top = LIVE.fresh[0]; if (!top || toldOf === top.v) return; toldOf = top.v;
    // On the card once you ride and nothing else is on it. Whoever finds it in the menu first doesn't need the card.
    const t = setInterval(() => { if (toldOf !== top.v || LIVE.fresh[0]?.v !== top.v) return clearInterval(t); if (view === 'ride' && window.lapsReady && !SCHOOL.busy && tidings('New update', LIVE.words(top).title, 'Open the menu to see what changed.')) clearInterval(t); }, 1500);
  };
  LIVE = Object.assign(m.makeLive({ list, store: localStorage, isNew: !S.intro, told, ask: async v => { const r = await fetch('/api/live?v=' + v, { cache: 'no-store' }); return r.ok ? r.json() : null; } }), { words: e => m.words(e, LANG.id), when: e => m.when(e.at, LANG.id), history: () => m.history(LIVE.all, { esc, lang: LANG.id }) });
  LIVE.show = (only, back) => {
    const waiting = LIVE.waiting && !only, some = only ? LIVE.all.filter(e => e.v === only) : LIVE.fresh.length ? LIVE.fresh : waiting ? LIVE.all.filter(e => e.v > LIVE.version).slice(0, m.MOST) : LIVE.all.slice(0, 1); let again = back;
    openSheet(m.deck(some, { esc, lang: LANG.id, waiting })); sheet.querySelectorAll('.newsRow img').forEach(i => i.onerror = () => { i.onerror = null; i.src = m.PLAIN; });
    NEWS.wire(sheet.firstElementChild, () => shut(), waiting ? { end: 'Update now', act: () => { again = null; LIVE.saw(); $('sheet').querySelectorAll('button').forEach(b => b.disabled = true); renew(); } } : {});
    if (waiting) freshen(); // fetched while you read, never while you ride
    sheet.addEventListener('close', () => { if (!only) LIVE.saw(); again?.(); }, { once: true });
  };
  told(); setInterval(() => { if (!document.hidden) LIVE.look(); }, m.EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) LIVE.look(60000); }); addEventListener('hashchange', () => LIVE.look(60000));
}

/* Ski patrol, closed trails, your pass and the vending machines: patrolui.js. */
let PATROL = null;
async function loadPatrol() {
  const w = await import('./wallet.js'), { worth } = await import('./favors.js');
  PATROL = (await import('./patrolui.js')).makePatrol({
    esc, host: $('v-ride'), world: () => W, course: () => COURSE, saved: () => S.patrol, put: o => { S.patrol = o; }, keep, save, clock: () => gameTime(), sheet: h => sheet.open ? openSheet(h) : overRide(h), open: () => sheet.open, shut: () => { if (sheet.open) shut(); }, page: k => rideOptions(k), news: tidings, wallet: w, worth,
    no: () => alone(), pass: (h, t) => TIME?.pass(h, t), needs: () => [FAVORS?.state.on?.run].filter(Boolean),
    run: async r => { if (!await goRun(r)) return false; W.resetRun(); goOn = false; clearPads(); return true; }
  });
  W.hang.vend = PATROL.vend;
}
// Favors and ski patrol are only for riding on your own, and never in the middle of something else.
const alone = () => CONTEST?.on || RACE?.on || REALM?.on || SCHOOL.busy || PARTY.on || !!ONLINE.code || !!BUILD?.on || BOARD.on || !!S.as || !S.intro || !!STORY?.opening;

/* Time goes by while you ride alone: clockui.js. gameTime() is {day, hour, now, part}, or null wherever time stands still. */
let TIME = null;
function gameTime() { return TIME?.time() || null; }
async function loadTime() {
  TIME = (await import('./clockui.js')).makeTime({
    esc, world: () => W, saved: () => S.clock, put: n => { S.clock = n; }, keep, save, sheet: h => overRide(h), shut: () => shut(), pause: v => setPaused(v), ate: () => WALLET?.eat(100),
    moving: () => !CONTEST?.on && !RACE?.on && !BOARD.on && S.intro, alone: () => !(REALM?.on || SCHOOL.busy || PARTY.on || ONLINE.code || BUILD?.on)
  });
}

/* Your phone: callsui.js. Texts, calls, short scenes, side challenges and cash, in Free Ride and in the story. */
let CALLS = null;
const myPhones = () => Object.entries(CELL.MODELS).filter(([k]) => CALLS ? CALLS.mine().includes(k) : k === cellSet().model), phoneTip = () => CALLS?.state.cracked ? 'Your phone is broken. Pick a new one in Messages.' : 'You can film with any phone you own. More are in Messages.';
async function loadCalls() {
  const VOICES = (await import('./voices.js')).makeVoices({ volume: () => S.sound || 'mid', lang: () => globalThis.LANG?.id || 'en' });
  for (const e of ['pointerup', 'keydown']) addEventListener(e, () => VOICES.wake(), { capture: true });
  CALLS = (await import('./callsui.js')).makeCalls({
    hill: r => !DEMO.on || DEMO.hill(r), // who meets you where: only on hills you can ride
    voice: (who, text, how) => who ? VOICES.say(who, text, how) : (VOICES.stop(), VOICES.around()), voices: VOICES,
    esc, world: () => W, saved: () => S.calls, put: c => { S.calls = c; }, keep, save, sheet: h => openSheet(h), shut: () => shut(), pause: v => setPaused(v), page: k => rideOptions(k),
    phone: () => cellSet().model, loud: () => S.sound || 'mid', hold: (m, look) => { const { shell, skin, ...was } = cellSet(); S.cell = { ...was, model: m, ...look }; save(); if (S.cell.on) redraw(); }, drop: () => { if (S.cell?.on) setPole({ on: false }, true); },
    hush: () => !!STORY?.opening, early: () => !STORY || STORY.early, clock: () => gameTime(), pals: () => W?.hang?.contacts || null,
    around: id => ({ near: !!W.hang.bases?.().includes(id.split('#')[0].replace(/ INSIDE$/, '')), trail: W.stats().done ? COURSE.RUNS[W.currentRun()]?.name.split(' · ').pop() || '' : '', night: !!W.weatherNow()?.night }),
    go: async r => { if (!await goRun(r)) return false; W.resetRun(); goOn = false; clearPads(); if (sheet.open) shut(); setTimeout(() => setPaused(false)); return true; },
    no: () => CONTEST?.on || RACE?.on || REALM?.on || SCHOOL.busy || PARTY.on || !!ONLINE.code || !!BUILD?.on || BOARD.on || !!S.as || !S.intro
  });
}

/* Saves you make, the ones the game makes, and a new game: savesui.js. */
let KEPT = null;
async function loadSaves() {
  const mountain = r => COURSE.mountainOf(r || 'laps');
  KEPT = (await import('./savesui.js')).makeSaves({
    esc, me: () => SQUADS.asYourself(structuredClone(S), HOMES), pic: r => DECK.placeOf(r || 'laps', mountain(r)), flush: () => ACCOUNT.flush(),
    facts: () => ({ step: S.story ? STORY?.page.at() || '' : '', rating: S.story ? STORY?.page.rating() : 0, clock: S.clock, cash: WALLET?.cash() || 0 }),
    alone: () => !!STORY && !!WALLET && S.intro && !SCHOOL.busy && !PARTY.on && !ONLINE.code && !BUILD?.on && !REALM?.on,
    no: () => ONLINE.code ? 'Leave your group first.' : W?.record() != null ? 'Stop the recording first.' : '', go: fresh => { if (fresh) try { sessionStorage.removeItem('steez-in-story'); } catch {} history.replaceState(null, '', fresh ? DEMO.PATH + '#story' : DEMO.PATH + '#ride'); location.reload(); }
  });
  setInterval(KEPT.tick, 4000);
  if (CAMEBACK && !CAMEBACK.fresh) { const t = setInterval(() => { if (tidings('Loaded', CAMEBACK.name || 'Your save', 'You are back where you saved.')) clearInterval(t); }, 1500); } // once you ride
}

/* Your story crew on the hill with you, and riding as one of them: squad.js and squadui.js. */
const tagName = () => SQUAD?.name || S.name || 'You', tagFlag = () => FLAGS.on(W?.meTag?.firstChild, SQUAD?.name ? '' : S.flag);
async function loadSquad() {
  SQUAD = (await import('./squadui.js')).makeSquad({
    S: () => S, save, world: () => W, bots: BOTS, homes: HOMES, look: o => lookOf(o), motion: k => byId[k].motion, choice,
    yourself: () => STORY?.on ? 'Leave the story first to ride as one of them. The story is yours.' : CONTEST?.on ? 'Leave the contest first to ride as one of them.' : RACE?.on ? 'Finish your race first to ride as one of them.' : SCHOOL.busy ? 'Finish your lesson first.' : PARTY.on ? 'Your crew rides with you in single player.' : ONLINE.code ? 'Your crew rides with you in single player. Leave your group first.' : '',
    trip: id => W?.pad ? HELI?.comes(id) : undefined, along: () => !(CONTEST?.on || RACE?.on || SCHOOL.busy || PARTY.on || ONLINE.code || BUILD?.on) && (!STORY?.on || !STORY.opening && SQUADS.inStory(S, own().sport)),
    level: () => STORY?.level ?? 99,
    street: () => { const c = W?.atlas?.()?.course; return !!(c?.city || c?.street); },
    changed: () => { const was = W?.stats()?.board, now = S.sport === 'board'; redraw(); if (view === 'ride') { drawRide(); if (was !== undefined && !!was !== now && !(CONTEST?.on || STORY?.on || PARTY.on || ONLINE.code)) afresh(); } },
    gear: () => { goOn = false; rail = 'kit'; shut(); location.hash = 'gear'; }, ride: () => { goOn = false; clearPads(); shut(); setPaused(false); },
    news: (...a) => tidings(...a)
  });
  Object.assign(SET, SQUAD.set);
}

/* Pom-poms, hidden gear and lost mittens: findsui.js. */
let FINDS = null;
async function loadFinds() {
  const [m, w] = await Promise.all([import('./findsui.js'), import('./wallet.js')]);
  FINDS = m.makeFindsUI({ host: $('v-ride'), esc, LODGE, owns: w.owns, worn: slot => WARDROBE.clean(S.wear)[slot] || '', wear: (slot, id) => { putOn(slot, id); W?.setMe(rider()); } });
}

/* Contests against the computer or your group: contestui.js. #contest opens the list and #contest-<id> goes straight to a start gate. */
let CONTEST = null, called4 = '';
// In a contest you can wear something else (contestui.js), on the body you always have.
let competing = false; const outfitNow = () => competing && S.compete ? { ...S, ...S.compete, skin: S.skin, flag: S.flag, wear: { ...S.compete.wear, ...S.wear?.body && { body: S.wear.body } } } : S;
const contestLink = () => { const m = location.hash.match(/^#contests?(?:-([\w-]{1,40}))?$/); if (!m) return; called4 = m[1] || 'list'; history.replaceState(null, '', DEMO.PATH + '#ride'); };
contestLink(); addEventListener('hashchange', () => { contestLink(); setTimeout(openContest); });
function openContest() {
  if (!called4 || !CONTEST || !W || !S.intro) return; const id = called4; called4 = '';
  if (DEMO.on) return toFull();
  const go = async () => { const why = id === 'list' ? 'list' : await CONTEST.start(id); if (why) { rideOptions('contests'); if (why !== 'list' && $('contestMsg')) $('contestMsg').textContent = why; } };
  if (view !== 'ride') { location.hash = 'ride'; setTimeout(go, 60); } else go();
}
async function openContests() {
  const C = await import('./contestui.js'); CONTEST = C.makeContests({
    name: () => S.name || '', outfit: { get has() { return !!S.compete; }, save() { S.compete = { ...pickWear(S), kit: S.kit, wear: WARDROBE.clean(S.wear) }; save(); }, clear() { S.compete = null; save(); },
      on(yes) { const was = competing; competing = !!yes && !!S.compete; if (was !== competing) W?.setMe(rider()); } },
    esc, world: () => W, runs: () => COURSE.RUNS, run: r => goRun(r), hide: () => SCHOOL.busy || PARTY.on, no: () => SCHOOL.busy ? 'Finish your lesson first.' : PARTY.on ? 'Leave split screen first.' : BUILD?.on ? 'Close the park builder first.' : '',
    ride: () => { goOn = false; clearPads(); if (sheet.open) shut(); if (view !== 'ride') location.hash = 'ride'; setTimeout(() => setPaused(false)); },
    plain: () => { STORY?.leave(); SQUAD?.me(); }, menu: () => rideOptions('contests'), take: () => lastTake, watch: id => watch(id), group: ONLINE.events,
    ranked: () => STORY?.refresh(), pay: (n, what) => WALLET?.earn(n, what), base: () => { clearPads(); $('finish').hidden = true; W.bindings(); }
  });
  CONTEST.events = id => C.eventsOn(id, COURSE.RUNS, COURSE.mountainOf); openContest();
}

/* ---------- 3D ---------- */
let W = null, view = '', trickId = '', paused = false, clips = [], guest = null, guestH = '';
const localClips = () => clips.filter(c => !c.owner || c.owner === ACCOUNT.owner()), patchClip = async (id, f) => { await CLIPS.patch(id, f); const c = clips.find(c => c.id === id); if (c) Object.assign(c, f); };
// redraw without closing the clips drawer the person has open
const redrawClips = () => { if (view === 'me') { if (!document.activeElement?.closest?.('[data-acct=profile]')) drawMe(); } else if (view === 'trick') { const open = $('clipMsg')?.closest('details').open; drawTrick(); $('clipMsg').closest('details').open = open; } };
const CLOUD = makeCloud({ user: () => ACCOUNT.user(), call: (...a) => ACCOUNT.call(...a), clips: localClips, bytes: id => CLIPS.bytes(id), photo: CLIPS.photo, thumb: CLIPS.thumb, patch: patchClip, backup: () => !!S.backup, name: c => clipName(c) || 'clip', redraw: redrawClips });
const OFFER = makeOffer({ user: () => ACCOUNT.user(), call: (...a) => ACCOUNT.call(...a), sheet: h => openSheet(h), signIn: n => ACCOUNT.signIn(n), marks: () => ACCOUNT.marks(), sale: () => ACCOUNT.sale(), full: () => ACCOUNT.full(), fresh: () => ACCOUNT.fresh() });
const SAFETY = makeSafety({ esc, user: () => ACCOUNT.user(), call: (...a) => ACCOUNT.call(...a), guest: () => guest, sheet: h => openSheet(h), signIn: n => ACCOUNT.signIn(n), leave: () => { shut(); guest = false; drawGuest(); redraw(); } });
const online = c => ({ ...c, away: true, thumb: c.thumb ? `/api/clip/${c.id}/thumb` : '' });
const myClips = () => [...localClips(), ...CLOUD.all().filter(c => !clips.some(l => l.id === c.id)).map(online)].sort((a, b) => b.at - a.at);
const guestRider = () => ({ sport: guest.sport, goofy: guest.goofy, ...lookOf(dressed({ ...pickWear(BLANK), ...guest.look })), poles: guest.disc !== 'park' });
const polesOn=()=>S.poles ?? (S.disc!=='park'), poleSet=()=>SELFIE.clean(S.selfie,S.sport==='board',S.goofy), cellSet=()=>CELL.clean(S.cell,S.sport==='board',S.goofy), inHand=()=>S.selfie?.on?poleSet():S.cell?.on?cellSet():null; // the 360° pole or a phone, never both
let studyFit=null, HELP=null; // HELP: how much the game helps you ride (helpui.js)
// What the release chart gives for your own gear. In the game it only decides when a ski pops off.
const dinFit = () => { const g = gear(), d = S.sport === 'ski' && mine(g, 'bsl') && mine(g, 'lb', 'kg') ? DIN.calc(g) : null; return d?.ok ? d.z : 0; };
const dinUsual = () => dinFit() || W?.stats()?.dinFit || 6, dinSays = () => S.din || dinUsual() + ' (suggested)';
const rider = () => { if (view === 'u' && guest) return guestRider(); const crew = S.as && BOTS.find(b => b.name.toLowerCase() === S.as), g = crew ? { inches: crew.cm / 2.54, lb: crew.kg * 2.2046 } : gear(); return { sport: S.sport, goofy: S.goofy, cm: g.inches ? g.inches * 2.54 : 175, kg: g.lb ? g.lb / 2.2046 : 74, skiLen: g.len, tip: g.tip, waist: g.waist, tail: g.tail, twin: g.twin !== 'no', mount: g.mount, bsl: g.bsl, boardLen: S.boardLen, ...lookOf(outfitNow()), ...(crew ? { flag: undefined } : { ride: SHAPE?.setupOf(SCHOOL.busy && g.mono ? { ...g, mono: null } : g, S.sport === 'board'), fitted: S.mount?.[S.sport] }), scan: S.scan, ...(hatOff && fitting && rail === 'hair' ? { hat: 'none', eyes: 'none', face: 'bare', scan: { ...S.scan, hat: '' } } : {}), base: fitting && (peeled && rail === 'body' || rail === 'boots'), poles: polesOn(), ...(S.selfie?.on ? { selfie: poleSet() } : S.cell?.on ? { cell: cellSet() } : {}), assist:SCHOOL.busy?'beginner':HELP?HELP.word():S.assist, help:SCHOOL.busy||!HELP?null:HELP.now(), slow:SCHOOL.busy||!HELP?1:HELP.slow(), tricks:SCHOOL.busy?'guided':S.tricks, din:SCHOOL.busy?99:S.din||0, dinFit:dinFit()||0, calm:S.calm, shake:S.shake, ...(view==='trick'?studyFit:null) }; };
const B = (name, sport, look, ids) => ({ ...WARDROBE.BASE, ...look, name, sport, ids, bag: ids.map(i => byId[i].motion), poles: false });
// The first four are your story crew. `kit` says which skin they wear, so the wardrobe can carry on from it.
const BOTS = [
  { skill: 'park', ...B('Pip', 'ski', { crew: true, kit: 'knit', cm: 168, kg: 62, ...KITS.knit, jacket: '#5f7fa8', pants: '#e9e6dc', skin: '#8a5a3c', head: 'four' }, ['pop', 'safety', '180', 'box', 'slide']), lane: 5, pace: 12, air: [{}, { grab: 2 }, { spin: 1 }] },
  { skill: 'park', ...B('Moss', 'board', { crew: true, kit: 'puffer', cm: 181, kg: 80, ...KITS.puffer, jacket: '#d99a1c', second: '#d99a1c', hat: 'pom', deck: '#5f7fa8', skin: '#e0ac86', head: 'two' }, ['b-air', 'b-indy', 'b-fs180', 'b-fs360', 'b-5050', 'b-board']), lane: -4.5, pace: 14, air: [{ grab: 2 }, { grab: 6 }, { spin: -1, grab: 2 }] },
  { skill: 'park', ...B('Juno', 'ski', { crew: true, kit: 'desert', cm: 160, kg: 55, ...KITS.desert, jacket: '#f1f1ee', pants: '#8d7bb0', helmet: '#8d7bb0', mask: '#2b2433', hat: 'ears', extras: ['tail'], skin: '#e8bd9c', head: 'five' }, ['pop', '360', '360safety', '540', 'rail', '270out']), lane: 2, pace: 15, air: [{ spin: 1, grab: 2 }, { spin: -1, grab: 7 }, { grab: 4 }] },
  { skill: 'trees', ...B('Tuck', 'board', { crew: true, kit: 'night', cm: 172, kg: 90, ...KITS.night, jacket: '#1c1c20', pants: '#7a6f58', lens: '#58b04a', hat: 'bucket', extras: ['sling'], deck: '#d8632b', skin: '#6d4630', goofy: true }, ['b-air', 'b-melon', 'b-bs180', 'b-5050']), lane: -6.5, pace: 12.5, air: [{}, { grab: 6 }, { grab: 3 }] }];
for (const b of BOTS) HOMES[b.name.toLowerCase()] = { sport: b.sport, goofy: !!b.goofy, poles: false, kit: b.kit, ...pickWear(b), scan: {}, wear: WARDROBE.clean(Object.fromEntries(Object.entries(b).filter(([k, v]) => ![...WEAR, 'cm', 'kg', 'air', 'bag', 'ids'].includes(k) && JSON.stringify(v) !== JSON.stringify({ ...WARDROBE.BASE, ...KITS[b.kit] }[k])))) };
const motions = { ride: () => W.ride(), replay: () => STUDIO.open(wanted), me: () => { W.show(); aimFit(); }, start: () => W.show(), learn: () => W.show(), u: () => W.show(), trick: () => W.demo(byId[trickId].motion, (v,support) => {
  $('timeline').value=Math.round(v*1000);
  const label=$('support');
  if(label.textContent!==support)label.textContent=support||'';
  if(W?.paused())readBody();
}) };
let pov=false, eyeMode='line';
const mark=$('eyeMark'),markText=mark.querySelector('b');
function traceEye(point){
  mark.style.left=(point.visible?point.x:50)+'%';
  mark.style.top=(point.visible?point.y:44)+'%';
  mark.classList.toggle('away',!point.visible);
  mark.classList.toggle('horizon',point.scan);
  mark.style.setProperty('--roll',point.line+'rad');
  if(markText.textContent!==point.label)markText.textContent=point.label;
}
function applyEye(){
  W.guide(!pov && document.querySelector('[data-cam=guide]').getAttribute('aria-pressed')==='true');
  W.eye(pov?eyeMode:null,traceEye);
}
function showEye(on,mode='line'){
  pov=on;eyeMode=mode;
  $('eyeHud').hidden=!pov;
  document.body.classList.toggle('helmet',pov);
  $('eyeToggle').textContent=pov?'Orbit':'POV';
  $('eyeToggle').setAttribute('aria-pressed',pov);
  $('legend').hidden=pov||document.querySelector('[data-cam=guide]').getAttribute('aria-pressed')!=='true';
  document.querySelectorAll('[data-eye]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.eye===mode));
  if(W&&view==='trick')applyEye();
  updateCue();
}
function updateCue(phase){
  if(!phase&&view==='trick')phase=chapters(byId[trickId])[step];
  $('eyeCue').textContent=eyeMode==='scan'?'Follow the dashed horizon. Drag to scan across the slope.':
    eyeMode!=='line'?'Study the space under the arm. Switch to Line to follow the riding cue.':
    phase?phase.eyes:'Drag to look around. Tap › to study one phase.';
}
$('eyeFit').onclick=()=>{
  const r=rider(),board=r.sport==='board';
  openSheet(`<form id="fitForm"><h2>Helmet fit</h2>
    <p>Starts with Gear and Me. Try another build for this study session without changing your binding settings.</p>
    <div class="form"><label>Height · cm<input name="height" type="number" min="90" max="215" step="any" required inputmode="decimal" value="${Math.round(r.cm)}"></label>
    <label>Weight · kg<input name="weight" type="number" min="15" max="200" step="any" required inputmode="decimal" value="${Math.round(r.kg)}"></label>
    ${board?`<label class="full">Stance<select name="foot"><option value="regular">Regular · left leads</option><option value="goofy" ${r.goofy?'selected':''}>Goofy · right leads</option></select></label>`:''}</div>
    <p class="soft">Eye height follows your pose. Body width is estimated from height and weight.</p>
    <div class="row"><button type="button" id="profileFit">Use profile</button><button class="main">Apply</button></div></form>`);
  function change(fit){
    studyFit=fit;shut();W.setMe(rider());applyEye();drawTrick();
  }
  $('profileFit').onclick=()=>change(null);
  $('fitForm').onsubmit=e=>{
    e.preventDefault();const values=new FormData(e.target);
    change({cm:+values.get('height'),kg:+values.get('weight'),goofy:board?values.get('foot')==='goofy':r.goofy});
  };
};
$('eyeToggle').onclick=()=>showEye(!pov);
$('eyeBack').onclick=()=>selectStep(step-1);
$('eyeNext').onclick=()=>$('next').click();
function sync3d() { if (!W) return; document.body.dataset.view = view; const on = !['tricks', 'learn'].includes(view); if (view === 'replay') { motions.replay(); return; } if (!on) {
    W.run(false);
    W.show();
    return;
  }
  if (on) { motions[view](); if(view==='trick'&&TEACH?.on)teach();else if(view==='trick'&&pov)applyEye();else if(view==='trick'&&!$('legend').hidden) W.guide(true); if(view==='trick' && step>=0) selectStep(step); $('play').textContent = W.paused() ? 'Play' : 'Pause'; } W.run(on && !document.hidden && !(view === 'ride' && paused && !BUILD?.on) && !W.isStill()); }
let COURSE = null; // the list of mountains and trails
/* Every script the start can't do without. They are fetched up front, each asked for again when it doesn't arrive (loading.js), so nothing after this
   line needs the network and one lost file can't stop the 3D. test/loading.test.mjs says when one is missing here. */
const PARTS = [() => import('./world.js'), () => import('./tailor.js'), () => import('./course.js'), () => import('./helpui.js'), () => import('./clockui.js'), () => import('./builder.js'), () => import('./realmbuilder.js'), () => import('./mylibrary.js'), () => import('./race.js'), () => import('./racing.js'), () => import('./gallery.js'), () => import('./contestui.js'), () => import('./storyui.js'), () => import('./voices.js'), () => import('./callsui.js'), () => import('./squadui.js'), () => import('./findsui.js'), () => import('./wallet.js'), () => import('./motion.js'), () => import('./crowd.js')];
const breath = () => new Promise(ok => setTimeout(ok, 20)); // lets the loading pictures move on between two heavy steps
async function start3d() {
  LOADING.begin(); const began=performance.now();
  try {
    await Promise.all(PARTS.map(get => LOADING.sure(get))); LOADING.stage('pieces');
    const first = ({ bigsnow: 'bigsnow', city: 'foundry', newyork: 'newyork', town: 'hollow' })[new URLSearchParams(location.search).get('park')] || homeRun(), [m, cloth] = await Promise.all([import('./world.js'), import('./tailor.js'), import('./course.js').then(c => c.loadRun(first)).catch(e => console.warn(e))]); /* no signal for that hill: start on one that needs none */ await SCAN.load().catch(e => console.warn(e)); await cloth.fetchCloth(cloth.piecesOf(rider(), rider().sport === 'board')).catch(e => console.warn(e)); /* without it riders wear the older clothes */ const L = $('labels'), tag = (txt, cls, f) => { const b = document.createElement('button'), s = document.createElement('span'); s.textContent = txt; b.className = cls; b.hidden = true; b.append(s); b.onclick = f; L.append(b); return b; };
    const meTag = tag(tagName(), 'you', () => location.hash = 'me');
    HELP = (await import('./helpui.js')).makeHelpUI({ state: () => S, save, redraw: () => redraw(), quiet: () => SCHOOL.busy || PARTY.on || !!CONTEST?.on || !!STORY?.on, choice, choose, note: $('handNote'), tip: $('helpTip') }); Object.assign(SET, HELP.set);
    COURSE = await import('./course.js'); { const steps = [loadTime, openBuilder, openContests, loadStory, loadCalls, loadSquad, () => loadFinds().catch(e => console.warn(e))]; for (const [i, f] of steps.entries()) { LOADING.stage('pieces', .3 + .7 * i / steps.length); await f(); } } LOADING.stage('world'); await new Promise(ok => setTimeout(ok, 30)); /* let the bar be drawn: the next step takes a moment */
    W = await LOADING.sure(async () => m.makeWorld($('canvas'), { hud, each: radioTick, cheer: (list, n) => FINDS?.cheer(list, n), taped, graphics: S.graphics || 'auto', helmetLamp: S.lamp !== 'off', arriving: o => ARRIVE.show(o), crossed, turned: lift => { turnKey = 'turned'; navigator.vibrate?.(12); if (lift) ARRIVE.go(); }, hear: (p, env) => SOUND?.hear(p, env), run: first, hour: () => TIME.hour(), weather: { time: S.time || 'go', sky: S.sky }, input: (dt, p) => { padTick(); keys.feet(!!keySet?.feet && !SCHOOL.busy); PHONE.look(dt); if (!SCHOOL.watching) PHONE.on ? PHONE.step(dt) : (padOn ? padKeys : keys).step(dt, p); else if (PHONE.on) PHONE.step(dt); SCHOOL.tick(dt, p); feelRide(dt, p); }, labels: { guide, me: meTag } })); W.meTag = meTag; tagFlag(); if (matchMedia('(prefers-reduced-motion:reduce)').matches) { W.still(true); paused=true; drawRide(); }
    W.capture((await import('./motion.js')).savedMotion()); W.action(S.action); W.goggles(!S.clear); W.circle(spinPace()); W.water(!S.dry, !S.rub); W.view(S.cam || 'mid'); await breath(); W.setMe(rider()); drawRide(); await breath(); W.crowd(S.crowd || 'real'); W.party(S.baseMusic !== 'off'); W.setBots(Object.assign([...BOTS.map((b, i) => ({ ...b, el: tag(`${b.name}, robot`, '', () => botSheet(i)) })), ...(await import('./crowd.js')).CAST.map(b => ({ ...WARDROBE.BASE, ...KITS[b.kit], ...b }))], { seats: [0, 1, 2].map(() => GUESTS.tag()) })); SQUAD.sync(); if (W.openRun(W.currentRun())) W.resetRun(); /* free roam starts at a trail, not at the corner of the map */
    W.onDig = m => ONLINE.dig(m); // booters you shovel, for friends on the same mountain (dig.js)
    import('./handsui.js').then(m => { HANDS = m.makeHandsUI({ world: () => W, host: $('v-ride'), run: k => (HANG?.run[k] || doKey[k])?.(), hang: () => HANG, company: () => ONLINE.company, names, esc, open: clearPads }); }).catch(e => console.error(e));
    import('./peopleui.js').then(m => { PEOPLE = m.makePeopleUI({ world: () => W, choice, esc, state: () => S, save }); Object.assign(SET, PEOPLE.set); PEOPLE.apply(); }).catch(e => console.warn(e));
    loadFavors().catch(e => console.warn(e)); loadPatrol().catch(e => console.warn(e)); loadSaves().catch(e => console.warn(e)); import('./hangui.js').then(m => { HANG = m.makeHangUI({ world: () => W, online: ONLINE, card: $('chat'), clear: clearPads, purse: $('purse'), shop: () => { inShop = true; rail = 'lodge'; location.hash = 'gear'; }, shelf: () => SHELVES, rest: () => gameTime() ? () => TIME.ask() : null, lift: () => { PICK?.here(); rideOptions('mountain'); }, about: () => { const p = W.stats(), s = p.stats, run = W.currentRun(), t = r => COURSE.RUNS[r]?.name.split(' · ').pop(), m = COURSE.mountainOf(run), spots = Object.keys(COURSE.RUNS).filter(r => r !== run && m && COURSE.mountainOf(r) === m && !COURSE.RUNS[r].open); return { ...W.weatherNow(), top: WARDROBE.shelf('gtop', S.wear?.gtop)?.name || '', name: S.name, trail: t(run) || 'that run', points: p.points, trick: s.bestName, score: s.best, falls: s.falls, done: !!p.done, trails: spots.map(t).filter(Boolean) }; } }); }).catch(e => console.warn(e)); import('./picker.js').then(m => { PICK = m.makePicker({ speed: v => SPEED.text(v), W: () => W, COURSE: () => COURSE, ride: pickRide, party: () => PARTY.on, events: id => CONTEST?.events(id) || [], old: plainMap, where: () => mini?.now, goal: () => GOAL, aim: o => { GOAL = o; }, can: p => !!MENU[p]?.show(), art: c => WORLDART?.(c) || '', about: (run, name) => GALLERY?.show(run, name), leave: h => { goOn = false; shut(); location.hash = h; } }); pickWait?.(); pickWait = null; }).catch(e => console.warn(e)); W.begin(); sync3d(); window.lapsReady = true; STATS.hit('loaded', { seconds: Math.round((performance.now() - began) / 1000) }); LOADING.stage('picture'); LOADING.watch($('canvas')); { const from = performance.now(), look = setInterval(() => { if (W.drawn || view !== 'ride' || performance.now() - from > 20000) { clearInterval(look); LOADING.done(); } else LOADING.stage('picture', W.near); }, 60); } /* the pictures stay until the first real one is there */ Promise.all([import('./minimap.js'), import('./marks.js'), import('./summits.js')]).then(([m, k, t]) => { TOPS = t; tops = t.makePeaks({ box: $('peaks'), see: (...a) => W.spot(...a), feet: () => SPEED.unit === 'mph', goal: () => GOAL?.name, pick: pickPeak, top: madeIt, under: () => ['runInfo', 'miniMap', 'goal', 'kitBar'].map(id => $(id)).filter(e => e && !e.hidden).map(e => e.getBoundingClientRect()) }); marks = k.makeMarks({ box: $('marks'), see: (...a) => W.spot(...a) }); mini = m.makeMinimap({ button: $('miniMap'), signs: $('ways'), see: (...a) => W.spot(...a), taken: () => W.turnOff()?.title, flag: $('goal'), goal: () => GOAL, there: o => { GOAL = null; said('You made it: ' + o.name); }, name: run => W.runs()[run] || 'This run', ride: () => SCHOOL.busy || PARTY.on ? null : W.atlas() }); }).catch(e => console.warn(e)); ONLINE.ready(); openPark(); openMeet(); openContest(); openStory(); openPals(); GHOSTS.ready(); GUESTS.ready(); PHONE.ready(); SCHOOL.ready(); SCHOOL.reload(); cloth.fetchCloth().then(() => { if (view !== 'ride') redraw(); }).catch(e => console.warn(e)).finally(() => W.dressBots()); /* the rest of the wardrobe comes in behind */ setTimeout(keepLands, 20000);
  } catch (e) { console.warn(e); $('no3d').hidden = false; $('no3d').onclick = () => location.reload(); $('canvas').hidden = true; STATS.hit('load_failed'); LOADING.failed(e); }
}
/* The free demo: demo.js says what is in it and what there is to try. Here it looks at the ride, and leads everything else to the page about the full game. */
const homeRun = () => DEMO.on ? DEMO.HILL : S.run || 'laps', demoNow = () => S.demo = DEMO.clean(S.demo);
const toFull = () => { if (sheet.open) shut(); setTimeout(() => { if (view !== 'ride') { location.hash = 'ride'; setTimeout(() => rideOptions('full'), 60); } else rideOptions('full'); }); };
let demoAt = 0, demoBegun = false, watched = false, demoStill = 0;
function demoTick(p) {
  const now = performance.now(); if (!DEMO.on || !S.intro || view !== 'ride' || SCHOOL.busy || PARTY.on || now - demoAt < 250) return; const dt = Math.min(500, now - demoAt); demoAt = now;
  const d = demoNow();
  // The story is on from the first ride: roam about first, and somebody at the bottom asks.
  if (!demoBegun && STORY) { demoBegun = true; if (STORY.early && !STORY.on) { STORY.go(DEMO.HILL).catch(e => console.warn(e)); return; } }
  if (STORY && !STORY.told) d.act ||= 'on';
  const { ride, ...worn } = lookOf(S), got = DEMO.look(d, { act: !!STORY?.told, feat: p.feat, eye: S.cam === 'eye' && p.v > 3, night: S.time === 'night' && p.v > 3, watched, sport: S.sport, look: JSON.stringify(worn), talk: !!W.hang?.talk });
  if (got.length) { save(); const n = DEMO.next(d), t = got.find(t => t.id !== 'act'); if (t) tidings('Tried', t.title, n ? 'Next: ' + n.title : 'That’s everything in the demo.'); }
  // Once, after act one: what else there is. It waits until you stand still and nobody is talking.
  demoStill = d.act === 'on' && d.done.act && p.v < .5 && !p.tumble && !p.fix && !sheet.open && !paused && !W.hang?.talk ? demoStill + dt : 0;
  if (demoStill > 1500) { demoStill = 0; d.act = 'told'; save(); rideOptions('demo'); }
}
/* Ride another run. Its ground may have to be fetched first; if you pick again meanwhile, only the last pick counts. */
let picked = 0;
// Everywhere you can go, for moving a group: [{id, name, runs: [[run, name], ...]}], real mountains with all their trails and then the made-up ones.
let places_ = null;
function places() {
  if (!W) return []; const may = k => !DEMO.on || DEMO.hill(k), now = W.currentRun();
  places_ ||= [...COURSE.MOUNTAINS.map(m => ({ id: m.id, name: m.name, runs: COURSE.trailsOf(m.id).flatMap(g => g[1]) })), ...Object.entries(COURSE.RUNS).filter(([k, r]) => !r.school && !COURSE.mountainOf(k)).map(([k, r]) => ({ id: k, name: r.name, runs: [[k, r.name]] }))].sort((a, b) => (b.runs.length > 1) - (a.runs.length > 1)); // the real mountains first
  const all = places_.map(p => ({ ...p, runs: p.runs.filter(([k]) => may(k)) })).filter(p => p.runs.length).map(p => p.runs.length > 1 ? p : { ...p, runs: [[p.runs[0][0], p.name]] }); // one way down needs no name of its own
  return all.some(p => p.runs.some(([k]) => k === now)) ? all : [{ id: 'here', name: W.runs()[now] || 'This mountain', runs: [[now, W.runs()[now] || 'This mountain']] }, ...all];
}
const placeOf_ = run => { for (const p of places()) for (const [k, n] of p.runs) if (k === run) return p.runs.length > 1 ? `${p.name}, ${n}` : n; return W?.runs()[run] || 'another mountain'; };
async function goRun(r) {
  if (!W || !COURSE.wayOf(r)) return false; if (DEMO.on && !DEMO.hill(r)) { toFull(); return false; } const mine = ++picked;
  if (r === W.currentRun()) return true;
  try { await W.fetchRun(r); } catch (e) { console.warn(e); return false; }
  if (mine !== picked) return true;
  S.run = W.setRun(r); S.spot = ''; save(); keepLands(); return true;
}
// A lesson borrows the Academy slope. Your own run stays the one you go back to.
let borrowed = false;
async function trip(r) { borrowed = true; const mine = ++picked; try { await W.fetchRun(r); } catch (e) { console.warn(e); return false; } if (mine !== picked) return false; W.setRun(r); return true; }
// Once the game is up, quietly keep every run's ground for days without signal: about 300 KB in all, and none of it in data saver.
// The big resorts are another 1 MB each, so one is kept only once you ride there.
const kept = new Set();
async function keepLands() {
  if (!navigator.serviceWorker?.controller || navigator.connection?.saveData) return;
  const { SLOPES } = await import('./ruka.js');
  for (const id of ['freeway', 'payday', 'dreammaker', 'superstar', ...SLOPES.map(t => t[0]), ...COURSE.mountainOf(W.currentRun()) ? COURSE.trailsOf(COURSE.mountainOf(W.currentRun())).flatMap(g => g[1].map(t => t[0])) : []]) {
    if (kept.has(id)) continue; kept.add(id);
    try { await (await fetch(`/land/${id}.js`, { priority: 'low' })).arrayBuffer(); } catch { kept.delete(id); return; }
  }
}
const redraw = () => { if (PARTY.on) return PARTY.refresh(); if (W && view !== 'replay') { W.setMe(rider()); W.meTag.firstChild.textContent = tagName(); tagFlag(); sync3d(); ONLINE.changed(); } };

/* ---------- pages ---------- */
/* Distances in rider.js space. Short loops automatically stretch to a watchable duration. */
const chapters=t=>studySteps(t,studyFit?.goofy??S.goofy);
function references(t) {
  const m=t.motion, board=t.sport==='board', links=[];
  const rei=(label,slug)=>links.push(['REI · '+label,'https://www.rei.com/learn/expert-advice/'+slug+'.html']);
  const lesson=(label,slug)=>links.push([(board?'Snowboard':'Ski')+' Addiction · '+label,'https://'+(board?'snowboard':'ski')+'addiction.com/blogs/training-education/'+slug]);
  if(m.kind==='rail'){
    if(!board)lesson('Boxes to tubes','the-ultimate-guide-to-skiing-rails');
    if(board&&!m.in)lesson('First 50-50','your-first-50-50');
    if(m.swap)lesson('Switch-ups','switch-ups-on-boxes-rails');
    if(t.id==='kfed')lesson('K-Fed','k-fed-masterclass-how-to-front-swap-back-2-on-rails');
  }
  if(m.kind==='jump')lesson('Jump basics',board?'how-to-hit-park-jumps':'basics-of-jumping');
  if(!board&&m.spin)lesson('Spin mechanics','how-to-360');
  if(!board&&m.grab)lesson('Japan and tail','basic-grabs-japan-tail');
  if(!board&&(m.sw||m.kind==='switch'))lesson('Switch vision','the-ultimate-guide-to-skiing-switch-backwards');
  if(m.kind==='butter')lesson('Nose press','how-to-nose-press');
  if(m.kind==='skin')rei('Uphill travel','skinning-tips-for-uphill-travel-by-skis-or-splitboard');
  if(t.disc==='base'||!links.length) rei(board?'Snowboard fundamentals':'Ski fundamentals',board?'how-to-snowboard':'how-to-ski');
  if(t.disc==='mogul'&&!board) rei('Skiing moguls','how-to-ski-moguls');
  if(t.disc==='powder') rei('Powder fundamentals',board?'how-to-ride-powder':'how-to-ski-powder');
  if(m.kind==='rail') links.push(board?['Snowboard Addiction · Boardslide balance','https://snowboardaddiction.com/en-gb/blogs/training-education/how-to-boardslide-on-your-training-board']:['Jonah Elston · First rail slide','https://www.ussportscamps.com/tips/how-to-slide-rails-on-skis']);
  if(m.swap) links.push(['Trifes · Blind swap to pretzel 270','https://www.youtube.com/watch?v=-Yr7W7NDM4I']);
  if(m.kind==='carve'||t.disc==='carve'||t.id==='b-bumps') links.push(board?['REI · Carved turns','https://www.rei.com/learn/expert-advice/snowboarding-carved-turns.html']:['PSIA · Alpine standards','https://thesnowpros.org/wp-content/uploads/2025/11/PSIA_Alpine_Standards100225v5.pdf#page=16']);
  if(m.grab && board) links.push(['Snowboard Addiction · Grab guide','https://snowboardaddiction.com/blogs/training-education/112716804-the-complicated-world-of-snowboard-grabs']);
  if(m.grab==='safety') links.push(['SKI · 180 safety grab','https://www.skimag.com/uncategorized/how-to-180-safety-grab/']);
  if(m.side && (board?t.id==='b-fs-boardslide':t.id.startsWith('lip'))) links.push(board?['Snowboard Addiction · Frontside boardslide','https://snowboardaddiction.com/blogs/training-education/how-to-do-frontside-boardslides']:['Ski Addiction · Lipslide','https://skiaddiction.com/blogs/training-education/how-to-lipslide']);
  if(!board&&m.grab) links.push(['BCA · Ski grabs','https://backcountryaccess.com/en-us/blog/p/backcountry-ski-tricks-101-stylish-freestyle-grabs']);
  if(!board&&t.disc==='park') links.push(['NBC Olympics · Freeski terms','https://www.nbcolympics.com/news/freestyle-skiing-101-glossary'],['SLVSH · Cup videos','https://www.slvsh.com/cups']);
  if(t.disc==='park') links.push(['NSAA · Park SMART','https://www.nsaa.org/terrainparksafety/']);
  return links.map(([name,url])=>`<p><a href="${url}" target="_blank" rel="noopener">${name} ↗</a></p>`).join('');
}
let step=-1, filters={...FIND.EMPTY};
const glyph = path=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const icons={
  rail:'M3 17V9l18-4v12M3 12l18-4M2 19h20',
  jump:'M2 18h5l4-6v6h11M4 12Q13 -2 20 9m0-5v5h-5',
  carve:'M5 20c24-7-13-9 11-16M10 21c24-7-13-9 11-16',
  mountain:'M2 19 10 4l5 9 3-5 5 11ZM7 10l3 2 2-3',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
  gear:'M3 7h18M3 17h18M8 4v6m8 4v6',
  me:'M4 21a8 8 0 0 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'
};
const scenes = { rail:'jibline', jump:'knuckle', carve:'tremblant', pipe:'superpipe' };
const row=t=>`<button class="t" style="--scene:url(relief/${scenes[t.motion.kind] || 'laps'}-card.webp)" data-open="${t.id}" data-s="${st(t.id)}"><i>${glyph(icons[t.motion.kind]||icons.mountain)}</i><strong>${t.name}</strong><span>${['level','hard'].includes(filters.sort)?'':LEVELS[t.level]+' · '}${FIND.about(t)}</span><em>${['›','Learning','✓ Landed'][st(t.id)]}</em></button>`;
const MORE={size:'Spin size',grab:'Grab',dir:'Direction',stance:'Stance',level:'Difficulty',status:'Progress'};
// Every choice shows how many tricks it leaves, and the ones that would leave none are put away, so there is no dead end.
function filterSheet(){
  const pool=sportTricks(), opts=FIND.options(pool);
  let draft={...filters};
  if(!FIND.filter(pool,draft,st).length)draft={...FIND.EMPTY,sort:filters.sort}; // nothing to narrow down: start again
  openSheet(`<div class="filterSheet"><div class="brand"><h2>Filter tricks</h2><button data-reset>Reset</button></div>${Object.entries(MORE).map(([key,label])=>`<fieldset><legend>${label}</legend><div class="chips">${Object.entries(opts[key]).map(([v,n])=>`<button data-f="${key}" data-to="${v}">${n} <small></small></button>`).join('')}</div></fieldset>`).join('')}
  <div class="apply"><button class="main" id="apply"></button></div></div>`);
  const tally=()=>{
    const n=FIND.filter(pool,draft,st).length;$('apply').textContent=`Show ${n} trick${n===1?'':'s'}`;
    for(const key in MORE){const c=FIND.counts(pool,draft,key,st);sheet.querySelectorAll(`[data-f=${key}]`).forEach(b=>{const v=b.dataset.to,on=draft[key]===v;b.setAttribute('aria-pressed',on);b.hidden=!c[v]&&!on;b.lastElementChild.textContent=c[v];});}
  };
  sheet.firstElementChild.onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;const {f,to}=b.dataset;draft[f]=draft[f]===to?'':to;tally();};
  $('apply').onclick=()=>{filters=draft;$('find').value=draft.q;shut();drawTricks();}; tally();
}
function drawTricks(){
  document.querySelectorAll('#sport button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.sport));
  const pool=sportTricks(), f=filters, opts=FIND.options(pool);
  f.q=$('find').value;
  for(const k of ['grab','dir','size']) if(f[k]&&!opts[k][f[k]]) f[k]=''; // the other sport may not have it
  const chips=(id,key,names)=>{ const n=FIND.counts(pool,f,key,st), had=$(id).contains(document.activeElement);
    $(id).innerHTML=Object.entries({'':key==='type'?'All tricks':'Anywhere',...names}).map(([k,v])=>`<button data-chip="${key}" data-v="${k}" aria-pressed="${f[key]===k}" ${n[k]||f[key]===k?'':'disabled'}>${v}${k?` <small>${n[k]}</small>`:''}</button>`).join('');
    if(had) $(id).querySelector('[aria-pressed=true]').focus({preventScroll:true}); };
  chips('types','type',FIND.TYPES); chips('places','place',FIND.PLACES);
  const more=Object.keys(MORE).filter(k=>f[k]), any=more.length||f.type||f.place||f.q.trim();
  $('filter').innerHTML=glyph(icons.gear)+' Filter'+(more.length?' · '+more.length:'');
  $('active').innerHTML=any?more.map(k=>`<button data-drop="${k}" aria-label="Remove ${MORE[k]} ${opts[k][f[k]]}">${opts[k][f[k]]} ✕</button>`).join(''):''; $('clear').hidden=!any;
  const ts=FIND.filter(pool,f,st), landed=ts.filter(t=>st(t.id)===2).length, xp=pool.reduce((n,t)=>n+t.level*[0,5,20][st(t.id)],0);
  $('xp').textContent=xp+' XP';
  const focus=pool.find(t=>st(t.id)===1)||byId[S.sport==='ski'?'rail':'b-board'];
  $('upnext').innerHTML=any?'':`<button data-open="${focus.id}"><small>${st(focus.id)===1?'CONTINUE':'3D BREAKDOWN'}</small><strong>${focus.name}</strong><span>Watch ${chapters(focus).length} steps →</span>
</button>`;
  const browse = document.querySelector('#v-tricks .trailChoices summary');
  if (browse) browse.textContent =
    [FIND.TYPES[f.type], FIND.PLACES[f.place]].filter(Boolean).join(' · ') || 'Browse by trick or terrain';
  $('count').innerHTML=`<b>${ts.length} trick${ts.length===1?'':'s'}</b>${any?'':` <span>${landed} landed</span>`}`;
  $('academyCard').innerHTML=any?'':SCHOOL.card();$('tipAid').textContent=AID;
  $('sort').value=f.sort;
  $('list').innerHTML=FIND.group(ts,f.sort).map(([h,g])=>(h?`<h2>${h} <small>${g.length}</small></h2>`:'')+g.map(row).join('')).join('')||'<p>No tricks match. Try fewer words, or clear the filters.</p>';
}
/* Body position: what every joint should be doing at each moment, next to the rider doing it. */
let COACH=null, STILLS=null, stillFrame=0, coachPhase='', coachPart='', coachMoments=[];
// The lesson with the motion library's 3D rider (teach.js). Until it has loaded, and for the few tricks the game can't ride, the page shows the older demo.
let TEACH=null;
import('./teach.js').then(m=>{TEACH=m.makeTeach({world:()=>W,spin:{pace:spinPace,set:spinCamera},school:SCHOOL,thoughts:t=>chapters(t),care:t=>HOWTO.care(t),calm:matchMedia('(prefers-reduced-motion:reduce)').matches});if(view==='trick'){drawTrick();if(W)teach(location.hash.startsWith('#pov-'));}}).catch(e=>console.warn(e));
const taught=()=>!!TEACH?.can(byId[trickId]);
// Shows or puts away the lesson on the stage, with the demo's own buttons the other way round.
function teach(goggles){
  const on=view==='trick'&&taught();if(on)TEACH.open(byId[trickId],goggles);else TEACH?.close();
  $('demoBar').hidden=view!=='trick'||!W||on;if(on&&pov){pov=false;$('eyeHud').hidden=true;document.body.classList.remove('helmet');W?.eye(null,traceEye);}
}
import('./coach.js').then(m=>{COACH=m;if(view==='trick')drawCoach();}).catch(()=>{});
import('./stills.js').then(m=>{STILLS=m;drawStill();}).catch(()=>{});
const motionEnd=m=>({rail:27,drop:28}[m.kind]||30);
// Every phase of this trick in order, with a good moment to freeze the picture at.
function moments(m){
  const list=[];let from=0,name=COACH.phase(m,0);
  for(let d=.25;d<=motionEnd(m);d+=.25){const n=d<motionEnd(m)?COACH.phase(m,d):'';if(n===name)continue;
    const old=list.find(x=>x.name===name);if(!old)list.push({name,at:name==='pop'?from+(d-from)*.7:name==='land'?from+Math.min(1,(d-from)/2):(from+d)/2});else if(!from)old.at=(from+d)/2;
    name=n;from=d;}
  return list;
}
function drawCoach(){
  const el=$('coach');if(!el||!COACH)return;
  const t=byId[trickId], board=t.sport==='board';coachMoments=moments(t.motion);
  if(!coachMoments.some(m=>m.name===coachPhase))coachPhase=coachMoments[0].name;
  const {cues}=COACH.advice(board,coachPhase);
  el.innerHTML=`<h2>Body position</h2><div class="steps phases" role="group" aria-label="Moment in the trick">${coachMoments.map(m=>`<button data-phase="${m.name}" aria-pressed="${m.name===coachPhase}">${COACH.advice(board,m.name).title}</button>`).join('')}</div>
  <ul>${COACH.PARTS.map(([id,name],i)=>`<li><button data-part="${id}" aria-expanded="${id===coachPart}" aria-controls="still-${id}"><b>${name}</b><i id="r-${id}"></i><span>${cues[i]}</span></button><figure id="still-${id}" ${id===coachPart?'':'hidden'}><canvas width="720" height="450" role="img" aria-label="${name}, ${COACH.advice(board,coachPhase).title.toLowerCase()}. ${cues[i]}"></canvas><figcaption></figcaption></figure></li>`).join('')}</ul>
  <p class="soft">Pick a moment to freeze the rider there. Tap a tip to see a still of it. Angles are measured from this model, so use them as a guide, not a target. Try each position standing still at home first, then on easy snow, and work up with a coach.</p>`;
  readBody();drawStill();
}
// The still under the open tip. One a frame at most, however often the panel is redrawn.
function drawStill(){
  cancelAnimationFrame(stillFrame);if(!coachPart)return;
  stillFrame=requestAnimationFrame(()=>{
    const box=$('still-'+coachPart),now=coachMoments.find(m=>m.name===coachPhase);if(view!=='trick'||!box||!now||!STILLS)return;
    const ok=!!W?.snapshot(box.firstElementChild,coachPart,coachPhase,now.at);
    box.firstElementChild.hidden=!ok;box.lastElementChild.textContent=ok?STILLS.legend(coachPart,coachPhase):'The still appears once the 3D view has loaded.';
  });
}
function readBody(){if(!COACH||!$('coach')?.firstChild)return;const b=W?.body();for(const [id] of COACH.PARTS){const el=$('r-'+id),v=W?COACH.reading(id,b):'';if(el&&el.textContent!==v)el.textContent=v;}}
function freeze(name){
  coachPhase=name;const m=coachMoments.find(m=>m.name===name);drawCoach();
  if(!W||!m)return;
  selectStep(-1,true,false);coachPhase=name;drawCoach();W.seek(m.at);$('play').textContent='Play';$('timeline').value=Math.round(m.at/motionEnd(byId[trickId].motion)*1000);readBody();
}
function selectStep(i,seek=true,top=seek){
  const t=byId[trickId], steps=chapters(t);
  step=Math.max(-1,Math.min(i,steps.length-1));
  const phase=steps[step], {lo,hi}=phase||{lo:0,hi:({rail:27,drop:28}[t.motion.kind]||30)};
  const cue=$('cue'),open=cue.querySelector('details')?.open;
  const details=phase?['eyes','body','feet'].map((key,n)=>`<div><dt>${['Gaze','Shoulders & hips','Knees & pressure'][n]}</dt><dd>${esc(phase[key])}</dd></div>`).join(''):'';
  cue.innerHTML=phase?`<span class="chapterNo">STEP ${step+1} / ${steps.length}</span><strong>${esc(phase.title)}</strong><p>${esc(phase.thought)}</p>
    <details ${open?'open':''}><summary>Body cues</summary><dl>${details}</dl></details>`:
    `<span class="chapterNo">FULL RUN</span><strong>Watch the line</strong><p>Follow the rider once. Pick a moment to loop in slow motion.</p>`;
  $('phaseLabel').textContent=phase?phase.title:'Full run';
  $('outline').hidden=!!phase;
  $('eyePhase').textContent=phase?(step+1)+' / '+steps.length+' · '+phase.title:t.name+' · Full run';
  updateCue(phase);
  $('eyeBack').disabled=step<0;
  $('next').textContent=step<0?'Start steps →':step===steps.length-1?'Full run':'Next →';
  if(top&&window.scrollY>0)window.scrollTo(0,0);
  const tab=document.querySelector('.steps [data-step="'+step+'"]');
  if(tab)tab.parentElement.scrollLeft=tab.offsetLeft-tab.parentElement.clientWidth/2+tab.offsetWidth/2;
  document.querySelectorAll('[data-step]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.step===step));
  $('prev').disabled=step===-1;

  if(seek) W?.loop(lo,hi);
  if(COACH){if(step>=0)coachPhase=COACH.phase(t.motion,(lo+hi)/2);drawCoach();}
}
const levelName = () => { const l = TRICKS.levelOf(S.sport, S.disc, S.status); return l ? LEVELS[l] : 'New here'; };
/* Slope sounds. sound.js makes them; phones and browsers only let them start from a tap or a key. */
let SOUND=null;
import('./sound.js').then(m=>{SOUND=m.makeSound({volume:S.sound||'mid',snow:S.snowSound||'auto'});});
const wakeSound=()=>{if(view==='ride'||view==='replay')SOUND?.wake();};
for(const e of ['pointerdown','pointerup','touchend','click','keydown'])addEventListener(e,wakeSound,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)SOUND?.rest(true);});
function drawRide(){
  $('v-ride').dataset.pad=S.padSize==='large'?'large':S.padSize==='small'?'small':'normal';
  $('v-ride').classList.toggle('mirror',!!S.mirror);document.body.classList.toggle('simple',!!S.simple);
  $('v-ride').classList.toggle('paused',paused);if(paused){$('helpTip').hidden=true;}
  $('pause').textContent=paused?'Ride':'Ⅱ';HUD.paused(paused);
  $('pause').setAttribute('aria-label',paused?'Resume ride':'Pause ride');
  if(W && $('dial').dataset.v!==S.sport){$('dial').dataset.v=S.sport;$('dial').innerHTML=W.dial(S.sport==='board').map((n,i)=>`<b style="--a:${i*45}deg">${n}</b>`).join('');}
  drawName();
  drawKeys();
}
// How far you pull the stick down picks one of these: what skiers call it, then snowboarders.
const STOPS={check:['Speed check','Speed check'],pizza:['Pizza stop','Heel slide'],hockey:['Hockey stop','Hard stop'],skid:['Skidding','Skidding']};
const stopName=p=>p.board&&p.toes&&p.stopping==='pizza'?'Toe slide':STOPS[p.stopping][+p.board];
const HUD=makeRideHud({esc});HUD.signs(S.signs);SPEED.use(S.speed);
function hud(p){
  const on=p.rail||p.float&&p.railFlight?.rail, air=p.surface==='air'&&!p.float, rail=!!on, view=$('v-ride');
  const put=(id,text)=>{if($(id).textContent!==text) $(id).textContent=text;};
  const angle=Math.round((p.yaw-p.startYaw)*180/Math.PI);
  const lean=Math.abs(p.pitch)>Math.PI*.55?(p.board&&Math.abs(angle)<40&&p.flipNow?p.flipNow+' ':p.pitch<0?'Backflip ':'Front flip '):p.lean<-.45?'Cork ':p.lean>.45?'Bio ':'';
  // A lip or a rail in reach lights up the pop pad. On a lip, the last fifth of a second is the sweet spot.
  const lip=p.surface==='snow'?p.lipIn:null, side=p.nextRail?p.nextRail.x-p.x:0;
  const step=p.help?.rails??{beginner:2,intermediate:4,advanced:6}[p.level], ready=p.nextRail&&step<6&&p.v>.3&&(step<=3||Math.abs(side)<1.25);
  const end=rail?on.s+on.off-p.s:0;
  const exit=rail&&end<p.v*.39;
  HUD.tick(p,end);
  const centered=ready&&p.nextRail.ramp&&Math.abs(side)<p.nextRail.w/2+.08&&p.s<=p.nextRail.s+p.nextRail.on;
  const now=exit||!!ready||lip!==null&&lip<.24;
  const loaded=Math.abs(p.press)>.4?(p.press>0?'Nose':'Tail'):'';
  const balance=loaded?loaded+(rail?' press':' butter'):'';
  const sled=p.sled>0, status=sled?p.sled<1?'Snowmobile':p.sledAir>.15?'Air '+p.sledAir.toFixed(1)+' s':p.sledV<-.3?'Reverse':p.v<.3&&p.sledGas<.1?'Snowmobile':p.sledGas>.9?'Full gas':p.sledGas<-.3?'Braking':'Snowmobile':p.tumble?p.rise?'Getting up':'Down':p.seat>0&&!p.fix?p.seated?'Sitting':'Getting up':p.act?['','Vault','Over the rail','Climbing up'][p.act]:p.fly>.1?'Jump':p.hop?'Hop':p.crawling?'Crawling':p.fix?(p.fix.what==='boots'?(p.loose?'Buckling up':'Loosening your boots'):p.fix.what==='lift'?'Picking up':p.fix.what==='drop'?'Putting down':p.foot?(p.board?'Strapping in':'Clicking in'):(p.board?'Unstrapping':'Stepping out')):p.foot?(p.lost&3?'Find your gear, or press Gear back on':p.v>.3?p.wade>.5?'Wading':p.stepping>.5?p.run?'Running up the stairs':'Up the stairs':p.stepping<-.5?p.run?'Running down the stairs':'Down the stairs':p.duck>.12?'Ducking under':p.run?p.sprint>.6?'Sprinting':'Running':'Walking':p.haul?(p.board?'Carrying your board':'Carrying your skis'):'On foot'):air?((Math.abs(angle)>30||lean?lean+(Math.abs(angle)>30?(angle>0?'L ':'R ')+Math.abs(angle)+'°':''):'')+(p.grabbed?'  '+p.grabbed:'')).trim()||'Air '+p.airTime.toFixed(1)+' s':
    rail?(balance||on.name)+' · '+(exit?'Pop off!':Math.ceil(end)+' m left'):
    balance?balance+(Math.abs(p.pivotTurn)>.3?' · '+Math.round(Math.abs(p.pivotTurn)*180/Math.PI)+'°':''):
    p.done?CONTEST?.on?'Finished':'Bottom of the mountain':p.v<.1&&!p.going?CONTEST?.on&&W.gated?'Get ready':(byKeys()?`${names().keys?'Press':'Push'} ${names().push} to start`:'Push up to start'):p.low?'Crouched':STOPS[p.stopping]?stopName(p):p.surge>.3?'Hard push':p.pumpT?'Pumping':p.v>7&&p.gas>.35?'Tuck':p.skins&&p.gas>.1?'Climbing':p.gas>.3?(S.sport==='ski'?(p.v<4||!polesOn()?'Skate':'Pole push'):'Push'):Math.cos(p.heading)<0?'Switch':p.soft>.75?'Deep powder':p.soft>.3?'Off piste':CONTEST?.on?CONTEST.kind:STORY?.on?'Story':'Free ride';
  put('surface',paused?'Paused':rail?status:centered?'Ride on or pop':now?(ready&&Math.abs(side)>.6?(side>0?'← Pop!':'Pop! →'):'Pop!'):lip!==null&&lip<1.1?(p.gas>.35?'Tucked, wait for the lip':'Tuck in'):status);
  HUD.calm(!rail&&!now&&!balance&&!p.foot&&!p.tumble&&!p.fix&&!(lip!==null&&lip<1.1)&&(!air||p.airTime<.35));
  recording(p);TIME?.tick();STORY?.tick(p);CALLS?.tick(p);demoTick(p);SQUAD?.tick(p);FAVORS?.tick(p);PATROL?.tick(p);
  // The trail you came onto is already the top line, so it isn't said twice.
  put('called',performance.now()<saidTill?saidWhat:p.ttl>0&&!HUD.says(p.msg)&&!(trailKey&&W.atlas().course.trails?.some(t=>t.title===p.msg))?p.msg:'');
  const rep=p.review;
  put('repReadout',rep&&p.reviewTime>0&&!air&&!rail?
    (rep.miss?'Miss · ':'')+(rep.center===null?'':rep.center+'% centered · ')+rep.error+'° off · '+rep.hit.toFixed(1)+' m/s impact':'');
  if(byKeys())drawHints(air?p.airTime>.4&&p.left<.6&&!p.plain&&!p.pipe&&!p.approach&&Math.abs(p.flip)<3?'land':'air':rail?'rail':sled?p.sledV<.3?'sledBack':'sled':p.foot?'foot':p.v<1&&!p.done?'stopped':p.way?p.way<0?'tail':'nose':'snow');
  const directions=air?['Front','Back']:sled?['Gas',p.sledV<.3?'Reverse':'Brake']:p.foot?['','']:p.low||rail?['Nose','Tail']:['Push','Brake'];
  for(let i=0;i<2;i++)if(arrows[i].textContent!==directions[i])arrows[i].textContent=directions[i];
  view.classList.toggle('walking',!!p.foot&&!sled);drawKit(p);drawTurn(p);SPOT.draw();
  put('steerLabel',sled?'Steer':p.foot?'Walk':air?'Spin':p.combo?'Butter':p.low&&p.v>1.2?'Press':rail?'Balance':loaded?'Pivot':'Steer');
  put('popLabel',p.foot?'Look':air?(p.held&&p.grip?'':'Grab'):p.padPressure?(p.padPressure>0?'Nose':'Tail'):p.low?'Load':'Pop');
  put('leftHint',sled?`Gas ↑ · ${p.sledV<.3?'Reverse':'Brake'} ↓ · Steer ↔\uFE0E`:p.foot?'Walk':air?'Spin ↔ Flip ↕\uFE0E':p.combo?'Turn to butter':p.low&&p.v>1.2?'↑ Nose · ↓ Tail\uFE0E':rail?Math.abs(p.tip)>.4||!p.board&&p.rail?.w>=.3&&Math.abs(Math.sin(p.yaw))>.8?'Keep the dot centred':'↑ Nose · ↓ Tail\uFE0E':p.gas>.35?'Tuck':STOPS[p.stopping]?stopName(p):'Carve ↔\uFE0E');
  put('rightHint',p.foot?'Look around':air?(p.bone>.3?'Ease off to bring it back':p.twoTap?'2 taps: '+p.twoTap:p.grip?'Hold it out to tweak':'Push to grab'):p.low?'Lift to pop':p.padPressure?'In to pop':'Tap pop · Hold low');
  view.classList.toggle('air',air);view.classList.toggle('feet',!SCHOOL.busy&&!PARTY.on&&!!(padOn?pad()?.setup:keySet)?.feet&&!p.held);view.classList.toggle('rail',rail);view.classList.toggle('now',now&&!air&&!paused);
  // A press on snow has its own balance: right is too far over the end, left is sinking back down.
  const pressing=!rail&&!air&&loaded&&Math.abs(p.press)>.5;view.classList.toggle('press',!!pressing);
  if(pressing){$('beam').style.setProperty('--tip',(p.balance*50).toFixed(1)+'%');$('beam').dataset.state=Math.abs(p.balance)<.34?'good':Math.abs(p.balance)<.76?'ok':'bad';}
  if(rail){$('beam').style.setProperty('--tip',(-p.tip*50).toFixed(1)+'%');$('beam').dataset.state=Math.abs(p.tip)<.3?'good':Math.abs(p.tip)<.65?'ok':'bad';}
  const lit=air&&p.held&&p.sector!=='rest'?p.sector:null;
  if($('dial').lit!==lit){$('dial').lit=lit;[...$('dial').children].forEach((b,i)=>b.classList.toggle('on',i===lit));}
  drawEnd(p,air);
  CONTEST?.tick(p);HELP?.tick(p,paused);
}
// The next trail you can turn off onto. Its button sits on the side it goes off to and lights up once you are taking it.
let turnKey='';
function drawTurn(p){
  const t=paused||SCHOOL.busy||PARTY.on||p.done?null:W?.turnOff(), key=t?t.title+t.side+t.on+t.going:'';if(key===turnKey)return;turnKey=key;
  const b=$('turnOff');b.hidden=!t;$('gust').classList.toggle('on',!!t?.going);if(!t)return;
  b.className=(t.side>0?'left':'right')+(t.on?' on':'');b.dataset.level=t.level;b.setAttribute('aria-pressed',String(t.on));
  b.children[0].textContent=t.lift?'↑':t.side>0?'←':'→';b.children[1].innerHTML=`<small>${t.lift?t.on?t.lift.heli?'To the helipad':'Riding up':t.lift.heli?'Tap to fly again':'Tap to ride the lift':t.on?'Turning onto':`Keep ${t.side>0?'left':'right'} or tap`}</small>${esc(t.title)}`;
}
$('turnOff').onclick=()=>W.takeTurn();
/* The small map, and signs to the trails near you. Lessons and split screen go without. Tap the map for the big one. */
let mini=null, marks=null, trailKey='';
/* The mountains around you: their names when you stand still, and the ones you have been on top of. */
let tops=null, TOPS=null;
const pickPeak=k=>{if(GOAL?.name===k.name){GOAL=null;said('No waypoint');return;}if(mini?.now)GOAL={hill:mini.now.id,at:W.atlas().course.onMap(k.s,k.x),name:k.name};};
function madeIt(k){const had=S.tops||={}, first=!had[k.name];had[k.name]||=Date.now();if(first)keep();
  const all=W.atlas().course.peaks, n=all.filter(o=>had[o.name]).length;if(GOAL?.name===k.name)GOAL=null;
  said(first?`Summit: ${k.name}, ${TOPS.tall(k.height,SPEED.unit==='mph')}. ${n} of ${all.length} tops`:`${k.name} again`);}
// Over the top onto the next mountain's map: a waypoint further on stays where it is in the real world.
function crossed(from,to){if(GOAL&&from.onMap&&to.onMap){const s=from.fromMap(...GOAL.at);GOAL={...GOAL,hill:COURSE.mountainOf(W.currentRun()),at:to.onMap(...to.fromEarth(...from.onEarth(...s)))};}}

let GOAL=null, saidWhat='', saidTill=0; // the waypoint you set on the big map (waypoint.js), until you get there. It points the way and steers nothing.
const said=t=>{saidWhat=t;saidTill=performance.now()+3200;};
// The signs to other trails are something you ask for, and never up in a contest. 'on' is from before that, when everybody had them.
const miniNow=()=>['signs','off'].includes(S.mini)?S.mini:'map';
function guide(on,w,h){
  if(!mini)return;const show=on&&view==='ride'&&!SCHOOL.busy&&!PARTY.on, ride=show?W.atlas():null;
  mini.draw(ride,miniNow()!=='signs'?miniNow():CONTEST?.on||RACE?.on?'map':'on',w,h,marks.draw(ride,S.marks!==false,w,h));
  tops?.draw(ride,show&&!paused&&miniNow()!=='off'&&!CONTEST?.on&&!RACE?.on,w,h);
  const t=show?mini.trail:null, key=t?t.level+t.title:'';if(key!==trailKey){trailKey=key;drawName();HUD.named();}document.body.classList.toggle('mapped',!$('miniMap').hidden);
}
// The line over your status: the trail you are on, or who is riding what where there is no trail map.
// The line over "Press W to start" says who you ride with, also when a friend joins or the group ends.
let modeShown='';setInterval(()=>{if(view!=='ride'||!W)return;const m=modeNow().id;if(m!==modeShown){modeShown=m;drawName();}},900);
const modeNow=()=>PLAYMODE.modeOf({split:PARTY.on,code:ONLINE.code,lobby:ONLINE.lobby||!!ONLINE.pub,joined:ONLINE.joined,others:ONLINE.others,lesson:SCHOOL.busy,contest:CONTEST?.on,story:STORY?.on});
function drawName(){const t=trailKey&&mini?.trail, el=$('riderName');el.innerHTML=t?`${t.level?'<i></i>':''}<em>${esc(t.title)}</em>`:esc(modeNow().name+' · '+(S.sport==='board'?'Snowboard':'Ski'));el.dataset.level=t?t.level:'';el.classList.toggle('onTrail',!!t);}
$('miniMap').onclick=()=>rideOptions('map');
/* Buttons for your skis or board, there whenever you stand still: off, on, pick up, put down. */
let HANG=null; // things to do at the base: hangui.js
let PEOPLE=null; // what people on the hill think of you, and snowballs: peopleui.js
let HANDS=null; // what your hands can do on foot: handsui.js
let kitKey='', rowsNow=[];
function drawKit(p){
  const near=p.foot&&!p.haul&&Math.hypot(p.s-p.kit.s,p.x-p.kit.x)<=W.reach, b=p.board, gear=b?'board':'skis';
  let rows=p.sled>0?[]:paused||SCHOOL.busy||p.fix||p.down||p.done&&!p.foot||PARTY.on?[]:p.tumble?[]:p.seated?[['sit','Stand up']]:p.crawling?[['crawl','Stand up']]:p.foot&&p.lost&3?[['jog',p.jog?'Walk':'Run'],['bindings','Gear back on'],['more','Hands']]:p.foot?[['jog',p.jog?'Walk':'Run'],...p.haul?[['haul','Put down '+gear],['bindings',b?'Strap in':'Click in']]:near?[['haul','Carry '+gear],['bindings',b?'Strap in':'Click in']]:[],['more','Hands']]:p.surface==='snow'&&p.v<.6&&!(byKeys()&&names().bindings&&names().rodeoL)/* the key bar says both */?[['bindings',b?'Unstrap':'Unclip skis'],...!b&&W.skinny?[['skins',p.skins?'Skins off':'Skins on']]:[],['sit','Sit']]:!b&&p.surface==='snow'&&p.v<.6&&W.skinny?[['skins',p.skins?'Skins off':'Skins on']]:[];
  rowsNow=rows;const ride=!p.foot&&!paused&&!SCHOOL.busy&&!PARTY.on?W.sleds?.acts(p)[0]:null;if(ride)rows=[...rows,['sled',ride.label]];
  if(HANG&&!paused&&!SCHOOL.busy&&!PARTY.on)rows=HANG.rows(p,rows,false);HANG?.draw();
  if(PEOPLE&&!paused&&!SCHOOL.busy&&!PARTY.on)rows=PEOPLE.rows(p,rows,false);
  // With a keyboard the hints name the usual keys, so only what is in reach right now gets a button, with its key on it. `more` opens the hands panel (handsui.js).
  const typed=byKeys()&&names(), KIT={haul:'pop',bindings:'bindings',ball:'ball',hail:'wave'};
  if(typed&&p.foot)rows=rows.filter(([k])=>!(k==='jog'&&typed.tweak||k==='more'&&typed.hands));
  rows=rows.map(([k,t])=>[k,k==='more'?'Hands':k==='ball'?'Snowball':t,typed&&k in KIT?typed[KIT[k]]:'']);
  HANDS?.draw();drawPad(p);
  const key=JSON.stringify(rows);if(key===kitKey)return;kitKey=key;
  $('kitBar').innerHTML=rows.map(([k,t,c])=>`<button data-do="${k}">${t}${c?`<kbd>${esc(c)}</kbd>`:''}</button>`).join('');
}
/* The round buttons (footpad.js), on this screen and on a phone in your hand: what is most useful right now is the big one. `rank` as in reach.js. */
const SIGNS={haul:['carry',1.5],bindings:['clip',3],sit:['sit',1],skins:['skins',2],crawl:['stand',7],more:['hand',1]};
let padNow=null, padKey='', ran=null, toldHold=false;
function padState(p){
  if(!p||paused||SCHOOL.busy||PARTY.on||p.tumble||p.fix||p.down)return null;
  const foot=!!p.foot, asks=W.life?.asks, acts=[], add=(id,label,icon,rank,left)=>acts.push({id,label,icon,rank,left});
  if(HANG?.open)return foot?{on:'foot',acts:[],balls:null,run:false,free:false}:null;
  if(asks)asks.forEach((t,i)=>add('say'+i,t,i===2?'ball':'talk',9-i*.1));
  else{
    for(const [k,t] of rowsNow)if(SIGNS[k])add(k,t,k==='haul'&&p.haul?'drop':k==='bindings'&&!foot?'unclip':t==='Stand up'?'stand':SIGNS[k][0],t==='Stand up'||t==='Gear back on'?7:SIGNS[k][1]);
    if(foot&&HANG){for(const a of HANG.acts(p))add(a.id,a.label,a.icon,a.rank,a.left);if(W.hang.busy)add('hangUp',W.hang.dancing?'Stop dancing':'Stand up','stand',2);}
    else if(!foot){for(const a of W.sleds?.acts(p)||[])add('sled',a.label,a.icon,a.rank);const o=W.hang?.beside;if(o)add('talkto','Talk to '+o.who.name,'talk',4);}
  }
  const list=acts.map((a,i)=>[a,i]).sort((a,b)=>b[0].rank-a[0].rank||a[1]-b[1]).slice(0,3).map(([a])=>a.left>1?[a.id,a.label,a.icon,a.left]:[a.id,a.label,a.icon]);
  return {on:foot?'foot':'ride',acts:list,balls:W.life?.can&&!p.hang&&!p.item&&!(foot&&p.haul&&p.pole)?W.life.pocket:null,run:!!p.jog,held:!!W.life?.held,free:!(p.sled>0||p.seated||p.crawling||p.hang||p.done&&!foot)};
}
function padPress(a){
  const p=W?.stats();if(!p)return;if(a==='run-'){if(ran){p.jog=p.run=performance.now()-ran.t<260&&!ran.was;ran=null;}return;}if(a==='ballx')return W.life?.unhold();
  if(paused||SCHOOL.busy||PARTY.on)return;
  if(a==='run+'){ran={t:performance.now(),was:!!p.jog};p.jog=p.run=true;}
  else if(a==='ball+')W.life?.hold();else if(a==='ball-'){const quick=!(W.life?.steady>.3);if(W.life?.let()&&quick&&!toldHold){toldHold=true;setTimeout(()=>{if(W&&!paused)Object.assign(W.stats(),{msg:'Hold Throw to lock on, let go to throw',ttl:2.6});},1900);}}
  else if(a==='talkto'){const o=W.hang?.beside;if(o)W.hang.call(o);}
  else if(a.startsWith('go:'))HANG?.act(a);
  else (HANG?.run[a]||PEOPLE?.run[a]||doKey[a])?.();
}
const PAD=FOOTPAD.make($('footpad'),{press:a=>{padPress(a);if(W)drawPad(W.stats());},buzz:ms=>navigator.vibrate?.(ms)});
function drawPad(p){
  padNow=padState(p);const key=JSON.stringify([padNow,HANG?.choices?.list.length,HANDS?.open]);if(key!==padKey){padKey=key;PHONE.fresh();}
  const mine=byKeys()?null:padNow, v=$('v-ride').classList;PAD.draw(mine);v.toggle('touching',!!mine);v.toggle('feetOn',mine?.on==='foot');
}
$('kitBar').onclick=e=>{const k=e.target.closest('button')?.dataset.do;if(k)(HANG?.run[k]||PEOPLE?.run[k]||doKey[k])?.();};
/* Every run records itself from the first push, unless that is turned off. The red dot says so, and tapping it stops or starts. */
let recOff=false, wanted='', lastTake='';
const clipName=c=>c.trick==='line'?'My line':byId[c.trick]?.name;
/* The photo and video editor (darkroom.js). It loads the first time it is opened, and lies over whatever was there. */
let darkroom_=null;
const darkroom=go=>(darkroom_||=Promise.all([import('./darkroom.js'),new Promise(ok=>{const l=document.createElement('link');l.rel='stylesheet';l.href='darkroom.css';l.onload=l.onerror=ok;document.head.append(l);})]).then(([m])=>m.makeDarkroom({
  esc, clips:()=>myClips(), bytes:id=>CLIPS.bytes(id), signedIn:()=>!!ACCOUNT.user(), pals:id=>CLOUD.pals(id,true),
  keep:async file=>{const c=await CLIPS.add(file,'line','landed',ACCOUNT.owner());clips.unshift(c);CLOUD.run();return c;},
  get film(){return STUDIO.takes().length&&view!=='replay'?()=>{goOn=false;if(sheet.open)shut();watch();}:null;},
  closed(){if(view==='me')redrawClips();}
})).catch(e=>{darkroom_=null;throw e;})).then(go).catch(e=>{console.warn(e);openSheet('<h2>The photo editor didn’t open</h2><p>It needs a signal the first time. Check yours and try again.</p><div class="row"><button data-shut class="main">Close</button></div>');});
const STUDIO=makeStudio({edit:{photo:x=>darkroom(d=>d.fromGame(x)),file:f=>darkroom(d=>d.file(f))},mirror:()=>!!S.mirror,
  world:()=>W, cameras:EDIT.cameras(KEYS.views), camera:()=>S.cam||'mid', shot:()=>ACTIONCAM.clean(S.action), voice:()=>S.voice, grab:(board,id)=>W?.grab(board,id), esc,
  sheet:(h,closed)=>{openSheet(h);if(closed)sheet.addEventListener('close',closed,{once:true});},
  leave:()=>location.hash='ride', changed:()=>recording(), phones:()=>PHONE,
  keepClip:async file=>{clips.unshift(await CLIPS.add(file,'line','landed',ACCOUNT.owner()));CLOUD.run();},
  rideLevel:v=>SOUND?.under?.(v),
  // saving to the account: save(file,{poster},tell), room() -> {used,total} or null, projects.all/save/open/remove
  pro:OFFER,
  cloud:{save:CLOUD.save,room:CLOUD.room,projects:CLOUD.projects},
  // the storyboard: open(id), ride(id,card), begin(take,tricks)
  film:{open:id=>BOARD.open(id),ride:(id,c)=>BOARD.ride(id,c),begin:(take,tricks)=>BOARD.begin(take,tricks)}
});
/* Films from a storyboard. While you are out riding a shot, every run records, and what you rode is offered to that card. */
let shotEnds=false;
const endShot=()=>{shotEnds=true;try{return W?.record()!=null?W.record(false):(BOARD.offer(null),null);}finally{shotEnds=false;}};
const BOARD=makeStoryboard({
  world:()=>W, studio:()=>STUDIO, esc, shut:()=>{if(sheet.open)shut();}, bar:$('shotBar'), watch, say:msg=>{if(W)Object.assign(W.stats(),{msg,ttl:1.65});},
  sheet:h=>{const fresh=!sheet.open;if(fresh&&view==='ride')setPaused(true);if(fresh)goOn=true;openSheet(h);sheet.scrollTop=0;if(fresh)sheet.addEventListener('close',()=>{if(view==='ride'&&goOn)setPaused(false);},{once:true});},
  place:()=>({run:W?.currentRun()||S.run||'laps',spot:''}), placeName:r=>COURSE?.wayOf(r)?.name||'Where you are', spots:()=>spots(), tricks:()=>Object.values(byId).filter(t=>t.sport===S.sport).map(t=>t.name),
  cameras:()=>EDIT.cameras(KEYS.views).map(([k])=>k), end:endShot, drop:()=>W?.record(false),
  go:async(run,spot,still)=>{
    if(SCHOOL.busy)return 'Finish your lesson first.';if(PARTY.on)return 'Leave split screen first.';if(!W)return 'The mountain is still loading.';
    if(view!=='ride'){const there=new Promise(ok=>addEventListener('hashchange',()=>setTimeout(ok),{once:true}));location.hash='ride';await there;}
    if(run!==W.currentRun()&&!await goRun(run))return '';
    if(!still())return '';
    goOn=true;if(sheet.open)shut();clearPads();W.resetRun(spot&&spots()[spot]?spot:'',S.line??0,false);recOff=false;setPaused(false);return true;
  }
});
function taped(take){if(BOARD.on){if(shotEnds||take?.length>299)setTimeout(()=>BOARD.offer(take));return recording();}if(take){STUDIO.add(take);lastTake=take.id;}recording();END.key='';if(!$('finish').hidden)drawFinish(W.stats());}
function recording(p){
  if(!W)return;
  if(p){GHOSTS.tick();GUESTS.tick();RACE?.tick(p);if(!paused)REALM?.tick(p,W.currentRun());}
  let t=W.record();
  if(p){
    if(p.time<.1)recOff=false;
    const over=p.done&&(p.v<1.5||END.at&&performance.now()-END.at>4000)&&p.surface!=='air'; // the film ends a moment after the finish, even if you ride on
    if(t===null&&(S.rec!==false||BOARD.on)&&!SCHOOL.busy&&!recOff&&!paused&&p.going&&!p.done&&p.v>.3){W.record(true);t=0;}
    else if(t!==null&&over){BOARD.on?endShot():W.record(false);return;}
  }
  const on=t!==null, dot=$('recDot'), text=on?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'REC';
  if(dot.dataset.t!==text){dot.dataset.t=text;dot.lastElementChild.textContent=text;dot.classList.toggle('on',on);dot.setAttribute('aria-pressed',on);dot.setAttribute('aria-label',on?'Recording your line. Stop recording':'Not recording. Record your line');}
  const none=on||!STUDIO.takes().length;if($('recWatch').hidden!==none)$('recWatch').hidden=none;
}
function toggleRec(){
  if(!W||paused)return;
  if(END.on&&lastTake&&W.record()===null){watch(lastTake);return;}
  if(BOARD.on&&W.record()!==null){endShot();return;}
  if(W.record()!==null){recOff=true;if(!W.record(false))Object.assign(W.stats(),{msg:'Too short to keep',ttl:1.65});}
  else if(W.stats().done)Object.assign(W.stats(),{msg:'Ride again to record',ttl:1.65});
  else{recOff=false;W.record(true);}
  recording();
}
function watch(id=''){wanted=id;location.hash='replay';}
// Opening a project from the account. A copy of the same run on this device may hold newer work, so that is asked.
async function openProject(b,force){
  const p=CLOUD.projects.all().find(p=>p.id===b.dataset.project);if(!p)return;
  if(!force&&STUDIO.has(p.ref))return openSheet(`<h2>This run is on this device too</h2><p>Which edit do you want to open? The one in your account replaces the one here.</p><div class="row"><button class="main" data-here="${esc(p.ref)}">The one here</button><button data-project="${p.id}" data-over="1">The one in my account</button></div>`);
  b.disabled=true;b.textContent='Opening…';
  try{const x=await CLOUD.projects.open(p.id);await STUDIO.bring(x);if(sheet.open)shut();watch(x.id);}
  catch(e){b.disabled=false;b.textContent=e.known?e.message:'It couldn’t be opened. Try again';}
}
$('recDot').onclick=toggleRec;$('recWatch').onclick=()=>watch(lastTake);
// Local, opt-in playtest log. No profile, contact details or clips.
function parkReview(p){
  const key='laps-park-reviews-v1';
  let log=[];
  try{const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved))log=saved;}catch{}
  const course=W.currentRun(), names=W.features().map(f=>f.name);
  const summary={course,version:1,sport:p.board?'board':'ski',assist:p.level,
    start:p.startLine||'Course',seconds:+p.time.toFixed(2),topKmh:Math.round(p.stats.top*3.6),
    falls:p.stats.falls,rails:p.stats.rails,tricks:p.stats.tricks};
  const pick=(id,title,values)=>`<label>${title}<select id="${id}">${values.map(x=>`<option>${esc(x)}</option>`).join('')}</select></label>`;
  openSheet(`<div class="rideSettings"><div class="brand"><h2>Review this run</h2><button data-shut>Done</button></div>
    <p>${esc(W.runs()[course])} · ${esc(summary.start)} · ${SPEED.text(p.stats.top)} peak</p>
    ${pick('rpFeature','Section',['Whole run',...new Set(names)])}
    ${pick('rpExperience','Have you ridden here?',['Yes','No'])}
    ${pick('rpSpeed','Speed',['Unsure','Too slow','Feels right','Too fast'])}
    ${pick('rpSpacing','Feature spacing',['Unsure','Too close','Feels right','Too far apart'])}
    ${pick('rpAir','Airtime',['Unsure','Too short','Feels right','Too long'])}
    <label>What would you change?<textarea id="rpText" rows="3" maxlength="700" placeholder="Describe the approach, contact or runout"></textarea></label>
    <p id="rpStatus" role="status">Stored on this device only. Export to share your notes.</p>
    <div class="row"><button class="main" id="rpSave">Save review</button><button id="rpExport">Export JSON</button></div></div>`);
  const download=$('rpExport'),saveReview=$('rpSave');
  download.disabled=!log.length;
  saveReview.onclick=()=>{
    const entry={...summary,at:new Date().toISOString()};
    for(const field of ['Feature','Experience','Speed','Spacing','Air','Text'])entry[field.toLowerCase()]=$('rp'+field).value;
    log.push(entry);
    download.disabled=false;saveReview.disabled=true;
    try{localStorage.setItem(key,JSON.stringify(log));$('rpStatus').textContent='Saved locally · '+log.length+' reviews available';}
    catch{$('rpStatus').textContent='Storage unavailable. Export before closing.';}
  };
  download.onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}));
    a.download='swft-snow-park-reviews.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
}

/* Where to go next, straight from the bottom: three other ways down this mountain, or one on each of three mountains if this run stands by itself. */
let onto=null;
function nextRuns(p){
  if(ONLINE.finish()||PARTY.on||SCHOOL.busy)return [];
  const now=W.currentRun();if(onto?.now===now&&onto.time===p.time)return onto.list;
  const here=COURSE.mountainOf(now), any=l=>l[Math.floor(Math.random()*l.length)];
  const long=(m,least)=>{const all=[...new Set(COURSE.trailsOf(m).flatMap(g=>g[1].map(t=>t[0])))].filter(id=>id!==now&&!COURSE.RUNS[id].open).sort((a,b)=>COURSE.RUNS[b].finish-COURSE.RUNS[a].finish);return all.slice(0,Math.max(least,all.length>>1));};
  const list=[];
  if(here){const pool=long(here,3);while(list.length<3&&pool.length)list.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);}
  else{const m=COURSE.MOUNTAINS.filter(m=>!m.made).map(m=>m.id);while(list.length<3)list.push(any(long(m.splice(Math.floor(Math.random()*m.length),1)[0],3)));}
  onto={now,time:p.time,list};return list;
}
// The color of the light on the mountain, for the shade behind words.
const shadeNow=()=>{const t=S.time||W&&!COURSE.RUNS[W.currentRun()]?.night&&gameTime()?.part;return DECK.SHADES[DECK.SHADES[t]?t:W&&COURSE.RUNS[W.currentRun()]?.night?'night':'day'];};
const nextName=id=>{const [m,t]=COURSE.RUNS[id].name.split(' · '), f=COURSE.RUNS[id].finish;return `<b>${esc(t||m)}</b><small>${COURSE.mountainOf(W.currentRun())?'':esc(m.replace(' by night',''))+' · '}${f<1000?Math.round(f)+' m':(f/1000).toFixed(1)+' km'}</small>`;};
/* Every finished run makes you hungry. Riding alone pays nothing: money comes from people (favors.js, calls.js, contests). Once a run, however often the panel is drawn. */
let paid={};
const placeName=()=>{const r=W.currentRun(),m=COURSE.mountainOf(r);return /^own/.test(r)||BUILD?.mine(r)?'built':/^[\w-]{1,32}$/.test(m||r)?m||r:'other';}; // for the play counts: never the name or the link of something a player built
function payRun(p){if(paid.run!==W.currentRun()||paid.time!==p.time){paid={run:W.currentRun(),time:p.time};STATS.hit('run',{place:placeName(),sport:S.sport==='board'?'board':'ski',points:Math.round(p.points)});if(!(SCHOOL.busy||PARTY.on||CONTEST?.on))WALLET?.tire(12);}}
/* The bottom of the hill never stops you: you ride on into the village, step out of your skis or go up again. A small bar says what you can do,
   and the whole card only opens when you ask for it. Contests, lessons and split screen end a run their own way and still show the card. */
// Bent glass, except with light graphics.
function frost(){const on=DECK.canBend(navigator)&&S.graphics!=='light';if(on&&!$('iceLens'))DECK.makeLens(document);document.body.classList.toggle('lens',on);}
// The key hints stand in the corner. In a narrow window that is under the bars in the middle, which move up.
const hintRoom=()=>{const h=$('keyBar').offsetHeight;if(h)$('v-ride').style.setProperty('--hints',(innerWidth<960?h:-6)+'px');};addEventListener('resize',hintRoom);
if(self.ResizeObserver)new ResizeObserver(hintRoom).observe($('keyBar'));
const END={at:0,on:false,card:false,key:''};
function drawEnd(p,air){
  if(!p.done){END.at=0;END.card=false;}else if(!END.at){END.at=performance.now()}
  if(p.done&&!END.told&&!air&&p.v<4&&BUILD?.finish(W.currentRun())){END.told=true;END.card=true;} // the first ride down what you finished building is worth the whole card, once
  if(p.halt){if(p.foot||p.fix||p.down||!p.done||paused||performance.now()-END.out>30000)p.halt=false;else if(!air&&p.v<.3){p.halt=false;W.bindings();}} // still gliding: brake first, then step out
  if(CONTEST?.ending){$('finish').hidden=$('endBar').hidden=true;END.on=false;return;} // the story takes it from here
  const own=p.done&&(CONTEST?.on||SCHOOL.busy||PARTY.on||!p.onward), over=own?p.v<1.5&&!air&&!p.foot&&!p.fix:END.card;
  if($('finish').hidden===over){$('finish').hidden=!over;if(over){drawFinish(p);$('finish').scrollTop=0;}}
  END.on=p.done&&!own&&!over&&!paused&&!RACE?.on; // a race on a player's world has its own card
  const mine=BUILD?.mine(W.currentRun());
  const bar=$('endBar');if(!END.on){if(!bar.hidden)bar.hidden=true;END.key='';return;}
  payRun(p);const n=names(), story=STORY?.next(), key=[story?.title,p.points,lastTake,!!p.foot,byKeys()&&n.restart,p.stats.bestName].join('|');
  if(bar.hidden){frost();bar.hidden=false;}bar.classList.toggle('onFoot',!!p.foot);bar.classList.toggle('faded',performance.now()-END.at>9000);
  if(key===END.key)return;END.key=key;
  const cap=a=>byKeys()&&n[a]?`<kbd>${esc(n[a])}</kbd>`:'', b=(k,text,a='')=>`<button data-end="${k}">${text}${cap(a)}</button>`, news=story?'Story':'More';
  bar.innerHTML=`<p><b>Nice run</b> ${p.points.toLocaleString('en-US')} pts${p.stats.bestName?' · '+esc(p.stats.bestName):''}</p>${story?`<p class="endNext"><small>Next</small>${esc(story.title)}</p>`:''}<div>${story?.label?b('next',esc(story.label)):''}${b('restart','New run','restart')}${lastTake?b('watch','Edit clip','record'):''}${p.foot||!W.hang.there?'':b('bindings','Hang out','bindings')}${mine?b('edit','Edit park'):''}${b('card',news)}</div>`;
}
const endDo={next:b=>STORY?.next()?.go(b),restart:()=>doKey.restart(),watch:()=>watch(lastTake),bindings:()=>{clearPads();const p=W.stats();if(p.foot||!p.done||p.v<.3)W.bindings();else{p.halt=true;END.out=performance.now();}},card:()=>{clearPads();END.card=true;},edit:()=>BUILD.edit(W.currentRun())};
$('endBar').onclick=e=>{const b=e.target.closest('[data-end]'), k=b?.dataset.end;if(k&&!paused)endDo[k](b);};
function drawFinish(p){
  if(CONTEST?.finish($('finish'),p))return;$('finish').onclick=null;const event=!DEMO.on&&!SCHOOL.busy&&!PARTY.on&&CONTEST?.here(W.currentRun());
  payRun(p);
  const s=p.stats, rows=[['Points',p.points],['Time',Math.floor(p.time/60)+':'+String(Math.floor(p.time%60)).padStart(2,'0')],['Top speed',SPEED.text(s.top)],['Longest air',s.air.toFixed(1)+' s'],['Tricks',s.tricks],['Rails',s.rails]];
  // One main button, the rest in even rows under it.
  const actions=`<div class="acts">${lastTake?'<button id="rewatch" class="main">Watch and edit</button>':''}<button id="again" ${lastTake?'':'class="main"'}>Ride again</button>${W.marked?'<button id="toSpot">Back to marker</button>':''}${W.hang.there&&!SCHOOL.busy&&!PARTY.on?'<button id="hangOut">Hang out at the base</button>':''}${event?'<button id="toEvent">Race the computer here</button>':''}${lastTake&&!DEMO.on&&!SCHOOL.busy&&!PARTY.on?'<button id="sendLine">Send as a ghost</button>':''}${BUILD?.mine(W.currentRun())&&!SCHOOL.busy&&!PARTY.on?'<button id="editPark">Edit your park</button>':''}<button id="toTricks">Learn a trick</button></div>`;
  $('finish').style.setProperty('--shade',shadeNow());
  $('finish').innerHTML=`${END.card?'<button id="rideOn">Ride on</button>':''}<h2>Nice run</h2><dl>${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>${s.bestName?`<p>Best: ${esc(s.bestName)} · ${s.best}</p>`:''}${ONLINE.finish()}${STORY?.finish()||''}${BUILD?.finish(W.currentRun())||''}${actions}${(on=>on.length?`<div id="onto"><p>Take the lift and ride on</p>${on.map(id=>`<button data-onto="${id}"><img src="${DECK.placeOf(id,COURSE.mountainOf(id))}" alt="">${nextName(id)}</button>`).join('')}<button id="pickNext"><img src="${DECK.PIC('copper')}" alt=""><b>Pick on the map</b><small>Any trail, any spot</small></button></div>`:'')(DEMO.on?[]:nextRuns(p))}<button id="ratePark">Review this run</button>`;
  $('finish').querySelectorAll('#onto img').forEach(i=>i.onerror=()=>{i.onerror=null;i.src=DECK.PIC('copper');}); // a mountain with no picture yet
  if($('editPark'))$('editPark').onclick=()=>BUILD.edit(W.currentRun());
  STORY?.wire($('finish'));$('ratePark').onclick=()=>parkReview(p);if($('pickNext'))$('pickNext').onclick=()=>{PICK?.here();rideOptions('mountain');};if(event){$('toEvent').textContent=event.kind==='race'?'Race here':'Enter the contest here';$('toEvent').onclick=()=>rideOptions('contests');}
  if(lastTake){$('rewatch').onclick=()=>watch(lastTake);if($('sendLine'))$('sendLine').onclick=()=>GHOSTS.share(lastTake);}
  $('finish').querySelectorAll('[data-onto]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;b.lastChild.textContent='Riding up…';clearPads();
    if(!await goRun(b.dataset.onto)){b.disabled=false;b.lastChild.textContent='Needs signal the first time';}
  });
  if($('rideOn'))$('rideOn').onclick=()=>{END.card=false;};
  if($('hangOut'))$('hangOut').onclick=()=>{END.card=false;$('finish').hidden=true;endDo.bindings();};
  $('again').onclick=()=>{clearPads();W.resetRun();};if($('toSpot'))$('toSpot').onclick=()=>SPOT.back();
  $('toTricks').onclick=()=>location.hash='tricks';
}
function setPaused(v){
  paused=v;clearPads();drawRide();if(v)$('surface').textContent='Paused';
  if(!paused) W?.still(false);
  W?.run(!paused && view==='ride' && !document.hidden);
}
/* The pause menu. A short list of rows, each opening one small page. On a wide screen the list and the page sit side by side.
   A page is {title, note, html, wire}: `note` is the grey text on its row, `html` the page, `wire` runs once it is on screen.
   A page can also have `show`, which says whether it is listed at all. Settings go through SET, so a page only lists its choices. */
let goOn=true; // ride on when the menu shuts
// `items` is {value: name}, or pairs when the values are numbers, which an object would put in its own order.
/* The camera that goes round you by itself: off until you turn it on, at your own speed, and one choice for the menus, the Gear page, the trick tips
   and the motion library (library.js reads the same two). `circle` is only on when it is true, so everyone who never chose gets a still camera. */
const spinPace=()=>S.circle===true?S.circleSpeed||1:0, spinSays=()=>Math.round((S.circleSpeed||1)*100)+'%';
function spinCamera(on,speed){S.circle=on;if(speed)S.circleSpeed=speed;keep();W?.circle(spinPace());TEACH?.spun();spinShown();}
function spinShown(){
  const on=S.circle===true;
  $('spinOn').setAttribute('aria-pressed',on);$('spinFast').hidden=!on;
  document.querySelectorAll('[data-spin]').forEach(el=>{el.value=(S.circleSpeed||1)*100;});document.querySelectorAll('[data-spin-says]').forEach(el=>{el.textContent=spinSays();});
}
document.addEventListener('input',e=>{if(e.target.matches?.('[data-spin]'))spinCamera(true,e.target.value/100);});
$('spinOn').onclick=()=>spinCamera(S.circle!==true);spinShown();
const choice=(key,label,items,now)=>`<fieldset class="choice"><legend>${label}</legend><div>${(Array.isArray(items)?items:Object.entries(items)).map(([v,n])=>`<button data-set="${key}" data-to="${v}" aria-pressed="${String(now)===v}">${n}</button>`).join('')}</div></fieldset>`;
const choose=(key,label,items,now)=>`<label>${label}<select data-set="${key}">${Object.entries(items).map(([v,n])=>`<option value="${esc(v)}" ${String(now)===v?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
const VOLUMES={off:'Off',low:'Low',mid:'Medium',high:'High'}, SNOWS={auto:'Automatic',packed:'Groomed',powder:'Powder',ice:'Icy',slush:'Slush'};
const SNOWNOTE={auto:'Groomed on the piste, soft past its edge, and cold all the way down.',packed:'A steady hiss with a light crunch.',powder:'Deep and quiet.',ice:'Hard, bright and scratchy.',slush:'Wet and heavy, like a warm spring afternoon.'};
const phone=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const shaky=v=>v?Math.round(v*100)+'%':'None';
const spots=()=>Object.fromEntries([...new Set((W?.features()||[]).map(f=>f.name))].map(n=>[n,n]));
// The languages, each by its own name. lang.js does the rest.
const languages=()=>`<fieldset class="choice" id="language"><legend>Language</legend><div translate="no">${Object.entries(LANG.LIST).map(([v,n])=>`<button data-lang="${v}" lang="${v}" aria-pressed="${LANG.id===v}">${n}</button>`).join('')}</div></fieldset><p id="langMsg" role="status"></p>`;
const pickLanguage=(el,fill)=>el.querySelectorAll('[data-lang]').forEach(b=>b.onclick=async e=>{e.stopPropagation();const to=b.dataset.lang, ok=await LANG.use(to);if(!el.isConnected)return;if(!ok){el.querySelector('#langMsg').textContent='Couldn’t load that language. Check your signal and try again.';return;}fill();el.querySelector(`[data-lang="${to}"]`)?.focus({preventScroll:true});});
/* Your nation's flag (flags.js), beside your name and as a patch on your jacket. None until you pick one. */
const setFlag=c=>{if(FLAGS.has(c))S.flag=c;else delete S.flag;save();W?.setMe(rider());tagFlag();ONLINE.changed();if(view==='me'&&!fitting&&!tuning&&!rigging&&!coloring)FLAGS.on($('v-me').querySelector('h1'),S.flag);};
const flagSheet=()=>{openSheet(`<h2>Your flag</h2>${FLAGS.page()}<p class="flagDone"><button data-shut class="main">Done</button></p>`);FLAGS.wire(sheet,S.flag,setFlag);sheet.focus({preventScroll:true});/* no keyboard over the flags until you want to type */};
const langSheet=()=>{openSheet(`<h2>Language</h2>${languages()}<p><button data-shut class="main">Got it</button></p>`);const fill=()=>sheet.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===LANG.id));pickLanguage(sheet,fill);};
const SET={
  earn:v=>{S.earn=v==='1';save();},
  tricks:v=>{S.tricks=v;save();redraw();},
  sport:v=>{S.sport=v;save();redraw();drawRide();afresh();},
  din:v=>{S.din=+v;save();redraw();},
  goofy:v=>{S.goofy=v==='1';save();redraw();afresh();},
  poles:v=>{S.poles=v==='1';save();redraw();},
  selfie:v=>pickCam(v),cellShot:v=>setPole({shot:v}),poleHold:v=>setPole({hold:v}),poleHand:v=>setPole({hand:+v}),poleLen:v=>setPole({len:+v}),
  mirror:v=>{S.mirror=v==='1';save();drawRide();SCHOOL.reload();},
  simple:v=>{S.simple=v==='1';save();drawRide();},
  padSize:v=>{S.padSize=v;keep();drawRide();},
  steering:v=>{S.steering=v;keep();},keyFeel:v=>{S.keyFeel=v;keep();keys.feel(v);},
  pads:v=>{S.pads=v==='1';keep();setKeys(!S.pads);},
  keyLayout:v=>CONTROLS.pick('keyLayout',v),padLayout:v=>CONTROLS.pick('padLayout',v),padDead:v=>CONTROLS.pick('padDead',v),
  cam:v=>setCamera(v),
  arrive:v=>{S.arrive=v==='full'?undefined:v;save();},
  speed:v=>{S.speed=v;save();SPEED.use(v);HUD.unit();$('speedUnit').textContent=SPEED.name;if(W)$('velocity').textContent=String(Math.round(SPEED.of(W.stats().v)));},
  signs:v=>{S.signs=v;save();HUD.signs(v);},
  mini:v=>{S.mini=v;keep();},crowd:v=>{S.crowd=v;keep();W?.crowd(v);},marks:v=>{S.marks=v==='1';keep();},
  calm:v=>{S.calm=v==='auto'?undefined:v==='steady';keep();W?.motion(S.calm);},
  circle:v=>spinCamera(v==='1'),
  dry:v=>{S.dry=v==='1'||undefined;keep();W?.water(!S.dry,!S.rub);},
  rub:v=>{S.rub=v==='1'||undefined;keep();W?.water(!S.dry,!S.rub);},
  clear:v=>{S.clear=v==='1'||undefined;keep();W?.goggles(!S.clear);},
  graphics:v=>{S.graphics=v==='auto'?undefined:v;keep();W?.graphics(v);},
  rumble:v=>{S.rumble=v;keep();tryRumble();},
  sound:v=>{if(v!=='off')S.soundOn=v;S.sound=v;keep();SOUND?.set({volume:v});if(v!=='off')SOUND?.wake();},
  baseMusic:v=>{S.baseMusic=v;keep();W?.party(v!=='off');},
  snowSound:v=>{S.snowSound=v;keep();SOUND?.set({snow:v});},
  rec:v=>{S.rec=v==='1'?undefined:false;keep();},
  lamp:v=>{S.lamp=v==='on'?undefined:v;save();W?.lamp(v==='on');},
  time:v=>{S.time=v==='go'?undefined:v;save();W?.weather({time:v});},sky:v=>{S.sky=v==='own'?undefined:v;save();W?.weather({sky:v});},
  spot:v=>{S.spot=v;save();},line:v=>{S.line=+v;save();},startSwitch:v=>{S.startSwitch=v==='1';save();}
};
const TIMES={go:'Time passes',own:'As the trail is',morning:'Morning',day:'Midday',evening:'Evening',night:'Night'}, SKIES={own:'As the trail is',blue:'Bluebird',broken:'Broken cloud',mist:'Mist',cloud:'Overcast',snow:'Snowing',storm:'Heavy snow',white:'Whiteout',change:'Changing'};
const tryRumble=()=>{const p=pad()?.pad, k=.8*shaking();if(k&&RUMBLE.can(p))RUMBLE.effect(p,k,k,300);};
const LOOKS={auto:'Automatic',best:'Best looking',light:'Smoothest'};
const afresh=()=>SCHOOL.busy?SCHOOL.restart():CONTEST?.again()||W?.resetRun();
const HOW=[
  ['Getting going','Push up to get going, then the hill does the work. Up tucks and bends your legs. Down slows you. Sideways carves.'],
  ['More speed','Push, let go and push again for a harder push. On a board, or over bumps, that pumps with your legs.'],
  ['Looking around','Drag anywhere on the picture, off the two pads, to swing the camera around you. In first person it turns your head. Let go while you’re moving and it comes back behind you. Standing still, it stays where you left it.</p><p>To look back, put a finger down on the picture and keep it still. You see who and what is behind you until you lift it. The round camera button switches between POV, near, mid, far and action.'],
  ['Slowing and stopping','How far you pull the steer pad down picks the stop. A little is a speed check, over and over while you hold it, and a quick flick is just one. Half way is a slow pizza, or a heel slide on a board. All the way at speed is a hockey stop with a wall of spray. Under about 20 km/h, skis pizza. Steer as you pull to pick the side.'],
  ['Kinds of snow','Groomed snow is fast, grips best and stops you shortest. Off piste is lumpy and slides out sooner. In deep powder you sink in, turns come round slower and a pizza hardly works, but it floats once you have speed. It lies along the edges of every outdoor run and on the open faces between the parks.'],
  ['Popping','Tap to pop. Hold to crouch, then lift to pop higher. It adds to your tuck. Lift right as you reach the lip for a perfect pop: the gauge lights up at the right moment. Nothing pops until you let go. Still holding at the lip? You just ride off it.'],
  ['Spins and flips','In the air, the steer pad turns your body. Sideways spins. Up is a front flip, down is a backflip. Diagonals go off axis: a little down corks it, more makes a rodeo. A little up is a bio, more is a misty. Let go and you level out to land.</p><p>A push gives you one long flip, stretched out like Superman, with a tuck at the end to finish it. Hold the stick only part of the way and the speed is yours: push further to tuck and go faster, ease off to stretch and slow down. For a double or more, flick the stick hard or push it twice, and hold it to stay tucked. On keys, tap twice.</p><p>Already leaning as you pop? You go straight into it: back for a backflip, forward for a front flip, a corner for a cork or a misty. If you were tucked before you pressed pop you stay tucked, so let go and push again for a front flip. It needs a proper jump: on the flat there isn’t time.</p><p>On a snowboard a straight flip goes over the nose or tail: a tamedog or a wildcat. Hold the grab button in the middle as you go over and the board turns across, for a front flip or backflip. Lean a little to a side for back first.'],
  ['Stick moves','Roll the steer pad round its edge as you pop, or just after. Back, then round to a side: cork. Forward, then a side: misty. Side, then back: flatspin. Side, then forward: underflip. All the way round: a double, for the big jumps. The flip finishes by itself. Keep holding to keep spinning, let go to stop. Pop riding switch and touch nothing for a zero spin.'],
  ['Grabs','In the air, the pop pad is your hand. The grab names appear when you take off. It’s your skis or board seen from above: up for the nose, down for the tail, sideways for each edge. Holding on the snow, slide your thumb out to the side to pop straight into that grab. Tap the same way twice for the bigger version.'],
  ['Presses and butters','Hold pop, then pull the steer pad back for a tail press or push it forward for a nose press. Swing it sideways to butter, from a small slide to a full 360. Speed and steeper snow carry you further. Nose butters whip round by themselves. Tail butters need a push to get past sideways. Centre the steer pad to settle, or lift your thumb to pop out of it. It works the same on rails and boxes.</p><p>On snow, keep the dot in the green. A bit past half way on the pad holds it. Flat snow is easy, steeper snow throws you around, and too far over the end digs in. To land in a press, lean the pad a little forward or back just before you touch down, and keep holding.</p><p>On a phone one thumb is enough. Hold Nose or Tail on the pop pad, or put your thumb down and push it straight up or down. Lift to settle. To pop, slide back to the middle and lift.'],
  ['Rails and boxes','Line up straight to ride on, or tap the centre to pop on. Steer toward the rail for a regular slide or away for a lipslide. On a board, stay centred for 50-50.</p><p>Once you’re on, a balance bar shows. You tip a little by yourself, like on a real rail. Push the other way with short, quick nudges and keep the dot in the middle. Each nudge pedals your feet, one forward and one back, while your shoulders turn against them. A long hold runs out of leg. Hold up or down for a nose or tail press. With pop held too, sideways turns you and your hips keep the balance.</p><p>Half way up or down is enough for a press, on every rail, box, tube, ledge or log. With skis across something wide, down stops you instead. If two rails run side by side at the same height, turn sideways in the air and come down on both, tips on one and tails on the other. There you stay up by yourself.</p><p>To hop off, hold the stick to one side, then hold pop and let go. If another rail runs beside yours on that side, you land on it. Turning just after you pop swaps you round instead.'],
  ['Ledges, gaps and tree jibs','A ledge has no ramp: ride beside it and pop to get on. A gap rail has a small kicker, so pop at its lip and land on the steel. Ride straight onto a pole jam or a leaning trunk and fly off the high end. Pop over a stump to tap it. On skis, lean until only one is on the rail and hold it for a one-ski slide.</p><p>Orange flags stand on both sides of everything you can ride, and orange tape marks logs, stumps and the ends of ledges. The Jib Line has them all, with a line through the trees at the end. You also find logs and stumps at the edge of resort trails and in free roam.'],
  ['Swaps and exits','With assist, pop and flick sideways mid-rail for a swap. Your shoulders go first and your feet follow. The turn wants to carry on, so nudge back the other way as you land to stop it. Reverse the last turn at “Pop off!” for a pretzel 270. On skis, a front swap through downhill followed by that reverse 270 is a K-Fed.'],
  ['Street jams','Hold the stick to one side on a rail and pop: you hop across to the next rail on that side. Let go in the air to stay as you were, keep holding or push the other way to turn on the way over. If the next rail starts just past the end of this one, pop off the end to jump the gap. On skis, slide sideways on a ledge or a box and pull the stick back to stop on top. Then push forward to move on, or hold a side and pop to hop off. Reach the next rail within three seconds to keep a line going, and every trick in it pays more.']
];
// iPhone browsers can't hide their bars for a game. A game on the Home Screen opens without them.
const installed=()=>matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone===true;
// The first time the game opens as an app is added to a daily sum (src/tally.js). Nothing says who.
if((matchMedia('(display-mode:standalone)').matches||navigator.standalone===true)&&!window.STEEZ_APP)try{if(!localStorage.getItem('steez-kept')){localStorage.setItem('steez-kept','1');const a=navigator.userAgent,t=navigator.maxTouchPoints>1;fetch('/api/tally',{method:'POST',keepalive:true,body:JSON.stringify({name:'kept',device:/iP(hone|od|ad)/.test(a)||/Macintosh/.test(a)&&t?'ios':/Android/.test(a)?'android':/Macintosh/.test(a)?'mac':/Windows/.test(a)?'windows':'other'})}).catch(()=>{});}}catch{}
/* Where to ride: the cards and maps of picker.js. Picking a spot fetches that ground if need be, and drops you in. */
let PICK=null, pickWait=null;
const pickRide=async({run,s,x,map,spot,name,top,lane})=>{
  STORY?.leave();
  if(!await goRun(run)||!sheet.open)return false;
  goOn=true;clearPads();
  if(spot)W.resetRun(spot);else if(top)W.resetRun(COURSE.RUNS[run]?.open?COURSE.RUNS[run].start:'',S.line??0,!!S.startSwitch,lane);else W.startAt({s,x,map,name});
  if(W.arrives(run))await ARRIVE.go();
  shut();return true;
};
/* Heli-skiing: the helipad where you choose who comes along (helibase.js), and the radio on the way down (radio.js). Fetched with that mountain. */
let HELI=null, RADIO=null, radioView=null, heliWait=null;
const loadHeli=()=>heliWait||=Promise.all([import('./helibase.js'),import('./radio.js')]).then(([h,r])=>{
  HELI=h.makeHelibase($('helibase'),{S:()=>S,save,squad:()=>SQUAD,crew:SQUADS.CREW.map(id=>[id,r.NAMES[id]]),free:()=>!(CONTEST?.on||RACE?.on||STORY?.on||SCHOOL.busy||PARTY.on||ONLINE.code||BUILD?.on),fly:d=>ARRIVE.fly(d),choose:d=>W.heli?.pick(d)});
  RADIO=r.makeRadio();radioView=r.makeRadioView($('radio'),on=>W?.cue('radio',on?1:.7,{on}));
}).catch(e=>{heliWait=null;throw e;});
function radioTick(dt,p){
  if(!W?.pad){radioView?.hide();return;}if(!RADIO){loadHeli().then(()=>SQUAD?.sync()).catch(()=>{});return;}
  if(CONTEST?.on||RACE?.on||PARTY.on||SCHOOL.busy)return;const l=RADIO.step(dt,{shot:W.heli?.shot()||'',p,crew:W.mates,line:W.line,above:W.above});if(l)radioView.show(l);
}
/* Arriving (arrival.js). While you are still aboard, any key, tap or button goes straight to the jump, and nothing else hears it. The whole flight plays
   the first time you go somewhere in a visit, and after that only the hop. */
const ARRIVE=(()=>{
  const been=new Set(), tip=$('arriveTip');let aboard=false, loop=0, held=true;
  const mine=e=>aboard&&!paused&&!sheet.open&&view==='ride';
  const press=e=>{if(!mine()||HELI?.on||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){clearPads();W.drop();}};
  addEventListener('keydown',e=>{if(['Escape','KeyP'].includes(e.code)||['Shift','Tab'].includes(e.key))return;press(e);},true);
  $('stage').parentElement.addEventListener('pointerdown',e=>{if(e.target.closest?.('#pause,#rideHelp,.bar'))return;press(e);},true);
  // A button already down when the menu closed is not a press.
  const pads=()=>{loop=0;if(!aboard)return;const down=mine()&&allPads().some(p=>p.buttons.some(b=>b.pressed));if(down&&!held)W.drop();held=down||!mine();loop=requestAnimationFrame(pads);};
  return {
    // On a mountain you fly up to it starts at the helipad (helibase.js), whatever the setting: that is where you choose. The setting says how much of the flight you see.
    async go(more){if(PARTY.on||SCHOOL.busy)return;if(W.pad){const at=W.pad.at;await loadHeli();if(await W.arrive({drop:at}))HELI.open(at);return;}
      if(S.arrive==='off')return;const at=await W.arrive({quick:id=>S.arrive==='short'||!more&&been.has(id),...more});if(at)been.add(at);},
    fly(drop){const key='heli/'+drop, short=S.arrive==='short'||been.has(key);been.add(key);clearPads();W.heli?.fly(short);if(S.arrive==='off')W.drop();},
    show(o){aboard=o.aboard&&!W?.heli?.waits;if(HELI?.on&&!W?.heli?.waits)HELI.close();document.body.classList.toggle('arriving',o.on);tip.hidden=!aboard;tip.textContent=S.pads||matchMedia('(pointer:coarse)').matches?'Tap to '+(o.lift?'skip':'drop in'):'Press any key to '+(o.lift?'skip':'drop in');if(aboard&&!loop){held=true;loop=requestAnimationFrame(pads);}}
  };
})();
// The plain trail map, for a mountain that has not been painted yet.
const plainMap=(el,id)=>import('./trailmap.js').then(m=>{const own=id.startsWith('own2'), r=(own?W.currentRun():COURSE.mountainOf(W.currentRun()))===id&&W.roam(), roam=own?id:COURSE.roamOf(id);return m.drawMap(el,W.currentRun(),t=>r?dropIn(t):COURSE.RUNS[t]?pickRide({run:t,top:true}):pickRide({run:roam,spot:t}),id,r);})
  .catch(e=>{console.warn(e);if(el.isConnected)el.textContent='The trail map needs a signal the first time.';});
// Leave the menu for another panel, and let that panel carry on the ride.
const handOver=next=>{const was=goOn;goOn=false;shut();setTimeout(()=>next(was));};
const page=k=>({note:()=>CALLS.pages[k].note(),html:()=>CALLS.pages[k].html(),wire:(el,redraw)=>CALLS.pages[k].wire(el,redraw)}); // a page that lives in callsui.js
const MENU={
  news:{title:'What’s new',show:()=>!!NEWS,note:()=>LIVE?`Version ${LIVE.version}`:'The newest update',html:()=>`<p>The newest things in the game, in a few slides.</p><button id="toNews" class="main">Show me</button>${LIVE?`<h3>Every version</h3><p>You are playing version ${LIVE.version}.</p>${LIVE.history()}`:''}`,
    wire:el=>{$('toNews').onclick=()=>handOver(showNews);el.querySelectorAll('[data-version]').forEach(b=>b.onclick=()=>handOver(was=>LIVE.show(+b.dataset.version,()=>{rideOptions('news');goOn=was;})));}},
  academy:{title:'Lessons',note:()=>SCHOOL.on?'Leave or change lesson':'SWFT SNOW Academy',html:()=>`<p>Short lessons you ride yourself, from pushing off to your first rail.</p><a class="btn main" href="#learn" data-leave>All lessons</a>${SCHOOL.busy?'<a class="btn" href="#ride" data-leave>Leave the lesson and ride</a>':''}`},
  demo:{title:'The demo',show:()=>DEMO.on,note:()=>DEMO.left(demoNow()).length?`${DEMO.TASKS.length-DEMO.left(demoNow()).length} of ${DEMO.TASKS.length} tried`:'All done',html:()=>DEMO.tryHtml(demoNow(),esc)},
  full:{title:'The full game',show:()=>DEMO.on,note:()=>'',html:()=>DEMO.fullHtml(DEMO.full(),esc)},
  online:ONLINE.menu,
  pals:{...PALS.menu,show:()=>!SCHOOL.busy},
  share:{title:'Share',note:()=>'',html:()=>SHARING.html(),wire:el=>SHARING.wire(el)},
  contests:{title:'Contests',show:()=>!!CONTEST?.menu.show(),note:()=>CONTEST.menu.note(),html:()=>CONTEST.menu.html(),wire:(el,redraw)=>CONTEST.menu.wire(el,redraw)},
  ghosts:{...GHOSTS.menu,show:()=>!SCHOOL.busy&&!PARTY.on},
  riders:{...GUESTS.menu,show:()=>!SCHOOL.busy&&!PARTY.on},
  finds:{title:'Hidden things',show:()=>!!FINDS&&!SCHOOL.busy&&!PARTY.on,note:()=>FINDS.menu.note(),html:()=>FINDS.menu.html(),wire:el=>FINDS.menu.wire(el)},
  parks:{title:'Build a park',note:()=>BUILD?.menu.note()||'',show:()=>!!BUILD&&!SCHOOL.busy&&!PARTY.on,html:()=>BUILD.menu.html(),wire:el=>BUILD.menu.wire(el)},
  worlds:{title:'Build a world',card:true,note:()=>REALM?.menu.note()||'',show:()=>!!REALM&&!SCHOOL.busy&&!PARTY.on,html:()=>REALM.menu.html(),wire:el=>REALM.menu.wire(el)},
  gallery:{title:'Rider worlds',card:true,note:()=>GALLERY?.menu.note()||'',show:()=>!!GALLERY&&!SCHOOL.busy&&!PARTY.on,html:()=>GALLERY.menu.html(),wire:el=>GALLERY.menu.wire(el)},
  party:{title:'Split screen',note:()=>PARTY.menu.note(),html:()=>PARTY.menu.html(),wire:()=>PARTY.menu.wire()},
  phone:{title:'Phone controller',note:()=>PHONE.menu.note(),html:()=>PHONE.menu.html(),wire:el=>PHONE.menu.wire(el)},
  // A page with `card` has a card under "Where to ride" (LINKS in places.js), so its tab only shows while you are on it.
  map:{title:'Map',show:()=>!SCHOOL.busy&&!!PICK&&!!mini?.now,note:()=>GOAL&&GOAL.hill===mini.now?.id?GOAL.name:'',html:()=>PICK.big(),wire:el=>PICK.wireBig(el,()=>$('menuBack').click())},
  mountain:{title:'Where to ride',show:()=>!SCHOOL.busy,note:()=>W?.runs()[W.currentRun()]||'',html:()=>PICK&&W?PICK.html():'<p data-wait>The mountains are still loading.</p>',wire:el=>{if(PICK&&W)PICK.wire(el);else pickWait=()=>{if(el.querySelector('[data-wait]')){el.innerHTML=PICK.html();PICK.wire(el);}};}},
  hill:{title:'On the hill',show:()=>!SCHOOL.busy,
    html:()=>`${W&&!PARTY.on?choice('mini','Small map while you ride',{map:'Map only',signs:'Map and trail signs',off:'Off'},miniNow())+'<small>Friends show with their first letter, your crew as amber dots. The orange badge is your snowmobile.</small>':''}
      ${PARTY.on?'':choice('crowd','Other riders on the hill',{real:'Like real life',busy:'Busy',few:'A few',off:'Nobody'},S.crowd||'real')+'<small>Like real life follows how many people each resort really sees: more on easy trails and near the base, hardly anyone far from the lifts. In a group, friends see the same ones. They stay away while a ghost is showing. Nobody keeps your friends’ riders away too.</small>'}
      ${PARTY.on?'':choice('marks','Markers on jumps, rails and trees',{1:'On',0:'Off'},+(S.marks!==false))}
      ${PARTY.on?'':choice('arrive','Arrive by lift or helicopter',{full:'The whole way',short:'Just the end',off:'Off'},S.arrive||'full')+'<small>Lifts on the real mountains, a helicopter in the backcountry. Any press skips it, and a place you have been to plays only the end.</small>'}
      <small>${esc(W?.credit())}</small>`},
  aid:{title:'Riding help',show:()=>!SCHOOL.busy&&!!HELP,note:()=>HELP.menu.note(),html:()=>HELP.menu.html()+`${choice('tricks','Tricks',{free:'Free',guided:'Guided'},S.tricks||'free')}<small>${S.tricks==='guided'?'Tricks finish by themselves and stop straight.':'Your pop and your stick throw the spin. Hold the way you turn to go faster, let go to slow down, push back to stop early.'}</small>`},
  saves:{title:'Saved games',show:()=>!SCHOOL.busy&&!PARTY.on&&!!KEPT,note:()=>KEPT.page.note(),html:()=>KEPT.page.html(),wire:(el,redraw)=>KEPT.page.wire(el,redraw)},
  people:{title:'People you know',show:()=>!SCHOOL.busy&&!!PEOPLE,note:()=>PEOPLE.note(),html:()=>PEOPLE.html(),wire:el=>PEOPLE.wire(el)},
  weather:{title:'Weather and light',show:()=>!SCHOOL.busy&&!!W&&!W.hall(),note:()=>[S.time?TIMES[S.time]:gameTime()&&TIME.stamp(),S.sky&&SKIES[S.sky]].filter(Boolean).join(', '),
    html:()=>`${gameTime()?`<p>${TIME.stamp()}</p>`:''}${choice('time','Time of day',TIMES,S.time||'go')}<small>${{go:'A day goes by in 48 minutes of riding alone, from morning to night and back. To skip ahead, rest in your bunk in the lodge at the bottom. Ruka stays floodlit, and with friends or in lessons it stays midday.',own:'Midday on most mountains. Ruka is floodlit at night, and the made-up mountains have skies of their own.',morning:'Low sun and long shadows.',day:'High sun.',evening:'The last sun on the peaks.',night:'Floodlights down every trail. In free roam, only the moon off them.'}[S.time||'go']}</small>
      ${choice('sky','Weather',SKIES,S.sky||'own')}<small>${{own:'Clear on most trails. Under floodlights there is thin mist, and every lamp glows in it.',mist:'Soft and quiet. At night the lamps hang in it and riders turn into silhouettes.',blue:'Clear sky and sharp shadows.',cloud:'Flat light: bumps are harder to see.',snow:'Steady snow. The far peaks are gone.',storm:'Thick snow and wind.',white:'You see about 40 metres. Follow the poles.',change:'A storm rolls in and clears again, every six minutes or so. Friends riding with this on get the same weather.'}[S.sky||'own']}</small>
      ${choice('lamp','Helmet lamp',{on:'On at night',off:'Off'},S.lamp||'on')}<small>Lights the snow and trees ahead of you after dark.</small>`},
  rider:{title:'Rider',note:()=>S.sport==='board'?'Snowboard':'Skis',
    html:()=>{
      const p=W?.stats(), board=S.sport==='board', free=!!p&&!p.fix&&(p.foot||p.surface==='snow'&&p.v<1.2), off=free?'':'disabled';
      return `${SQUAD?.asChoice()||''}${choice('sport','Ride',{ski:'Skis',board:'Snowboard'},S.sport)}
      ${board?choice('goofy','Stance',{0:'Regular',1:'Goofy'},+!!S.goofy):choice('poles','Poles',[['1','With poles'],['0','No poles']],+!!polesOn())}
      ${board?'':`<label class="shaker"><span>DIN in the game<output>${dinSays()}</output></span><input type="range" id="rideDin" min="1" max="16" step=".5" value="${S.din||dinUsual()}"></label><small>How hard a knock your bindings take. Low, and a rough landing pops a ski off. High, and they stay on through a crash.${S.din?' <button class="inline" data-set="din" data-to="0">Use '+dinUsual()+', suggested for you</button>':''} Only for the game: a ski shop sets your real bindings.</small>`}
      ${choice('selfie','Camera in your hand',poleChoices(),camNow())}<small>${phoneTip()}</small>
      ${S.cell?.on&&!S.selfie?.on?choice('cellShot','Hold it',Object.entries(CELL.SHOTS).map(([k,h])=>[k,h.name]),cellSet().shot)+choice('poleHand','In your',[['1','Left hand'],['-1','Right hand']],cellSet().hand)+'<small>Your other hand does the grabs. The run opens on your phone in Watch and edit replays.</small>':''}
      ${S.selfie?.on?choice('poleHold','Hold it',Object.entries(SELFIE.HOLDS).map(([k,h])=>[k,h.name]),poleSet().hold)+choice('poleHand','In your',[['1','Left hand'],['-1','Right hand']],poleSet().hand)+choice('poleLen','Pole length',[.6,1.2,1.8,2.6].map(n=>[String(n),n*100+' cm']),poleSet().len)+'<small>Your other hand does the grabs. Reframe the footage after the run, in Watch and edit replays.</small>':''}
      <div class="two"><button id="doBoots" ${off}>${p?.loose?'Buckle boots':'Loosen boots'}</button><button id="doKit" ${off}>${board?(p?.foot?'Strap in':'Unstrap'):(p?.foot?'Click in':'Step out of skis')}</button></div>
      ${free?'':'<small>Come to a stop to change boots or walk.</small>'}<a class="btn" href="#gear" data-leave>Open your gear</a>`;
    },
    // Standing still, the menu can also undo your boots or take the skis off. The pads then walk you around.
    wire:(_,__,change)=>{const el=$('rideDin');if(el){el.oninput=()=>{S.din=+el.value;el.previousElementSibling.lastElementChild.textContent=dinSays();};el.onchange=()=>change('din',el.value);}
      for(const [id,what] of [['doBoots','boots'],['doKit','bindings']])$(id).onclick=()=>{goOn=true;shut();W[what]();};}},
  controller:{title:'Controller',note:()=>pad()?.who.name||'Not connected',html:()=>CONTROLS.padPage()+(pad()?'':'<p>No controller? <button class="inline" data-go="phone">Use your phone</button></p>'),wire:(el,fill)=>CONTROLS.wire(el,'pad',fill)},
  keyboard:{title:'Keyboard',note:()=>{const k=CONTROLS.keySetup();return k.changed?'Custom':k.name;},show:()=>desk||typing&&!padOn,html:()=>CONTROLS.keyPage(),wire:(el,fill)=>CONTROLS.wire(el,'key',fill)},
  controls:{get title(){return desk?'On-screen pads':'Touch controls';},note:()=>desk&&!S.pads?'Off':S.mirror?'Left-handed':'Right-handed',
    html:()=>`${desk?choice('pads','Play with',{0:'Keyboard',1:'On-screen pads'},+!!S.pads):''}
      ${choice('simple','Controls',{1:'Simple',0:'Full'},+!!S.simple)}<small>Simple leaves out flips and presses, so a thumb that slips can’t start one. Any pull down brakes hard.</small>
      ${choice('mirror','Pop with your',[['1','Left thumb'],['0','Right thumb']],+!!S.mirror)}
      ${choice('padSize','Pad size',{small:'Small',normal:'Medium',large:'Large'},S.padSize||'normal')}
      ${choice('steering','Steering',{soft:'Precise',normal:'Balanced',quick:'Quick'},S.steering||'normal')}<small>${SETUPS.STEERING[S.steering]||SETUPS.STEERING.normal} A full push turns just as hard in all three. This goes for a controller’s stick too.</small>`},
  camera:{title:'Camera',note:()=>KEYS.views[S.cam||'mid'],
    html:()=>`${choice('cam','View',KEYS.views,S.cam||'mid')}
      ${choice('calm','Camera movement',{auto:'Automatic',steady:'Steady',full:'Full'},S.calm==null?'auto':S.calm?'steady':'full')}
      ${choice('circle','Spinning camera',{1:'On',0:'Off'},+(S.circle===true))}
      ${S.circle===true?`<label class="shaker"><span>Spin speed<output data-spin-says>${spinSays()}</output></span><input type="range" data-spin min="25" max="400" step="25" value="${Math.round((S.circleSpeed||1)*100)}"></label>`:''}<small>Turns slowly round your rider in the menus, on the Gear page and in the trick tips. Off keeps the camera where you leave it.</small>
      <label class="shaker"><span>Camera shake<output>${shaky(W?.shake()??1)}</output></span><input type="range" id="rideShake" min="0" max="200" step="5" value="${Math.round((W?.shake()??1)*100)}"></label><small>None keeps the camera perfectly still behind you. 100% is steady hands, 200% is a wild filmer.</small>
      ${choice('clear','Goggles in first person',{0:'On',1:'Off'},+!!S.clear)}
      ${choice('dry','Water and fog on the goggles',{0:'On',1:'Off'},+!!S.dry)}
      ${choice('rub','Wipe the goggles',{0:'Automatic',1:'Only when I rub'},+!!S.rub)}<small>In first person, rub side to side along the top of the picture, or on the strip at the top of a phone controller’s pad.</small>
      <button id="camGear">Set up the action camera</button><small>GoPro, DJI and Insta360 lenses and mounts.</small>`,
    wire:()=>{$('camGear').onclick=()=>handOver(cameraSettings);const el=$('rideShake');el.oninput=()=>{S.shake=el.value/100;el.previousElementSibling.lastElementChild.textContent=shaky(S.shake);W?.shake(S.shake);keep();};}},
  graphics:{title:'Graphics',note:()=>LOOKS[S.graphics||'auto'],
    html:()=>{const g=W?.graphics();return `${choice('graphics','How it looks',LOOKS,S.graphics||'auto')}
      <small>${{auto:g?.phone?'Watches how smoothly your phone draws the ride and eases the picture when it has to.':'Fits the picture to your computer and screen, and eases it when the ride stops being smooth. It goes up again while you stand still.',best:g?.phone?'Solid trees, long shadows and glinting snow. Made for strong computers, so it may be slow on a phone.':'Solid trees, long shadows and glinting snow, even if it runs slower.',light:'A plainer picture that runs smoothly. Good for AirPlay, older computers and low battery.'}[S.graphics||'auto']}</small>
      ${g?`<small>Now: ${g.now}${W.fps()?`, ${W.fps()} frames a second`:''}</small>`:''}`;}},
  flag:{title:'Your flag',note:()=>FLAGS.name(S.flag)||'',html:()=>FLAGS.page(),wire:el=>FLAGS.wire(el,S.flag,setFlag)},
  colors:{title:'Colors',note:()=>S.colors?Object.keys(PALETTES).find(n=>PALETTES[n].join()===S.colors.main+','+S.colors.second)||'Your own':'Lime',html:()=>colorsHtml(),wire:(el,fill)=>wireColors(el,fill)},
  rumble:{title:'Vibration',note:()=>({off:'Off',low:'Light'})[S.rumble]||'Full',
    html:()=>{const at=pad();return `${choice('rumble','Feel the snow',{off:'Off',low:'Light',mid:'Full'},S.rumble||'mid')}<small>The snow under your skis, the crouch before a pop, takeoffs, landings and rails. A tap tells you when to let go at the lip.</small>
      <p role="status">${!at?'Connect a controller that vibrates, or play with an Android phone as your controller.':at.who.kind==='radio'?'A drone radio can’t feel the game, because it only sends over USB. It can buzz by itself, see below.':RUMBLE.can(at.pad)?`${esc(at.who.name)} can vibrate.`:`${esc(at.who.name)} can’t vibrate in this browser. Chrome, Edge and Safari on a computer can.`}</p>${RUMBLE.can(at?.pad)&&S.rumble!=='off'?'<button class="btn" id="feelIt">Feel it</button>':''}
      <details><summary>iPhone as a controller</summary><p>No browser on an iPhone may vibrate from a game. The ring around the pop pad fills as you charge instead, and lights up when it is time to let go.</p></details>
      <details ${at?.who.kind==='radio'?'open':''}><summary>RadioMaster Pocket</summary><p>In EdgeTX, open Model settings, Special Functions, and add two lines. First: switch SE down, function Haptic, value 0, repeated every 1 second. Second: switch SE up, function Haptic, value 1, played once. Turn both on. The radio then buzzes while you hold a crouch and once when you jump. It can’t feel the snow or landings.</p></details>`;},
    wire:()=>{if($('feelIt'))$('feelIt').onclick=tryRumble;}},
  speed:{title:'Speed and signs',note:()=>SPEED.name,html:()=>`${choice('speed','Show speed in',{kmh:'km/h',mph:'mph'},SPEED.unit)}<small>For the ride, your results, lessons and replays.</small>
    ${choice('signs','Signs and popups',{bold:'Bold',light:'Light',faint:'Faint'},SIGNS[S.signs]?S.signs:'light')}<small>How strongly they show over the mountain. A tree or lift tower on your line always shows in full.</small>`},
  sound:{title:'Sound',note:()=>VOLUMES[S.sound||'mid'],
    html:()=>`${choice('sound','Slope sounds',VOLUMES,S.sound||'mid')}<small>Playing music in another app? It keeps going, and you hear the slope over it.${phone?' On an iPhone, turn Silent Mode off to hear the slope.':''}</small>
      ${choice('baseMusic','Music at the lodge',{on:'On',off:'Off'},S.baseMusic||'on')}<small>The DJ by the lodge. Turn it off if you play your own music.</small>
      ${choice('snowSound','Snow sounds like',SNOWS,S.snowSound||'auto')}<small>${SNOWNOTE[S.snowSound||'auto']}</small>
      <small>Parts of the steps on snow are recordings by <a href="https://commons.wikimedia.org/wiki/File:Walking_through_snow.mp3" target="_blank" rel="noopener">Lukas Beck</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>) and <a href="https://commons.wikimedia.org/wiki/File:Crunchy_Snow_Walking_Sound_Effect_-_Human_Sounds.opus" target="_blank" rel="noopener">Free Sounds Library</a> (<a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>), cut and mixed for the game.</small>`},
  landing:{title:'Landing motion',note:()=>'',html:()=>'<details id="landingMotion" open></details>',
    wire:()=>{const panel=$('landingMotion');panel.onclick=e=>e.stopPropagation(); // its Back and Reset are not the app's
      import('./motion.js').then(m=>{if(panel.isConnected)m.captureUI(panel,sheet,c=>W?.capture(c));});}},
  record:{title:'Recording',note:()=>S.rec===false?'When you tap REC':'Every run',
    html:()=>`${choice('rec','Record',[['1','Every run'],['0','When I tap REC']],S.rec===false?0:1)}<button id="toReplay" ${STUDIO.takes().length?'':'disabled'}>Watch and edit replays</button>`,
    wire:()=>$('toReplay').onclick=()=>{goOn=false;shut();watch();}},
  film:{title:'Make a film',note:()=>{const n=STUDIO.films().length;return n?n===1?'1 film':n+' films':'';},show:()=>!SCHOOL.busy&&!PARTY.on,
    html:()=>'<p>Plan your shots on cards, ride them one by one, and walk away with one movie.</p><button id="toFilm" class="main">Open the storyboard</button>',
    wire:()=>$('toFilm').onclick=()=>BOARD.home()},
  photo:{title:'Photo editor',note:()=>'',html:()=>'<button data-darkroom class="main">Open the photo editor</button><p>Make your photos and videos look real. Then share them with your friends, or send them to any app.</p><img src="/art/photo-editor.webp" width="960" height="595" style="display:block;width:100%;max-width:640px;height:auto;border-radius:6px" alt="A photo from the game, before on the left and edited on the right">'},
  practice:{title:'Practice a feature',show:()=>!SCHOOL.busy,note:()=>'',
    html:()=>`${choose('spot','Drop in just above',spots(),S.spot)}
      ${choice('line','Where it sits',[['1','On my left'],['0','Ahead'],['-1','On my right']],S.line??0)}
      ${choice('startSwitch','Start',{0:'Forward',1:'Switch'},+!!S.startSwitch)}
      <button id="goSpot" class="main">Drop in</button>`,
    wire:root=>$('goSpot').onclick=()=>dropIn(root.querySelector('[data-set=spot]').value)},
  match:{title:'Match a trick',note:()=>'',html:()=>'<div id="matchPanel"></div>',wire:()=>drawMatch()},
  story:{title:'Story',show:()=>!!STORY&&!SCHOOL.busy&&!PARTY.on,note:()=>STORY.menu.note(),html:()=>STORY.menu.html(),wire:(el,redraw)=>STORY.menu.wire(el,redraw)},
  skills:{title:'Your skills',show:()=>!!STORY&&!SCHOOL.busy&&!PARTY.on,note:()=>STORY.page.note(),html:()=>STORY.page.html(),wire:(el,redraw)=>STORY.page.wire(el,redraw)},
  crew:{title:'Your crew',show:()=>!!SQUAD&&!SCHOOL.busy&&!PARTY.on,note:()=>SQUAD.menu.note(),html:()=>SQUAD.menu.html(),wire:(el,redraw)=>SQUAD.menu.wire(el,redraw)},
  texts:{title:'Messages',show:()=>!!CALLS&&!SCHOOL.busy&&!PARTY.on,...page('texts')},
  kit:{title:'Make it yours',show:()=>!!CALLS&&!SCHOOL.busy&&!PARTY.on,...page('kit')},
  dares:{title:'Side challenges',show:()=>!!CALLS&&!SCHOOL.busy&&!PARTY.on,...page('dares')},
  favors:{title:'Helping out',show:()=>!!FAVORS&&!SCHOOL.busy&&!PARTY.on,note:()=>FAVORS.menu.note(),html:()=>FAVORS.menu.html(),wire:(el,redraw)=>FAVORS.menu.wire(el,redraw)},
  patrol:{title:'Ski patrol and the code',show:()=>!!PATROL&&!SCHOOL.busy&&!PARTY.on,note:()=>PATROL.menu.note(),html:()=>PATROL.menu.html(),wire:(el,redraw)=>PATROL.menu.wire(el,redraw)},
  help:{title:'How to play',note:()=>'',
    html:()=>HOW.map(([h,t],i)=>`<details ${i?'':'open'}><summary>${h}</summary><p>${t.replace('20 km/h',SPEED.text(5.56))}</p>${h==='Grabs'&&W?`<table class="grabs"><thead><tr><th>Push</th><th>Grab</th><th>Two taps</th></tr></thead><tbody>${W.grabTable(S.sport==='board').map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`:''}</details>`).join('')},
  language:{title:'Language',note:()=>LANG.id==='en'?'':LANG.LIST[LANG.id],
    html:()=>`${languages()}<small>Trick names stay in English, the way riders say them everywhere. So does anything that isn’t translated yet.</small>`,wire:(el,fill)=>pickLanguage(el,fill)},
  privacy:{title:'Privacy',note:()=>STATS.can?STATS.on?'Counting is on':'Counting is off':'',
    html:()=>`${STATS.can&&!STATS.young?`<h3>May we count how you play?</h3><p>It shows us which pages, mountains and points people get, and whether the game loads. Never your name or email, and no ads.</p><button id="countSwitch">${STATS.on?'Stop counting':'Yes, count'}</button>`:''}<p><a href="/privacy.html" target="_blank">What we keep and why</a></p>`,
    wire:(el,fill)=>{const b=$('countSwitch');if(b)b.onclick=()=>{if(STATS.on){STATS.set(false);fill();}else handOver(was=>{askCount();goOn=was;});};}},
  screen:{title:'Full screen',note:()=>document.fullscreenElement?'On':'',show:()=>!installed()||FULL.on(),
    html:()=>FULL.can?`<button id="fill" class="main">${FULL.on()?'Leave full screen':'Go full screen'}</button>${desk?'<small>Press Escape to leave it at any time. Your ride carries on.</small>':''}`:`<p>Put the game on your Home Screen and it opens without the browser bars.</p>
      <ol><li>Tap the Share button, the square with an arrow, next to the web address or at the bottom.</li><li>Choose <b>Add to Home Screen</b>. You may need to scroll, or tap <b>More</b>.</li><li>Leave <b>Open as Web App</b> on if you see it, then tap <b>Add</b>.</li></ol>
      <p>${ACCOUNT.user()?'Sign in again there to bring your tricks and rider with you.':'It starts fresh there. To bring your tricks and rider with you, <a href="#me" data-leave>sign in under Rider</a> first, then sign in there too.'}</p>`,
    wire:()=>{if(FULL.can)$('fill').onclick=async()=>{await FULL.toggle();goOn=true;shut();};}}
};
function dropIn(spot){goOn=true;if(SCHOOL.busy){SCHOOL.restart();shut();return;}W?.resetRun(spot,S.line??0,!!S.startSwitch);shut();}
/* The pause menu: eight quiet doors over the paused mountain, and behind each a few pages of MENU. A page nobody listed lands in Settings. */
const DOORS={
  demo:['The demo','One mountain, act one, and plenty to try',['demo','full']],
  story:['Story','Show up unknown. Find your crew. Go pro.',['story','skills','crew','saves']],
  calls:['Your phone','Texts from the crew, favors and dares for cash',['texts','favors','patrol','people','kit','dares']],
  mountain:['Mountain','Pick your mountain, set the weather, drop in',['mountain','map','finds','weather','gallery','worlds','parks','practice','hill']],
  contests:['Contests','Slopestyle, pipe and races. Go get that podium',['contests']],
  friends:['Friends','Ride with the homies, online or on one screen',['online','pals','share','ghosts','riders','party','match']],
  film:['Film','Watch your best lines and cut your own edit',['record','film','photo']],
  rider:['Rider','Skis or board, your flag, as much help as you like',['aid','rider','flag','colors']],
  learn:['Learn','New here? From your first turn to your first rail',['academy','news','help']],
  controls:['Controls','Keys, controller or phone. Set it up your way',['keyboard','controls','controller','phone','rumble']],
  settings:['Settings','Sound, camera and picture, dialed in your way',['sound','camera','graphics','speed','language','privacy','screen','landing']]
};
const doorOf=k=>Object.keys(DOORS).find(d=>DOORS[d][2].includes(k))||'settings';
const pagesOf=d=>[...DOORS[d][2],...d==='settings'?Object.keys(MENU).filter(k=>!Object.values(DOORS).some(x=>x[2].includes(k))):[]].filter(k=>MENU[k]&&(!DEMO.on||DEMO.page(k))&&(!MENU[k].show||MENU[k].show()));
let menuPage='';
// Tiles on the front of the menu that are a page or another part of the app: their words, and the picture that stands for them.
const TILES={skills:{pic:'superstar'},crew:{pic:'freeway'},online:{title:'Ride online',pic:'door-friends'},party:{pic:'laps'},ghosts:{pic:'freeway'},pals:{pic:'door-friends'},share:{pic:'copper'},match:{pic:'superstar'}};
const LINKS={gear:{title:'Gear'},tricks:{title:'Trick tips'},me:{title:'My player'}};
// What is new in a section, for its card.
const MOTION=matchMedia('(prefers-reduced-motion: reduce)');
const LATELY={story:'story',calls:'texts',mountain:'weather',contests:'contests',friends:'online',film:'film',rider:'rider'};
const lately=d=>{try{const m=MENU[LATELY[d]], t=m&&(!m.show||m.show())?m.note():'';return t==='Off'?'':t||'';}catch{return '';}}; // a part of the game that is still loading has nothing to say yet
function rideOptions(first=''){
  if(DEMO.on&&MENU[first]&&!DEMO.page(first))first='full';
  goOn=true;setPaused(true);menuPage='';
  const doors=Object.keys(DOORS).filter(d=>pagesOf(d).length), run=W?.currentRun(), hill=W&&COURSE.MOUNTAINS.find(m=>m.id===COURSE.mountainOf(run)), name=SCHOOL.busy?'Your lesson':W?.runs()[run]||'The mountain', p=W?.stats();
  const best=p?.stats?.bestName, place=hill&&!SCHOOL.busy?hill.name:'', sofar=!SCHOOL.busy&&p?.points>0?p.points.toLocaleString('en-US')+' points so far'+(best?', best '+best:''):'';
  const hillPic=hill&&PICK?.painted(hill.id)?hill.id:'', light=shadeNow;
  let side=DEMO.on?'demo':PLAYMODE.sideOf(modeNow());const direct=first==='map'; // the small map was tapped while riding, so closing the big one rides on
  openSheet(`<div class="pauseMenu" style="--shade:${light()}"><canvas class="flakes" aria-hidden="true"></canvas>
    <div class="menuHome" tabindex="-1"><header><p class="held"><i aria-hidden="true"></i>Paused${place?' · '+esc(place):''}${gameTime()?' · '+TIME.stamp():''}</p><h2>${esc(place&&name.startsWith(place+' · ')?name.slice(place.length+3):name)}</h2>${sofar?`<p class="sofar">${esc(sofar)}</p>`:''}<button class="freshOne" data-fresh hidden></button></header>
      <div class="sides" role="group" aria-label="Menu for"${SCHOOL.busy||DEMO.on?' hidden':''}></div>
      <section class="window"><div class="modes" aria-label="Who you are playing with"></div>
        <button data-shut class="main">Keep riding</button>
        <div class="extras">${PARTY.on?'':'<button id="lookOn">Look around</button>'}${DEMO.on?'':'<button data-page="share">Share</button>'}<button id="goTop">${CONTEST?.on?'Start over':'Restart run'}</button></div></section>
      <nav aria-label="Menu"></nav></div>
    <section class="menuSide" aria-labelledby="menuTitle"><div class="menuPic" aria-hidden="true"></div><div class="menuHead"><button id="menuBack"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5 7.5 12l7 7"/></svg><span>Back</span></button><div><h2 id="menuTitle"></h2><p id="menuLine"></p></div></div><div class="sideWindow"><button data-shut class="main">Keep riding</button></div><div class="menuTabs" role="group" aria-label="Pages"></div><div class="menuPage" id="menuPage" tabindex="-1"></div></section>
    <div class="lookBar"><button id="lookBack">Back</button><button id="lookCircle"></button><button id="lookShot" class="main">Take a photo</button><small></small></div></div>`);
  const root=sheet.firstElementChild, page=$('menuPage'), tabs=root.querySelector('.menuTabs');
  const dress=()=>page.querySelectorAll('.events [data-event]').forEach(b=>{const e=CONTEST?.find(b.dataset.event);b.classList.add('held-at');b.insertAdjacentHTML('afterbegin',`<img src="${DECK.placeOf(e?.run,e&&COURSE.mountainOf(e.run))}" alt="" loading="lazy" decoding="async">`);});
  // The front of the menu, for one or for more.
  const tileOf=k=>{if(k==='more')return {kind:'page',id:'@more',title:'More',more:DECK.MORE[side].map(tileOf).filter(Boolean).map(t=>t.title)};const [kind,id]=k.includes(':')?k.split(':'):['door',k];if(kind==='go')return {kind,id,...LINKS[id],line:DECK.SAY[id]};if(kind==='door')return doors.includes(id)&&{kind,id,title:id==='mountain'?'Where to ride':DOORS[id][0],line:DOORS[id][1],note:id==='mountain'?'':lately(id),hill:hillPic};
    const m=MENU[id];if(!m||DEMO.on&&!DEMO.page(id)||m.show&&!m.show())return null;return {kind,id,title:m.title,line:DECK.SAY[id],...TILES[id],note:id==='map'&&m.note()?'Waypoint: '+m.note():id==='online'&&modeNow().id==='online'?'Your group: '+(ONLINE.others+1):''};};
  // A part of the game that was still loading when you paused gets its tile once it is there.
  let dealt='';const tilesNow=()=>side+DECK.FRONT[side].filter(k=>tileOf(k));
  const deal=()=>{dealt=tilesNow();
    const sw=root.querySelector('.sides'), had=sw.contains(document.activeElement);sw.innerHTML=PLAYMODE.sides(side);if(had)sw.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    const g=DECK.bento(DECK.FRONT[side].map(tileOf).filter(Boolean));let i=0;const put=(t,size)=>t?DECK.card(t.id,i++,{...t,size},esc):'';
    root.querySelector('nav').innerHTML=`<div class="top${g.beside.length?'':' alone'}">${put(g.big,'big')}${g.beside.map(t=>put(t,'beside')).join('')}</div>${g.mid.length?`<div class="mids" style="--n:${g.mid.length}">${g.mid.map(t=>put(t,'mid')).join('')}</div>`:''}<div class="smalls" style="--n:${g.small.length}">${g.small.map(t=>put(t,'small')).join('')}</div>`;peek();
  };
  const peek=()=>{const cv=root.querySelector('nav canvas');if(cv)PICK?.peek(cv).then(ok=>{if(ok)cv.classList.add('ready');}).catch(e=>console.warn(e));};
  // The pages of a section as tiles, the first one biggest. Each says what it is set to now.
  const hubHtml=door=>{
    const list=door==='more'?DECK.MORE[side].map(tileOf).filter(Boolean):pagesOf(door).map(k=>{const m=MENU[k];let note='';try{note=m.note?.()||'';}catch{}return {kind:'page',id:k,title:m.title,line:DECK.SAY[k],note,door,hill:hillPic};});
    if(door==='rider')list.unshift(...(DECK.RIDER_LINKS || ['go:gear','go:me']).map(k=>({...tileOf(k),door})));
    const big=door!=='more'&&list.shift(), put=(t,i,size)=>DECK.card(t.id,i,{...t,size},esc);
    return `<div class="hub">${big?put(big,0,'big'):''}<div class="slabs" style="--n:${list.length}">${list.map((t,i)=>put(t,i+1,'slab')).join('')}</div></div>`;};
  // A page of settings: each choice in a pane of its own, with the words that belong to it.
  const cells=()=>{const own=[...page.children], heads=own.filter(e=>e.matches('fieldset,label'));if(heads.length<2||own.some(e=>e.matches('div,section,form')))return;let cell=null;const grid=document.createElement('div');grid.className='setGrid';
    for(const e of own){if(!cell||!e.matches('small,p')||e.id)grid.append(cell=Object.assign(document.createElement('div'),{className:'setBox'}));cell.append(e);}page.append(grid);};
  const fill=()=>{root.style.setProperty('--shade',light());if(menuPage[0]==='@'){const d=menuPage.slice(1);page.innerHTML=hubHtml(d);page.onclick=null;return;}page.innerHTML=MENU[menuPage].html();page.onclick=null;cells();dress();MENU[menuPage].wire?.(page,()=>{const at=page.scrollTop;fill();page.scrollTop=at;},change);};
  // Leave the rider in view, in the room the words, the cards and the page leave free. A lit card can send the camera somewhere (VIEWS in pausedeck.js).
  let look={}, leaving=false, modeWas='', cameFrom='', hubOf='', under='';
  // Who you are playing with. It changes while the menu is open: a friend joins, or the signal goes.
  const modes=()=>{const el=root.querySelector('.modes'), html=PLAYMODE.status(modeNow(),{leaving,fixed:SCHOOL.busy});if(html===modeWas)return;const had=el.contains(document.activeElement)&&document.activeElement.dataset.mode;modeWas=el.innerHTML=html;if(had)(el.querySelector(`[data-mode="${had}"]`)||el.querySelector('button'))?.focus({preventScroll:true});};
  // A new version, or one you have not looked at yet. It can also turn up while the menu is open.
  let newsWas='';const latest=()=>{const el=root.querySelector('.freshOne'), top=LIVE&&(LIVE.fresh[0]||LIVE.waiting&&LIVE.all[0]), html=top?`<b>${LIVE.fresh.length?'New update':'Update ready'}</b><small><span>Version ${top.v}</span><time translate="no">${esc(LIVE.when(top))}</time></small>`:'';el.hidden=!top;if(html!==newsWas)el.innerHTML=newsWas=html;};
  const flat=()=>root.classList.toggle('flat',!W);flat();
  modes();deal();latest();const modeTick=setInterval(()=>{if(!root.isConnected)return clearInterval(modeTick);flat();modes();latest();if(!menuPage&&tilesNow()!==dealt)deal();},700);
  const frame=()=>{
    if(root.classList.contains('looking')){W?.rest({look});return;}
    // In the middle of the window, which is the menu's own or the one beside a page.
    const b=root.querySelector(root.classList.contains('inPage')?'.sideWindow':'.window').getBoundingClientRect();if(!b.height)return;
    const low=root.querySelector((root.classList.contains('inPage')?'.sideWindow':'.window')+'>.main').getBoundingClientRect().top;W?.rest({x:(b.left+b.right)/2/innerWidth-.5,y:(b.top+low)/2/innerHeight-.5,look});
  };
  const resized=()=>{frame();peek();};
  const see=d=>{if(!MOTION.matches)look=DECK.VIEWS[d]||{};frame();};
  const open=k=>{
    CONTROLS.forget();PHONE.hidden();if(k!=='mountain'||menuPage==='mountain')PICK?.close();page.classList.remove('onMap');menuPage=k;STATS.hit('menu',{page:k.replace('@','all-')});const hub=k[0]==='@', door=hub?k.slice(1):doorOf(k), more=door==='more', list=more?[]:pagesOf(door);$('menuTitle').textContent=more?'More':DOORS[door][0];$('menuLine').textContent=more?DECK.SAY.more:DOORS[door][1];
    root.querySelector('.menuPic').innerHTML=more?'':`<img src="${DECK.PIC(DECK.picOf(door,hillPic))}" alt="" style="object-position:${DECK.PICS[door][1]}">`;
    tabs.hidden=hub||list.length<2;tabs.innerHTML=hub?'':list.filter(q=>!MENU[q].card||q===k).map(q=>`<button data-page="${q}" aria-pressed="${q===k}">${MENU[q].title}</button>`).join('');
    root.classList.add('inPage');root.classList.toggle('onHub',hub);if(hub)hubOf=k;fill();page.scrollTop=0;tabs.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'});see(door);
  };
  const home=()=>{
    const looked=root.classList.contains('looking');PICK?.close();CONTROLS.forget();PHONE.hidden();menuPage=hubOf=under='';page.innerHTML='';root.classList.remove('inPage','onHub','looking');look={};leaving=false;modes();deal();frame();
    (looked?$('lookOn'):cameFrom?root.querySelector('nav '+cameFrom):null)?.focus({preventScroll:true});
  };
  const change=async(key,to)=>{const wait=SET[key](to);if(wait?.then){page.setAttribute('aria-busy','true');const ok=await wait;page.removeAttribute('aria-busy');if(!page.isConnected||!menuPage)return;if(!ok){fill();if($('runMsg'))$('runMsg').textContent='Couldn’t load that run. Check your signal and try again.';return;}}const at=page.scrollTop;fill();page.scrollTop=at;page.querySelector(`select[data-set="${key}"],[data-set="${key}"][data-to="${to}"]`)?.focus({preventScroll:true});};
  root.onclick=e=>{
    const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
    if('fresh' in d)handOver(was=>LIVE.show(0,()=>{rideOptions();goOn=was;}));
    else if(d.side){side=d.side;deal();}
    else if(d.mode){
      if(d.mode==='solo'){if(PARTY.on){shut();PARTY.leave();}else if(ONLINE.code){leaving=true;modes();}}
      else{leaving=false;if(d.mode==='leave'){ONLINE.leave();side=DEMO.on?'demo':'solo';}modes();deal();drawName();}
    }
    else if(d.door){if(menuPage==='@more')under='@more';else{under='';cameFrom=`[data-door="${d.door}"]`;}hubOf='';const list=pagesOf(d.door);open(d.door==='controls'&&padOn?'controller':list.length>2?'@'+d.door:list[0]);page.focus({preventScroll:true});}
    else if(d.page||d.go){const k=d.page||d.go, front=b.closest('nav');if(front){cameFrom=`[data-page="${k}"]`;hubOf=under='';}else if(menuPage==='@more'){under='@more';hubOf='';}else if(b.closest('#crewPage'))hubOf='online';/* Back goes to your group again */else if(b.closest('#sharePage'))hubOf='share';else if(hubOf!=='@'+doorOf(k))hubOf='';open(k);if(front||root.querySelector('.menuTabs').hidden||b.closest('.hub'))page.focus({preventScroll:true});else tabs.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});}
    else if(d.set&&b.getAttribute('aria-pressed')!=='true')change(d.set,d.to);
    else if('leave' in d){goOn=false;shut();}
  };
  root.onchange=e=>{if(e.target.matches('select[data-set]'))change(e.target.dataset.set,e.target.value);};
  const step=()=>{if(menuPage==='mountain'&&PICK?.at){page.querySelector('[data-up]').click();return;}if(menuPage==='map'&&direct&&!cameFrom)return shut();if(hubOf&&menuPage!==hubOf){const was=menuPage;open(hubOf);page.querySelector(`[data-page="${was}"]`)?.focus({preventScroll:true});return;}if(under&&menuPage!==under){const was=menuPage;open(under);page.querySelector(`[data-page="${was}"],[data-door="${was[0]==='@'?was.slice(1):doorOf(was)}"]`)?.focus({preventScroll:true});return;}home();};
  $('menuBack').onclick=step;$('goTop').onclick=()=>{if(CONTEST?.on){goOn=true;shut();CONTEST.again()||W.resetRun();}else dropIn('');};
  // Look around: the words step aside, and dragging turns the camera round the moment you paused in.
  const say=t=>{root.querySelector('.lookBar small').textContent=t;};
  if($('lookOn'))$('lookOn').onclick=()=>{root.classList.add('looking');look={};say(padOn?'Turn with the stick':desk?'Drag to turn, scroll to come closer':'Drag to turn, pinch to come closer');frame();$('lookBack').focus({preventScroll:true});};
  $('lookBack').onclick=home;
  const circling=()=>{const on=S.circle===true;$('lookCircle').setAttribute('aria-pressed',on);$('lookCircle').textContent=on?'Spin on':'Spin off';};circling();
  $('lookCircle').onclick=()=>{spinCamera(S.circle!==true);circling();};
  $('lookShot').onclick=async()=>{
    if(W)try{say('Taking your photo…');await new Promise(ok=>setTimeout(ok,40));const x=W.moment(matchMedia('(pointer:coarse)').matches?1800:2560);say('');return darkroom(d=>d.fromGame(x));}catch(e){console.warn(e);}
    const pic=await W?.photo();if(!pic){say('That didn’t work. Try again');return;}
    const file=new File([pic],'swft-snow-'+Date.now()+'.jpg',{type:'image/jpeg'});
    if(!desk&&navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file]});return;}catch(e){if(e.name==='AbortError')return;}
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);say('Photo saved');
  };
  const held=new Map(), apart=()=>{const [a,b]=[...held.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
  root.onpointerdown=e=>{if(e.button||e.target.closest('button,a,.menuSide')||!e.target.matches('.pauseMenu,.menuHome'))return;held.set(e.pointerId,{x:e.clientX,y:e.clientY});root.setPointerCapture(e.pointerId);};
  root.onpointermove=e=>{const was=held.get(e.pointerId);if(!was)return;const gap=held.size===2?apart():0, dx=e.clientX-was.x, dy=e.clientY-was.y;was.x=e.clientX;was.y=e.clientY;if(held.size===2)W?.orbit(0,0,(gap-apart())*3);else W?.orbit(dx,dy);};
  root.onpointerup=root.onpointercancel=e=>held.delete(e.pointerId);
  root.onwheel=e=>{if(root.classList.contains('looking'))W?.orbit(0,0,e.deltaY);};
  // Escape goes back one step at a time, and from the first screen back to the ride.
  const back=e=>{if(!root.isConnected||!root.matches('.inPage,.looking'))return;e.preventDefault();step();};
  frost();const deck=DECK.wake(root,{calm:()=>MOTION.matches,seen:see});
  sheet.addEventListener('cancel',back);addEventListener('resize',resized);
  if(first&&MENU[first])open(first);else frame();
  sheet.addEventListener('close',()=>{sheet.removeEventListener('cancel',back);removeEventListener('resize',resized);deck.stop();menuPage='';PICK?.close();W?.rest();CONTROLS.forget();PHONE.hidden();if(view==='ride'&&goOn)setPaused(false);},{once:true});
}
let match=null;
function drawMatch(){
  const el=$('matchPanel');
  if(!match){
    el.innerHTML='<p>Pass the phone. Call a trick, then judge each turn together. Five missed matches spell RIDER. One retry on the last letter.</p><button id="beginMatch">Start match</button>';
    $('beginMatch').onclick=()=>{match={set:0,score:[0,0],call:'',retry:false};drawMatch();};
    return;
  }
  const m=match, other=1-m.set;
  const done=m.score[other]===5;
  el.innerHTML=`<div class="brand">${m.score.map((n,i)=>`<b>P${i+1} · ${'RIDER'.slice(0,n).padEnd(5,'–')}</b>`).join('')}</div>
    <p>${done?'Player '+(m.set+1)+' wins':m.call?'P'+(other+1)+(m.retry?' · Last retry':' · Match')+' · '+esc(m.call):'P'+(m.set+1)+' · Set a trick'}</p>
    ${done?'':`${m.call?'':'<input id="trickCall" maxlength="48" placeholder="Name the trick you landed" aria-label="Called trick">'}<div class="row"><button id="made">${m.call?'Matched':'Set'}</button><button id="miss">Missed</button></div>`}
    <button id="endMatch">End match</button>`;
  $('endMatch').onclick=()=>{match=null;drawMatch();};
  if(done)return;
  $('made').onclick=()=>{
    if(!m.call){m.call=$('trickCall').value.trim();if(!m.call)return $('trickCall').focus();}
    else {m.call='';m.retry=false;}
    drawMatch();
  };
  $('miss').onclick=()=>{
    if(!m.call)m.set=other;
    else if(m.score[other]===4&&!m.retry)m.retry=true;
    else {m.score[other]++;m.retry=false;m.call='';}
    drawMatch();
  };
}
const clipGrid = cs => cs.length ? `<div class="clips">${cs.map(c => `<button data-clip="${c.id}" class="${c.type.startsWith('image') ? '' : 'vid'}" aria-label="Open ${esc(clipName(c))} clip"${c.removed || CLOUD.find(c.id)?.removed ? ' data-down' : ''}>${c.thumb ? `<img src="${c.thumb}" alt="" loading="lazy">` : ''}<span>${esc(clipName(c))}</span></button>`).join('')}</div>` : '';
const AID='On snow, learn with a qualified instructor. These tips are only a guide.';
function drawTrick() {
  const t = byId[trickId], s = st(t.id), b = Object.keys(TRICKS.builds(t)), after = all.filter(x => x.needs.includes(t.id)), pill = x => `<button data-open="${x.id}">${x.name}${st(x.id) === 2 ? ', landed' : ''}</button>`;
  const steps=chapters(t), refs=references(t), live=taught();
  $('v-trick').innerHTML = `${live?'<p class="tipTag"><b>Trick tip</b> For real life</p>':''}<div class="brand"><h1>${t.name}</h1><button class="back" data-back>All tricks</button></div>
  <small>${LEVELS[t.level]}${live?'':` · ${steps.length} steps`} · 3D simulation${t.level>=4?' · Coach required':''}</small>
  ${live?TEACH.page(t):`<div class="steps"><button data-step="-1">All</button>${steps.map((x,i)=>`<button data-step="${i}" aria-label="${i+1}. ${esc(x.title)}">${i+1}</button>`).join('')}</div>
  <div id="cue" aria-live="polite"></div>
  <div class="row actions"><button id="prev">← Back</button><button id="next" class="main">Next →</button></div>
  <div id="outline">${steps.map((x,i)=>`<button data-step="${i}"><span>0${i+1}</span>${esc(x.title)}<span>↗</span></button>`).join('')}</div>
  <section id="inGame" data-trick="${t.id}" aria-label="In the game">${SCHOOL.howto(t)}</section>`}
  <h2>On real snow</h2><p>${AID}</p><p>${esc(HOWTO.care(t))}</p>
  ${live?'':'<section id="coach" aria-label="Body position"></section>'}
  ${t.note||t.motion.kind==='rail'?`<p class="caution">${t.note|| ('Start on a low, wide park box with a coach. Inspect it first. Avoid street rails.')}</p>`:''}
  <div class="seg wide" role="group" aria-label="Your progress">${STAT.map((l, i) => `<button data-v="${i}" id="s-${i}" aria-pressed="${s === i}">${l}</button>`).join('')}</div>
  ${live?'':`<details><summary>Helmet camera fit</summary><p>${Math.round(rider().cm)} cm · ${Math.round(rider().kg)} kg · ${t.sport==='board'?(rider().goofy?'Goofy':'Regular'):'Skis'}${t.motion.sw?' · Switch':''}</p><p>${!studyFit&&(!gear().inches||!gear().lb)?'Missing measurements use defaults. ':''}Height sets the camera position with your pose. Weight affects estimated body proportions. Set measurements in <a href="#setup">Gear</a> and board stance in <a href="#me">Me</a>.</p><p>Line tracks a visual reference. Horizon provides a level guide. L gap and R gap inspect the space under each arm. These are simulated views, not measured eye movements.</p></details>`}
  <details><summary>Troubleshooting & sources</summary><p>${esc(t.fix)}</p>
  ${t.motion.kind==='rail'&&t.motion.in?`<div class="forum"><b>Rider discussion</b><p>${t.sport==='ski'?'Sliding off early? Compare your direction of travel before and after takeoff. The skis turn across the rail while your body keeps moving along it.':'Unwinding early? Pause at contact and compare the shoulders with the board. Check whether the upper body has already turned past the exit.'}</p><a target="_blank" rel="noopener" href="https://www.reddit.com/r/${t.sport==='ski'?'Freeskiing/comments/1iqjbnl':'snowboardingnoobs/comments/1wwhv2w/tips_on_backside_boardslides/'}">Read the discussion ↗</a></div>`:''}
  <p class="soft">These are study cues. The model illustrates joint motion, without measured forces or motion capture. Links cover the technique family and may show a different variation.</p>${refs}</details>
  <details><summary>Progression · ${b.join(' + ')}</summary>
  ${t.needs.length ? `<h2>Learn first</h2><div class="pills">${t.needs.map(k => pill(byId[k])).join('')}</div>` : ''}${after.length ? `<h2>Opens up</h2><div class="pills">${after.map(pill).join('')}</div>` : ''}
  </details><details><summary>Your clips · ${myClips().filter(x=>x.trick===t.id).length}</summary><div class="row" style="flex-wrap:wrap"><span class="pick">Add a landed clip<input type="file" accept="video/*,image/*" data-kind="landed" aria-label="Add a landed clip"></span><span class="pick alt">Add progress<input type="file" accept="video/*,image/*" data-kind="progress" aria-label="Add a progress clip"></span></div><p class="soft" id="clipMsg" role="status">${ACCOUNT.user() && S.backup ? 'New clips back up to your account.' : 'Clips stay on this device unless you back them up or show them on your profile.'} Keep the originals in your camera roll.</p>${clipGrid(myClips().filter(c => c.trick === t.id))}</details>`;
  if(live){TEACH.words();return;}
  selectStep(step,false);
  $('prev').onclick=()=>selectStep(step-1);
  $('next').onclick=()=>selectStep(step===steps.length-1?-1:step+1);
}
function drawMe() {
  if (fitting) return drawWardrobe();
  if (tuning) return drawSetup();
  if (rigging) { RIG?.draw(); return aimFit(); }
  if (coloring) return drawColors();
  const g = gear(), kit = (a, b, c) => [g[a], g[b], g[c]].filter(Boolean).join(' '), landed = sportTricks().filter(t => st(t.id) === 2).sort((a, b) => b.level - a.level), din = S.sport === 'ski' && mine(g, 'bsl') && mine(g, 'lb', 'kg') ? DIN.calc(g) : null;
  const facts = S.sport === 'ski' ? [['Skis', kit('skiBrand', 'skiModel', 'skiYear') || 'Not added'], ['Boots', kit('bootBrand', 'bootModel', 'bootYear') || 'Not added'], ['DIN', din?.ok ? din.z : 'Finish your gear to see it']] : [['Board', [g.board?.brand, g.board?.model, S.boardLen ? S.boardLen + ' cm' : ''].filter(Boolean).join(' ') || 'Not added'], ['Stance', S.goofy ? 'Goofy, right foot forward' : 'Regular, left foot forward']];
  const expanded = $('v-me').querySelector('[data-player][open]')?.dataset.player;
  const card = (id, title, icon) => `<details name="player" data-player="${id}"${expanded === id ? ' open' : ''}><summary>${glyph(icon)}${title}</summary>`;
  $('v-me').innerHTML = `<div class="row playerName" style="justify-content:space-between"><h1${S.name ? ' translate="no"' : ''}${FLAGS.attr(S.flag)}>${esc(S.name || 'Your rider')}</h1><button data-edit>Edit player</button></div><p class="soft">${S.sport === 'ski' ? 'Skier' : 'Snowboarder'}, ${DISCS[S.disc].toLowerCase()}, ${levelName().toLowerCase()}</p>
  <div class="trailGrid playerGrid">
  ${card('skills', 'My skills', icons.mountain)}
  ${stats(S.sport, S.status)}
  </details>${card('bag', 'Bag of tricks', icons.book)}
  ${landed.length ? `<div class="pills">${landed.map(t => `<button data-open="${t.id}">${t.name}</button>`).join('')}</div>` : '<p class="soft">Mark a trick as landed and it goes in here. Practise the timing in Free Ride.</p><button data-quick class="main">Add what I can already do</button>'}${landed.length ? '<p><button data-quick>Add more</button></p>' : ''}
  </details>${card('gear', 'Gear', icons.gear)}
  <dl class="facts">${facts.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl><div class="appRow"><a class="btn" href="#gear">Wardrobe</a><a class="btn" href="#rig">${S.sport === 'ski' ? 'My skis' : 'My board'}</a>${S.sport === 'ski' ? '<a class="btn" href="#setup">Ski setup</a>' : ''}</div>
  </details>${card('clips', 'My clips', 'M3 5h13v14H3zM16 10l6-4v12l-6-4')}
  ${clipGrid(myClips()) || '<p class="soft">Open any trick to add a video or photo.</p>'}<p><button data-darkroom>Edit a photo or video</button></p>${CLOUD.projects.all().length ? `<h2>Projects</h2><ul class="projects">${CLOUD.projects.all().map(p => `<li><span><b translate="no">${esc(p.name || 'My line')}</b><small>${new Date(p.at).toLocaleDateString()}, ${(p.size / 1e6).toFixed(1)} MB</small></span><button data-project="${p.id}">Open</button><button data-unproject="${p.id}">Delete</button></li>`).join('')}</ul>` : ''}${ACCOUNT.user() ? `<label class="tick" style="margin-top:12px"><input type="checkbox" id="backup" ${S.backup ? 'checked' : ''}>Back up my clips</label><p class="soft">Backups are private and use your data plan. We remove hidden location details first. <span id="cloudState" role="status">${esc(CLOUD.status())}</span></p>${CLOUD.room() ? `<meter class="room" min="0" max="${CLOUD.room().total}" high="${CLOUD.room().total * .9}" value="${CLOUD.room().used}" aria-label="Space used in your account"></meter>` : ''}` : ''}</details>
  </div>
  <div class="appRow"><a class="btn" href="#merch">Merch</a><a class="btn" href="#colors">Colors</a>${installed() ? '' : FULL.can ? '<button data-full>Full screen</button>' : '<button id="fullHow">Full screen</button>'}<button data-flags>Your flag</button><button data-langs>Language</button></div>
  ${ACCOUNT.section()}`;
}
/* ---------- colors ---------- the bar, keys and highlights everywhere. Saved with the rider, so they follow the account */
let coloring = false;
const PALETTES = { Lime: ['#ceff29', '#18343d'], Ice: ['#5fd4ff', '#14304a'], Blaze: ['#ff7a1f', '#3a1d12'], Cherry: ['#ff4b4b', '#3b1420'], Bubblegum: ['#ff8ac6', '#3b1a35'], Lilac: ['#b9a0ff', '#2a2148'], Mint: ['#6ff0b4', '#123a30'], Gold: ['#ffd23f', '#3a2e10'], Snow: ['#f3f2ec', '#2b3438'] };
const colorsHtml = () => { const c = S.colors || COLORS.USUAL;
  return `<p>Pick a pair, or make your own to match your closet.</p><button data-outfit class="main">Match my outfit</button>
    <div class="palettes" role="group" aria-label="Color pairs" style="margin-top:14px">${Object.entries(PALETTES).map(([n, [a, b]]) => `<button data-pair="${a},${b}" aria-pressed="${a === c.main && b === c.second}" style="--a:${a};--b:${b}"><i></i>${n}</button>`).join('')}</div>
    <div class="ownColors"><label>Main color<input type="color" data-own="main" value="${c.main}"></label><label>Second color<input type="color" data-own="second" value="${c.second}"></label></div>
    <small>Very dark or very bright picks are eased a little where words need to stay readable.</small>`; };
function wireColors(root, fill) {
  const set = (c, again) => { if (c.main === COLORS.USUAL.main && c.second === COLORS.USUAL.second) delete S.colors; else S.colors = c; save(); COLORS.show(S.colors); if (again) fill(); };
  root.querySelectorAll('[data-pair]').forEach(b => b.onclick = () => { const [main, second] = b.dataset.pair.split(','); set({ main, second }, true); root.querySelector('.palettes [aria-pressed=true]')?.focus({ preventScroll: true }); });
  root.querySelector('[data-outfit]').onclick = () => { const l = lookOf(S); set(COLORS.fromOutfit([l.jacket, l.pants, l.second, l.helmet, l.mitts, l.trim, l.lens]), true); root.querySelector('[data-outfit]').focus({ preventScroll: true }); };
  const own = [...root.querySelectorAll('[data-own]')], now = () => Object.fromEntries(own.map(i => [i.dataset.own, i.value]));
  own.forEach(i => { i.oninput = () => COLORS.show(now()); i.onchange = () => set(now(), true); });
}
function drawColors() {
  $('v-me').innerHTML = `<div class="row" style="justify-content:space-between"><h1>Colors</h1><a class="btn main" href="#me">Done</a></div><div id="colorPage"></div>`;
  const page = $('colorPage'), fill = () => { page.innerHTML = colorsHtml(); wireColors(page, fill); }; fill();
}
document.addEventListener('click', e => { if (e.target.closest('[data-langs]')) langSheet(); if (e.target.closest('[data-flags]')) flagSheet(); });
addEventListener('steez-lang', () => { if (view === 'start') draw.start(); });
$('v-me').addEventListener('click', e => { if (e.target.closest('#fullHow')) openSheet(`<h2>Full screen</h2>${MENU.screen.html()}<p><button data-shut class="main">Got it</button></p>`); });
/* ---------- gear ---------- the wardrobe (#gear, and #wardrobe from older links) and the ski setup (#setup) are one section.
   Everything in the wardrobe is tried on straight away, and saved as you go */
let hatOff = true; // the Hair section shows a bare head and face, so the cut can be seen
let fitting = false, tuning = false, rigging = false, rail = 'kit', peeled = false; // peeled: the Body section shows the rider in the base layer, to see the shape itself
// The title and the switch are the same on both halves and never move; only what is under them changes.
const gearTop = on => SQUAD?.as ? `<div class="row gearTop"><h1>${SQUAD.name}’s kit</h1><a class="btn main" href="#ride">Done</a></div>` : inShop ? `<div class="row gearTop"><h1>${LODGE.name}</h1><a class="btn main" href="#ride">Leave the shop</a></div>` : `<div class="row gearTop"><h1>Gear</h1><a class="btn" href="#me">‹ Rider</a><nav class="gearTabs" aria-label="Gear">${[['gear', 'Wardrobe'], ['rig', S.sport === 'board' ? 'My board' : 'My skis'], ['setup', 'Ski setup']].map(([k, n]) => `<a href="#${k}"${k === on ? ' aria-current="page"' : ''}>${glyph(k === 'gear' ? 'M8 3q4 6 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5z' : k === 'rig' ? icons.mountain : icons.gear)}${n}</a>`).join('')}</nav></div>`;
const RAILS = { kit: 'Skins', kiosk: 'Merch', body: 'Body', hair: 'Hair', hat: 'Hats', cut: 'Tops', legs: 'Pants', hands: 'Gloves', boots: 'Boots', face: 'Face', art: 'Graphics', extras: 'Extras', lodge: LODGE.name, camera: 'Cameras' }, ALSO = { cut: ['cut', 'fit'], face: ['head', 'face', 'eyes'] };
const picture = id => { const i = WARDROBE.PICTURES.indexOf(id), rows = Math.ceil(WARDROBE.PICTURES.length / 8); return `<span class="pic" aria-hidden="true" style="background-position:${i % 8 / 7 * 100}% ${Math.floor(i / 8) / (rows - 1) * 100}%"></span>`; };
const swatches = (key, label, on) => `<fieldset class="tint"><legend class="lab">${label}</legend><div class="cols">${[...new Set([on, ...COL[key]])].filter(Boolean).map((c, i) => `<label style="--c:${c}"><input type="radio" name="tint-${key}" value="${c}" aria-label="${label} ${i + 1}" ${c === on ? 'checked' : ''}></label>`).join('')}</div></fieldset>`;
// The 360 camera is gear like the rest: put it on here, and every run you ride with it can be filmed again afterwards.
function poleRack() {
  const s = poleSet(), radio = (name, v, on, text, note = '') => `<label><input type="radio" name="${name}" value="${v}" ${on ? 'checked' : ''}>${text}${note ? `<small>${note}</small>` : ''}</label>`, group = (l, h) => `<div class="kits poleKit" role="group" aria-label="${l}">${h}</div>`;
  const c = cellSet(), now = camNow();
  return `<p class="soft">Carry a camera. One hand holds it and the other does the grabs.</p>
    ${group('No camera', radio('pole-cam', 'off', now === 'off', 'No camera', 'Both hands free.'))}
    <h2>Phones</h2>${group('Phones', myPhones().map(([k, p]) => radio('pole-cam', k, now === k, p.name, p.note)).join(''))}<p class="soft">${phoneTip()}</p>
    ${c.on && !s.on ? `<h2>How you hold it</h2>${group('How you hold it', radio('cell-shot', 'selfie', c.shot === 'selfie', 'Selfie', 'Turned to your face.') + radio('cell-shot', 'pov', c.shot === 'pov', 'Handheld POV', 'Pointed down the hill.'))}
    <h2>Hand</h2>${group('Hand', radio('pole-hand', 1, c.hand === 1, 'Left hand') + radio('pole-hand', -1, c.hand === -1, 'Right hand'))}` : ''}
    <h2>360° camera on a pole</h2><p class="soft">It films every way at once, so you pick the angle after the run.</p>
    ${group('360° camera', Object.entries(SELFIE.PROFILES).map(([k, p]) => radio('pole-cam', k, s.on && s.cam === k, p.name, p.note)).join(''))}
    ${s.on ? `<h2>How you hold it</h2>${group('How you hold it', Object.entries(SELFIE.HOLDS).map(([k, h]) => radio('pole-hold', k, s.hold === k, h.name)).join(''))}
    <h2>Hand</h2>${group('Hand', radio('pole-hand', 1, s.hand === 1, 'Left hand') + radio('pole-hand', -1, s.hand === -1, 'Right hand'))}
    <h2>Pole length</h2><label class="poleLen"><input type="range" name="pole-len" min="${SELFIE.LENGTH[0]}" max="${SELFIE.LENGTH[1]}" step=".1" value="${s.len}" aria-label="Pole length"><output id="poleLong">${Math.round(s.len * 100)} cm</output></label>` : ''}`;
}
/* Body shape. Height and build start where the Ski setup puts them and are only saved, and only shown to friends, once they are moved here. */
const bodyAt = k => { const b = S.wear?.body || {}; if (b[k] !== undefined) return b[k]; const r = rider(), g = Math.sqrt(r.kg / (r.cm / 100) ** 2 / 23) - 1, v = k === 'tall' ? (r.cm - 175) / 2.5 : k === 'build' ? g / (g < 0 ? .016 : .034) : 0; return Math.max(-10, Math.min(10, Math.round(v))); };
function bodyRack() {
  const same = o => { const b = S.wear?.body || {}; return WARDROBE.PARTS.every(k => (b[k] ?? null) === (o[k] ?? null)); };
  return `<p class="soft">Shape your rider. Clothes follow, and it never changes how you ride.</p><div class="shapes two" role="group" aria-label="Show"><button data-peel="" aria-pressed="${!peeled}">With clothes</button><button data-peel="1" aria-pressed="${peeled}">Base layer</button></div><h2>Quick shapes</h2><div class="shapes" role="group" aria-label="Quick shapes"><button data-shape="" aria-pressed="${same({})}">My start</button>${Object.entries(WARDROBE.SHAPES).map(([k, o]) => `<button data-shape="${k}" aria-pressed="${same(o)}">${o.name}</button>`).join('')}</div>
    ${Object.entries(WARDROBE.BODY).map(([h, parts]) => `<h2>${h}</h2>${Object.entries(parts).map(([k, [n, lo, hi]]) => `<label class="part"><b>${n}</b><input type="range" name="body-${k}" min="-10" max="10" step="1" value="${bodyAt(k)}"><span aria-hidden="true"><i>${lo}</i><i>${hi}</i></span></label>`).join('')}`).join('')}
    <p class="soft">My start uses the height and weight in your Ski setup. Friends you ride with see the shape you pick, never those numbers.</p>`;
}
function fitText(n) {
  return n === 0 ? 'Regular' : (n < 0 ? 'Tight' : 'Baggy') + ' · ' + Math.abs(n) + '/10';
}
function fitSlider(key, look) {
  const n = look[key] ?? (look.fit === 'baggy' ? 10 : 0);
  const part = key === 'topEase' ? 'Top fit' : 'Pants fit';
  return `<label class="part"><b>${part} <output>${fitText(n)}</output></b><input type="range" name="${key}" aria-label="${part}" aria-valuetext="${fitText(n)}" min="-10" max="10" step="1" value="${n}"><span aria-hidden="true"><i>Tight</i><i>Regular</i><i>Baggy</i></span></label>`;
}
function adjustFit(e) {
  const input = e.target, key = input.name;
  if (key !== 'topEase' && key !== 'legEase') return;
  const n = input.valueAsNumber;
  S.wear = { ...S.wear, [key]: n };
  input.closest('label').querySelector('output').textContent = fitText(n);
  input.setAttribute('aria-valuetext', fitText(n));
  if (e.type === 'change') { clearTimeout(shaping); save(); reshapeMe(); }
  else shaping ||= setTimeout(reshapeMe, Math.min(350, 30 + shapeCost * 2));
}
$('v-me').addEventListener('input', adjustFit);
$('v-me').addEventListener('change', adjustFit);
// The rider changes while you drag, as often as the device can rebuild them.
let shaping = 0, shapeCost = 60;
const reshapeMe = () => { shaping = 0; const t = performance.now(); W?.setMe(rider()); shapeCost = performance.now() - t; };
$('v-me').addEventListener('input', e => { if (!e.target.name?.startsWith('body-')) return; S.wear = { ...S.wear, body: { ...S.wear?.body, [e.target.name.slice(5)]: +e.target.value } }; shaping ||= setTimeout(reshapeMe, Math.min(400, 40 + shapeCost * 2)); });
$('v-me').addEventListener('change', e => { if (!e.target.name?.startsWith('body-')) return; clearTimeout(shaping); save(); reshapeMe(); $('rack').querySelectorAll('[data-shape]').forEach(b => b.setAttribute('aria-pressed', false)); });
$('v-me').addEventListener('click', e => { const b = e.target.closest('[data-shape]'); if (!b) return; const { name, ...o } = WARDROBE.SHAPES[b.dataset.shape] || {}, { body, ...wear } = S.wear || {}; S.wear = name ? { ...wear, body: o } : wear; save(); $('rack').innerHTML = racks(); $('rack').querySelector(`[data-shape="${b.dataset.shape}"]`).focus({ preventScroll: true }); reshapeMe(); });
/* KIOSK is a real clothing line, by the people who make this game. Wearing it here is free. The only way out to the shop is the marked link, in its own tab.
   The shop is asked what is on sale (/api/kiosk), so a piece it has dropped leaves the rack and a new release stops saying "coming soon". */
let onSale = null, shopOpen = null, asked = false;
const RACK = Object.keys(KIOSK.items), SECTIONS = { ktop: 'Tops', khat: 'Hats', kneck: 'Chain' };
function askShop() { if (asked) return; asked = true; fetch('/api/kiosk').then(r => r.ok ? r.json() : null).then(d => { shopOpen = d?.open ?? null; if (d?.sale) onSale = d.sale; else asked = false; if (d && fitting && rail === 'kiosk') $('rack').innerHTML = racks(); }).catch(() => { asked = false; }); }
const soonIn = (id, at) => (onSale ? !onSale[id] : KIOSK.items[id].soon) || !!KIOSK.items[id].ways[at]?.soon;
const saleNote = (id, at) => soonIn(id, at) ? 'Coming soon' : shopOpen === false ? 'The shop opens soon' : 'On sale now';
const shopLink = (id, at, more = '') => `<a class="btn" target="_blank" rel="noopener" href="${KIOSK.shop}/vault?p=${id}&cw=${at}&utm_source=steez&utm_medium=game">See it in the KIOSK shop <span aria-hidden="true">↗</span><span class="sr">${more}, opens a store in a new tab</span></a>`;
/* Merch picks: pieces someone likes, kept with their profile as 'ess-tee.1' (piece, color). A list to come back to, never an order. */
const pieceOf = v => { for (const slot in SECTIONS) { const o = WARDROBE.piece(slot, v); if (o) return { ...o, slot }; } return null; };
const picks = () => [...new Set(Array.isArray(S.picks) ? S.picks : [])].map(v => [v, pieceOf(v)]).filter(([, o]) => o && (!onSale || o.id in onSale)).slice(0, 24);
const pickList = () => { const l = picks(); return l.length ? `<h2>Your picks</h2><ul class="pickList">${l.map(([v, o]) => `<li><i style="--c:${o.way.color}" aria-hidden="true"></i><span><b>${esc(o.name)}</b><small>${esc(o.way.name)}</small><small>${saleNote(o.id, o.at)}</small></span>${shopLink(o.id, o.at, ', ' + esc(o.name))}<button data-pick="${v}" aria-label="Remove ${esc(o.name)}, ${esc(o.way.name)}">Remove</button></li>`).join('')}</ul>` : ''; };
$('v-me').addEventListener('click', e => { const v = e.target.closest('[data-pick]')?.dataset.pick; if (!v || !pieceOf(v)) return; const had = picks().map(([k]) => k), on = !had.includes(v); S.picks = on ? [v, ...had].slice(0, 24) : had.filter(k => k !== v); save(); $('rack').innerHTML = racks(); ($('rack').querySelector(`.kioskCard [data-pick="${v}"]`) || $('rack').querySelector('.pickList button, input:checked'))?.focus({ preventScroll: true }); });
function kioskRack() {
  askShop(); const w = WARDROBE.clean(S.wear), rows = Math.ceil(RACK.length / 8);
  return `<div class="kioskNote"><b>Real clothes from KIOSK</b><p>KIOSK is our own clothing brand. Wearing it here is free. Links marked “shop” open a real store that takes real money, so check with a parent first.</p></div>` + pickList() + Object.entries(SECTIONS).map(([slot, title]) => {
    const on = WARDROBE.piece(slot, w[slot]), list = RACK.filter(id => KIOSK.items[id].slot === KIOSK.SLOTS[slot] && (!onSale || id in onSale || on?.id === id));
    const soon = id => soonIn(id, 0), mine = on && picks().some(([v]) => v === `${on.id}.${on.at}`);
    const card = on ? `<div class="kioskCard" role="group" aria-label="${esc(on.name)}"><b>${esc(on.name)}</b><span class="soft">${esc(on.way.name)}. ${saleNote(on.id, on.at)}</span><div class="cols">${on.ways.map((c, i) => `<label style="--c:${c.color}"><input type="radio" name="kway-${slot}" value="${on.id}.${i}" aria-label="${esc(c.name)}" ${i === on.at ? 'checked' : ''}></label>`).join('')}</div>
      <button data-pick="${on.id}.${on.at}" aria-pressed="${mine}">${mine ? 'In your picks' : 'Add to my picks'}</button>${shopLink(on.id, on.at)}</div>` : '';
    return `<h2>${title}</h2><div class="kits rack" role="group" aria-label="KIOSK ${title.toLowerCase()}"><label><input type="radio" name="k-${slot}" value="" ${on ? '' : 'checked'}><span class="pic none" aria-hidden="true"></span>No KIOSK</label>${list.map(id => { const i = RACK.indexOf(id), o = KIOSK.items[id]; return `<label><input type="radio" name="k-${slot}" value="${id}.0" ${on?.id === id ? 'checked' : ''}><span class="pic" aria-hidden="true" style="background-image:url(kioskrack.webp);background-position:${i % 8 / 7 * 100}% ${Math.floor(i / 8) / (rows - 1) * 100}%"></span>${esc(o.name)}${soon(id) ? '<small>Coming soon</small>' : ''}</label>`; }).join('')}</div>${card}`; }).join('');
}
/* Second Chair, the shop in the lodge. You try things on here or in your wardrobe at home, but you buy them in the shop: walk up to the lodge door at any base.
   It takes the game's own cash (wallet.js), never real money. */
let WALLET = null, inShop = false; const SHELF = Object.keys(LODGE.items);
import('./wallet.js').then(m => { WALLET = m; }).catch(e => console.warn(e));
const undress = slot => ({ gtop: { ktop: 1 }, ghat: { khat: 1 } }[slot] || {});
const shelfTile = (slot, id, on) => { const rows = Math.ceil(SHELF.length / 8), i = SHELF.indexOf(id), g = LODGE.items[id]; return `<label><input type="radio" name="g-${slot}" value="${id}" ${on === id ? 'checked' : ''}><span class="pic" aria-hidden="true" style="background-image:url(lodge.webp);background-position:${i % 8 / 7 * 100}% ${Math.floor(i / 8) / (rows - 1) * 100}%"></span>${esc(g.name)}<small>${WALLET?.owns('gear:' + id) ? 'Yours' : g.rare ? 'Rare find' : g.price === null ? /^(Hidden|You find)/.test(g.how) ? 'Hidden' : 'A gift' : '$' + g.price}</small></label>`; };
// What you bought or found, next to the free things of the same kind, so the whole wardrobe is in one place.
const MOREGEAR = { hat: ['ghat', 'Hats and masks you found or bought', 'More hats and funny masks are for sale at the lodge. Rare ones are hidden on the mountains.'], face: ['geyes', 'Glasses and goggles you found or bought', 'More glasses are for sale at the lodge. Rare ones are hidden on the mountains.'], hands: ['ghands', 'Gloves you found', 'Lost mittens and rare gloves are hidden on the mountains.'] };
function ownRack(rail) {
  if (!MOREGEAR[rail]) return ''; const [slot, title, more] = MOREGEAR[rail], on = WARDROBE.clean(S.wear)[slot] || '', mine = SHELF.filter(id => LODGE.items[id].slot === LODGE.SLOTS[slot] && WALLET?.owns('gear:' + id));
  return (mine.length ? `<h2>${title}</h2><div class="kits rack" role="group" aria-label="${title}"><label><input type="radio" name="g-${slot}" value="" ${on ? '' : 'checked'}><span class="pic none" aria-hidden="true"></span>None</label>${mine.map(id => shelfTile(slot, id, on)).join('')}</div>` : '') + `<p class="soft">${more}</p>`;
}
function lodgeRack() {
  const cash = WALLET?.cash() || 0, worn = WARDROBE.clean(S.wear);
  return `<div class="kioskNote"><b>${inShop ? `${LODGE.keeper}: “Try on whatever you like.”` : 'The gear shop in the lodge'}</b><p>You have <b>$${cash}</b>. ${inShop ? 'You earn more by finishing runs.' : 'Try anything on here. To buy it, take off your skis at the bottom of any mountain and walk to the lodge door.'} This is game cash, never real money.</p></div>` + Object.entries(LODGE.SECTIONS).map(([slot, title]) => {
    const on = trying[slot] ?? worn[slot] ?? '', o = on && LODGE.items[on], mine = o && WALLET?.owns('gear:' + on);
    const card = o && !mine ? `<div class="kioskCard" role="group" aria-label="${esc(o.name)}"><b>${esc(o.name)}</b><span class="soft">${o.price === null ? esc(o.how) + '.' : inShop ? cash < o.price ? `You need $${o.price - cash} more.` : 'You are trying it on.' : 'You are trying it on. It is sold at the lodge.'}</span>${inShop && o.price !== null ? `<button class="main" data-buy="${on}" ${cash < o.price ? 'disabled' : ''}>Buy for $${o.price}</button>` : ''}</div>` : '';
    return `<h2>${title}</h2><div class="kits rack" role="group" aria-label="${title}"><label><input type="radio" name="g-${slot}" value="" ${on ? '' : 'checked'}><span class="pic none" aria-hidden="true"></span>None</label>${SHELF.filter(id => LODGE.items[id].slot === LODGE.SLOTS[slot]).map(id => shelfTile(slot, id, on)).join('')}</div>${card}`; }).join('');
}
/* The shop you walk round in (shopping.js): what it knows about a piece, and putting it on, back or in your bag. Free KIOSK pieces go straight on. */
const RAIL = Object.entries(KIOSK.items).filter(([, o]) => o.slot === 'top').flatMap(([id, o]) => o.ways.map((w, at) => ({ id, at, v: id + '.' + at, name: o.name, way: w.name })));
const SHELVES = {
  get cash() { return WALLET?.cash() || 0; }, colors: id => KIOSK.items[id].ways.length,
  get rack() { const all = Object.keys(KIOSK.items), rows = Math.ceil(all.length / 8); return RAIL.map(o => { const i = all.indexOf(o.id); return { ...o, pic: `background-image:url(kioskrack.webp);background-position:${i % 8 / 7 * 100}% ${Math.floor(i / 8) / (rows - 1) * 100}%` }; }); },
  look(slot, id) { const o = LODGE.items[id], cash = this.cash; return { name: o.name, price: o.price, mine: !!WALLET?.owns('gear:' + id), worn: (trying[slot] ?? S.wear?.[slot]) === id, short: Math.max(0, o.price - cash) }; },
  wear(slot, id) { if (slot === 'geyes' && id) unmask(); if (slot === 'ktop') { const wear = { ...S.wear }; delete wear.gtop; delete trying.gtop; if (id) wear.ktop = id; else delete wear.ktop; S.wear = wear; if (id && S.scan) S.scan = { ...S.scan, top: '', back: '' }; save(); } else if (!id || WALLET?.owns('gear:' + id)) putOn(slot, id); else trying = { ...trying, [slot]: id }; W?.setMe(rider()); },
  back(slot) { const had = slot ? [slot] : Object.keys(trying), n = had.filter(k => trying[k]).length; for (const k of had) delete trying[k]; if (n) W?.setMe(rider()); return n; },
  buy(slot, id) { const o = LODGE.items[id]; if (!o || o.price === null || !WALLET || WALLET.owns('gear:' + id) || !WALLET.spend(o.price, o.name)) return false; WALLET.own('gear:' + id); putOn(slot, id); W?.setMe(rider()); return true; }
};
// Put on a piece that is yours. What it covers comes off.
function putOn(slot, id) { const wear = { ...S.wear }; for (const k of Object.keys(undress(slot))) delete wear[k]; if (id) wear[slot] = id; else delete wear[slot]; S.wear = wear; const photo = { gtop: { top: '', back: '' }, ghat: { hat: '' }, gdeck: { ski: '', board: '' } }[slot]; if (id && photo) S.scan = { ...S.scan, ...photo }; delete trying[slot]; save(); }
// A mask over the whole head hides your eyes, so picking glasses takes it off.
const unmask = () => { for (const o of [trying, S.wear || {}]) if (o.ghat && LODGE.items[o.ghat]?.over) { if (o === trying) delete trying.ghat; else { S.wear = { ...S.wear }; delete S.wear.ghat; save(); } } };
const redoRack = sel => { $('rack').innerHTML = racks(); $('rack').querySelector(sel)?.focus({ preventScroll: true }); };
$('v-me').addEventListener('change', e => { const m = /^g-(g\w+)$/.exec(e.target.name); if (!m) return; const slot = m[1], id = e.target.value; if (slot === 'geyes' && id) unmask(); if (!id || WALLET?.owns('gear:' + id)) putOn(slot, id); else trying = { ...trying, [slot]: id };
  W?.setMe(rider()); W?.focus({ gtop: '', geyes: 'head', ghat: 'head', gdeck: 'feet', ghands: 'hands' }[slot]); redoRack(`[name="${e.target.name}"]:checked`); });
$('v-me').addEventListener('click', e => { const id = e.target.closest('[data-buy]')?.dataset.buy, o = id && LODGE.items[id]; if (!o || !inShop || o.price === null || WALLET.owns('gear:' + id) || !WALLET.spend(o.price, o.name)) return;
  WALLET.own('gear:' + id); const slot = Object.keys(LODGE.SLOTS).find(k => LODGE.SLOTS[k] === o.slot); putOn(slot, id); W?.setMe(rider()); redoRack(`[name="g-${slot}"]:checked`); });
$('v-me').addEventListener('click', e => { const b = e.target.closest('[data-peel]'); if (!b) return; peeled = !!b.dataset.peel; $('rack').querySelectorAll('[data-peel]').forEach(x => x.setAttribute('aria-pressed', x === b)); W?.setMe(rider()); });
// One switch for the whole wardrobe: it stays on when the outfit changes.
const zipRow = look => `<h2>Jacket</h2><div class="shapes two" role="group" aria-label="Jacket"><button data-zip="" aria-pressed="${!look.open}">Zipped up</button><button data-zip="1" aria-pressed="${!!look.open}">Open jacket</button></div><p class="soft">An open jacket flaps behind you as you ride.</p>`;
$('v-me').addEventListener('click', e => { const b = e.target.closest('[data-zip]'); if (!b) return; const { open, ...wear } = S.wear || {}; S.wear = b.dataset.zip ? { ...wear, open: true } : wear; save(); W?.setMe(rider()); redoRack(`[data-zip="${b.dataset.zip}"]`); });
/* Boots and bindings. The pieces are part of the outfit, so friends see them. How stiff they are is only yours, and only changes your ride. */
let undone = false;
const FITS = { ski: { flex: ['Boot flex', 'Soft', 'Stiff', '', 'The number on the cuff. Around 60 to 80 is made for learning, 85 to 100 for riding everywhere, over 105 for riding hard.'], lean: ['Forward lean', 'Upright', 'Forward', '°', 'How far the cuff tips your shins over your toes.'] },
  board: { flex: ['Boot flex', 'Soft', 'Stiff', ' / 10', ''], bind: ['Binding flex', 'Soft', 'Stiff', ' / 10', 'Soft bends with you in the park, stiff answers faster at speed. Boots and bindings work best about as stiff as each other.'], lean: ['Highback lean', 'Upright', 'Forward', '°', 'More lean puts you on your heel edge sooner.'] } };
const fitBars = () => { const F = SHAPE.FIT, f = F.fitted(lookOf(S), S.mount?.[S.sport], S.sport === 'board').ride || {}; return Object.entries({ hold: 'Edge grip', quick: 'Quick turns', pop: 'Pop', butters: 'Butters', landing: 'Forgiving' }).map(([k, n]) => { const v = Math.round(Math.max(5, Math.min(95, 50 + ((f[k] ?? 1) - 1) * 300))); return `<div><span>${n}</span><span class="num">${v}</span><i style="--v:${v}%"></i></div>`; }).join(''); };
function bootRack(look, tile, tiles) {
  if (!SHAPE) return '<p class="soft">Getting your boots…</p>'; const F = SHAPE.FIT, k = S.sport === 'board' ? 'board' : 'ski', set = F.setOf(S.mount?.[k], k === 'board'), kinds = F.kindsOf(look, k === 'board'), [a, b] = F.KEYS[k];
  const rack = (slot, on, list, tint, label) => `<h2>${WARDROBE.SLOTS[slot].name}</h2>${tiles(WARDROBE.SLOTS[slot].name, Object.keys(WARDROBE.SLOTS[slot].items).map(id => tile('radio', 'w-' + slot, id, id === on, slot + '-' + id, WARDROBE.SLOTS[slot].items[id])).join(''))}<p class="soft">${list[on].note}</p>${swatches(tint, label, look[tint] || look.ink)}`;
  return `<div class="shapes two" role="group" aria-label="Boots and bindings"><button data-undo="" aria-pressed="${!undone}">Clipped in</button><button data-undo="1" aria-pressed="${undone}">Opened up</button></div><p class="soft">Shown without pants here, so you can see all of them.</p>` + rack(a, kinds.boot, F.BOOTS[k], 'boots', 'Boot color') + rack(b, kinds.bind, F.BINDS[k], 'binds', 'Binding color')
    + `<h2>How they are set</h2>${Object.entries(FITS[k]).map(([n, [name, lo, hi, unit, note]]) => `<label class="part"><b>${name} <output>${set[n]}${unit}</output></b><input type="range" name="fit-${n}" min="${F.DIALS[k][n][0]}" max="${F.DIALS[k][n][1]}" step="${n === 'flex' && k === 'ski' ? 5 : 1}" value="${set[n]}" data-unit="${unit}"><span aria-hidden="true"><i>${lo}</i><i>${hi}</i></span></label>${note ? `<p class="soft">${note}</p>` : ''}`).join('')}
    <h2>How they ride</h2><div class="stats" id="fitBars">${fitBars()}</div><p class="soft">50 is the standard pair. These are estimates for the game. ${k === 'ski' ? 'When a ski lets go is set by your DIN, in the Rider menu.' : 'Stance width and angles are in <a href="#rig">My board</a>.'} Lessons ride the same for everyone.</p>`;
}
let fitWait = 0; $('v-me').addEventListener('input', e => { const m = /^fit-(\w+)$/.exec(e.target.name); if (!m) return; const k = S.sport === 'board' ? 'board' : 'ski'; S.mount = { ...S.mount, [k]: { ...S.mount?.[k], [m[1]]: +e.target.value } }; save(); e.target.closest('label').querySelector('output').textContent = e.target.value + e.target.dataset.unit; $('fitBars').innerHTML = fitBars(); clearTimeout(fitWait); fitWait = setTimeout(() => W?.setMe(rider()), 150); });
$('v-me').addEventListener('click', e => { if (e.target.closest('[data-boots]')) rail = 'boots'; const b = e.target.closest('[data-undo]'); if (!b) return; undone = !!b.dataset.undo; $('rack').querySelectorAll('[data-undo]').forEach(x => x.setAttribute('aria-pressed', x === b)); W?.openUp(undone); });
// Haircuts, in three groups. Every cut is there for every rider.
const CUTS = [['Short cuts and fades', ['crop', 'buzz', 'fade', 'skinfade', 'waves', 'curls', 'flattop', 'afro', 'twists', 'cornrows', 'slick', 'topknot', 'bald']], ['Longer hair', ['curtains', 'shag', 'mullet', 'locs', 'long', 'wavy', 'bob', 'fringe', 'pony', 'highpony', 'braids', 'boxbraids', 'spacebuns', 'puffs']], ['Wacky hair', ['mohawk', 'liberty', 'shock', 'palm', 'bowl', 'bolt', 'rattail', 'clown']]];
const pair = (key, label, on, no, yes) => `<h2>${label}</h2><div class="shapes two" role="group" aria-label="${label}"><button data-hair="${key}" data-to="" aria-pressed="${!on}">${no}</button><button data-hair="${key}" data-to="1" aria-pressed="${!!on}">${yes}</button></div>`;
const hairRack = (look, tiles, tile) => `<div class="shapes two" role="group" aria-label="Show"><button data-hair="off" data-to="1" aria-pressed="${hatOff}">Hat off</button><button data-hair="off" data-to="" aria-pressed="${!hatOff}">Hat on</button></div>` + swatches('hair', 'Hair color', look.hair || '#2a1d16')
  + pair('wisps', 'Two strands in front', look.wisps, 'No strands', 'Two strands') + '<p class="soft">They come out from under your helmet or hat and hang down past your face mask.</p>' + pair('tuck', 'Under a helmet or hat', look.tuck, 'Let it hang out', 'All tucked in') + CUTS.map(([n, l]) => `<h2>${n}</h2>` + tiles(n, l.map(k => tile('radio', 'w-style', k, look.style === k, 'style-' + k, WARDROBE.SLOTS.style.items[k])).join(''))).join('');
$('v-me').addEventListener('click', e => { const b = e.target.closest('[data-hair]'); if (!b) return; const k = b.dataset.hair, on = !!b.dataset.to; if (k === 'off') hatOff = on; else { const { [k]: _, ...wear } = S.wear || {}; S.wear = on ? { ...wear, [k]: true } : wear; if (k === 'tuck') hatOff = false; save(); } W?.setMe(rider()); redoRack(`[data-hair="${k}"][data-to="${b.dataset.to}"]`); });
function racks() {
  const look = lookOf(S), tile = (type, name, v, on, pic, text) => `<label><input type="${type}" name="${name}" value="${v}" ${on ? 'checked' : ''}>${picture(pic)}${text}</label>`, tiles = (l, h) => `<div class="kits rack" role="group" aria-label="${l}">${h}</div>`;
  if (rail === 'boots') return bootRack(look, tile, tiles);
  if (rail === 'camera') return poleRack(); if (rail === 'body') return bodyRack(); if (rail === 'hair') return hairRack(look, tiles, tile);
  if (rail === 'kiosk') return kioskRack(); if (rail === 'lodge') return lodgeRack();
  if (rail === 'kit') return SCAN.rack('') + zipRow(look) + tiles('Skins', Object.entries(KITS).filter(([k]) => k !== 'plain' || S.kit === 'plain').map(([k, o]) => tile('radio', 'w-kit', k, S.kit === k, 'kit-' + k, o.name)).join('')) + swatches('skin', 'Skin tone', look.skin);
  if (rail === 'extras') return tiles('Extras', Object.entries(WARDROBE.EXTRAS).map(([k, n]) => tile('checkbox', 'w-extras', k, look.extras.includes(k), 'extra-' + k, n)).join('')) + swatches('trim', 'Extras color', look.trim) + (look.extras.includes('boombox') ? '<h2>Carry the boombox</h2><div class="kits" role="group" aria-label="Carry the boombox">' + [['low', 'In the hand'], ['high', 'On the shoulder']].map(([k, n]) => `<label><input type="radio" name="w-boom" value="${k}" ${(look.boom || 'low') === k ? 'checked' : ''}>${n}</label>`).join('') + '</div><p class="soft">One hand has the boombox, so grabs and both poles go to the other. It stays home while you film with a camera or phone in your hand.</p>' : '') + '<p class="soft">Wear as many as you like.</p>';
  return SCAN.rack(rail) + (rail === 'cut' ? zipRow(look) + fitSlider('topEase', look) : rail === 'legs' ? fitSlider('legEase', look) : '') + (rail === 'cut' && (look.open || /vest$/.test(look.cut)) ? ['cut', 'fit', 'beneath'] : ALSO[rail] || [rail]).filter(s => s !== 'fit').map(s => { const o = WARDROBE.SLOTS[s]; return (ALSO[rail] || s === 'beneath' ? `<h2>${o.name}</h2>` : '') + tiles(o.name, Object.entries(o.items).map(([k, n]) => tile('radio', 'w-' + s, k, (s === 'cut' && look.under && look[s] === 'knit' ? 'tee' : look[s]) === k, (s === 'art' && S.sport === 'board' ? 'board' : s) + '-' + k, n)).join('')) + (o.tint ? swatches(o.tint, { helmet: 'Hat color', jacket: 'Top color', inner: 'Color underneath', pants: 'Pants color', deck: 'Base color', lens: 'Lens color', mitts: 'Glove color', skin: 'Skin tone', mask: 'Neck tube color' }[o.tint], look[o.tint]) : '') + (s === 'eyes' ? swatches('frame', 'Frame color', look.frame) : ''); }).join('') + (rail === 'hat' ? '<p class="soft">On real snow, wear a helmet.</p>' : '') + ownRack(rail);
}
function drawWardrobe() {
  $('v-me').innerHTML = `${gearTop('gear')}<details class="trailChoices"${inShop ? ' hidden' : ''}><summary>Wardrobe · ${RAILS[rail]}</summary><div class="railGrid" role="group" aria-label="Wardrobe sections">${Object.entries(RAILS).filter(([k]) => !['camera', 'boots'].includes(k) || !SQUAD?.as).map(([k, n]) => `<button data-rail="${k}" aria-pressed="${k === rail}">${n}</button>`).join('')}</div></details><div id="rack">${racks()}</div>`;
  aimFit();
}
const SCAN = makeScan({ esc, S: () => S, look: () => lookOf(S), slots: WARDROBE.SLOTS, owner: () => ACCOUNT.owner() || '', sheet: h => openSheet(h), close: () => shut(),
  wear({ top = {}, wear = {}, scan }) { Object.assign(S, top); S.wear = { ...S.wear, ...wear }; S.scan = { ...S.scan, ...scan }; if (scan?.top || scan?.back) delete S.wear.ktop; if (scan?.hat) delete S.wear.khat; /* a photo takes the KIOSK piece off */ save(); W?.setMe(rider()); },
  redraw(to) { if (to) rail = to; if (fitting) drawWardrobe(); else if (to) location.hash = 'gear'; } });
// The skis or board they really ride (rig.js). The sizes live with the rest of their gear; friends are only told which kind it is.
let RIG = null, SHAPE = null; const rigUp = () => RIG = SHAPE.makeRig({ esc, el: () => $('v-me'), top: () => gearTop('rig'), sport: () => S.sport, body: () => (gear().inches || 68.9) * .0254, load: gear,
  keep(g, tag) { try { localStorage.setItem(GEARKEY, JSON.stringify(g)); } catch {} const { ride, ...wear } = S.wear || {}; S.wear = tag ? { ...wear, ride: tag } : wear; if (S.sport === 'board') S.boardLen = g.board?.len || S.boardLen; save(); clearTimeout(rigWait); rigWait = setTimeout(() => W?.setMe(rider()), 120); },
  rare: { mine: () => !!WALLET?.owns(LODGE.mono.id), cash: () => WALLET?.cash() || 0, price: LODGE.mono.price, how: LODGE.mono.how, buy: () => !!WALLET && !WALLET.owns(LODGE.mono.id) && WALLET.spend(LODGE.mono.price, LODGE.mono.name) !== false && (WALLET.own(LODGE.mono.id), true) },
  open: { ride() { location.hash = 'ride'; }, sport(s) { S.sport = s; const { ride, ...wear } = S.wear || {}, tag = SHAPE.tagOf(SHAPE.setupOf(gear(), s === 'board')); S.wear = tag ? { ...wear, ride: tag } : wear; save(); W?.setMe(rider()); } } });
let rigWait = 0; import('./rig.js').then(m => { SHAPE = m; rigUp(); if (rigging || rail === 'boots') draw.me(); if (W) W.setMe(rider()); }).catch(e => console.warn(e)); for (const [on, f] of [['click', 'click'], ['input', 'input'], ['change', 'done']]) $('v-me').addEventListener(on, e => { if (rigging) RIG?.[f](e); });
// The ski setup is gear.html shown in the same panel. It is as tall as its content, so the page scrolls like the wardrobe does.
function drawSetup() {
  if ($('setupFrame')) return;
  $('v-me').innerHTML = `${gearTop('setup')}<div class="chips setupBar" role="group" aria-label="Ski setup sections">${[['top', 'DIN <b id="setupDin"></b>'], ['gear', 'Setup'], ['why', 'Why'], ['photos', 'Photos'], ['set', 'Set it']].map(([k, n], i) => `<button data-part="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div><iframe id="setupFrame" src="/gear.html?in=1" title="Ski setup and DIN" scrolling="no"></iframe>`;
  const f = $('setupFrame'); f.onload = () => {
    const d = f.contentDocument, z = d.getElementById('miniZ'), fit = () => { f.style.height = d.body.offsetHeight + 'px'; }, din = () => { $('setupDin').textContent = z.textContent; };
    fit(); din(); new f.contentWindow.ResizeObserver(fit).observe(d.body); new f.contentWindow.MutationObserver(() => $('setupDin') && din()).observe(z, { childList: true, characterData: true, subtree: true });
  };
  aimFit();
}
const setupPart = k => $('setupFrame')?.contentDocument?.getElementById(k), setupTop = k => $('setupFrame').getBoundingClientRect().top + setupPart(k).offsetTop - $('v-me').querySelector('.setupBar').offsetHeight;
$('v-me').addEventListener('click', e => { const b = e.target.closest('[data-part]'); if (b && setupPart(b.dataset.part)) scrollTo({ top: b.dataset.part === 'top' ? 0 : scrollY + setupTop(b.dataset.part), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
addEventListener('scroll', () => { if (!tuning || !setupPart('set')) return; const all = [...$('v-me').querySelectorAll('[data-part]')], end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4, on = end ? all.at(-1) : all.filter((b, i) => !i || setupTop(b.dataset.part) < 90).at(-1); all.forEach(b => b.setAttribute('aria-pressed', b === on)); }, { passive: true });
const aimFit = () => W?.focus(rigging ? 'feet' : !fitting ? '' : ['hat', 'face', 'hair'].includes(rail) ? 'head' : rail === 'boots' ? 'boots' : rail === 'art' ? 'feet' : rail === 'hands' ? 'hands' : '');
$('v-me').addEventListener('click', e => { const b = e.target.closest('[data-rail]'); if (!b) return; const was = rail; rail = b.dataset.rail; if (undone && rail !== 'boots') { undone = false; W?.openUp(false); } if (was === 'lodge' && Object.keys(trying).length) { trying = {}; W?.setMe(rider()); } if (was !== rail && (peeled && (was === 'body' || rail === 'body') || hatOff && (was === 'hair' || rail === 'hair') || was === 'boots' || rail === 'boots')) W?.setMe(rider()); $('v-me').querySelectorAll('[data-rail]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('rack').innerHTML = racks(); aimFit();
  const picker = b.closest('details'), label = picker.querySelector('summary');
  label.textContent = 'Wardrobe · ' + RAILS[rail];
  picker.open = false;
  label.focus({ preventScroll: true });
  label.scrollIntoView({ block: 'nearest' });
});
$('v-me').addEventListener('input', e => { if (e.target.name === 'pole-len') $('poleLong').textContent = Math.round(e.target.value * 100) + ' cm'; });
$('v-me').addEventListener('change', e => { const { name, value } = e.target; if (name.startsWith('pole-') || name === 'cell-shot') { SET[{ 'cell-shot': 'cellShot', 'pole-cam': 'selfie', 'pole-hold': 'poleHold', 'pole-hand': 'poleHand', 'pole-len': 'poleLen' }[name]](value); if (name === 'pole-cam') $('rack').innerHTML = racks(); return; } if (/^k(way)?-/.test(name)) { // put on, or taken off, on its own: the rest of the outfit stays
    const slot = name.split('-')[1], wear = { ...S.wear }; if (value) { wear[slot] = value; delete wear[{ ktop: 'gtop', khat: 'ghat' }[slot]]; } else delete wear[slot]; S.wear = wear; if (value) S.scan = { ...S.scan, ...{ ktop: { top: '', back: '' }, khat: { hat: '' } }[slot] }; /* the shop's print, not a photo */ save(); W?.setMe(rider()); $('rack').innerHTML = kioskRack(); $('rack').querySelector(`[name="${name}"]:checked`)?.focus({ preventScroll: true }); return; }
  if (!/^(w|tint)-/.test(name)) return; const [kind, k] = name.split('-');
  if (name === 'w-kit') Object.assign(S, pickWear(KITS[value]), { kit: value, scan: {}, wear: Object.fromEntries(['topEase', 'legEase', 'head', 'body', 'open', 'ride', 'style', 'hair', 'wisps', 'tuck', 'skiboot', 'skibind', 'boardboot', 'boardbind'].filter(k => S.wear?.[k] !== undefined).map(k => [k, S.wear[k]])) } /* a new outfit, the same face and body, and a jacket worn open stays open */);
  else if (name === 'w-extras') S.wear = { ...S.wear, extras: [...$('rack').querySelectorAll('[name=w-extras]:checked')].map(x => x.value) }, value === 'boombox' && ($('rack').innerHTML = racks(), $('rack').querySelector('[value=boombox]')?.focus({ preventScroll: true }));
  else if (kind === 'w' || ['deck', 'lens', 'frame', 'mitts', 'trim', 'mask', 'inner', 'hair', 'boots', 'binds'].includes(k)) S.wear = { ...S.wear, [k]: value };
  if (/^w-(ski|board)(boot|bind)$/.test(name)) { S.wear = SHAPE.FIT.pair(S.wear, k); redoRack(`[name="${name}"]:checked`); } // step-in boots and bindings come together
  else S[k] = value;
  if (name === 'w-art' && WARDROBE.GROUND[value]) { S.wear.deck = WARDROBE.GROUND[value]; $('rack').innerHTML = racks(); $('rack').querySelector('[name=w-art]:checked')?.focus({ preventScroll: true }); } // a painted graphic starts in its own colors
  if (name === 'w-art' && S.scan?.[S.sport]) { S.scan = { ...S.scan, [S.sport]: '' }; $('rack').innerHTML = racks(); $('rack').querySelector('[name=w-art]:checked')?.focus(); } // a drawn graphic instead of the photo
  if (name === 'w-eyes') unmask();
  // Picking another top, hat or color takes the KIOSK one off, since its colors are the shop's own.
  const shelf = { 'w-cut': 'gtop', 'tint-jacket': 'gtop', 'w-hat': 'ghat', 'tint-helmet': 'ghat', 'w-eyes': 'geyes', 'tint-lens': 'geyes', 'tint-frame': 'geyes', 'w-art': 'gdeck', 'tint-deck': 'gdeck', 'w-hands': 'ghands', 'tint-mitts': 'ghands' }[name]; if (shelf && S.wear?.[shelf]) { S.wear = { ...S.wear }; delete S.wear[shelf]; $('rack').innerHTML = racks(); $('rack').querySelector(`[name="${name}"]:checked`)?.focus({ preventScroll: true }); }
  const gone = { 'w-cut': 'ktop', 'tint-jacket': 'ktop', 'w-hat': 'khat', 'tint-helmet': 'khat' }[name]; if (gone && S.wear?.[gone]) { S.wear = { ...S.wear }; delete S.wear[gone]; $('rack').innerHTML = racks(); $('rack').querySelector(`[name="${name}"]:checked`)?.focus({ preventScroll: true }); }
  if (name === 'w-extras' && S.wear.kneck) { if (!S.wear.extras.includes('chain')) delete S.wear.kneck; else S.wear.extras = S.wear.extras.filter(x => x !== 'chain'); }
  if (name === 'w-cut') redoRack(`[name="w-cut"]:checked`); // a vest shows what is worn underneath
  save(); W?.setMe(rider()); });
const stats = (sport, status) => `<div class="stats">${TRICKS.attributes(sport, status).map(([a, v]) => `<div><span>${a}</span><span class="num">${v}</span><i style="--v:${v}%"></i></div>`).join('')}</div>`;
function drawGuest() { // someone's public profile
  const u = guest, h = guestH; if (!u) { $('v-u').innerHTML = `<p class="soft" role="status">${u === null ? 'Loading…' : u === false ? 'This profile is private or doesn’t exist.' : 'No connection. Try again when you have signal.'}</p>`; return; }
  const landed = all.filter(t => t.sport === u.sport && u.status[t.id] === 2).sort((a, b) => b.level - a.level), l = TRICKS.levelOf(u.sport, DISCS[u.disc] ? u.disc : 'all', u.status), kit = (...k) => k.map(x => u.gear[x]).filter(Boolean).join(' '), rows = u.sport === 'ski' ? [['Skis', kit('skiBrand', 'skiModel', 'skiYear')], ['Boots', kit('bootBrand', 'bootModel', 'bootYear')]].filter(r => r[1]) : [];
  $('v-u').innerHTML = `<h1 translate="no"${FLAGS.attr(u.look?.flag)}>${esc(u.name || h)}</h1><p class="soft">@${esc(u.handle)}. ${u.sport === 'ski' ? 'Skier' : 'Snowboarder'}${l ? ', ' + LEVELS[l].toLowerCase() : ''}</p>${stats(u.sport, u.status)}<h2>Bag of tricks</h2>${landed.length ? `<div class="pills">${landed.map(t => `<button data-open="${t.id}">${t.name}</button>`).join('')}</div>` : '<p class="soft">Nothing landed yet.</p>'}${u.clips?.length ? `<h2>Clips</h2>${clipGrid(u.clips.map(online))}` : ''}${rows.length ? `<h2>Setup</h2><dl class="facts">${rows.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}${SAFETY.profile()}`; }
function openGuest(h) { guest = null; guestH = h; ACCOUNT.profile(h).then(r => r.ok ? r : r.status === 404 ? false : undefined, () => undefined).then(r => { if (guestH !== h) return; guest = r; if (view === 'u') { drawGuest(); redraw(); } }); }
const draw = { start: () => SCHOOL.drawStart(), learn: () => SCHOOL.drawLearn(), ride: drawRide, replay: () => {}, tricks: drawTricks, trick: drawTrick, me: drawMe, u: drawGuest };
function route() { if(location.hash!=='#ride'){if(BUILD?.on)BUILD.stop();if(REALM?.on)REALM.stop();}if(view==='ride')clearPads(); if(PARTY.on&&location.hash!=='#ride')PARTY.leave();if(camPanel.open){camResume=false;camPanel.hide();} if (/^#signin=/.test(location.hash) && view) return ACCOUNT.boot(); step=-1;
  // Someone new sees the welcome first, unless they followed a link to one trick, a profile or a friend.
  if (!S.intro && /^(#ride|#tricks|#start|)$/.test(location.hash) && !/^#(join|ghost|rider|park|world|pal)-/.test(came)) { if (location.hash !== '#start') { history.replaceState(null, '', '#start'); } }
  const lesson = location.hash.match(/^#(?:lesson-(\w+)|(practice-[\w-]+|run-\w+))$/)?.slice(1).find(Boolean);if (!lesson) SCHOOL.leave();
  $('timeline').value=0;
  document.querySelectorAll('[data-cam]').forEach(b=>b.setAttribute('aria-pressed','false'));
  $('legend').hidden=true;document.body.classList.remove('tallStudy');document.querySelector('[data-cam=tall]').textContent='Tall';
  const direct=location.hash.startsWith('#pov-');
  const wasGear = fitting + tuning * 2 + rigging * 4; tuning = location.hash === '#setup'; rigging = location.hash === '#rig'; fitting = /^#(gear|wardrobe|merch)$/.test(location.hash); if (location.hash === '#merch') rail = 'kiosk'; coloring = location.hash === '#colors'; document.body.classList.toggle('fitting', fitting || rigging); if (!fitting) { if (inShop) { inShop = false; rail = 'kit'; } if (Object.keys(trying).length) { trying = {}; W?.setMe(rider()); } } if (peeled && !fitting) { peeled = false; W?.setMe(rider()); } if (undone && !fitting) { undone = false; W?.openUp(false); } if (!fitting !== !(wasGear & 1) && ['hair', 'boots'].includes(rail)) W?.setMe(rider());
  const was = view, h = location.hash.slice(1).replace(/^pov-/,'t-'), t = h.startsWith('t-') && byId[h.slice(2)]; trickId = t ? t.id : trickId; const v = t ? 'trick' : lesson ? 'ride' : fitting || tuning || rigging || coloring ? 'me' : /^u-[a-z0-9_]+$/i.test(h) ? 'u' : ['start', 'learn', 'ride', 'tricks', 'me', 'replay'].includes(h) ? h : 'tricks', same = v === view; view = v; document.body.dataset.view = v; $('over').hidden = v !== 'replay'; if (was === 'ride' && !same) W?.record(false); if (v === 'replay') watched = true; if (v === 'replay' && was === 'ride') setPaused(true); if (was === 'replay' && !same) { STUDIO.close(); W?.setMe(rider()); } if (v === 'u' && (was !== 'u' || guestH !== h.slice(2))) openGuest(h.slice(2)); if (W && (was === 'u') !== (v === 'u')) W.setMe(rider());
  if (SQUAD?.as && (v === 'ride' || v === 'replay' ? !!lesson || SQUAD.kitting : !fitting)) SQUAD.me();
  holdStill();
  showEye(!!t&&direct);
  if(W&&studyFit&&(was==='trick')!==(v==='trick'))W.setMe(rider());
  if (t && t.sport !== S.sport) { S.sport = t.sport; save(); if (W) W.setMe(rider()); } draw[v](); teach(direct);
  document.querySelectorAll('.dock a').forEach(a => a.getAttribute('href') === '#' + (coloring ? 'colors' : fitting || tuning || rigging ? 'me' : v === 'trick' || v === 'learn' ? 'tricks' : v === 'u' ? '' : v) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); if (!same || t || fitting + tuning * 2 + rigging * 4 !== wasGear) scrollTo(0, v === 'tricks' ? route.y || 0 : 0); $('slow').setAttribute('aria-pressed', false); if (v === 'ride' && !lesson && W && (borrowed || W.currentRun() === 'academy') && W.currentRun() !== homeRun()) { borrowed = false; paused = false; goRun(homeRun()); } sync3d(); if (lesson) SCHOOL.begin(lesson); }
addEventListener('scroll', () => { if (view === 'tricks') route.y = scrollY; }, { passive: true });

function redrawAll() { W?.circle(spinPace()); spinShown();
  readSetups(); COLORS.show(S.colors);
  if (!view) return;
  if (view === 'trick') S.sport = byId[trickId].sport;
  draw[view]();
  redraw();
}

/* ---------- sheets ---------- */
// The first button would get a focus ring after a tap, so the sheet itself takes the focus unless someone is using Tab.
const sheet = $('sheet'), openSheet = h => { sheet.innerHTML = h; if (sheet.open) return; sheet.showModal(); if (!tabbed && document.activeElement?.tagName === 'BUTTON') sheet.focus({ preventScroll: true }); }, shut = () => sheet.close();
sheet.addEventListener('close', () => sheet.innerHTML = ''); sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-shut]')) shut(); });
function botSheet(i) { const b = SQUAD?.now(SQUADS.CREW[i]) || BOTS[i]; openSheet(`<h2>${b.name}</h2><p class="soft">Robot ${b.sport === 'ski' ? 'skier' : 'snowboarder'}. Not a real person.</p><h3 style="margin:16px 0 8px">Bag of tricks</h3><div class="pills">${b.ids.map(k => `<button data-open="${k}">${byId[k].name}</button>`).join('')}</div><p><button data-shut class="main">Close</button></p>`); }
const COL = { boots: ['#d9d6cc', '#17191c', '#8a6f4d', '#c8432b', '#35a7c9', '#3a463f', '#e9edfb', '#f3c62f'], binds: ['#17191c', '#f2f1ec', '#c8432b', '#f3c62f', '#35a7c9', '#7cc043', '#e8447a', '#aeb4b8'], inner: ['#ece8dc', '#1c1c20', '#8d8f92', '#b9452f', '#33424f', '#4b523c', '#d99a1c', '#5f7fa8'], jacket: ['#3a463f', '#b9a078', '#4a2436', '#d3372f', '#d99a1c', '#5f7fa8', '#f1f1ee', '#1c1c20'], pants: ['#8b8673', '#1c1c20', '#1d2138', '#6d5a45', '#d8632b', '#8d7bb0', '#e9e6dc', '#59605c'], helmet: ['#2a2e2c', '#edeae3', '#17181a', '#c8432b', '#6f7f57', '#7fa9c9'], deck: ['#c8432b', '#f4f4f2', '#141517', '#f3c62f', '#35a7c9', '#7cc043', '#e8447a', '#3b2f78'], lens: ['#ff7a1f', '#e33b2f', '#a0389a', '#4aa3d8', '#58b04a', '#e8b23a', '#c9ced2', '#24282c'], frame: ['#17181a', '#f2f1ec', '#d9a62a', '#c8d0d6', '#7a4a2a', '#e2322f', '#ff4fa3', '#25d0ff', '#7cc043'], mitts: ['#17191a', '#f1f1ee', '#b98a4a', '#7a4a2a', '#c8432b', '#35a7c9', '#7cc043', '#e8447a'], mask: ['#17191a', '#f1f1ee', '#c8432b', '#3a463f', '#35a7c9', '#e8b23a', '#2b2433', '#8a8f94'], trim: ['#c8432b', '#17191a', '#f1f1ee', '#f3c62f', '#35a7c9', '#7cc043', '#e8447a', '#3b2f78'], hair: ['#17110f', '#2a1d16', '#5a3620', '#8a5a30', '#a8481f', '#c9a25e', '#e8dcc0', '#8d8f92', '#e8447a', '#7b4fd0', '#2f8fd8', '#4fb84a', '#d3372f'], skin: ['#f0cbb0', '#e0ac86', '#c98d62', '#a06a45', '#7b4d32', '#54331f'] };
function editSheet() {
  const g = gear(), first = !S.ready, seen = mine(g, 'lb', 'kg', 'ft', 'inch', 'cm'), lb = seen && g.lb ? Math.round(g.lb) : '', inch = seen && g.inches ? g.inches : null, sel = (id, v, o) => `<select id="${id}">${Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  openSheet(`<form id="edit"><h2>${first ? 'Make your rider' : 'Edit your rider'}</h2>${first ? '<p class="soft">You can change all of this later. <button type="button" class="back" data-signin>I have an account</button></p>' : ''}<div class="form">
  <label class="full">Name<input id="e-name" maxlength="24" autocomplete="off" value="${esc(S.name)}"></label>
  <label>I ride<span>${sel('e-sport', S.sport, { ski: 'Skis', board: 'Snowboard' })}</span></label><label>Focus<span>${sel('e-disc', S.disc, DISCS)}</span></label>
  <div><span class="lab">Height</span><div class="pair" style="margin-top:5px"><input id="e-ft" aria-label="Feet" placeholder="ft" inputmode="numeric" value="${inch ? Math.floor(inch / 12) : ''}"><input id="e-in" aria-label="Inches" placeholder="in" inputmode="decimal" value="${inch ? Math.round(inch % 12 * 4) / 4 : ''}"></div></div><label>Weight, lb<input id="e-lb" inputmode="decimal" value="${lb}"></label>
  <label>Inventory · ski poles${sel('e-poles',polesOn()?'1':'0',{0:'Off',1:'Equipped'})}</label>
  <label>Voice in replays${sel('e-voice', S.voice, Object.fromEntries(CALLOUTS.VOICES))}</label>
  <label>Board stance<span>${sel('e-goofy', S.goofy ? '1' : '0', { 0: 'Regular', 1: 'Goofy' })}</span></label><label>Board length, cm<input id="e-board" inputmode="numeric" value="${S.boardLen || ''}"></label>
  <fieldset class="full"><legend class="lab">Skin</legend><div class="kits rack">${Object.entries(KITS).filter(([k]) => k !== 'plain' || S.kit === 'plain').map(([k, o]) => `<label><input type="radio" name="kit" value="${k}" ${S.kit === k ? 'checked' : ''}>${picture('kit-' + k)}${o.name}</label>`).join('')}</div></fieldset>
  <div class="full"><span class="lab">Skin tone</span><div class="cols">${COL.skin.map((c, i) => `<label style="--c:${c}"><input type="radio" name="skin" value="${c}" aria-label="Skin tone ${i + 1}" ${S.skin === c ? 'checked' : ''}></label>`).join('')}</div></div><p class="soft full" style="margin:0">Hats, pants, graphics and extras are in the Wardrobe on the Me tab.</p></div><button class="main" style="width:100%">${first ? 'Drop in' : 'Save'}</button></form>`);
}
function quickSheet() { openSheet(`<h2>What can you land?</h2><p class="soft">Tick your hardest ones. Each selection counts separately.</p><div>${sportTricks().filter(t => S.disc === 'all' || t.disc === S.disc || t.disc === 'base').map(t => `<label class="t" style="cursor:pointer"><strong>${t.name}</strong><span>${LEVELS[t.level]}</span><em><input type="checkbox" style="width:26px;height:26px;min-height:0;accent-color:var(--hot)" data-q="${t.id}" ${st(t.id) === 2 ? 'checked' : ''}></em></label>`).join('')}</div><p style="position:sticky;bottom:-22px;background:var(--bg);padding:12px 0;margin:0"><button data-shut class="main" style="width:100%">Done</button></p>`); }
let clipUrl = ''; sheet.addEventListener('close', () => { if (clipUrl) URL.revokeObjectURL(clipUrl); clipUrl = ''; });
async function clipSheet(id) {
  const own = view !== 'u', c = own ? myClips().find(c => c.id === id) : guest?.clips?.map(online).find(c => c.id === id); if (!c) return; const name = esc(clipName(c)), image = c.type.startsWith('image'); let src = `/api/clip/${c.id}`;
  if (!c.away) { const d = await CLIPS.bytes(id).catch(() => null); if (!d) return; src = clipUrl = URL.createObjectURL(new Blob([d], { type: c.type })); }
  const r = CLOUD.find(id), me = ACCOUNT.user(), no = CLOUD.problem(id), when = c.at ? `, ${new Date(c.at).toLocaleDateString()}` : '';
  const share = !own ? SAFETY.clip(id) : r?.removed ? SAFETY.down(r) : me ? `<label class="tick"><input type="checkbox" id="showClip" data-id="${c.id}" ${(r ? r.shown : c.show) ? 'checked' : ''}>Show on my profile</label><p class="soft" id="showMsg" role="status">${no ? `This clip isn’t backed up: ${no}.` : r ? 'Backed up.' : c.show ? 'It shows once it has uploaded.' : 'Only on this phone.'}${me.public ? '' : ' Your profile is private, so nobody else can see it.'}</p>${PALS.tick(c, r)}<p class="soft" id="palNote" role="status"></p>` : '<p class="soft">Sign in on the Me tab to back up clips or show them on your profile.</p>';
  openSheet(`${image ? `<img src="${src}" alt="${name}">` : `<video src="${src}" controls playsinline autoplay loop muted></video>`}<p class="msg" id="playMsg" role="alert"></p><h2>${name}</h2><p class="soft">${c.kind === 'landed' ? 'Landed' : 'Progress'}${when}</p>${share}<div class="row"><button data-shut class="main">Close</button>${own && !c.away ? `<button data-retouch="${c.id}">Edit</button>` : ''}${own ? `<button data-del="${c.id}">Delete clip</button>` : ''}</div>`);
  sheet.querySelector('video,img').onerror = () => { const m = $('playMsg'); if (m) m.textContent = navigator.onLine ? 'This phone can’t play this clip.' : 'No connection. Try again when you have signal.'; };
}

/* ---------- events ---------- */
// Award progress only for the selected trick.
const setStatus = (id, v) => {
  if (v === 2 && st(id) !== 2) S.dates[id] = Date.now();
  if (v !== 2) delete S.dates[id];
  S.status[id] = v;
  save();
};
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.open) { shut(); location.hash = 't-' + d.open; }
  else if (d.project) openProject(b, d.over); else if (d.here) { shut(); watch(d.here); }
  else if (d.unproject) { if (d.sure) { try { await CLOUD.projects.remove(d.unproject); } catch { b.textContent = 'Couldn’t delete. Try with signal'; } } else { d.sure = 1; b.textContent = 'Tap again to delete'; } }
  else if (d.darkroom !== undefined) darkroom(x => x.home()); else if (d.retouch) { const c = clips.find(c => c.id === d.retouch); sheet.querySelector('video')?.pause(); if (c) { shut(); darkroom(x => x.clip(c)); } }
  else if (d.back !== undefined) location.hash = 'tricks'; else if (d.edit !== undefined) editSheet(); else if (d.quick !== undefined) quickSheet(); else if (d.clip) clipSheet(d.clip);
  else if(d.step!==undefined) selectStep(+d.step);
  else if(d.skip) scrub(+d.skip,true);
  else if(d.eye)showEye(true,d.eye);
  else if(d.cam==='reset'&&pov)showEye(true);
  else if(d.cam==='guide'||d.cam==='tall'){
    const on=b.getAttribute('aria-pressed')!=='true';
    b.setAttribute('aria-pressed',on);
    if(d.cam==='guide'){W.guide(on);$('legend').hidden=!on;}
    else {document.body.classList.toggle('tallStudy',on);b.textContent=on?'Less':'Tall';}
  }
  else if(d.cam) {
    const pan=W.camera(d.cam);
    document.querySelector('[data-cam=pan]').setAttribute('aria-pressed',pan);
    const z=document.querySelector('[data-cam=zoom]');
    if(d.cam!=='pan') z.setAttribute('aria-pressed',d.cam==='zoom' && z.getAttribute('aria-pressed')!=='true');
  }
  else if(d.reset!==undefined) {
    filters={...FIND.EMPTY,sort:filters.sort}; $('find').value=''; shut(); drawTricks(); $('types').scrollLeft=$('places').scrollLeft=0;
  }
  else if (d.chip) { filters[d.chip]=filters[d.chip]===d.v?'':d.v; drawTricks(); } else if (d.drop) { filters[d.drop]=''; drawTricks(); } else if (b.closest('#sport')) { S.sport = d.v; save(); drawTricks(); redraw(); }
  else if (b.closest('.wide')) { setStatus(trickId, +d.v); drawTrick(); $('s-' + d.v).focus({ preventScroll: true }); }
  else if (d.del) { if (d.sure) { try { await CLOUD.remove(d.del); await CLIPS.remove(d.del); clips = clips.filter(c => c.id !== d.del); shut(); draw[view](); } catch { b.textContent = 'Couldn’t delete. Try with signal'; } } else { d.sure = 1; b.textContent = 'Tap again to delete'; } }
});
$('v-me').addEventListener('change', e => { if (e.target.id === 'backup') { S.backup = e.target.checked; save(); CLOUD.run(); } });
sheet.addEventListener('change', async e => { const t = e.target; if (t.id !== 'showClip') return; const on = t.checked, m = $('showMsg'); t.disabled = true;
  try { const there = CLOUD.find(t.dataset.id); await CLOUD.show(t.dataset.id, on); m.textContent = !on ? 'Hidden from your profile.' : !there ? 'Uploading. It shows when that’s done.' : ACCOUNT.user()?.public ? 'It’s on your profile.' : 'It will show if you make your profile public.'; } catch { t.checked = !on; m.textContent = 'That didn’t save. Try again when you have signal.'; } t.disabled = false; });
sheet.addEventListener('change', async e => { const t = e.target; if (t.id !== 'palClip') return; const on = t.checked, m = $('palNote'); t.disabled = true;
  try { const there = CLOUD.find(t.dataset.id); await CLOUD.pals(t.dataset.id, on); m.textContent = !on ? 'Your friends no longer see it.' : there ? 'Your friends can see it now.' : 'Uploading. Your friends see it when that’s done.'; } catch { t.checked = !on; m.textContent = 'That didn’t save. Try again when you have signal.'; } t.disabled = false; });
sheet.addEventListener('change', e => { if (e.target.dataset.q) { setStatus(e.target.dataset.q, e.target.checked ? 2 : 0); sheet.querySelectorAll('[data-q]').forEach(x => x.checked = st(x.dataset.q) === 2); draw[view](); } });
sheet.addEventListener('submit', e => { if (e.target.id !== 'edit') return; e.preventDefault(); const v = id => $(id).value.trim(), n = id => { const x = parseFloat(v(id)); return isFinite(x) && x > 0 ? x : null; };
  S.poles=v('e-poles')==='1'; S.name = v('e-name'); S.sport = v('e-sport'); S.disc = v('e-disc'); S.goofy = v('e-goofy') === '1'; S.voice = v('e-voice'); S.boardLen = n('e-board'); { const r = sheet.querySelector('[name=kit]:checked'); if (r) { if (r.value !== S.kit) Object.assign(S, pickWear(KITS[r.value]), { wear: {} }); S.kit = r.value; } }
  { const r = sheet.querySelector('[name=skin]:checked'); if (r) S.skin = r.value; } S.ready = true; save();
  const g = gear(), ft = n('e-ft'), lb = n('e-lb'), m = { ...g.mine }; if (ft) { g.inches = ft * 12 + (n('e-in') || 0); m.ft = 1; } if (lb) { g.lb = lb; m.lb = 1; } const long = g.board && S.boardLen && S.boardLen !== g.board.len; if (long) g.board = { ...g.board, len: S.boardLen }; if (ft || lb || long) { g.mine = m; try { localStorage.setItem(GEARKEY, JSON.stringify(g)); } catch {} }
  shut(); draw[view](); redraw(); });
$('v-trick').addEventListener('change', async e => { const f = e.target.files?.[0], kind = e.target.dataset.kind; if (!f) return; const id = trickId, msg = $('clipMsg');
  if (!/^(video|image)\//.test(f.type || 'video/')) return msg.textContent = 'That isn’t a photo or video.'; if (f.size > 250e6) return msg.textContent = 'That file is over 250 MB. Trim it and try again.'; msg.textContent = 'Saving…';
  try { clips.unshift(await CLIPS.add(f, id, kind, ACCOUNT.owner())); CLOUD.run(); if (kind === 'landed') setStatus(id, 2); else if (!st(id)) setStatus(id, 1); if (view === 'trick') {drawTrick(); $('clipMsg').closest('details').open=true;} } catch { msg.textContent = 'There wasn’t room to save that. Free up space or trim the clip.'; } });
$('filter').onclick=filterSheet;
$('sort').innerHTML=Object.entries(FIND.SORTS).map(([v,n])=>`<option value="${v}">${n}</option>`).join('');
$('sort').onchange=e=>{filters.sort=e.target.value;drawTricks();};
function scrub(n,relative=false){W?.scrub(n,relative); $('play').textContent='Play'; if(COACH&&W){const n=COACH.phase(byId[trickId].motion,W.at());if(n!==coachPhase){coachPhase=n;drawCoach();}else readBody();}}
$('timeline').oninput=e=>scrub(e.target.value/1000);
/* Keyboard. On a computer it is on from the start; anywhere else the first key you press turns it on, and a touch brings the pads back. */
const desk=matchMedia('(hover:hover) and (pointer:fine)').matches;
let typing=false;
const byKeys=()=>typing&&!PHONE.on;
function setKeys(on){if(on===typing)return;typing=on;document.body.classList.toggle('keys',on);clearPads();$('keyBar').dataset.v='';}
function setCamera(v){S.cam=v;keep();W?.view(v);drawKeys();HUD.camera();}
/* Action camera settings. The ride waits while the panel is open and goes on when it shuts, unless you had paused it yourself. */
let camResume=false;
const camPanel=makeCamPanel($('camPanel'),{get:()=>ACTIONCAM.clean(S.action),set:o=>{S.action=o;keep();W?.action(o);},close:()=>{document.body.classList.remove('filming');drawKeys();if(view==='ride'&&camResume)setPaused(false);}});
function cameraSettings(resume=!paused){
  if(!W||camPanel.open)return;camResume=resume;setPaused(true);if((S.cam||'mid')!=='action')setCamera('action');
  document.body.classList.add('filming');camPanel.show();
}
const SLIDERS='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>';
$('camSet').innerHTML=SLIDERS;$('camSet').onclick=()=>cameraSettings();
function drawKeys(){
  $('cycleView').textContent='◉  '+({eye:'POV',near:'Near',mid:'Mid',far:'Far',action:'Action'}[S.cam]||'Mid');
  $('camPick').innerHTML=Object.entries(KEYS.views).map(([v,n],i)=>`<button data-view="${v}" aria-pressed="${(S.cam||'mid')===v}">${keyNames[v]?`<kbd>${esc(keyNames[v])}</kbd>`:''}${n}</button>`).join('')+(S.cam==='action'?`<button data-cam-settings aria-label="Action camera settings" title="Settings${keyNames.lens?` (${esc(keyNames.lens)})`:''}">${SLIDERS}</button>`:'');
  $('rideHelp').lastElementChild.textContent=names().pause||'Esc';
  $('camSet').hidden=S.cam!=='action';drawPole();
  $('keyBar').dataset.v='';
}
function drawHints(state){
  const v=state+S.sport;if($('keyBar').dataset.v===v)return;$('keyBar').dataset.v=v;
  const g=KEYS.glance(state,S.sport==='board',names()), row=(a,k,t)=>`<span data-a="${a}">${esc(t)}<kbd>${esc(k)}</kbd></span>`;
  $('keyBar').innerHTML=g?`<div class="more">${g.rows.map(r=>row(...r)).join('')}</div><div class="caps">${g.cells.map(([a,k,t])=>t?`<b data-a="${a}">${esc(k)}<small>${esc(t)}</small></b>`:'<b class="none"></b>').join('')}${g.bar?`<b class="bar" data-a="${g.bar[0]}">${esc(g.bar[1])}<small>${esc(g.bar[2])}</small></b>`:''}</div>`
    :`<div class="more">${KEYS.hints(state,S.sport==='board',names()).map(([k,t])=>row('',k,t)).join('')}</div>`;
}
// The key you press lights up in the hints, so your eyes learn what your fingers do.
const lightKey=(does,on)=>{if(does)for(const b of document.querySelectorAll(`#keyBar [data-a="${does}"]`))b.classList.toggle('on',on);};
function keyHelp(resume=!paused,n=names()){
  setPaused(true);
  openSheet(`<div class="rideSettings keyHelp"><div class="brand"><h2>${n.keys?'Keyboard':'Controller'} controls</h2><button data-shut>Done</button></div>${KEYS.table(S.sport==='board',n).map(([h,rows])=>`<section><h3>${h}</h3><dl>${rows.map(([k,t])=>`<div><dt><kbd>${esc(k)}</kbd></dt><dd>${esc(t)}</dd></div>`).join('')}</dl></section>`).join('')}</div>`);
  sheet.addEventListener('close',()=>{if(view==='ride'&&resume)setPaused(false);},{once:true});
}
const camNow=()=>S.selfie?.on?poleSet().cam:S.cell?.on?cellSet().model:'off';
const poleChoices=()=>[['off','None'],...myPhones().map(([k,p])=>[k,p.name]),...Object.entries(SELFIE.PROFILES).map(([k,p])=>[k,p.name.replace(' style','')+' on a pole'])];
const pickCam=v=>v==='off'?setPole({on:false}):CELL.MODELS[v]?(CALLS&&v!==CALLS.state.model&&CALLS.take(v),setPole({on:true,model:v},true)):setPole({on:true,cam:v},false);
// Taking the pole or phone out or putting it away changes the rider. Anything else about it is only another way to hold the same one.
function setPole(change,phone=!S.selfie?.on&&!!S.cell?.on){
  const kind=()=>S.selfie?.on?'pole':S.cell?.on?'phone':'', was=kind();
  if(phone){S.cell={...cellSet(),...change};if(S.cell.on&&S.selfie)S.selfie={...S.selfie,on:false};}else{S.selfie={...poleSet(),...change};if(S.selfie.on&&S.cell)S.cell={...S.cell,on:false};}
  save();const now=kind();drawPole();
  if(was!==now&&view==='ride'&&W&&W.record()!==null)W.record(false); // a recording is all with the camera or all without it
  if(was!==now){if(fitting)W?.setMe(rider());else redraw();}else if(W?.selfie)W.selfie(inHand());
  if(view==='ride'&&W)$('dial').dataset.v='';
}
function drawPole(){
  const b=$('poleHand'), s=inHand();b.hidden=!s||PARTY.on;if(!s)return;b.textContent=(s.hand>0?'L':'R')+' ⇄';b.setAttribute('aria-label',`Camera in your ${s.hand>0?'left':'right'} hand. Switch hands`);
}
/* The marker. One button: the first tap sets it, a tap after that takes you back, and holding it moves it to where you were when you pressed. */
const SPOT=(()=>{
  let timer=0, spot=null;const ok=()=>W&&view==='ride'&&!SCHOOL.busy&&!PARTY.on&&!W.gated, tell=(msg,ttl=2.2)=>Object.assign(W.stats(),{msg,ttl});
  const place=()=>{if(!W.setSpot(spot))return tell('Ride a little first, then set your marker');const k=names().spot;tell(typing||padOn?k?`Marker set. ${k} takes you back`:'Marker set':'Marker set');draw();};
  function draw(){
    const b=$('spotBtn'), off=!ok(), k=!padOn&&typing?names().spot:'', v=off+'|'+!!W?.marked+'|'+k;if(b.dataset.v===v)return;b.dataset.v=v;b.hidden=off;
    if(off)return;b.innerHTML=`<i aria-hidden="true">⚑</i> ${W.marked?'Go back':'Mark'}${k?` <kbd>${esc(k)}</kbd>`:''}`;b.setAttribute('aria-label',W.marked?'Go back to your marker. Hold to move it here':'Set a marker here');
  }
  return {
    draw,
    down(){if(timer||paused||!ok()||camPanel.open)return;spot=W.spotHere();if(!W.marked)return place();timer=setTimeout(()=>{timer=0;if(!paused&&ok())place();},450);},
    up(){if(timer&&!paused)SPOT.back();},
    back(){if(!ok()||!W.marked)return;clearPads();W.toSpot();recording();},
    cancel(){clearTimeout(timer);timer=0;}
  };
})();
{const b=$('spotBtn');b.onpointerdown=e=>{if(e.button)return;e.preventDefault();b.setPointerCapture(e.pointerId);SPOT.down();};b.onpointerup=()=>SPOT.up();b.onpointercancel=()=>SPOT.cancel();b.oncontextmenu=e=>e.preventDefault();b.onclick=e=>{if(!e.detail){SPOT.down();SPOT.up();}};}
const doKey={
  spot:()=>SPOT.down(),
  hand:()=>{if(paused||!inHand())return;setPole({hand:-inHand().hand});if(W)Object.assign(W.stats(),{msg:(S.selfie?.on?'Camera':'Phone')+' in your '+(inHand().hand>0?'left':'right')+' hand',ttl:1.3});},
  back:()=>{if(!paused)W?.back(true);},eye:()=>setCamera('eye'),near:()=>setCamera('near'),mid:()=>setCamera('mid'),far:()=>setCamera('far'),action:()=>setCamera('action'),lens:()=>cameraSettings(),
  camera:()=>{const all=Object.keys(KEYS.views);setCamera(all[(all.indexOf(S.cam||'mid')+1)%all.length]);},
  sled:()=>{if(!paused&&!SCHOOL.busy)W?.sleds?.acts(W.stats())[0]?.run();},
  jog:()=>{if(paused||!W)return;const p=W.stats();if(p.sled>0)return;p.jog=!p.jog;p.run=p.jog;},boots:()=>paused||W.boots(),bindings:()=>{if(paused||SCHOOL.busy)return;END.on?endDo.bindings():W.bindings();},haul:()=>paused||SCHOOL.busy||W.haul(),skins:()=>paused||SCHOOL.busy||W.skins(),sit:()=>paused||SCHOOL.busy||W.sit(),crawl:()=>paused||SCHOOL.busy||W.crawl(),hop:()=>paused||SCHOOL.busy||W.hop(),regrip:()=>paused||SCHOOL.busy||W.regrip(),
  more:()=>doKey.hands(),hands:()=>{if(paused||SCHOOL.busy||PARTY.on||!W)return;if(!W.stats().foot){if(W.stats().v<1)Object.assign(W.stats(),{msg:'Step out first, then your hands are free',ttl:2});return;}HANDS?.toggle();},
  wave:()=>{if(!paused&&!SCHOOL.busy)HANDS?.greet();},
  record:toggleRec,ball:()=>{if(!paused&&!SCHOOL.busy)W?.life?.pitch();},
  sound:()=>{const on=(S.sound||'mid')==='off';SET.sound(on?S.soundOn||'mid':'off');if(W&&!paused)Object.assign(W.stats(),{msg:on?'Slope sounds on':'Slope sounds off',ttl:1.65});},
  restart:()=>{if(paused)return;clearPads();afresh();},pause:()=>END.card?END.card=false:paused?setPaused(false):rideOptions(),help:()=>keyHelp()
};
/* Simple controls: in the air the steering only spins, holding pop only crouches, and any firm pull down is a proper stop. */
const drive=(x,y)=>{const plain=!!S.simple&&!PARTY.on&&!SCHOOL.full;W.stats().plain=plain;if(plain){const p=W.stats();if(p.foot){}else if(p.surface==='air'||p.rail||p.low&&y<0)y=0;else if(y<-.72)y=-1;}W.drive(x,y);};
const hands={drive,load:(x,y,t)=>W.load(x,y,t),release:()=>W.release(),look:(x,y)=>W.look(x,y),haul:()=>SCHOOL.busy||HANG?.press(W.stats())||W.haul(),sit:()=>SCHOOL.busy||W.sit(),crawl:()=>SCHOOL.busy||W.crawl(),hop:()=>SCHOOL.busy||W.hop(),regrip:()=>SCHOOL.busy||W.regrip()}, keys=makeKeys(hands), padKeys=makeKeys(hands);
/* Which key does what. Real keys go in here and come out as the ones makeKeys knows, see setups.js. */
const CONTROLS=makeControlsUI({esc,choice,state:()=>S,keep,pad:()=>pad(),hold:()=>{padKeys.clear();reader.hush();},changed:()=>{readSetups();SCHOOL.reload();},
  help:kind=>handOver(resume=>keyHelp(resume,kind==='pad'?SETUPS.names(CONTROLS.padSetup(pad().who)):keyNames))});
let keySet=null, keyNames={}, keyFor={};
const keyDown=new Set();
function readSetups(){
  keySet=CONTROLS.keySetup();keyNames=SETUPS.names(keySet);keyFor={Escape:'pause'};
  for(const a in keySet.map)for(const c of keySet.map[a])keyFor[c]=a;
  keys.oneHand(keySet.one);keys.feel(S.keyFeel);padSets.clear();drawKeys();
}
/* Controllers. The browser only tells you when asked, so ask once a frame while one is connected. */
const reader=makePadReader(thumbAxes), padSets=new Map(), padPlay=makePadPlay(padKeys);
let padSpot=false, padBack=false, padVote=false, padOn=false, padAt=-1, padLoop=0, navAt=0, navWay='', navHeld=true;
const allPads=()=>{try{return [...navigator.getGamepads?.()||[]].filter(p=>p?.connected&&(p.axes.length||p.buttons.length));}catch{return [];}};
function padInfo(p){let i=padSets.get(p.id);if(!i){const who=SETUPS.identify(p,S.padmaps), setup=CONTROLS.padSetup(who);padSets.set(p.id,i={who,setup,names:SETUPS.names(setup)});}return i;}
// The one touched last is the one in use.
function pad(){const all=allPads(), p=all.find(p=>p.index===padAt)||all[0];return p?{pad:p,...padInfo(p)}:null;}
const names=()=>padOn&&pad()?.names||keyNames;
function usePad(on){PHONE.off();if(on===padOn)return;padOn=on;keys.clear();padKeys.clear();keyDown.clear();document.body.classList.toggle('padOn',on);if(on)setKeys(true);drawKeys();SCHOOL.reload();}
function padTick(){
  if(PARTY.on){PARTY.poll();return;}
  if(document.hidden)return;
  const all=allPads();let touched=false;
  for(const p of all)if(reader.moved(p)&&!touched&&!CONTROLS.listening()){touched=true;if(p.index!==padAt){padAt=p.index;reader.forget();padPlay.forget();if(CONTROLS.showing()&&!CONTROLS.listening())CONTROLS.draw();}}
  const now=pad();if(!now)return;
  if(CONTROLS.listening()){CONTROLS.hear(now.pad);reader.read(now.pad,now.setup);reader.hush();navHeld=true;return;}
  const p=W?.stats(), read=reader.read(now.pad,now.setup,p,S.steering);
  CONTROLS.live(read,now.setup,now.pad);
  if(sheet.open){if(CONTROLS.showing()&&now.who.kind==='radio'){if(touched)usePad(true);return;}padMenu(now,read);return;}
  if((HELI?.on||HANDS?.open)&&!paused&&view==='ride'){padMenu(now,read);return;}
  document.body.classList.remove('padNav');navHeld=true;
  if(view==='start'){SCHOOL.pad(read,now);return;}
  if(view!=='ride'||!W||camPanel.open)return;
  if(touched)usePad(true);
  if(!padOn)return;
  if(ONLINE.asked||padVote){const b=n=>{const i=SETUPS.translate('b'+n,now.who.raw);return now.who.kind!=='radio'&&i&&padValue(now.pad,i)>.5;}, yes=b(15), no=b(14);if((yes||no)&&!padVote)ONLINE.ballot(yes);padVote=yes||no;if(padVote)return;} // left and right answer the group while it asks
  if(padSpot&&!read.down.includes('spot'))SPOT.up();padSpot=read.down.includes('spot');
  if(padBack&&!read.down.includes('back'))W.back(false);padBack=read.down.includes('back');
  for(const a of read.pressed){
    if(a==='pop'&&SCHOOL.press())return;
    if(HANG?.open){if(a==='pop')HANG.press(W.stats());else if(a!=='pause')HANG.cycle(a==='rodeoL'?-1:1);else HANG.key({code:'Escape'});return;}
    if(a==='pop'&&!$('finish').hidden){$('again')?.click();return;}
    if(a==='back'&&!read.down.includes(a)){if(!paused)W.back('flip');continue;}
    if(!SETUPS.DO[a][1]){if(a==='pause'&&!END.card)rideOptions();else doKey[a]();if(sheet.open||paused)return;}
  }
  if(paused)return;
  padPlay.step(now.setup,read,SCHOOL.busy);
}
/* What the ride feels like: in the controller, or in the phone that steers. See rumble.js. */
const sense=RUMBLE.makeFeel(), shake=RUMBLE.makeShake(), shaking=()=>RUMBLE.LEVELS[S.rumble]??1;
function feelRide(dt,p){
  const f=sense.step(p,dt), t=performance.now();if(SCHOOL.watching)return;
  if(PHONE.on)PHONE.feel(f,shaking(),t);else if(padOn){const at=pad();if(at)shake.play(at.pad,f,shaking(),t);}
}
/* The menu from the sofa: d-pad or steering moves, the bottom button picks, the right one goes back. */
const sheetBack=()=>{const b=sheet.querySelector('.pauseMenu.looking')?$('lookBack'):sheet.querySelector('.pauseMenu.inPage')&&$('menuBack');if(b)b.click();else shut();};
const navRoot=()=>sheet.open?sheet:HANDS?.open?HANDS.el:HELI?.on?HELI.el:sheet; // the helipad's buttons work from the sofa too
function padMenu(now,read){
  const b=n=>{const i=SETUPS.translate('b'+n,now.who.raw);return now.who.kind!=='radio'&&i&&padValue(now.pad,i)>.5;};
  const trying=CONTROLS.showing(); // on the controller page the sticks and buttons are for trying out
  let [x,y]=[b(15)-b(14),b(12)-b(13)];if(!x&&!y&&!trying)[x,y]=read.body;
  const looking=!!sheet.querySelector('.pauseMenu.looking');
  if(looking){const [rx,ry]=now.who.kind==='radio'?[0,0]:[now.pad.axes[2]||0,now.pad.axes[3]||0], lx=x||(Math.abs(rx)>.15?rx:0), ly=y||(Math.abs(ry)>.15?-ry:0);if(lx||ly)W?.orbit(-lx*7,ly*5);x=y=0;}
  const way=Math.hypot(x,y)<.5?'':Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'up':'down', t=performance.now();
  if(!way)navWay='';else if(way!==navWay||t>navAt){navAt=t+(way===navWay?130:380);navWay=way;moveFocus(way);}
  const yes=b(0)||!trying&&now.who.kind==='radio'&&read.down.includes('pop'), no=b(1)||!b(0)&&read.down.includes('pause'), any=yes||no;
  if(any&&!navHeld){
    if(no&&!sheet.open)HANDS?.open?HANDS.shut():rideOptions();else if(no)sheetBack();
    else if(document.body.classList.contains('padNav')&&navRoot().contains(document.activeElement)&&document.activeElement!==sheet)document.activeElement.click();
  }
  navHeld=any;
}
function moveFocus(way){
  const root=navRoot(), at=document.activeElement, step=way==='right'||way==='down'?1:-1;document.body.classList.add('padNav');
  if((way==='left'||way==='right')&&root.contains(at)){
    if(at.tagName==='SELECT'){const i=at.selectedIndex+step;if(at.options[i]){at.selectedIndex=i;at.dispatchEvent(new Event('change',{bubbles:true}));}return;}
    if(at.type==='range'){at[step>0?'stepUp':'stepDown']();at.dispatchEvent(new Event('input',{bubbles:true}));return;}
  }
  const all=[...root.querySelectorAll('button,a[href],select,input,summary')].filter(e=>!e.disabled&&e.getClientRects().length&&(!e.checkVisibility||e.checkVisibility({visibilityProperty:true}))), was=root.contains(at)&&all.includes(at)?at.getBoundingClientRect():null;
  if(!was){(all.find(e=>e.matches('.main,[data-page]'))||all[0])?.focus();return;}
  const mid=r=>[r.left+r.width/2,r.top+r.height/2], [cx,cy]=mid(was);let best=null, near=1e9;
  for(const e of all){
    if(e===at)continue;const r=e.getBoundingClientRect(), [ex,ey]=mid(r), side=way==='left'||way==='right', ahead=(side?ex-cx:ey-cy)*step;
    if(ahead<4)continue;
    const off=side?Math.max(0,r.top-was.bottom,was.top-r.bottom):Math.max(0,r.left-was.right,was.left-r.right), d=ahead+off*3+(side?0:Math.abs(ex-cx)*.05);
    if(d<near){near=d;best=e;}
  }
  best?.focus();best?.scrollIntoView({block:'nearest'});
}
function watchPads(){if(padLoop||!allPads().length)return;const go=()=>{if(!allPads().length){padLoop=0;return;}if(paused||sheet.open||view!=='ride'||!W)padTick();padLoop=requestAnimationFrame(go);};padLoop=requestAnimationFrame(go);}
const padPage=()=>{if(sheet.open&&menuPage==='controller'&&!CONTROLS.listening())CONTROLS.draw();};
addEventListener('gamepadconnected',e=>{
  watchPads();if(PARTY.on)return;padPage();if(view==='start')SCHOOL.pads();
  if(view==='ride'&&W&&!paused)Object.assign(W.stats(),{msg:padInfo(e.gamepad).who.name+' connected',ttl:2.4});
});
addEventListener('gamepaddisconnected',e=>{
  if(PARTY.on){PARTY.unplugged(e.gamepad.index);return;}
  if(e.gamepad.index===padAt||!allPads().length){
    const playing=padOn;padAt=-1;reader.forget();padPlay.forget();usePad(false);
    if(CONTROLS.listening()&&menuPage==='controller')CONTROLS.forget();
    if(playing){setKeys(desk&&!S.pads);if(view==='ride'&&!paused&&!sheet.open&&!camPanel.open){rideOptions('controller');}}
  }
  padPage();
});
/* A phone as the controller for this ride, see phone.js. Whenever there is something to click it is a trackpad, and this is its cursor. */
const CURSOR=makeCursor({changed:()=>PARTY.on?PARTY.fresh():PHONE.fresh()});
const PHONE=makePhone({
  cursor:CURSOR, points:()=>!!(HELI?.on||BUILD?.on||REALM?.on), game:()=>FAVORS?.game()||null, tap:(i,t)=>FAVORS?.tap(i,t),
  back:()=>{if(sheet.open)sheetBack();else if(camPanel.open)camPanel.hide();else if(HELI?.on)rideOptions();else if(view!=='ride')[...document.querySelectorAll('main [data-back]')].find(b=>b.getClientRects().length)?.click();},
  esc, small:()=>!desk, busy:()=>PARTY.on, me:()=>({name:S.name,sport:S.sport}), kit:()=>END.on&&!W?.stats().foot?[['restart','New run'],...lastTake?[['record','Edit clip']]:[],...W.hang.there?[['bindings','Hang out']]:[]]:JSON.parse(kitKey||'[]'),
  pad:{press:a=>{padPress(a);if(W)drawPad(W.stats());},
    state:()=>END.on&&!W?.stats().foot?{on:'ride',acts:[['restart','New run','again'],...lastTake?[['record','Edit clip','film']]:[],...W.hang.there?[['bindings','Hang out','unclip']]:[]],balls:padNow?.balls??null,free:true}:padNow,
    list:()=>{const l=HANG?.choices||HANDS?.choices;return l?{title:l.title,bye:l.bye,list:l.list.slice(0,16).map(([t,m])=>[String(t).slice(0,120),m])}:null;},
    choose:i=>{if(paused)return;HANG?.choices?HANG.choose(i):HANDS?.choices&&HANDS.choose(i);}},
  act:{drive,load:(x,y)=>W?.load(x,y),thumb:(x,y)=>W?.thumb(x,y),release:()=>W?.release(),cancel:()=>W?.cancel(),turn:(x,y,held)=>W?.turn(x,y,held),back:on=>W?.back(on&&!paused),centre:()=>W?.centre(),wipe:()=>W?.rub()}, wipes:()=>!!W?.rubs, press:()=>SCHOOL.press(),
  views:KEYS.views, view:v=>{if(v)setCamera(v);return S.cam||'mid';}, vote:()=>ONLINE.asked?{text:`${ONLINE.vote.by} wants to go to ${placeOf_(ONLINE.vote.run)}`}:null, ballot:yes=>ONLINE.ballot(yes),
  state:()=>view!=='ride'||!W?'away':sheet.open||paused||camPanel.open?'paused':$('finish').hidden?'ride':'over',
  say:msg=>{if(W&&view==='ride')Object.assign(W.stats(),{msg,ttl:2.4});},
  using:on=>{document.body.classList.toggle('phoneOn',on);if(on){keys.clear();padKeys.clear();keyDown.clear();if(padOn){padOn=false;document.body.classList.remove('padOn');}}$('keyBar').dataset.v='';},
  lost:()=>{if(sheet.open||camPanel.open)return;rideOptions('phone');},
  split:()=>sheet.open?handOver(PARTY.open):PARTY.open(),
  press1:a=>{
    if(a==='pause'){if(!paused&&!sheet.open)rideOptions();}
    else if(a!=='go')(HANG?.run[a]||doKey[a])?.();
    else if(camPanel.open)camPanel.hide();
    else if(sheet.open){goOn=true;shut();}
    else if(paused)setPaused(false);
    else if(!$('finish').hidden)$('again')?.click();
  }
});
/* Split screen. party.js runs the lobby and hands everyone's controls to their own rider. */
const PARTY=makeParty({
  esc, cursor:CURSOR, world:()=>W, phones:PHONE, kits:KITS, online:ONLINE, rider, handOver:next=>handOver(next), pause:v=>setPaused(v), camera:()=>S.cam||'mid', steering:()=>S.steering, keyFeel:()=>S.keyFeel,
  me:()=>{SQUAD?.me();return {name:S.name,sport:S.sport,goofy:S.goofy,poles:polesOn(),look:{...pickWear(S),kit:S.kit,wear:WARDROBE.clean(S.wear)}};}, colours:k=>pickWear({skin:BLANK.skin,...KITS[k]}),
  dress:c=>({sport:c.sport,goofy:c.goofy,poles:c.poles,...lookOf(dressed({...pickWear(BLANK),...c.look}))}),
  run:v=>goRun(v), back:()=>{W.setMe(rider());W.view(S.cam||'mid');clearPads();setPaused(false);},
  rumble:()=>shaking(), buzz:()=>S.rumble, places:()=>places(), padSaved:who=>S.padmaps?.[who.key], pads:()=>allPads(), pad:()=>padOn?pad()?.pad:null, padInfo, keyFor:c=>Object.hasOwn(keyFor,c)?keyFor[c]:'', menuKey:()=>pad()?.names.pause||'The menu button'
});
let tabbed=false; // only someone moving through the buttons with Tab wants Space to press one
addEventListener('keydown',e=>{
  if(e.key==='Tab'&&!(view==='ride'&&!sheet.open&&keyFor.Tab))tabbed=true;
  if(view==='start'&&!e.repeat&&SCHOOL.key(keyFor[e.code])){if(e.code!=='Tab')e.preventDefault();return;}
  if(view==='ride'&&sheet.open&&!e.repeat&&keyFor[e.code]==='pause'&&e.code!=='Escape'&&sheet.querySelector('.pauseMenu')&&!e.target.closest?.('input,select,textarea,[data-bind]')){e.preventDefault();shut();return;}
  if(view!=='ride'||!W||sheet.open||camPanel.open||BUILD?.on||REALM?.on)return;
  if(HELI?.on&&!paused){const way={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.code];if(way){e.preventDefault();moveFocus(way);return;}if(keyFor[e.code]!=='pause')return;}
  if(PARTY.on){if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&PARTY.press(e,true))e.preventDefault();return;}
  if(ONLINE.asked&&!paused&&!e.repeat&&(e.code==='KeyY'||e.code==='KeyN')&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();ONLINE.ballot(e.code==='KeyY');return;} // an answer for the group (online.js)
  if(e.metaKey||e.ctrlKey||e.altKey){clearPads();return;} // the browser keeps its own shortcuts, and may never send the key-up
  if(!paused&&(HANDS?.key(e,moveFocus)||HANG?.key(e)||PEOPLE?.key(e)||e.code==='Enter'&&!keyFor.Enter&&!tabbed&&!e.repeat&&W.stats().foot&&HANG?.press(W.stats()))){e.preventDefault();return;}
  const does=Object.hasOwn(keyFor,e.code)?keyFor[e.code]:'', play=does&&SETUPS.DO[does][1], act=does&&!play?does:'', on=e.target.closest?.('button,a,input,select');
  if(!play&&!act||tabbed&&['Space','Enter'].includes(e.code)&&on&&!pads.includes(on))return;
  e.preventDefault();if(e.repeat)return;
  if(!typing&&!S.pads)setKeys(true);
  usePad(false);
  if(play&&!paused&&(does==='pop'||does==='push')&&SCHOOL.press())return;
  if(act)doKey[act]();else if(!paused){keyDown.add(e.code);keys.press(play);}
  lightKey(does,true);
});
addEventListener('keyup',e=>{
  if(PARTY.on){PARTY.press(e,false);return;}
  if(keyFor[e.code]==='spot')SPOT.up();if(keyFor[e.code]==='back')W?.back(false);
  lightKey(keyFor[e.code],false);
  const code=SETUPS.DO[keyFor[e.code]]?.[1], held=keyDown.delete(e.code);
  if(!held&&!(e.code==='Space'&&view==='ride'&&!tabbed&&!sheet.open))return;
  e.preventDefault();if(held&&![...keyDown].some(c=>SETUPS.DO[keyFor[c]]?.[1]===code))keys.lift(code); // two keys can share a job
});
addEventListener('pointerdown',e=>{tabbed=false;if(e.pointerType==='touch'&&typing){usePad(false);setKeys(false);}},true);
$('camPick').onclick=e=>{const b=e.target.closest('button');if(!b)return;const list=$('camPick'), was=list.classList.contains('open');list.classList.toggle('open',!!b.dataset.view&&!was);b.blur();if(!b.dataset.view)cameraSettings();else if(was&&b.dataset.view!==(S.cam||'mid'))setCamera(b.dataset.view);};
addEventListener('pointerdown',e=>{if(!e.target.closest?.('#camPick'))$('camPick').classList.remove('open');});
// Closing a sheet hands focus back to the button that opened it, and Space would open it again instead of popping.
sheet.addEventListener('close',()=>setTimeout(()=>{tabbed=false;if(view==='ride'&&!sheet.open)document.activeElement?.blur();}));
// A mouse click shouldn't leave a button holding the keyboard.
$('v-ride').addEventListener('click',e=>{if(e.detail)e.target.closest('button')?.blur();});
$('cycleView').onclick=doKey.camera;$('poleHand').onclick=()=>doKey.hand();
const pads=[$('stick'),$('hop')],arrows=$('stick').querySelectorAll('b');
let mouseGrab=null;
function clearPads(){
  SPOT.cancel();
  PARTY.clear();PHONE.clear();mouseGrab=null;keys.clear();padKeys.clear();keyDown.clear();reader.hush();padPlay.forget();W?.cancel();
  for(const pad of pads){
    if(pad.pid!==null && pad.hasPointerCapture(pad.pid))pad.releasePointerCapture(pad.pid);
    pad.pid=null;pad.classList.remove('pressed');pad.firstElementChild.style.transform='';
  }
}
pads.forEach((pad,i)=>{
  pad.pid=null;
  function move(e){
    if(e.pointerId!==pad.pid)return;
    const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
    const travel=r.width*.34;
    const [x,y]=thumbAxes(dx,dy,travel,i?'normal':S.steering);
    if(i&&W.stats().foot){W.look(x,y);return;}
    pad.firstElementChild.style.transform='translate('+x*travel*.77+'px,'+(-y*travel*.77)+'px)';
    if(i) W.thumb(x,y);else drive(-x,y);
  }
  pad.onpointerdown=e=>{
    if(!W||paused||pad.pid!==null||e.button!==0)return;
    if(SCHOOL.watching)SCHOOL.press();if(SCHOOL.watching)return;
    e.preventDefault();pad.classList.add('pressed');pad.pid=e.pointerId;pad.setPointerCapture(e.pointerId);move(e);
  };
  pad.onpointermove=move;
  pad.onpointerup=e=>{
    if(e.pointerId!==pad.pid)return;
    if(i){W.look(0,0);W.release();}else W.drive(0,0);
    pad.pid=null;pad.classList.remove('pressed');pad.firstElementChild.style.transform='';
  };
  pad.onlostpointercapture=pad.onpointercancel=e=>{
    if(e.pointerId!==pad.pid)return;
    if(i){W.look(0,0);W.cancelHand();}else W.drive(0,0);
    pad.pid=null;pad.classList.remove('pressed');pad.firstElementChild.style.transform='';
  };
  pad.oncontextmenu=e=>e.preventDefault();
});
// A mouse can do the trick thumb while the other hand stays on WASD.
const slopeCanvas=$('canvas');
slopeCanvas.addEventListener('contextmenu',e=>{if(view==='ride')e.preventDefault();});
slopeCanvas.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==2||view!=='ride'||PARTY.on||!W||paused||W.stats().foot)return;
  e.preventDefault();e.stopImmediatePropagation();
  mouseGrab={id:e.pointerId,x:e.clientX,y:e.clientY};
  slopeCanvas.setPointerCapture(e.pointerId);W.load(0,0);
},true);
slopeCanvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==mouseGrab?.id)return;
  e.stopImmediatePropagation();W.load(...thumbAxes(e.clientX-mouseGrab.x,e.clientY-mouseGrab.y,65));
},true);
for(const event of ['pointerup','lostpointercapture','pointercancel'])slopeCanvas.addEventListener(event,e=>{
  if(e.pointerId!==mouseGrab?.id)return;
  mouseGrab=null;if(event==='pointerup')W.release();else W.cancelHand();
},true);
addEventListener('blur',clearPads);
addEventListener('resize',()=>{if(pads.some(p=>p.pid!==null))clearPads();});
if(desk&&!S.pads)setKeys(true);
addEventListener('orientationchange',clearPads);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearPads();});
// Thumbs on both pads can look like a pinch, so the page holds still in the game (see menu.css).
// If it is already zoomed in, pinching stays on so there is a way back out.
const lens=window.visualViewport,scaleTag=document.querySelector('meta[name=viewport]'),plainScale=scaleTag.content;
function holdStill(){
  const game=view==='ride'||view==='replay',zoomed=(lens?.scale||1)>1.01;
  document.body.classList.toggle('steady',game&&!zoomed);document.body.classList.toggle('zoomed',game&&zoomed);
  const want=game?plainScale+',maximum-scale=1':plainScale;if(scaleTag.content!==want)scaleTag.content=want;
}
lens?.addEventListener('resize',holdStill);
document.addEventListener('gesturestart',e=>{if(document.body.classList.contains('steady'))e.preventDefault();},{passive:false}); // iPhone and iPad only
$('rideHelp').onclick=()=>rideOptions();
$('exitRide').onclick=()=>location.hash=SCHOOL.busy?SCHOOL.home:'tricks';
$('pause').onclick=()=>setPaused(!paused);
$('v-trick').addEventListener('click',e=>{
  const ph=e.target.closest('[data-phase]'), part=e.target.closest('[data-part]');
  if(ph){freeze(ph.dataset.phase);document.querySelector(`[data-phase=${ph.dataset.phase}]`)?.focus({preventScroll:true});}
  if(part){coachPart=coachPart===part.dataset.part?'':part.dataset.part;W?.light(coachPart);document.querySelectorAll('[data-part]').forEach(b=>{const open=b.dataset.part===coachPart;b.setAttribute('aria-expanded',open);$('still-'+b.dataset.part).hidden=!open;if(open){b.parentElement.scrollIntoView({block:'nearest'});$('still-'+b.dataset.part).firstElementChild.scrollIntoView({block:'nearest'});}});drawStill();}
});
let touch;
$('v-trick').addEventListener('touchstart',e=>{touch=e.target.closest('#cue')?e.touches[0]:null},{passive:true});
$('v-trick').addEventListener('touchend',e=>{
  if(!touch) return;
  const p=e.changedTouches[0], x=touch.clientX-p.clientX;
  if(Math.abs(x)>45&&Math.abs(x)>Math.abs(touch.clientY-p.clientY)*2) TEACH?.on?e.target.closest('.tSteps')||TEACH.move(Math.sign(x)):selectStep(step+Math.sign(x));
  touch=null;
});
$('find').addEventListener('input', drawTricks);
$('play').onclick = () => { const p = !W.paused(); W.pauseDemo(p); $('play').textContent = p ? 'Play' : 'Pause'; if (!p) { W.still(false); W.run(true); } };
$('slow').onclick = () => { const on = $('slow').getAttribute('aria-pressed') !== 'true'; $('slow').setAttribute('aria-pressed', on); W.slow(on); };
document.addEventListener('visibilitychange', () => { if (W && view !== 'replay') W.run(!document.hidden && view !== 'tricks' && !(view === 'ride' && paused && !BUILD?.on) && !W.isStill()); });
/* The welcome and the lessons, see onboard.js. */
const SCHOOL=makeOnboard({
  called:t=>TEACH?TEACH.called(t):null, showControls:()=>TEACH?.mode('game'),
  calibrate(then){rideOptions('controller');goOn=false;sheet.addEventListener('close',()=>{paused=false;then();},{once:true});sheet.querySelector('[data-cal=start]')?.click();},
  esc, world:()=>W, state:()=>S, save, redraw, desk, clear:clearPads, trip, trick:id=>byId[id], thumbs:()=>pads,
  controller:pad, padOn:()=>padOn, typing:byKeys, names, keyNames:()=>keyNames, pads:()=>allPads().length>0, padNames:()=>pad()?.names||{}, padName:()=>pad()?.who.name||'Your controller',
  hold(v){clearPads();paused=v;drawRide();if(!v)W?.still(false);W?.run(!v&&view==='ride'&&!document.hidden);},
  // What was picked in the welcome. A touch, a key or a button still changes it later.
  play(k){if(k==='pad')usePad(true);else{usePad(false);setKeys(k==='keys');}}
});
readSetups();watchPads();addEventListener('hashchange', route);
// /play#get, from the page about the full game
const getLink = () => { if (location.hash !== '#get') return false; history.replaceState(null, '', '/play#me'); return true; }; const toGet = getLink(); addEventListener('hashchange', () => { if (getLink()) { route(); OFFER.open('game'); } });
// /play#signin, from the pages about the full game: straight to signing in
const inLink = () => { if (location.hash !== '#signin') return false; history.replaceState(null, '', '/play#me'); return true; }; const toIn = inLink(), comeIn = () => { if (!ACCOUNT.user()) ACCOUNT.signIn('Use the email you paid with.'); }; addEventListener('hashchange', () => { if (inLink()) { route(); comeIn(); } });
// /play#beta, from "Join the beta testers" on the front page: sign in with the box ticked, or show the switch to someone who is signed in. Nobody is added without a press of their own.
const betaLink = () => { if (location.hash !== '#beta') return false; history.replaceState(null, '', '/play#me'); return true; }; const toBeta = betaLink(), joinBeta = () => { if (!ACCOUNT.user()) return ACCOUNT.signIn('', true); const box = $('a-tester'); box?.scrollIntoView({ block: 'center' }); box?.focus({ preventScroll: true }); }; addEventListener('hashchange', () => { if (betaLink()) { route(); joinBeta(); } });
route(); ACCOUNT.boot().then(() => { if (toGet) OFFER.open('game'); else if (toIn) comeIn(); else if (toBeta) joinBeta(); });
const cameBack = !!S.intro; loadNews().then(() => { if (cameBack && !toGet && !toIn && !toBeta) offerCount().catch(e => console.warn(e)); return loadLive(); }).catch(e => console.warn(e));
CLIPS.all().then(async c => { clips = c; if (c.length) redrawClips(); CLOUD.run();
  for (const x of c) if (x.thumb === undefined) { const d = await CLIPS.bytes(x.id); if (d) await patchClip(x.id, { thumb: await CLIPS.thumb(d, x.type) }); redrawClips(); } // clips saved before thumbnails
}).catch(() => {});
addEventListener('online', () => CLOUD.refresh());
start3d().then(() => { teach(location.hash.startsWith('#pov-')); drawStill(); });
/* A phone keeps the game open for days, and an open page keeps running the version it started with. So look for a new one whenever
   you come back to it. If you are in the middle of something you get a button; otherwise it just starts the new one. */
$('newer').onclick=()=>renew();
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  let newer=false, checked=false, looked=Date.now();
  const busy=()=>BUILD?.on||REALM?.on||view==='replay'||sheet.open||W?.record()!=null||!!ONLINE.code||PARTY.on;
  const start=async()=>{if(W?.record()!=null){W.record(false);await new Promise(ok=>setTimeout(ok,500));}location.reload();};
  const look=()=>{if(Date.now()-looked<60000)return;looked=Date.now();checked=true;navigator.serviceWorker.getRegistration().then(r=>r?.update()).catch(()=>{});};
  $('newer').onclick=start;renew=start;
  freshen=()=>{checked=true;looked=Date.now();navigator.serviceWorker.getRegistration().then(r=>r?.update()).catch(()=>{});};
  // An update found while the page was loading doesn't count: that page already came fresh from the network.
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(checked){newer=true;$('newer').hidden=false;}});
  addEventListener('hashchange',look);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(newer&&!busy())start();else look();});
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready)
    .then(()=>{ $('signal').textContent='✓ Offline ready'; })
    .catch(()=>{ $('signal').textContent='Online only'; });
}
}
