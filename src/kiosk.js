/* What the KIOSK shop says is on sale right now, asked of onlyatthekiosk.com's own list (/api/merch) at most every ten minutes.
   Only a piece's id, whether it is out, and whether the shop can take an order at all (`open`) are passed on. If the shop can't be reached the game uses the list it was built with. */
const SHOP = 'https://onlyatthekiosk.com/api/merch';
const BAG = 'https://onlyatthekiosk.com/api/cart'; // answers 503 while the shop has no way to pay
export const tidy = d => Array.isArray(d?.items) ? Object.fromEntries(d.items.slice(0, 300).filter(o => typeof o?.id === 'string' && /^[a-z0-9-]{2,24}$/.test(o.id)).map(o => [o.id, o.status === 'available'])) : null;
export default async function line(req) {
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET' } });
  let sale = null; try { const r = await fetch(SHOP, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(4000), cf: { cacheTtlByStatus: { '200-299': 600, '300-599': 0 }, cacheEverything: true } }); if (r.ok) sale = tidy(await r.json()); } catch (e) { console.warn('KIOSK list', e?.message); }
  let open = null; if (sale) try { const r = await fetch(BAG, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(4000), cf: { cacheTtlByStatus: { '200-299': 600, '300-599': 300 }, cacheEverything: true } }); open = r.ok ? true : r.status === 503 ? false : null; } catch (e) { console.warn('KIOSK bag', e?.message); }
  return Response.json({ open, sale: sale && Object.keys(sale).length ? sale : null }, { headers: { 'cache-control': sale ? 'public, max-age=600' : 'no-store', 'x-content-type-options': 'nosniff' } });
}
