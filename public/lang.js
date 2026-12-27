/* The game in other languages. The game is written in English and stays that way: this swaps finished English words on the page for the player's language,
   using the English itself as the key, and leaves English wherever there is no translation. Nobody has to call anything. How to write for it: docs/languages.md.
   Words drawn on a canvas are the exception: draw LANG.t('Words').
   Anything inside translate="no" is left alone: names people typed, and the ski setup page, where a wrong word about bindings could hurt someone. */
const LANG = (() => {
  const LIST = { en: 'English', fr: 'Français', de: 'Deutsch', es: 'Español', ja: '日本語' }; // a new language: its name here, public/lang-<id>.js, and its two lines in src/worker.js
  const NUM = /\d+(?:[.,:]\d+)*/g, WORD = /\p{L}/u, tidy = s => s.replace(/\s+/g, ' ').trim();

  /* From a list of translations, a function from English to the other language, or undefined.
     'Back@stick' is the word Back inside the element whose id is stick, for a word that means two things.
     '# runs' is any number, 'Best {0}' is any words, and '<1>…</1>' is the first bold word, key or link inside the sentence. */
  const plain = k => k.replace(/\{\d\}/g, '').length; // the more words of its own, the sooner it is tried
  function reader(dict) {
    const has = k => Object.hasOwn(dict, k), none = new Set();
    const shapes = Object.keys(dict).filter(k => /\{\d\}/.test(k)).sort((a, b) => plain(b) - plain(a)).map(k => {
      const names = []; return { k, names, re: new RegExp('^' + k.split(/(\{\d\}|#)/).map(p => p === '#' ? (names.push('#'), '(\\d+(?:[.,:]\\d+)*)') : /^\{\d\}$/.test(p) ? (names.push(p), '(.+?)') : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('') + '$') };
    });
    const read = (s, deep = 0) => {
      if (!WORD.test(s)) return; if (has(s)) return dict[s];
      const shape = s.replace(NUM, '#'); if (none.has(shape)) return;
      if (has(shape)) { const n = s.match(NUM) || []; let i = 0; return dict[shape].replace(/#/g, () => n[i++] ?? ''); }
      if (deep < 3) for (const { k, names, re } of shapes) {
        const m = re.exec(s); if (!m) continue;
        const n = m.slice(1).filter((_, i) => names[i] === '#'); let i = 0;
        return dict[k].replace(/#|\{\d\}/g, p => p === '#' ? n[i++] ?? '' : (v => read(v, deep + 1) ?? v)(m[1 + names.indexOf(p)] ?? ''));
      }
      if (none.size > 4000) none.clear(); none.add(shape);
    };
    return read;
  }
  if (typeof document === 'undefined') return { LIST, reader };

  const KEY = 'steez-lang', ATTRS = ['aria-label', 'title', 'placeholder', 'alt'], SKIP = 'script,style,textarea,[translate=no],form[data-entry]' /* age and a parent's permission: legal words, not ours to translate */, INLINE = /^(A|B|BR|BUTTON|EM|I|KBD|OUTPUT|SMALL|SPAN|STRONG|U)$/;
  let id = 'en', read = null, rich = false, sited = new Set(), eye = null, missed = null;
  const was = new WeakMap(), named = new WeakMap(), whole = new Map(); // text → {en, to}; element → its attributes in English; sentence with parts → how to put it back
  const look = (s, el) => {
    const k = tidy(s), at = sited.has(k) && el?.closest('[id]')?.id, to = (at ? read(k + '@' + at) : undefined) ?? read(k); if (to === undefined) { if (missed && WORD.test(k)) missed.add(k); return; } return s.match(/^\s*/)[0] + to + s.match(/\s*$/)[0];
  };

  function text(n) {
    const old = was.get(n); if (old && old.to === n.data) return; // ours already
    const en = n.data, to = WORD.test(en) ? look(en, n.parentNode) : undefined; if (to === undefined) { was.delete(n); return; }
    const o = n.parentNode; if (o?.nodeName === 'OPTION' && !o.hasAttribute('value')) o.setAttribute('value', o.value);
    was.set(n, { en, to }); if (to !== en) n.data = to;
  }
  function attrs(el) {
    for (const a of ATTRS) {
      const en = el.getAttribute(a); if (!en) continue; const old = named.get(el)?.[a]; if (old?.to === en) continue;
      const to = look(en, el); if (to === undefined) continue;
      if (!named.has(el)) named.set(el, {}); named.get(el)[a] = { en, to }; if (to !== en) el.setAttribute(a, to);
    }
  }
  /* A sentence with bold words, keys or links in it is translated whole, because the order of the words changes. */
  function sentence(el) {
    if (whole.has(el)) return false; const kids = [...el.childNodes].filter(n => n.nodeType !== 8);
    if (kids.length < 2 || !kids.some(n => n.nodeType === 3 && WORD.test(n.data)) || !kids.every(n => n.nodeType === 3 || INLINE.test(n.nodeName) && !n.children.length)) return false;
    const parts = kids.filter(n => n.nodeType === 1); if (!parts.length || parts.some(p => p.matches(SKIP))) return false;
    const inside = n => n.nodeType === 3 ? n.data : `<${parts.indexOf(n) + 1}>${n.textContent}</${parts.indexOf(n) + 1}>`, k = tidy(kids.map(inside).join('')), to = read(k);
    if (to === undefined) { missed?.add(k); return false; }
    whole.set(el, kids);
    const put = []; to.split(/(<(\d)>.*?<\/\2>)/).forEach((p, i) => {
      if (i % 3 === 2) return; if (i % 3 === 0) { if (p) { const n = document.createTextNode(p); was.set(n, { en: p, to: p }); put.push(n); } return; }
      const part = parts[p[1] - 1], words = p.slice(3, -4); if (words !== part.textContent) { const en = part.textContent; part.textContent = words; if (part.firstChild) was.set(part.firstChild, { en, to: words }); } put.push(part);
    });
    el.replaceChildren(...put); return true;
  }
  function walk(n) {
    if (n.nodeType === 3) return text(n); if (n.nodeType !== 1 || n.matches(SKIP)) return;
    attrs(n); if (rich && n.firstElementChild) sentence(n);
    for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  function seen(list) {
    const done = new Set();
    for (const m of list) {
      const el = m.target, box = el.nodeType === 1 ? el : el.parentElement; if (!el.isConnected || !box || box.closest(SKIP)) continue;
      if (m.type === 'attributes') attrs(el); else if (m.type === 'characterData') text(el);
      else { if (!done.has(el) && m.addedNodes.length) { done.add(el); if (whole.has(el) && ![...el.childNodes].some(c => was.has(c))) whole.delete(el); if (rich && el.firstElementChild) sentence(el); } for (const n of m.addedNodes) if (n.isConnected) walk(n); }
    }
    for (const el of whole.keys()) if (!el.isConnected) whole.delete(el);
    eye.takeRecords(); // what was just written is not news
  }
  function undo() {
    eye?.disconnect(); eye = null; const back = document.createTreeWalker(document.documentElement, 5);
    for (const [el, kids] of whole) if (el.isConnected) el.replaceChildren(...kids);
    whole.clear(); // the words inside the parts go back below
    for (let n = back.currentNode; n; n = back.nextNode()) {
      if (n.nodeType === 3) { const o = was.get(n); if (o && o.to === n.data) { n.data = o.en; } was.delete(n); }
      else { const o = named.get(n); if (o) { for (const a in o) if (n.getAttribute(a) === o[a].to) n.setAttribute(a, o[a].en); named.delete(n); } }
    }
  }
  /* The game sometimes asks what a label says before it writes to it. It gets its own English back, so nothing in the game needs to know about any of this. */
  const real = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  const honest = on => on ? Object.defineProperty(Element.prototype, 'textContent', { configurable: true, enumerable: true, set: real.set, get() { const n = this.firstChild; if (n && n.nodeType === 3 && !n.nextSibling) { const o = was.get(n); if (o && o.to === n.data) return o.en; } return real.get.call(this); } }) : delete Element.prototype.textContent;

  const begin = dict => {
    read = reader(dict); rich = Object.keys(dict).some(k => k.includes('<1>')); sited = new Set(Object.keys(dict).filter(k => k.includes('@')).map(k => k.slice(0, k.indexOf('@')))); honest(true); eye = new MutationObserver(seen);
    walk(document.documentElement); eye.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };
  let asked = 0; const fit = document.createElement('style'); // a language whose letters need other sizes or line breaks brings its own few styles
  async function use(to, keep = true) {
    if (!LIST[to]) to = 'en'; const n = ++asked; let dict = null, css = '';
    if (to !== 'en') try { ({ default: dict, css = '' } = await import(`./lang-${to}.js`)); } catch (e) { console.warn(e); return false; }
    if (n !== asked) return true; if (keep) try { localStorage.setItem(KEY, to); } catch {}
    if (eye) undo(); honest(false); read = null; id = to; document.documentElement.lang = to; fit.textContent = css; if (css) document.head.append(fit); if (dict) begin(dict);
    dispatchEvent(new Event('steez-lang')); return true;
  }
  const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  // Nobody has chosen yet: the first language of this device that the game speaks.
  const first = () => { const s = saved(); if (LIST[s]) return s; return (navigator.languages || [navigator.language]).map(l => String(l).slice(0, 2).toLowerCase()).find(l => LIST[l]) || 'en'; };
  addEventListener('storage', e => { if (e.key === KEY && LIST[e.newValue] && e.newValue !== id) use(e.newValue, false); });
  const start = first(); if (start !== 'en') use(start, false);
  return { LIST, reader, use, get id() { return id; }, t: s => read?.(s) ?? s, get missed() { return missed; }, set missed(s) { missed = s; } };
})();
if (typeof module !== 'undefined') module.exports = LANG; else window.LANG = LANG;
