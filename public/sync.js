/* Joining two copies of someone's data. No DOM in here.
   base is what this device last shared with the account: anything changed since then wins, everything else comes from the account. */
const SYNC = (() => {
  const obj = o => !!o && typeof o === 'object' && !Array.isArray(o), same = (a, b) => stable(a) === stable(b);
  const stable = v => JSON.stringify(v, (_, x) => obj(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
  function merge(base, here, there) {
    const out = {}; for (const k of new Set([...Object.keys(here || {}), ...Object.keys(there || {})])) { if (k === '__proto__') continue;
      const b = base?.[k], h = here?.[k], t = there?.[k], v = obj(h) && obj(t) ? merge(obj(b) ? b : {}, h, t) : same(h, b) ? t : h; if (v !== undefined) out[k] = v; } return out;
  }
  // First sign-in on a device: the account's details win, and tricks keep whichever is further along.
  function first(here, there) { if (!there) return here;
    const out = { p: { ...here.p, ...there.p }, g: { ...here.g, ...there.g } }, s = out.p.status = { ...there.p?.status }; for (const [k, v] of Object.entries(here.p?.status || {})) s[k] = Math.max(v, s[k] || 0); out.p.dates = { ...here.p?.dates, ...there.p?.dates }; return out; }
  return { merge, first, same };
})();
if (typeof module !== 'undefined') module.exports = SYNC;
