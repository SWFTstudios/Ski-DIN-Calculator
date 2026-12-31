/* Only in copies made with `node app/build.mjs <app> --check`: tries what an app could break, then writes one line starting with STEEZ_TEST. */
addEventListener('load', async () => {
  if (!/^\/play$/.test(location.pathname)) return;
  const errors = [], wait = ms => new Promise(r => setTimeout(r, ms)), status = async (u, o) => { try { return (await fetch(u, o)).status; } catch (e) { return String(e); } };
  addEventListener('error', e => errors.push(String(e.message))); addEventListener('unhandledrejection', e => errors.push(String(e.reason?.message || e.reason)));
  for (let i = 0; i < 200 && !window.lapsReady; i++) await wait(1000);
  const found = { app: STEEZ_APP, ready: !!window.lapsReady, ground: await status('/land/tremnansen.js'), missing: await status('/no-such-file.js'), sound: await status('/media/air-outside-1.mp3'), account: await status('/api/me'), secure: isSecureContext && !!crypto.subtle, saves: (() => { try { localStorage.setItem('steez-check', '1'); return localStorage.getItem('steez-check') === '1'; } catch { return false; } })(), camera: !!navigator.mediaDevices, pads: !!navigator.getGamepads };
  // Riding online, there and back through the real server.
  found.online = await (async () => { try {
    const r = await fetch('/api/room', { method: 'POST' }); if (!r.ok) return 'room ' + r.status; const { code } = await r.json();
    const s = new WebSocket(STEEZ_SITE.replace('https', 'wss') + '/api/room/' + code); s.binaryType = 'arraybuffer';
    return await Promise.race([wait(15000).then(() => 'no answer'), new Promise(done => { s.onopen = () => s.send('ping'); s.onmessage = e => { if (e.data === 'pong') { done(true); s.close(); } }; s.onclose = e => done('closed ' + e.code); })]);
  } catch (e) { return String(e); } })();
  found.fonts = await document.fonts.load('italic 800 20px "Barlow Condensed"').then(f => f.length > 0 || 'none of ' + document.fonts.size, e => String(e));
  found.errors = errors; found.ok = found.ready && found.ground === 200 && found.missing === 404 && found.sound === 200 && found.account === 200 && found.secure && found.saves && found.online === true && found.fonts === true;
  const line = 'STEEZ_TEST ' + JSON.stringify(found); console.log(line); if (STEEZ_APP === 'ios') webkit.messageHandlers.log.postMessage(line);
});
