/* Is the last bidder's deficit about bidding last or about playing last? (1 Dec 2026, Matt Glassman's project.)
 *
 *   node lead.js <players> <cards> <deals> <seed>      -> one JSON line on stdout
 *
 * The puzzle: at five and six players the dealer finishes $0.50 to $0.65 a deal behind the other seats, far more
 * than the measured price of the hook, and Matt's objection stands: a dealer who may bid anything should do at least
 * as well as the next-to-last seat. In the game the dealer's seat is two things at once: it bids last, and it plays
 * last to the first trick. Here they are taken apart.
 *
 * Seats are numbered in bidding order (seat 1 bids first, the last seat is the dealer). Each real deal is bid and
 * played 1 + players ways, all by the bid simulation (walking sampler) and the plain play network:
 *   T        today's game: the dealer is hooked, seat 1 leads the first trick
 *   L[k]     no hook, and seat k+1 leads the first trick (k = 0 is the usual lead; k = players-1 has the last
 *            bidder leading)
 * The change of leader is made inside the play-out itself, so each bidder's own simulation knows who will lead.
 * The play network is told only where it sits in the trick, never who bid when, so any first leader is ordinary to it.
 * NOT covered: the bidding network's picture of how the OTHER seats bid still assumes the usual lead and a hooked
 * dealer, so bids here are a little worse informed than in a game really played this way.
 * Recorded for each way: every seat's bid, tricks and money.
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman.
 */
const fs = require('fs'), path = require('path'), os = require('os');
const pagePath = process.env.OHHELL_PAGE || (fs.existsSync(path.join(__dirname, 'ohhell-play.html')) ? path.join(__dirname, 'ohhell-play.html') : path.join(__dirname, '..', '..', 'ohhell-play.html'));
const page = fs.readFileSync(pagePath, 'utf8').split('\n'), a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
if (a < 0 || b < 0) throw new Error('page layout not recognised');
let inScript = true; let body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
if (!body.includes('function simChainDeals(')) throw new Error('this page has no walking sampler');
// change 1: the dealer's forbidden bid can be allowed
const HOOK = 'banned = (pos===P-1) ? n-claimed : -1;'; if (!body.includes(HOOK)) throw new Error('simulateBid has changed: hook line not found');
body = body.replace(HOOK, 'banned = (pos===P-1 && !opt.free) ? n-claimed : -1;');
// change 2: who leads the first trick can be set (both play-out routines; the bid simulation uses them too)
const LEAD = 'let leader=0;'; if (body.split(LEAD).length !== 3) throw new Error('play-out has changed: expected two first-leader lines');
body = body.split(LEAD).join('let leader=LEAD0%P;');
const stubs = 'let LEAD0=0; const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_ohhell_lead_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={simulateBid,muFor,auctionFactor,bidAt,playHandNet,playHand,netCovers,vienna,mulberry32,suitOf,setKnown:k=>{KNOWN=k;},setLead:k=>{LEAD0=k;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const [P, n, deals, seed] = process.argv.slice(2, 6).map(Number), rng = M.mulberry32(seed);
const out = { P, n, deals, seed, T: [], L: [], fell: 0, sims: 0 }, t0 = Date.now();
for (let d = 0; d < deals; d++) {
  const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = (rng() * (i + 1)) | 0; const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const hands = []; for (let q = 0; q < P; q++) hands.push(deck.slice(q * n, (q + 1) * n).sort((x, y) => x - y)); const turned = P * n < 52 ? deck[P * n] : -1, trump = turned >= 0 ? M.suitOf(turned) : -1;
  const sd = (seed * 1000 + d) >>> 0;
  const bid = (pos, prior, free) => { M.setKnown(turned >= 0 ? [turned] : []); const est = M.muFor(hands[pos], trump, n, P, pos), claimed = prior.reduce((x, y) => x + y, 0), adj = Math.max(0, Math.min(n, est * M.auctionFactor(n, P, claimed, P - pos)));
    const r = M.simulateBid(hands[pos], trump, turned, n, P, pos, prior, { bid: M.bidAt(adj, n, pos === P - 1 && !free ? n - claimed : -1), est, adj }, (sd ^ Math.imul(pos + 1, 0x9e3779b1)) >>> 0, { chain: true, free });
    out.sims++; if (r.by !== 'simulation') out.fell++; return r.bid; };
  const run = (lead, free) => { M.setLead(lead); const bids = []; for (let pos = 0; pos < P; pos++) bids.push(bid(pos, bids, free));
    const won = M.netCovers(P, n, trump) ? M.playHandNet(hands, bids, trump, P, n, turned) : M.playHand(hands, bids, trump, P, n); let tot = 0; const v = bids.map((x, s) => M.vienna(x, won[s], n)); for (const x of v) tot += x;
    return [bids, won, v.map(x => +(x - tot / P).toFixed(3))]; };
  out.T.push(run(0, false)); const row = []; for (let k = 0; k < P; k++) row.push(run(k, true)); out.L.push(row);
}
M.setLead(0); out.seconds = +((Date.now() - t0) / 1000).toFixed(1);
console.log(JSON.stringify(out));
