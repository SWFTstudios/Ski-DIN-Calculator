/* Brand and model names for the pickers. Names only, no specs: those change by size and season.
   One line per brand: "Brand: Model/tags, Model/tags". Tags are search words:
   p park, a all-mountain, w powder, g groomers, r race, t touring, m moguls. No tag is fine.
   A brand with no models still shows in the list, and people can always type their own. */
const GEAR = (() => {
  const TAGS = { p: 'park freestyle twin tip', a: 'all-mountain', w: 'powder freeride', g: 'groomers carving', r: 'race', t: 'touring backcountry', m: 'moguls' };
  const parse = text => text.trim().split('\n').map(line => {
    const at = line.indexOf(':'), brand = (at < 0 ? line : line.slice(0, at)).trim();
    const models = at < 0 ? [] : line.slice(at + 1).split(',').map(m => { const [, n, t = ''] = m.trim().match(/^(.*?)(?:\/([pawgrtm]+))?$/); return { name: n, words: [...t].map(c => TAGS[c]).join(' ') }; }).filter(m => m.name);
    return { brand, models };
  }).sort((a, b) => a.brand.localeCompare(b.brand));

  const ski = parse(`
1000 Skis: Park/p, All Mountain/a, Freeride/w
4FRNT: Devastator/aw, Hoji/wt, Inthayne/w, MSP 91/a, MSP 99/a, MSP 107/aw, Raven/t, Renegade/w, Switch/pa
Alpina
Amplid
Armada: ARV 84/p, ARV 88/p, ARV 94/pa, ARV 96/pa, ARV 100/pa, ARV 106/pw, ARV 112/pw, ARV 116 JJ/w, ARW 84/p, ARW 88/p, ARW 94/pa, ARW 96/pa, BDog/p, BDog Edgeless/p, Declivity 82/a, Declivity 92/a, Declivity 102/a, Edollo/p, Invictus/a, Locator/t, Reliance 82/a, Reliance 92/a, Reliance 102/a, Stranger/pw, Tracer/t, Victa/a, Whitewalker/w
Atomic: Backland/t, Bent 85/p, Bent 90/pa, Bent 100/pa, Bent 110/w, Bent Chetler 120/w, Maven 86/a, Maven 93/a, Maverick 86/a, Maverick 88/a, Maverick 95/a, Maverick 100/a, Maverick 105/a, Punx/p, Redster G9/rg, Redster S9/rg, Redster X9/rg, Vantage/a
Augment
Black Crows: Atris/w, Anima/w, Camox/a, Captis/a, Corvus/w, Daemon/a, Divus/g, Justis/a, Mirus Cor/ga, Nocta/w, Octo/a, Orb Freebird/t, Camox Freebird/t, Solis/t, Vertis/a
Black Diamond: Helio/t, Impulse/a
Blizzard: Anomaly 84/a, Anomaly 88/a, Anomaly 94/a, Anomaly 102/a, Black Pearl 82/a, Black Pearl 88/a, Black Pearl 94/a, Bonafide/a, Brahma/a, Cochise/aw, Firebird/rg, Hustle 9/a, Hustle 10/a, Hustle 11/w, Rustler 9/a, Rustler 10/aw, Rustler 11/w, Sheeva 9/a, Sheeva 10/aw, Sheeva 11/w, Thunderbird/g, Zero G/t
Bomber
Candide
Coalition Snow
Coreupt
DPS: Carbon Pagoda/aw, Kaizen/aw, Lotus/w, Pagoda Tour/t, Wailer/aw, Yvette/aw
Dynafit: Blacklight/t, Free/t, Radical/t, Seven Summits/t
Dynastar: E-Cross/a, Legend/a, M-Cross/a, M-Free 90/pa, M-Free 99/pa, M-Free 108/w, M-Free 118/w, M-Pro 84/a, M-Pro 90/a, M-Pro 94/a, M-Pro 99/a, M-Tour/t, Menace 80/p, Menace 90/p, Menace 98/pa, Speed/rg
Elan: Ace/rg, Amphibio/g, Playmaker 91/pa, Playmaker 101/pa, Primetime/g, Ripstick 88/a, Ripstick 94/a, Ripstick 96/a, Ripstick 102/a, Ripstick 106/aw, Ripstick 116/w, Ripstick Tour/t, Wildcat/a, Wingman/ag
Extrem
Faction: Agent/t, Candide/pw, Chapter/pw, CT 1.0/p, CT 2.0/pa, CT 3.0/pw, CT 4.0/w, Dancer/a, Dictator/a, La Machine/wt, Mana/pw, Prodigy 0/p, Prodigy 1/p, Prodigy 2/pa, Prodigy 3/pa, Prodigy 4/w, Studio 0/p, Studio 1/p, Studio 2/p
Fischer: Nightstick/p, RC One/ga, RC4/rg, Ranger 90/a, Ranger 96/a, Ranger 102/aw, Ranger 108/w, Ranger 116/w, Transalp/t, The Curv/g
Folsom: Blister Pro/a, Cash/a, Hammer/aw, Primary/a, Spar/a
G3: FINDr/t, ROAMr/t, SEEKr/t
Goode
Hagan: Core/t, Ultra/t
Hart
Head: Crux/t, Framewall/p, Joy/g, Kore 87/a, Kore 91/a, Kore 93/a, Kore 94/a, Kore 99/a, Kore 100/a, Kore 105/aw, Kore 111/w, Oblivion 79/p, Oblivion 84/p, Oblivion 94/pa, Oblivion 102/pa, Supershape e-Magnum/g, Supershape e-Rally/g, Supershape e-Titan/g, Worldcup Rebels/rg
Icelantic: Maiden/a, Mystic/a, Nia Pro/a, Nomad/aw, Oracle/a, Pilgrim/a, Pioneer/a, Riveter/a, Saba Pro/w, Shaman/aw
ID One: Mogul/m
Indigo
J Skis: Allplay/pa, Escalator/t, Fastforward/a, Friend/w, Hotshot/aw, Joyride/p, Masterblaster/a, Slacker/t, Vacation/w
K2: Anthem/a, Crescendo/w, Disruption/ga, Dispatch/w, Iron Maiden/p, Mindbender 85/a, Mindbender 89/a, Mindbender 90C/a, Mindbender 96/a, Mindbender 99/a, Mindbender 106/aw, Mindbender 108/w, Mindbender 116/w, Omen/p, Omen Lite/p, Omen Team/p, Poacher/p, Press/p, Reckoner 92/pa, Reckoner 102/pa, Reckoner 110/w, Reckoner 112/w, Reckoner 122/w, Reckoner 124/w, Sight/p, Wayback/t
Kästle: DX/ga, FX/a, LX/g, MX/ga, Paragon/aw, TX/t, ZX/aw
Kneissl
Kye Shapes
La Sportiva
Libtech: Backwards/a, Wreckcreate/aw, Yewnifay/w
Liberty: Evolv/a, Genesis/a, Genome/w, Helix/p, Origin/aw, Radian/a, V-Series/g
Line: Bacon 108/pw, Bacon 115/w, Blade/ag, Blade Optic/a, Blend/pa, Chronic/pa, Chronic 94/pa, Chronic 101/pa, Honey Badger/p, Honey Badger TBL/p, Optic/a, Outline/w, Pandora/aw, Pescado/w, Ruckus/p, Sakana/aw, Sick Day/a, Sir Francis Bacon/pw, Tigersnake/p, Tom Wallisch Pro/p, Tom Wallisch Shorty/p, Vision/t, Vision Tour/t, Vulcan/pw, Wallisch Pro/p
Lusti
Majesty: Dirty Bear/pa, Superior/t, Superwolf/t, Vadera/aw, Vanguard/a, Velvet/a
Meier: Big Nose Kate/aw, Prospector/a, Quickdraw/a, Wired/a
Moment: Bella/a, Chipotle Banana/w, Commander/a, Countess/a, Deathwish/aw, Dirty Mind/a, Meridian/a, PB&J/pa, Ghost Chant/w, Sierra/a, Wildcat/w
Movement: Alp Tracks/t, Session/t
Nordica: Belle/a, Dobermann/rg, Enforcer 88/a, Enforcer 89/a, Enforcer 94/a, Enforcer 99/a, Enforcer 100/a, Enforcer 104/aw, Enforcer 110/w, Navigator/a, Santa Ana/a, Soul Rider/pa, Spitfire/g, Steadfast/a, Unleashed 90/pa, Unleashed 98/pa, Unleashed 108/w, Unleashed 114/w, Wild Belle/a
Ogasaka
ON3P: Billy Goat/w, Jeffrey/pw, Jessie/pw, Kartel/pa, Magnus/p, Mango/p, Woodsman/aw, Wrenegade/aw
Parlor: Cardinal/a, Kingfisher/a, Warbird/g
Praxis: GPO/w, MVP/a, Protest/w, Quixote/aw, UL/t
Prior
RMU: Apostle/a, North Shore/a, Professor/w, Valhalla/a
Rossignol: Arcade 80/a, Arcade 84/a, Arcade 88/a, Arcade 94/a, Black Ops 92/pa, Black Ops 98/pa, Black Ops Blazer/a, Black Ops Escaper/at, Black Ops Gamer/w, Black Ops Holyshred/pa, Black Ops Sender/aw, Experience 78/a, Experience 82/a, Experience 86/a, Experience 88/a, Hero Elite/rg, Hero Master/rg, Nova/g, Rallybird/a, Revolt 86/p, Revolt 90/pa, Revolt 96/pa, Revolt 104/pw, Revolt 114/w, Revolt 121/w, Sender/aw, Sender Free 110/w, Sender Soul/aw, Soul 7/aw, Trixie/p
Roxy
RVL8: Drop Everything/pa, Hush/p, Joint/p
Salomon: Addikt/g, Blank/w, Depart/pa, E S/Max/g, Lumen/a, MTN/t, NFX/p, QST 92/a, QST 94/a, QST 98/a, QST 100/a, QST 106/aw, QST Blank/w, QST Echo/wt, QST Lux/a, QST Lumen/a, QST Stella/w, S/Force/g, S/Race/rg, Stance 84/a, Stance 90/a, Stance 96/a, Stance 102/a, TNT/p
Season: Aero/a, Forma/w, Kin/pa, Nexus/a
Sego: Big Horn/aw, Cleaver/a, Condor/a, Prospect/p, UP/pa
SGN: Bitihorn/a, Galdhø/w
Shaggy's: Ahmeek/a, Brockway/a, Mancer/a
Skilogik
Skevik
Snowfeet
Stöckli: Laser AX/g, Laser CX/g, Laser GS/rg, Laser MX/g, Laser SC/g, Laser SL/rg, Laser SX/g, Laser WRT/g, Montero AR/g, Montero AS/g, Montero AX/g, Nela/a, Stormrider 88/a, Stormrider 95/a, Stormrider 102/aw
Surface: Daily/a, No Time/pa, Outsider/pa, Vibes/p
SkiTrab: Gavia/t, Maestro/t
Volant
Völkl: Blaze 82/a, Blaze 86/a, Blaze 94/at, Blaze 104/at, Blaze 106/at, Blaze 114/wt, Deacon/g, Flair/g, Kendo 88/a, Kendo 92/a, Kenja 88/a, Katana 108/aw, M7 Mantra/a, Mantra 102/a, M6 Mantra/a, Peregrine/g, Racetiger/rg, Rise/t, Revolt 81/p, Revolt 84/p, Revolt 86/p, Revolt 87/p, Revolt 90/pa, Revolt 95/pa, Revolt 96/pa, Revolt 104/pw, Revolt 114/w, Revolt 121/w, Secret 88/a, Secret 92/a, Secret 96/a, Secret 102/a
Vishnu: Wet/p, Wide/pa, Wet Freeride/pa
Voilé: Endeavor/t, HyperCharger/t, HyperVector/t, Manti/t, Objective/t, Vector/t
Wagner Custom
Weston
Whitedot: Altum/wt, Ragnarok/w, R.98/a
WNDR Alpine: Intention/t, Reason/t, Vital/t
Zag: Adret/t, Bakan/w, Harfang/a, Slap/w, Ubac/t
Zai
Blossom
Decathlon Wedze
Ferreol
Forest
Gilson
Karhu
Olin
Scott
Van Deer`);

  const boot = parse(`
Apex: Antero/a, Crestone/a
Arc'teryx: Procline/t
Armada: AR One/a
Atomic: Backland/t, Hawx Magna/a, Hawx Prime/a, Hawx Prime XTD/at, Hawx Ultra/a, Hawx Ultra XTD/at, Redster CS/rg, Redster Club Sport/rg, Savor/a
Black Diamond: Factor/t
Crispi
Dahu
Dalbello: Cabrio LV/a, Cabrio MV/a, Cabrio Free/at, Chakra/a, DRS/rg, DS/a, Il Moro/p, Krypton/pa, Kyra/a, Lupo/at, Menace/p, Panterra/a, Quantum/t, Veloce/a
Daleboot
Dynafit: Blacklight/t, Hoji Free/t, Radical/t, Ridge/t, TLT/t
Fischer: Cruzar/a, RC One/ga, RC Pro/a, RC4/rg, RC4 The Curv/rg, Ranger/a, Ranger Free/at, Transalp/t
Full Tilt: Ascendant/at, B&E/p, Classic/p, Descendant/pa, Drop Kick/p, First Chair/pa, Plush/a, Tom Wallisch/p
Head: Edge/a, Formula/a, Kore/at, Nexo/a, Raptor/rg, Vector/a
K2: Anthem/a, BFC/a, Cortex/a, Diverge/pa, Dispatch/t, FL3X Diverge/pa, FL3X Method/p, FL3X Revolver/pa, Method/p, Mindbender/at, Recon/a, Revolver/pa, Revolve TBL/p, Luv/a
Lange: Concept/a, LX/a, RS/rg, RX/a, Shadow/a, World Cup/rg, XC/a, XT Free/at, XT3/at, XT3 Free/at, XT3 Tour/t
Movement: Explorer/t
Nordica: Cruise/a, Dobermann/rg, HF/a, Promachine/a, Speedmachine/a, Sportmachine/a, Strider/at, The Cruise/a, Unlimited/at
Phaenom: FR 01/a, FS 01/p
Raichle: Flexon/pam
Rossignol: Alias/a, Allspeed/a, Alltrack/a, Evo/a, Hero World Cup/rg, Hi-Speed/a, Kelia/a, Pure/a, Speed/a, Track/a, Vizion/a
Roxa: Element/a, R/Fit/a, R3/at, RX/at, RFit/a
Salomon: MTN/t, QST Access/a, QST Pro/at, S/Lab MTN/t, S/Max/a, S/Pro/a, S/Pro Alpha/a, S/Pro HV/a, S/Pro MV/a, S/Pro Supra/a, S/Race/rg, Shift Pro/at, Shift Alpha/at, Select/a, X Pro 80/a, X Pro 80 W/a, X Pro 90/a, X Pro 100/a, X Pro 100 W/a, X Pro 110/a, X Pro 120/a, X Pro 130/a, X Pro Custom Heat/a
Scarpa: 4-Quattro/at, F1/t, Gea/t, Maestrale/t, Maestrale RS/t
Scott: Cosmos/t, Celeste/t, Freeguide/at
La Sportiva: Skorpius/t, Solar/t, Vanguard/t, Vega/t
Strolz
Tecnica: Cochise/at, Firebird/rg, Mach BOA/a, Mach Sport/a, Mach1 HV/a, Mach1 LV/a, Mach1 MV/a, Zero G Peak/t, Zero G Tour/t`);

  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/gi, 'o').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const list = { ski, boot };
  const rows = Object.fromEntries(Object.entries(list).map(([k, bs]) => [k, bs.flatMap(b => [{ brand: b.brand, model: '', n: b.models.length, key: norm(b.brand) },
    ...b.models.map(m => ({ brand: b.brand, model: m.name, key: norm(`${b.brand} ${m.name} ${m.words}`) }))])]));
  // every typed word must start a word in the entry; "arv88" also finds "ARV 88"
  const hit = (key, q) => { const ws = q.split(' '), ks = ' ' + key, tight = key.replace(/ /g, ''); return ws.every(w => ks.includes(' ' + w) || (w.length > 2 && tight.includes(w))); };
  const search = (kind, text) => { const q = norm(text); return q ? rows[kind].filter(r => hit(r.key, q)) : rows[kind].filter(r => !r.model); };
  const models = (kind, brand) => rows[kind].filter(r => r.model && norm(r.brand) === norm(brand));
  return { list, search, models, norm };
})();
if (typeof module !== 'undefined') module.exports = GEAR;
