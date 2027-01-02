/* The wardrobe: every hat, top, pair of pants, graphic and extra a rider can wear, and the skins that put them together. No DOM in here.
   The ids are what kit.js and body.js draw, so each one below exists in the 3D rider. */
const WARDROBE = (() => {
  const LINE = typeof KIOSK !== 'undefined' ? KIOSK : require('./kiosk.js');
  const SHOP = typeof LODGE !== 'undefined' ? LODGE : require('./lodge.js');
  const SLOTS = {
    hat: { name: 'Hats', tint: 'helmet', items: { helmet: 'Park helmet', brim: 'Brim helmet', skate: 'Skate lid', full: 'Full face lid', ears: 'Fleece ears', beanie: 'Cuffed beanie', pom: 'Pom beanie', cap: 'Backwards cap', bucket: 'Bucket hat', trapper: 'Trapper hat', hood: 'Hood up', mohawk: 'Mohawk lid', dino: 'Dino spikes', bunny: 'Bunny ears', prop: 'Propeller beanie', none: 'No hat' } },
    cut: { name: 'Tops', tint: 'jacket', items: { hoodie: 'Heavy hoodie', shell: 'Long shell', anorak: 'Half-zip anorak', puffer: 'Puffer', flannel: 'Flannel', sherpa: 'Sherpa fleece', knit: 'Rail knit', tee: 'T-shirt', vest: 'Puffer vest', workvest: 'Work vest' } },
    beneath: { name: 'Worn underneath', tint: 'inner', items: { tee: 'T-shirt', hoodie: 'Hoodie' } }, // shows under a vest and under a jacket worn open
    fit: { name: 'Fit', items: { usual: 'Usual fit', baggy: 'Extra baggy' } },
    legs: { name: 'Pants', tint: 'pants', items: { cargo: 'Baggy cargos', camo: 'Camo cargos', stripe: 'Track stripe', denim: 'Washed denim', work: 'Double knee', bibs: 'Bibs', sherpa: 'Sherpa pants', plain: 'Clean shell' } },
    hands: { name: 'Gloves', tint: 'mitts', items: { mitts: 'Padded mitts', puffy: 'Puffy mittens', trigger: 'Trigger mitts', gloves: 'Snow gloves', pipe: 'Pipe gloves', work: 'Leather work gloves', gauntlet: 'Long cuff gloves', bones: 'Bone gloves', burst: 'Sunburst palms', paws: 'Bear paws', bare: 'Bare hands' } },
    art: { name: 'Graphics', tint: 'deck', items: { brush: 'Brush stroke', flame: 'Flames', check: 'Checker', topo: 'Contour lines', split: 'Half and half', daisy: 'Daisies', koi: 'Two koi', serpent: 'Serpent', moth: 'Night moth', ridge: 'Alpenglow', bloom: 'Hothouse', xray: 'X-ray', chrome: 'Melt', kiosk: 'KIOSK', corvid: 'Corvid', daybreak: 'Daybreak', timber: 'Timber', comet: 'Snow comet', tide: 'Low tide', spray: 'Edge spray' } },
    eyes: { name: 'Eyewear', tint: 'lens', items: { goggles: 'Mirror goggles', up: 'Goggles up', visor: 'Helmet visor', shades: 'Speed shades', round: 'Round shades', square: 'Square shades', aviator: 'Aviators', cat: 'Cat eye shades' } },
    head: { name: 'Your face', tint: 'skin', items: { one: 'Face 1', two: 'Face 2', three: 'Face 3', four: 'Face 4', five: 'Face 5', six: 'Face 6' } },
    style: { name: 'Haircut', tint: 'hair', items: { crop: 'Short crop', buzz: 'Buzz cut', fade: 'Low fade', skinfade: 'High skin fade', waves: '360 waves', curls: 'Curly top fade', flattop: 'High top fade', afro: 'Afro', twists: 'Short twists', locs: 'Locs', cornrows: 'Cornrows', slick: 'Slicked back', curtains: 'Curtains', shag: 'Shag', mullet: 'Mullet', topknot: 'Top knot', bald: 'Bald',
      long: 'Long and straight', wavy: 'Long waves', bob: 'Bob', fringe: 'Bob with bangs', pony: 'Ponytail', highpony: 'High ponytail', braids: 'Two braids', boxbraids: 'Box braids', spacebuns: 'Space buns', puffs: 'Two puffs',
      mohawk: 'Mohawk', liberty: 'Liberty spikes', shock: 'Electric shock', palm: 'Palm tree', bowl: 'Bowl cut', bolt: 'Lightning fade', rattail: 'Rat tail', clown: 'Giant afro' } },
    face: { name: 'Face cover', tint: 'mask', items: { tube: 'Neck tube', bare: 'Bare face', bandana: 'Bandana', skull: 'Skull tube', beard: 'Beard' } },
    // Boots and bindings, which clip together (boots.js draws them, fitted.js says how they ride).
    skiboot: { name: 'Ski boots', tint: 'boots', items: { four: 'Four buckles', three: 'Three-piece', dial: 'Dial and buckles' } },
    skibind: { name: 'Ski bindings', tint: 'binds', items: { pivot: 'Turntable', step: 'Classic step-in', tour: 'Hybrid touring' } },
    boardboot: { name: 'Snowboard boots', tint: 'boots', items: { lace: 'Laces', dial: 'Two dials', cleat: 'Step-in boots' } },
    boardbind: { name: 'Snowboard bindings', tint: 'binds', items: { strap: 'Two straps', rear: 'Rear entry', cleat: 'Step-in' } }
  };
  // The painted graphics' own ground colors, as in artwork.js. The base color starts there when you pick one.
  const GROUND = { koi: '#0d4450', serpent: '#e6d9bd', moth: '#1c1630', ridge: '#f0a058', bloom: '#121513', xray: '#071a2b', chrome: '#c9b8ff', kiosk: '#121214', corvid: '#ede8d9', daybreak: '#101c32', timber: '#3068d6', comet: '#ece3cf', tide: '#7fc0b3', spray: '#14161a' };
  const EXTRAS = { pack: 'Backpack', sling: 'Sling bag', chain: 'Chain', phones: 'Headphones', camera: 'Helmet camera', pass: 'Lift pass', radio: 'Radio', scarf: 'Long scarf', tail: 'Fox tail', bumbag: 'Bum bag', beads: 'Party beads', cape: 'Cape', wings: 'Cardboard wings', teddy: 'Teddy bear', bib: 'Race bib', boombox: 'Boombox' };
  /* Body shape: each slider runs from -10 to 10. Its name, and what the two ends do. shape.js bends the rider to it. */
  const BODY = { Overall: { tall: ['Height', 'Shorter', 'Taller'], build: ['Build', 'Lighter', 'Sturdier'] },
    'Upper body': { shoulders: ['Shoulders', 'Narrower', 'Broader'], chest: ['Torso', 'Slimmer', 'Deeper'], waist: ['Waist', 'Narrower', 'Wider'], arms: ['Arms', 'Slimmer', 'Thicker'], reach: ['Arm length', 'Shorter', 'Longer'] },
    'Lower body': { hips: ['Hips', 'Narrower', 'Wider'], legs: ['Legs', 'Slimmer', 'Thicker'], stride: ['Leg length', 'Shorter', 'Longer'] }, Head: { head: ['Head size', 'Smaller', 'Bigger'] } };
  const PARTS = Object.values(BODY).flatMap(o => Object.keys(o));
  const SHAPES = { lanky: { name: 'Lanky', tall: 6, build: -6, shoulders: -2, waist: -3, arms: -4, reach: 6, legs: -4, stride: 7 }, compact: { name: 'Compact', tall: -6, build: 2, shoulders: 3, arms: 3, legs: 4, stride: -4 },
    quick: { name: 'Quick', tall: -2, build: -5, waist: -4, legs: 2, arms: -2, stride: 3 }, power: { name: 'Powerhouse', tall: 2, build: 4, shoulders: 7, chest: 5, waist: -2, arms: 6, legs: 7, hips: 2 }, solid: { name: 'Solid', tall: 0, build: 7, chest: 4, waist: 5, hips: 4, arms: 3, legs: 4 }, giant: { name: 'Giant', tall: 10, build: 4, shoulders: 6, chest: 4, arms: 3, reach: 4, legs: 2, head: -3 } };
  // Prints cover a whole skin and only come with it.
  const PRINTS = ['none', 'dye', 'bones', 'cow', 'block', 'crew', 'peaks', 'aurora', 'leopard', 'ice', 'camo'];
  // First Light skins use the existing garment panels. Purchased tops still take precedence in dress().
  const KITS = {
    raven: { name: 'KIOSK · Raven', jacket: '#101c32', pants: '#ddd7c8', helmet: '#101722', cut: 'hoodie', legs: 'cargo', lens: '#ff572e', frame: '#ede8d9', mask: '#121b2a', deck: GROUND.corvid, art: 'corvid', mark: 'light0' },
    cirrus: { name: 'KIOSK · Cirrus', jacket: '#ede8d9', pants: '#283044', helmet: '#ece6d8', cut: 'shell', legs: 'plain', lens: '#457ee6', frame: '#121214', mask: '#1b2330', deck: GROUND.daybreak, art: 'daybreak', mark: 'light1' },
    spruce: { name: 'KIOSK · Spruce', jacket: '#342e30', pants: '#968976', helmet: '#282021', cut: 'hoodie', legs: 'work', hat: 'beanie', lens: '#fe7c31', frame: '#151821', mask: '#251f1a', deck: GROUND.timber, art: 'timber', mark: 'light2' },
    cobalt: { name: 'KIOSK · Cobalt', jacket: '#3068d6', pants: '#151b25', helmet: '#e7e1d5', cut: 'anorak', second: '#214086', legs: 'cargo', lens: '#f4542e', frame: '#1d2132', mask: '#14171d', deck: GROUND.corvid, art: 'corvid', mark: 'light3' },
    redhood: { name: 'Red hood', jacket: '#ded7c6', second: '#a81e27', pants: '#26272b', helmet: '#141618', cut: 'anorak', legs: 'plain', hat: 'hood', lens: '#ff7a1f', frame: '#1a1b1d', mask: '#17181a', mitts: '#1c1d20', deck: '#a8262b', ink: '#e9e4d8', boots: '#24262a', hands: 'gloves' },
    cream: { name: 'All cream', jacket: '#d9d2c1', pants: '#cfc7b4', helmet: '#17191c', cut: 'hoodie', legs: 'plain', lens: '#3d8dff', frame: '#17191c', mask: '#17191c', mitts: '#1b1c1f', deck: '#22262b', ink: '#d9d2c1', boots: '#d8d3c6', hands: 'puffy' },
    olive: { name: 'Olive hoodie', jacket: '#4b523c', pants: '#25262a', helmet: '#5e1c28', cut: 'hoodie', legs: 'plain', hat: 'beanie', lens: '#ff8a3a', frame: '#17181a', strap: '#d8d2c3', mask: '#1b1c1e', mitts: '#d8d2c3', deck: '#2f4a66', ink: '#e6dfcf', boots: '#8a6f4d', hands: 'work' },
    stealth: { name: 'Night hood', jacket: '#2b2d32', pants: '#3a3c40', helmet: '#111214', cut: 'shell', legs: 'plain', hat: 'hood', lens: '#ff4f9a', frame: '#0f1012', mask: '#131416', mitts: '#1a1b1d', deck: '#d9d3c4', ink: '#c2452d', boots: '#1d1f22', hands: 'pipe' },
    night: { name: 'Night flash', jacket: '#3a463f', pants: '#8b8673', helmet: '#2a2e2c', cut: 'hoodie', legs: 'camo', lens: '#ff7a1f', frame: '#f2f1ec', mask: '#1b1e1d', deck: '#c8432b', ink: '#f2f1ec', boots: '#d9d6cc' },
    desert: { name: 'Desert shell', jacket: '#b9a078', pants: '#1c1c20', helmet: '#edeae3', cut: 'shell', lens: '#a0389a', frame: '#17171a', mask: '#edeae3', mitts: '#b98a4a', deck: '#f4f4f2', ink: '#c0302a', boots: '#26282b', extras: ['pack'], hands: 'gauntlet' },
    knit: { name: 'Rail knit', jacket: '#4a2436', pants: '#1d2138', helmet: '#17181a', cut: 'knit', hat: 'beanie', lens: '#7fd0dc', frame: '#141414', mask: '#141414', deck: '#9fd0dc', ink: '#2f8a5a', boots: '#d9d6cc', hands: 'pipe' },
    puffer: { name: 'Loud puffer', jacket: '#d3372f', second: '#7cc043', pants: '#1c1c20', helmet: '#17181a', cut: 'puffer', lens: '#c9ced2', frame: '#17181a', mask: '#17181a', deck: '#7cc043', ink: '#f1f1ee', boots: '#26282b', art: 'split', hands: 'puffy' },
    lumber: { name: 'Lumber yard', jacket: '#a8322a', pants: '#5d7489', helmet: '#c98a2b', cut: 'flannel', legs: 'denim', hat: 'beanie', face: 'beard', lens: '#58b04a', frame: '#f2f1ec', mitts: '#b98a4a', mask: '#2a2320', deck: '#c98a2b', ink: '#2a2320', boots: '#6b4a30', art: 'topo', hands: 'work' },
    yeti: { name: 'Yeti', jacket: '#eef0ee', pants: '#e6e9e8', helmet: '#eef0ee', cut: 'sherpa', legs: 'sherpa', hat: 'ears', lens: '#4aa3d8', frame: '#1c2226', mask: '#6f9fc2', mitts: '#eef0ee', cuffs: '#6f9fc2', deck: '#6fb4dc', ink: '#ffffff', boots: '#c9d3d8', art: 'topo', extras: ['tail'], hands: 'paws' },
    bones: { name: 'Bones', jacket: '#141517', pants: '#141517', helmet: '#141517', cut: 'hoodie', legs: 'plain', print: 'bones', hat: 'beanie', face: 'skull', lens: '#d0342c', frame: '#141517', mask: '#141517', deck: '#141517', ink: '#eceae2', boots: '#1d1f22', art: 'flame', hands: 'bones' },
    retro: { name: 'Throwback 94', jacket: '#1f8f96', second: '#e8447a', pants: '#3b2f78', helmet: '#f3c62f', cut: 'anorak', legs: 'stripe', print: 'block', hat: 'pom', lens: '#f3c62f', frame: '#e8447a', mask: '#3b2f78', mitts: '#e8447a', deck: '#f3c62f', ink: '#e8447a', boots: '#f2f1ec', art: 'check', hands: 'puffy' },
    crew: { name: 'Lift crew', jacket: '#e8641b', pants: '#2b2f33', helmet: '#7a4a2a', cut: 'shell', legs: 'bibs', print: 'crew', hat: 'trapper', lens: '#e8b23a', frame: '#17181a', mask: '#2b2f33', mitts: '#d9a441', deck: '#2b2f33', ink: '#e8641b', boots: '#26282b', art: 'split', extras: ['radio', 'pass'], hands: 'work' },
    swirl: { name: 'Tie-dye', jacket: '#e0559a', second: '#35a7c9', pants: '#efe9da', helmet: '#f2c230', cut: 'hoodie', legs: 'work', print: 'dye', hat: 'bucket', face: 'bandana', eyes: 'shades', lens: '#7b4fd0', frame: '#f2f1ec', mask: '#35a7c9', deck: '#35a7c9', ink: '#f7e06a', boots: '#efe9da', art: 'daisy', extras: ['chain'], hands: 'trigger' },
    cow: { name: 'Cow town', jacket: '#f3f0e8', pants: '#7a5236', helmet: '#3a2a20', cut: 'sherpa', legs: 'work', print: 'cow', hat: 'cap', face: 'bandana', lens: '#e08a2b', frame: '#3a2a20', mask: '#b2322a', mitts: '#c98f52', deck: '#f3f0e8', ink: '#1b1817', boots: '#5a3a24', art: 'check', hands: 'work' },
    track: { name: 'Track day', jacket: '#1d2f6b', second: '#f1f1ee', pants: '#1d2f6b', helmet: '#f1f1ee', cut: 'anorak', legs: 'stripe', hat: 'cap', eyes: 'shades', face: 'bare', lens: '#e33b2f', frame: '#f1f1ee', mask: '#1d2f6b', mitts: '#f1f1ee', deck: '#e33b2f', ink: '#1d2f6b', boots: '#f1f1ee', art: 'split', extras: ['chain', 'phones'], hands: 'pipe' },
    staten: { name: 'Staten Island', jacket: '#e2a81d', second: '#17181a', pants: '#2b3b55', helmet: '#17181a', cut: 'puffer', legs: 'denim', hat: 'beanie', lens: '#e8b23a', frame: '#17181a', mask: '#17181a', mitts: '#17181a', deck: '#17181a', ink: '#e2a81d', boots: '#b98146', art: 'split', extras: ['chain'], hands: 'gloves' },
    buffalo: { name: 'Buffalo', jacket: '#25282a', pants: '#5d6148', helmet: '#141517', cut: 'hoodie', legs: 'camo', hat: 'hood', lens: '#d0342c', frame: '#141517', mask: '#141517', mitts: '#141517', deck: '#5d6148', ink: '#d0342c', boots: '#26282b', art: 'flame', hands: 'trigger' },
    blackout: { name: 'Blackout', jacket: '#1b1c1f', pants: '#1b1c1f', helmet: '#141517', cut: 'puffer', legs: 'cargo', hat: 'beanie', eyes: 'shades', lens: '#59616b', frame: '#0f1011', mask: '#141517', mitts: '#141517', deck: '#141517', ink: '#8c9198', boots: '#1d1f22', art: 'topo', hands: 'gloves' },
    vest: { name: 'Vest and tee', jacket: '#3d5a3c', second: '#d8a13a', inner: '#ece8dc', pants: '#8b8673', helmet: '#d8a13a', cut: 'vest', beneath: 'tee', legs: 'cargo', hat: 'cap', eyes: 'shades', face: 'bare', lens: '#e8b23a', frame: '#17181a', mask: '#3d5a3c', mitts: '#b98a4a', deck: '#d8a13a', ink: '#3d5a3c', boots: '#d9d6cc', art: 'topo', hands: 'work' },
    layers: { name: 'Vest and hoodie', jacket: '#26282c', inner: '#b9452f', pants: '#5d7489', helmet: '#17181a', cut: 'vest', beneath: 'hoodie', legs: 'denim', hat: 'beanie', lens: '#ff8a3a', frame: '#17181a', mask: '#17181a', mitts: '#17181a', deck: '#b9452f', ink: '#ece8dc', boots: '#26282b', art: 'brush', hands: 'gloves' },
    foreman: { name: 'Foreman', jacket: '#a87843', inner: '#33424f', pants: '#33383f', helmet: '#c98a2b', cut: 'workvest', beneath: 'hoodie', legs: 'work', hat: 'hood', lens: '#58b04a', frame: '#17181a', mask: '#33383f', mitts: '#b98a4a', deck: '#a87843', ink: '#1b1817', boots: '#6b4a30', art: 'split', hands: 'work' },
    spring: { name: 'Spring laps', jacket: '#35a7c9', pants: '#e9e6dc', helmet: '#f1f1ee', cut: 'tee', legs: 'plain', hat: 'bucket', eyes: 'shades', face: 'bare', lens: '#e8447a', frame: '#f1f1ee', mask: '#35a7c9', mitts: '#f1f1ee', deck: '#e8447a', ink: '#f7e06a', boots: '#f2f1ec', art: 'daisy', hands: 'bare' },
    loose: { name: 'Afterbang', jacket: '#efece2', second: '#1b1c1f', pants: '#c4ab7e', helmet: '#1b1c1f', cut: 'anorak', fit: 'baggy', legs: 'cargo', eyes: 'up', face: 'bare', head: 'three', lens: '#f2c230', frame: '#17181a', strap: '#f2c230', mask: '#17181a', mitts: '#efece2', deck: '#f2c230', ink: '#17181a', boots: '#efece2', art: 'split', hands: 'gloves' },
    tipsup: { name: 'Ink and white', jacket: '#15161c', pants: '#17181e', helmet: '#111216', cut: 'hoodie', fit: 'baggy', legs: 'plain', hat: 'beanie', lens: '#2c3038', frame: '#0e0f11', mask: '#101114', mitts: '#5a2f28', deck: '#f3f2ee', ink: '#ed2027', boots: '#1b1c20', binds: '#1b1c20', hands: 'work', art: 'brush' },
    snowcam: { name: 'Snow camo', jacket: '#c9ab84', pants: '#e9e8e4', helmet: '#a9adb0', cut: 'shell', fit: 'baggy', legs: 'plain', print: 'camo', hat: 'beanie', lens: '#9ccb3c', frame: '#d8d23a', mask: '#8f8a80', mitts: '#1b1c1f', deck: GROUND.comet, ink: '#f0eee0', boots: '#1d1e21', hands: 'gloves', art: 'comet' },
    lipred: { name: 'Lip red', jacket: '#b3201f', pants: '#c9bfa9', helmet: '#2a2321', cut: 'anorak', legs: 'cargo', hat: 'beanie', lens: '#e2932c', frame: '#1b1c1f', mask: '#7c1719', mitts: '#1b1c1f', deck: '#cfcbd3', ink: '#213965', boots: '#1f2023', binds: '#ff6036', hands: 'gloves', art: 'topo' },
    sunburst: { name: 'Sunburst plaid', jacket: '#2f6f7c', pants: '#8a7a55', helmet: '#16171a', cut: 'flannel', fit: 'baggy', legs: 'cargo', hat: 'helmet', lens: '#3d8dff', frame: '#0f1012', mask: '#16171a', mitts: '#141517', deck: '#17181c', ink: '#f2f1ec', boots: '#26282b', hands: 'burst', art: 'split' },
    bonehood: { name: 'Bone hood', jacket: '#dfe3cf', pants: '#55575a', helmet: '#dfe3cf', cut: 'shell', fit: 'baggy', legs: 'plain', hat: 'hood', lens: '#d8456a', frame: '#e6e3da', mask: '#141517', mitts: '#1b1c1f', cuffs: '#6c6a66', deck: GROUND.spray, ink: '#ff6036', boots: '#1d1e21', binds: '#2a2c30', hands: 'gauntlet', art: 'spray' },
    lastlift: { name: 'Last chair', jacket: '#1d1e21', pants: '#1b1c1f', helmet: '#26282b', cut: 'shell', fit: 'baggy', legs: 'plain', hat: 'hood', lens: '#8fd3cf', frame: '#101113', mask: '#141517', mitts: '#4a4b4d', deck: GROUND.tide, ink: '#e6e39a', boots: '#1b1c1f', hands: 'puffy', art: 'tide' },
    fence: { name: 'Over the fence', jacket: '#1a1b1e', pants: '#8fabc2', helmet: '#c2762a', cut: 'puffer', fit: 'baggy', legs: 'denim', hat: 'beanie', eyes: 'shades', lens: '#e07b2b', frame: '#17181a', mask: '#c2762a', mitts: '#1b1c1f', deck: '#d5682f', ink: '#f0d9b8', boots: '#4b4742', hands: 'gloves', art: 'split', extras: ['pack'] },
    flame: { name: 'Red in powder', jacket: '#dd1d22', pants: '#17181b', helmet: '#2c6fc2', trim: '#f2f1ec', cut: 'anorak', fit: 'baggy', legs: 'plain', hat: 'helmet', lens: '#ff4a1f', frame: '#17181b', mask: '#16171a', mitts: '#1b1c1f', deck: '#d7e64a', ink: '#17181b', boots: '#1d1e21', hands: 'gloves', art: 'brush' },
    plain: { name: 'Plain shell', cut: 'shell', legs: 'cargo', lens: '#ff9a5c', frame: '#17181a', mask: '#1b1e1d', deck: '#ffffff', boots: '#e9edfb' }
  };
  const BASE = { hat: 'helmet', cut: 'hoodie', beneath: 'tee', fit: 'usual', legs: 'cargo', hands: 'mitts', art: 'brush', eyes: 'goggles', head: 'one', style: 'crop', face: 'tube', skiboot: 'four', skibind: 'pivot', boardboot: 'lace', boardbind: 'strap', print: 'none', extras: [] };
  // The pictures in wardrobe.webp, eight to a row, in this order. tools/thumbs.mjs draws them from the real rider.
  const PICTURES = [...Object.keys(KITS).map(k => 'kit-' + k), ...Object.entries(SLOTS).flatMap(([s, o]) => Object.keys(o.items).map(k => s + '-' + k)), ...Object.keys(SLOTS.art.items).map(k => 'board-' + k), ...Object.keys(EXTRAS).map(k => 'extra-' + k)];
  const HEX = /^#[0-9a-f]{6}$/i;
  /* KIOSK pieces. A saved one reads 'ess-tee.1': the piece, then which of its colours. */
  const piece = (slot, v) => { const m = typeof v === 'string' && /^([a-z0-9-]{2,24})\.(\d)$/.exec(v), o = m && Object.hasOwn(LINE.items, m[1]) && LINE.items[m[1]]; return o && Object.hasOwn(LINE.SLOTS, slot) && LINE.SLOTS[slot] === o.slot && o.ways[m[2]] ? { id: m[1], at: +m[2], ...o, way: o.ways[m[2]] } : null; };
  // A piece from the lodge shop, saved as its id.
  const shelf = (slot, v) => typeof v === 'string' && Object.hasOwn(SHOP.SLOTS, slot) && Object.hasOwn(SHOP.items, v) && SHOP.items[v].slot === SHOP.SLOTS[slot] ? { id: v, ...SHOP.items[v] } : null;
  const dark = c => { const n = parseInt(c.slice(1), 16); return .2126 * (n >> 16) + .7152 * (n >> 8 & 255) + .0722 * (n & 255) < 90; };
  // What they change on the rider. Everything else about the outfit stays.
  const dress = look => { const top = piece('ktop', look.ktop), hat = piece('khat', look.khat), neck = piece('kneck', look.kneck), o = { ...look };
    if (o.cut === 'tee') Object.assign(o, { cut: 'knit', under: dark(o.jacket || '#5f7fa8') ? '#cfcac0' : '#1d1f22', second: o.second || o.jacket }); // a T-shirt is a knit with bare arms
    if (top) Object.assign(o, { cut: top.type === 'hoodie' ? 'hoodie' : 'knit', print: 'none', jacket: top.way.color, second: top.way.rib || top.way.color, mark: top.way.cell }, top.type === 'tee' ? { under: dark(top.way.color) ? '#cfcac0' : '#1d1f22' } : {});
    if (hat) Object.assign(o, { hat: hat.type, helmet: hat.way.color, hatInk: hat.way.ink });
    if (neck) Object.assign(o, { extras: [...new Set([...look.extras || [], 'chain'])], curb: neck.way.color });
    for (const k of Object.keys(SHOP.SLOTS)) { const g = shelf(k, look[k]); if (g) Object.assign(o, g.wear, k === 'gtop' ? { mark: undefined, under: undefined } : {}); }
    return o; };
  // Only things that exist. Anything else in a saved or shared rider is dropped.
  const clean = w => { const o = {}; if (!w || typeof w !== 'object') return o; if (/^[a-z]{2,16}-[a-z]{2,16}$/.test(w.ride)) o.ride = w.ride;
    for (const [k, s] of Object.entries(SLOTS)) if (typeof w[k] === 'string' && Object.hasOwn(s.items, w[k])) o[k] = w[k];
    for (const k of ['deck', 'ink', 'lens', 'frame', 'strap', 'mitts', 'second', 'trim', 'mask', 'inner', 'hair', 'boots', 'binds']) if (HEX.test(w[k])) o[k] = w[k];
    for (const k of Object.keys(LINE.SLOTS)) if (piece(k, w[k])) o[k] = w[k];
    for (const k of Object.keys(SHOP.SLOTS)) if (shelf(k, w[k])) o[k] = w[k];
    for (const k of ['topEase', 'legEase']) if (Number.isInteger(w[k]) && Math.abs(w[k]) <= 10) o[k] = w[k];
    if (Array.isArray(w.extras)) o.extras = Object.keys(EXTRAS).filter(k => w.extras.includes(k));
    if (w.boom === 'high') o.boom = 'high'; // the boombox on the shoulder; else it hangs from the hand
    for (const k of ['wisps', 'tuck']) if (w[k] === true) o[k] = true; // two strands in front, and hair tucked in under a hat
    if (w.open === true) o.open = true; // every jacket is worn open, whatever the outfit
    const b = w.body && typeof w.body === 'object' ? Object.fromEntries(PARTS.filter(k => Number.isInteger(w.body[k]) && Math.abs(w.body[k]) <= 10).map(k => [k, w.body[k]])) : {}; if (Object.keys(b).length) o.body = b;
    return o; };
  const kit = id => ({ ...BASE, ...(Object.hasOwn(KITS, id) ? KITS[id] : KITS.plain) });
  return { SLOTS, GROUND, EXTRAS, PRINTS, KITS, BASE, PICTURES, BODY, PARTS, SHAPES, clean, kit, piece, shelf, dress };
})();
if (typeof module !== 'undefined') module.exports = WARDROBE;
