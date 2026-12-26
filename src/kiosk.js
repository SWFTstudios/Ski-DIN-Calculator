/* What the KIOSK shop says is on sale right now, asked of onlyatthekiosk.com's own list (/api/merch) at most every ten minutes.
   Only a piece's id and whether it can be bought are passed on. If the shop can't be reached the game uses the list it was built with. */
const SHOP = 'https://onlyatthekiosk.com/api/merch';
export const tidy = d => Array.isArray(d?.items) ? Object.fromEntries(d.items.slice(0, 300).filter(o => typeof o?.id === 'string' && /^[a-z0-9-]{2,24}$/.test(o.id)).map(o => [o.id, o.status === 'available'])) : null;
export default async function line(req) {
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET' } });
  let sale = null; try { const r = await fetch(SHOP, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(4000), cf: { cacheTtlByStatus: { '200-299': 600, '300-599': 0 }, cacheEverything: true } }); if (r.ok) sale = tidy(await r.json()); } catch (e) { console.warn('KIOSK list', e?.message); }
  return Response.json({ sale: sale && Object.keys(sale).length ? sale : null }, { headers: { 'cache-control': sale ? 'public, max-age=600' : 'no-store', 'x-content-type-options': 'nosniff' } });
}
