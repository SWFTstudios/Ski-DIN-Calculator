/* The phones and what you can put on them: colors, chat styles, cases, keychains and rings. No DOM and no sound in here.
   The names are made up, and so are the looks: nothing here is a real phone or a real maker's ring. calls.js keeps what you picked,
   callsui.js and phonekit.css draw it, phonesound.js plays it. A key in PHONES is also a model in cell.js, which is the same phone in your hand. */

/* Colors are [name, body, edge, keys]. Chat styles are {name, bg, fg, a: the other one's bubble, af: its words, b: yours, bf: its words}.
   test/phonekit.test.mjs checks that all of it can be read. */
export const PHONES={
  brick:{name:'Brickett 5',kind:'Old-school phone',price:40,note:'Old-school phone. Real buttons, one green screen, never dies.',
    colors:{navy:['Navy','#27406e','#14233f','#c9d4e6'],coal:['Coal','#2b2f33','#131618','#cfd5d9'],brick:['Brick','#a5402f','#5c1f15','#f3ddd4'],lime:['Lime','#8fb52c','#4e6512','#f4f9df']},
    looks:{pea:{name:'Pea soup',bg:'#a9bd7a',fg:'#18220c',a:'#a9bd7a',af:'#18220c',b:'#18220c',bf:'#c4d894'},ice:{name:'Ice',bg:'#a8cfe0',fg:'#0b2230',a:'#a8cfe0',af:'#0b2230',b:'#0b2230',bf:'#c5e6f4'},amber:{name:'Amber',bg:'#e9a94b',fg:'#2a1602',a:'#e9a94b',af:'#2a1602',b:'#2a1602',bf:'#ffd08a'}}},
  flip:{name:'Snapjack',kind:'Flip phone',price:75,note:'Flip phone. Snaps shut. Tiny, blocky video.',
    colors:{silver:['Silver','#b9c2c9','#7d888f','#f4f6f7'],pink:['Bubblegum','#e879a6','#9c3b66','#ffe6f0'],blue:['Ice blue','#7fb0d8','#3d6a90','#eef7ff'],black:['Black','#2a2c31','#0f1013','#aeb6bd']},
    looks:{sky:{name:'Blue sky',bg:'#d5e8fb',fg:'#10243c',a:'#ffffff',af:'#10243c',b:'#1f5fae',bf:'#ffffff'},gum:{name:'Bubblegum',bg:'#fde0ec',fg:'#4a0f2b',a:'#ffffff',af:'#4a0f2b',b:'#b02a68',bf:'#ffffff'},night:{name:'Night bus',bg:'#101a3c',fg:'#e8edff',a:'#25336b',af:'#e8edff',b:'#ffd84d',bf:'#1c1700'}}},
  slide:{name:'Glider',kind:'Slide phone',price:240,note:'Slide phone. Slim metal, full keyboard. Soft, warm video.',
    colors:{steel:['Steel','#aeb6bd','#5b646c','#566570'],wine:['Wine','#7c2944','#3f0f20','#6b4a56'],teal:['Teal','#1f6f73','#0c3b3e','#3e6669'],white:['White','#eceff1','#a5adb3','#6b767e']},
    looks:{lime:{name:'Lime glow',bg:'#0e1410',fg:'#eaffd9',a:'#26332a',af:'#eaffd9',b:'#a6f03c',bf:'#122200'},sunset:{name:'Sunset',bg:'#2c1233',fg:'#ffe9dc',a:'#4d2453',af:'#ffe9dc',b:'#ff9a5a',bf:'#2c0f00'},deep:{name:'Deep blue',bg:'#0d1c38',fg:'#e6f0ff',a:'#24406f',af:'#e6f0ff',b:'#6fd3ff',bf:'#00202e'}}},
  droid:{name:'Fennec 8',kind:'Smartphone',price:480,note:'Smartphone. Big square screen, wide lens, colors that match.',
    colors:{sage:['Sage','#a9bfa4','#6f8769','#e9f1e6'],sand:['Sand','#d9c6a5','#9d8a68','#fbf4e6'],ink:['Ink','#262a33','#0f1116','#c9cfda'],coral:['Coral','#ee7f68','#a8452f','#ffe9e4']},
    looks:{meadow:{name:'Meadow',bg:'#f2f7ec',fg:'#1a2116',a:'#dbe8d0',af:'#1a2116',b:'#3b6a2c',bf:'#ffffff'},clay:{name:'Clay',bg:'#fff3ee',fg:'#2b1712',a:'#ffdacd',af:'#2b1712',b:'#97401f',bf:'#ffffff'},dusk:{name:'Dusk',bg:'#15131d',fg:'#e9e4f4',a:'#322e41',af:'#e9e4f4',b:'#cdbcff',bf:'#22123f'}}},
  smart:{name:'Pomelo 12',kind:'Smartphone',price:650,note:'Smartphone. All screen. Sharp, steady video.',
    colors:{snow:['Snow','#eef0f2','#b4bac0','#ffffff'],night:['Night','#1b1e24','#4b525b','#cfd5d9'],lilac:['Lilac','#c9bbe8','#8c7bb5','#ffffff'],gold:['Gold','#e6cfa3','#a98c56','#fffaf0']},
    looks:{day:{name:'Daylight',bg:'#ffffff',fg:'#14171a',a:'#e6e9ed',af:'#14171a',b:'#1767d6',bf:'#ffffff'},dark:{name:'Lights out',bg:'#000000',fg:'#f4f6f8',a:'#26292e',af:'#f4f6f8',b:'#1f6fe0',bf:'#ffffff'},peel:{name:'Peel',bg:'#fff6ee',fg:'#2a1509',a:'#ffe1ca',af:'#2a1509',b:'#c2410c',bf:'#ffffff'}}}
};
/* Cases go on any phone. `skin` and `ink` are the colors, `art` the picture on the back (phonekit.css). KIOSK is Elombe's own label. */
export const CASES={
  clear:{name:'Clear',price:5,skin:'#ffffff',ink:'#8d99a2',art:'clear'},
  grip:{name:'Big grip',price:8,skin:'#ff6a1a',ink:'#a83a00',art:'grip'},
  knit:{name:'Knit sock',price:10,skin:'#b3263c',ink:'#fff1e0',art:'knit'},
  topo:{name:'Trail map',price:10,skin:'#17466b',ink:'#bfe3ff',art:'topo'},
  core:{name:'Old ski',price:12,skin:'#b98a52',ink:'#6b4520',art:'core'},
  k1:{name:'KIOSK Obsidian',price:15,skin:'#121214',ink:'#f2f0eb',art:'kiosk'},
  k2:{name:'KIOSK Hudson Haze',price:15,skin:'#e4e1da',ink:'#121214',art:'kiosk'},
  k3:{name:'KIOSK Racing Blue',price:15,skin:'#364679',ink:'#f2f0eb',art:'kiosk'},
  k4:{name:'KIOSK Yellow Cab',price:15,skin:'#f5d547',ink:'#c8211e',art:'kiosk'}
};
// Keychains, drawn 40 wide and 48 high, hanging from the middle of the top.
const O='stroke="#14171a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
export const CHARMS={
  pom:{name:'Pom-pom',price:4,art:`<g fill="#ff5d8f" ${O}><path d="M20 6l4 5 6-2 1 6 6 2-3 6 4 5-6 3 0 6-6 0-3 6-5-4-6 3-2-6-6-1 1-6-5-4 5-5-2-6 6-1 2-6 6 2z"/></g><path d="M13 19l4 3M26 17l-3 4M14 31l4-2M27 30l-4-2" ${O} fill="none"/>`},
  mitt:{name:'Lost mitten',price:5,art:`<path d="M12 8h14v8q6 6 6 16 0 13-12 13T9 32V22q-7 5-7-1 0-4 10-9z" fill="#2f7fd1" ${O}/><path d="M11 8h16v7H11z" fill="#fff" ${O}/>`},
  bell:{name:'Cowbell',price:5,art:`<path d="M12 10h16l6 28H6z" fill="#e3b341" ${O}/><path d="M14 10q0-6 6-6t6 6" fill="none" ${O}/><circle cx="20" cy="41" r="4" fill="#8a6414" ${O}/>`},
  skis:{name:'Tiny skis',price:6,art:`<g ${O}><path d="M12 6q4-4 5 2l3 34h-6z" fill="#e8402a"/><path d="M29 6q-4-4-5 2l-3 34h6z" fill="#e8402a"/><path d="M13 24h6M22 24h6" stroke-width="4"/></g>`},
  burger:{name:'Burger',price:6,art:`<g ${O}><path d="M4 22q0-14 16-14t16 14z" fill="#d98a3a"/><path d="M3 23h34l-4 5-5-3-6 4-6-4-6 3z" fill="#7cc142"/><path d="M5 29h30v5H5z" fill="#6b3a1e"/><path d="M5 35h30q0 8-8 8H13q-8 0-8-8z" fill="#d98a3a"/></g><path d="M14 14h.1M21 12h.1M27 16h.1" stroke="#fff3d6" stroke-width="3" stroke-linecap="round"/>`},
  disco:{name:'Disco ball',price:8,art:`<circle cx="20" cy="25" r="17" fill="#c8d2dc" ${O}/><path d="M4 20h32M4 30h32M20 8q-13 17 0 34M20 8q13 17 0 34M20 8v34" fill="none" stroke="#5d6b78" stroke-width="1.5"/><path d="M11 13h5v5h-5zM25 22h5v6h-5z" fill="#fff"/><path d="M12 31h5v5h-5z" fill="#ff7ad9"/><path d="M27 32h4v4h-4z" fill="#59e3ff"/>`},
  kiosk:{name:'KIOSK tag',price:8,art:`<path d="M10 6h20l4 5v32H6V11z" fill="#121214" ${O}/><circle cx="20" cy="12" r="2.5" fill="#f2f0eb"/><path d="M15 20v17M26 20l-10 9 10 8" fill="none" stroke="#f2f0eb" stroke-width="4"/>`}
};
export const LOUD={ring:'Ring',buzz:'Buzz only',off:'Silent'};
const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k), first=o=>Object.keys(o)[0];
// Whatever was saved, made safe: {color:{phone:id}, look:{phone:id}, case, charm, ring, loud}. No ring means the phone's own.
export function kit(o){
  o=o&&typeof o==='object'?o:{};const each=(key,list)=>Object.fromEntries(Object.entries(PHONES).filter(([k,p])=>has(p[list],o[key]?.[k])).map(([k])=>[k,o[key][k]]));
  return {color:each('color','colors'),look:each('look','looks'),case:has(CASES,o.case)?o.case:'',charm:has(CHARMS,o.charm)?o.charm:'',ring:has(PHONES,o.ring)?o.ring:'',loud:has(LOUD,o.loud)?o.loud:'ring'};
}
export const colorOf=(k,model)=>k.color[model]||first(PHONES[model].colors), lookOf=(k,model)=>k.look[model]||first(PHONES[model].looks);
// Everything the drawing needs, as CSS variables.
export function paint(k,model){
  const [,shell,edge,key]=PHONES[model].colors[colorOf(k,model)], t=PHONES[model].looks[lookOf(k,model)], c=CASES[k.case];
  return `--shell:${shell};--edge:${edge};--key:${key};--bg:${t.bg};--fg:${t.fg};--a:${t.a};--af:${t.af};--b:${t.b};--bf:${t.bf}${c?`;--skin:${c.skin};--ink:${c.ink}`:''}`;
}
// The same for the phone in your hand while you ride.
export const inHand=(k,model)=>({shell:PHONES[model].colors[colorOf(k,model)][1],...k.case?{skin:CASES[k.case].skin}:{}});
export const charm=(id,cls='')=>CHARMS[id]?`<svg class="charm ${cls}" viewBox="0 -26 40 74" aria-hidden="true"><path d="M20-26V6" stroke="#14171a" stroke-width="2.5"/><path d="M20-26V6" stroke="#f4f4f4" stroke-width="1" stroke-dasharray="3 2"/>${CHARMS[id].art}</svg>`:'';
