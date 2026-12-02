/* When the hook bars the bid the dealer wants, does it pick the right side? (2 Dec 2026, Matt Glassman's project.)
 *
 *   node hooked.js <players> <cards> <deals> <seed>      -> one JSON line on stdout
 *
 * The first-lead test showed the dealer's whole deficit is the hook: it bars the wanted bid in about a quarter of
 * deals, and the bots' dealer then goes one OVER 61% of the time at six players, at a cost of about $3.60 each time
 * against about $1.30 when it goes one under. The league's dealers go one under 56 to 58% of the time. That does not
 * show the bots choose wrongly (the hands differ), so here every such deal is played both ways.
 *
 * Each deal: the seats ahead bid as the game does. The dealer's bid is found as the game finds it (legal), and as it
 * would be with no hook (free). Then, on the real cards, with the plain play network, the dealer is given each of:
 * one under the barred number, one over it, the barred number itself, and its own legal choice. Also kept: the
 * dealer's own simulation table (what it expected from each bid), to see whether its expectations are honest.
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman.
 */
const fs = require('fs'), path = require('path'), os = require('os');
const pagePath = process.env.OHHELL_PAGE || (fs.existsSync(path.join(__dirname, 'ohhell-play.html')) ? path.join(__dirname, 'ohhell-play.html') : path.join(__dirname, '..', '..', 'ohhell-play.html'));
const page = fs.readFileSync(pagePath, 'utf8').split('\n'), a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
if (a < 0 || b < 0) throw new Error('page layout not recognised');
let inScript = true; let body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
if (!body.includes('function simChainDeals(')) throw new Error('this page has no walking sampler');
const HOOK = 'banned = (pos===P-1) ? n-claimed : -1;'; if (!body.includes(HOOK)) throw new Error('simulateBid has changed: hook line not found');
body = body.replace(HOOK, 'banned = (pos===P-1 && !opt.free) ? n-claimed : -1;');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_ohhell_hd_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={simulateBid,muFor,auctionFactor,bidAt,playHandNet,playHand,netCovers,vienna,mulberry32,suitOf,setKnown:k=>{KNOWN=k;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const [P, n, deals, seed] = process.argv.slice(2, 6).map(Number), rng = M.mulberry32(seed);
const out = { P, n, deals, seed, rows: [], fell: 0 }, t0 = Date.now(), D = P - 1;
for (let d = 0; d < deals; d++) {
  const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = (rng() * (i + 1)) | 0; const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const hands = []; for (let q = 0; q < P; q++) hands.push(deck.slice(q * n, (q + 1) * n).sort((x, y) => x - y)); const turned = P * n < 52 ? deck[P * n] : -1, trump = turned >= 0 ? M.suitOf(turned) : -1;
  const sd = (seed * 1000 + d) >>> 0;
  const sim = (pos, prior, free) => { M.setKnown(turned >= 0 ? [turned] : []); const est = M.muFor(hands[pos], trump, n, P, pos), claimed = prior.reduce((x, y) => x + y, 0), adj = Math.max(0, Math.min(n, est * M.auctionFactor(n, P, claimed, P - pos)));
    const r = M.simulateBid(hands[pos], trump, turned, n, P, pos, prior, { bid: M.bidAt(adj, n, pos === P - 1 && !free ? n - claimed : -1), est, adj }, (sd ^ Math.imul(pos + 1, 0x9e3779b1)) >>> 0, { chain: true, free }); if (r.by !== 'simulation') out.fell++; return r; };
  const prior = []; for (let pos = 0; pos < D; pos++) prior.push(sim(pos, prior, false).bid);
  const ban = n - prior.reduce((x, y) => x + y, 0), L = sim(D, prior, false), F = sim(D, prior, true);
  // the dealer's result on the real cards with a given bid: [money, tricks]
  const real = bd => { if (bd < 0 || bd > n) return null; const bids = prior.concat([bd]), won = M.netCovers(P, n, trump) ? M.playHandNet(hands, bids, trump, P, n, turned) : M.playHand(hands, bids, trump, P, n); let tot = 0; const v = bids.map((x, s) => M.vienna(x, won[s], n)); for (const x of v) tot += x; return [+(v[D] - tot / P).toFixed(3), won[D]]; };
  const tab = t => (t || []).map(x => [x.bid, x.edge, x.makes]);
  // ban: the barred bid (outside 0..n when nothing is barred); legal, free: the dealer's two choices; then its tables and the real results
  out.rows.push(ban >= 0 && ban <= n ? [ban, L.bid, F.bid, tab(L.table), tab(F.table), real(ban - 1), real(ban + 1), real(ban), L.bid === ban - 1 || L.bid === ban + 1 ? null : real(L.bid)] : [ban, L.bid, F.bid]);
}
out.seconds = +((Date.now() - t0) / 1000).toFixed(1);
console.log(JSON.stringify(out));
