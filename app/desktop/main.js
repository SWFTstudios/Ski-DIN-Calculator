// The Mac and Windows app: one window with the game in it. See docs/apps.md.
const { app, BrowserWindow, Menu, net, session, shell } = require('electron');
const { join } = require('node:path');
const { readFileSync, writeFileSync } = require('node:fs');
const { makeServe } = require('./serve.js');
const at = app.isPackaged ? process.resourcesPath : join(__dirname, '..'), APP = JSON.parse(readFileSync(join(at, 'app.json'), 'utf8'));
const HOME = `https://${APP.host}`, PLAY = HOME + '/play', TEST = process.env.STEEZ_TEST; // STEEZ_TEST=<picture file>: start, check, take a picture, quit
const ours = u => { try { return new URL(u).origin === HOME; } catch { return false; } };
const outside = u => { if (/^(https|mailto):/.test(u)) shell.openExternal(u); };
// Passing a request on loses where it came from, and the server only takes changes from its own pages. Every page in this window is one of those.
const online = req => { const headers = new Headers(req.headers); if (new URL(req.url).hostname === APP.host) headers.set('origin', HOME); return net.fetch(req.url, { method: req.method, headers, body: req.body, duplex: 'half', credentials: 'include', bypassCustomProtocolHandlers: true }); };
let win = null;
app.setName(APP.file);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('web-contents-created', (_, c) => {
  c.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  c.on('will-frame-navigate', e => { if (!ours(e.url)) { e.preventDefault(); outside(e.url); } });
  c.on('will-attach-webview', e => e.preventDefault());
});
function open() {
  win = new BrowserWindow({ width: 1280, height: 800, minWidth: 480, minHeight: 360, backgroundColor: '#050912', title: APP.name, show: false, autoHideMenuBar: true, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false } });
  win.once('ready-to-show', () => win.show()); win.on('closed', () => win = null);
  win.loadURL(PLAY);
}
app.whenReady().then(() => {
  const s = session.defaultSession, OK = ['media', 'fullscreen', 'pointerLock', 'clipboard-sanitized-write', 'screen-wake-lock'];
  s.setPermissionRequestHandler((c, what, answer) => answer(ours(c.getURL()) && OK.includes(what)));
  s.setPermissionCheckHandler((c, what, origin) => ours(origin) && OK.includes(what));
  s.protocol.handle('https', makeServe({ www: join(at, 'www'), host: APP.host, app: process.platform === 'win32' ? 'windows' : 'mac', net: online }));
  Menu.setApplicationMenu(Menu.buildFromTemplate([...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []), { role: 'editMenu' }, { label: 'View', submenu: [{ role: 'togglefullscreen' }, { role: 'reload' }, { role: 'resetZoom' }] }, { role: 'windowMenu' }]));
  open(); app.on('activate', () => { if (!win) open(); });
  if (TEST) check();
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin' || TEST) app.quit(); });
// Waits for what app/check.js (in a copy made with --check) writes down.
function check() {
  const end = async (found, ok) => { writeFileSync(TEST, (await win.webContents.capturePage()).toPNG()); writeFileSync(TEST + '.txt', found); console.log(found); app.exit(ok ? 0 : 1); };
  win.webContents.on('console-message', e => { if (e.message.startsWith('STEEZ_TEST ')) end(e.message, e.message.includes('"ok":true')); });
  setTimeout(() => end('STEEZ_TEST never answered', false), 240000);
}
