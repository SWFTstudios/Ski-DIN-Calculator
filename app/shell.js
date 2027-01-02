/* The first script on every page inside the Mac, Windows, iPhone and Android apps. The website never loads it.
   STEEZ_APP says which app this is ('mac', 'windows', 'ios' or 'android') and STEEZ_SITE where the website is; both are set above this line. */
(() => {
  const phone = STEEZ_APP === 'ios' || STEEZ_APP === 'android';
  // The files are already inside the app, so nothing needs saving for offline.
  try { delete Navigator.prototype.serviceWorker; } catch {}
  // There are no browser bars to lose, so the game doesn't offer to.
  if (phone) Object.defineProperty(navigator, 'standalone', { value: true });

  // Hands a file to the app in pieces, which saves it or opens the phone's own share sheet.
  const PIECE = 393216, base64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  async function hand(file, name, to) {
    const app = STEEZ_APP === 'ios' ? { begin: (n, t) => post('file', { do: 'begin', name: n, type: t }), add: d => post('file', { do: 'add', data: d }), end: s => post('file', { do: 'end', share: s }) } : SteezPhone;
    app.begin(name, file.type || 'application/octet-stream');
    for (let at = 0; at < file.size; at += PIECE) app.add(base64(new Uint8Array(await file.slice(at, at + PIECE).arrayBuffer())));
    app.end(to === 'share');
  }
  const post = (to, m) => webkit.messageHandlers[to].postMessage(m);
  if (phone) {
    const click = HTMLAnchorElement.prototype.click, blobs = new Map(), make = URL.createObjectURL, drop = URL.revokeObjectURL;
    // Keep hold of what a blob: link stands for, because the phone can't download one itself.
    URL.createObjectURL = o => { const u = make.call(URL, o); if (o instanceof Blob) blobs.set(u, o); return u; };
    URL.revokeObjectURL = u => { blobs.delete(u); drop.call(URL, u); };
    const save = a => { const b = a.hasAttribute('download') && blobs.get(a.href); if (b) hand(b, a.download || 'SWFT SNOW', 'save').catch(console.error); return !!b; };
    HTMLAnchorElement.prototype.click = function () { if (!save(this)) click.call(this); };
    addEventListener('click', e => { const a = e.target.closest?.('a[download]'); if (a && save(a)) e.preventDefault(); }, true);
  }
  if (STEEZ_APP === 'android') { // Android's web view has no share sheet of its own
    navigator.canShare = d => !!d && (d.files ? d.files.length === 1 : !!(d.url || d.text));
    navigator.share = async d => { if (d.files?.length) return hand(d.files[0], d.files[0].name, 'share'); SteezPhone.share([d.text, d.url].filter(Boolean).join('\n')); };
  }
  if (STEEZ_APP !== 'ios') return;

  // iPhones have no vibration for web pages, but an app may tap.
  navigator.vibrate = p => { const ms = Array.isArray(p) ? Math.max(0, ...p.filter((_, i) => i % 2 === 0)) : +p; if (ms > 0) post('buzz', ms); return true; };
  // A file sent as it is loses its contents on the way to the app; plain bytes don't.
  const ask = window.fetch;
  window.fetch = async (u, o) => { if (o?.body instanceof Blob) { const type = o.body.type, headers = new Headers(o.headers); if (type && !headers.has('content-type')) headers.set('content-type', type); o = { ...o, headers, body: await o.body.arrayBuffer() }; } return ask(u, o); };
  /* Riding online: the server only talks to pages of the website, so the app opens the connection and passes it on. */
  const open = new Map(); let last = 0;
  window.WebSocket = class {
    constructor(url) { this.readyState = 0; this.bufferedAmount = 0; this.id = ++last; open.set(this.id, this); post('socket', { do: 'open', id: this.id, url: String(url) }); }
    send(d) {
      if (this.readyState !== 1) return;
      const words = typeof d === 'string', data = words ? d : base64(new Uint8Array(d.buffer || d, d.byteOffset || 0, d.byteLength));
      this.bufferedAmount += data.length; post('socket', { do: 'send', id: this.id, data, words, size: data.length });
    }
    close(code = 1000) { if (this.readyState > 1) return; this.readyState = 2; post('socket', { do: 'close', id: this.id, code }); }
  };
  window.steezSocket = (id, what, data, code) => {
    const s = open.get(id); if (!s) return;
    if (what === 'open') { s.readyState = 1; s.onopen?.({}); }
    else if (what === 'sent') s.bufferedAmount -= data;
    else if (what === 'words') s.onmessage?.({ data });
    else if (what === 'bytes') s.onmessage?.({ data: Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer });
    else if (what === 'close') { open.delete(id); s.readyState = 3; s.onclose?.({ code }); }
  };
})();
