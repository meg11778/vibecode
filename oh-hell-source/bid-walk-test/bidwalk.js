/* Does the walking sampler make the bots bid better? (1 Dec 2026, Matt Glassman's project.)
 *
 *   node bidwalk.js <players> <cards> <deals> <seed>      -> one JSON line on stdout
 *
 * Today's bid simulation weighs whole imagined deals by every bid already made; late in the auction a handful of
 * deals carry all the weight (the dealer at 6 players 8 cards: about 55 deals' worth, and half the time it gives up
 * and takes the bidding network's plain bid). The walking sampler (simChainDeals in simbid_block.js) draws deals that
 * fit the bids ahead directly, so every deal counts. Each real deal is bid three ways and played out by the plain
 * network:
 *   A  every seat bids as the game does today
 *   B  every seat bids with the walking sampler
 *   C  the seats ahead bid as today, only the dealer uses the walking sampler
 * Recorded for A and B: every seat's bid, tricks and money. For C: the dealer's.
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman.
 */
const fs = require('fs'), path = require('path'), os = require('os');
const pagePath = process.env.OHHELL_PAGE || (fs.existsSync(path.join(__dirname, 'ohhell-play.html')) ? path.join(__dirname, 'ohhell-play.html') : path.join(__dirname, '..', '..', 'ohhell-play.html'));
const page = fs.readFileSync(pagePath, 'utf8').split('\n'), a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
if (a < 0 || b < 0) throw new Error('page layout not recognised');
let inScript = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
if (!body.includes('function simChainDeals(')) throw new Error('this page has no walking sampler');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_ohhell_bw_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={simulateBid,muFor,auctionFactor,bidAt,playHandNet,playHand,netCovers,vienna,mulberry32,suitOf,setKnown:k=>{KNOWN=k;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const [P, n, deals, seed] = process.argv.slice(2, 6).map(Number), rng = M.mulberry32(seed);
const out = { P, n, deals, seed, A: [], B: [], C: [], thin: [0, 0], fell: [0, 0], sims: [0, 0], ms: [0, 0] };
for (let d = 0; d < deals; d++) {
  const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = (rng() * (i + 1)) | 0; const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const hands = []; for (let q = 0; q < P; q++) hands.push(deck.slice(q * n, (q + 1) * n).sort((x, y) => x - y)); const turned = P * n < 52 ? deck[P * n] : -1, trump = turned >= 0 ? M.suitOf(turned) : -1;
  const sd = (seed * 1000 + d) >>> 0;
  const bid = (pos, prior, chain) => { M.setKnown(turned >= 0 ? [turned] : []); const est = M.muFor(hands[pos], trump, n, P, pos), claimed = prior.reduce((x, y) => x + y, 0), adj = Math.max(0, Math.min(n, est * M.auctionFactor(n, P, claimed, P - pos)));
    const t0 = Date.now(), r = M.simulateBid(hands[pos], trump, turned, n, P, pos, prior, { bid: M.bidAt(adj, n, pos === P - 1 ? n - claimed : -1), est, adj }, (sd ^ Math.imul(pos + 1, 0x9e3779b1)) >>> 0, { chain }), k = chain ? 1 : 0;
    out.sims[k]++; out.ms[k] += Date.now() - t0; if (r.by !== 'simulation') out.fell[k]++; else if (r.ess < 100) out.thin[k]++; return r.bid; };
  const play = bids => { const won = M.netCovers(P, n, trump) ? M.playHandNet(hands, bids, trump, P, n, turned) : M.playHand(hands, bids, trump, P, n); let tot = 0; const v = bids.map((x, s) => M.vienna(x, won[s], n)); for (const x of v) tot += x; return { won, money: v.map(x => +(x - tot / P).toFixed(3)) }; };
  const auction = chain => { const b = []; for (let pos = 0; pos < P; pos++) b.push(bid(pos, b, chain)); return b; };
  const bA = auction(false), bB = auction(true), bC = bA.slice(0, P - 1).concat([bid(P - 1, bA.slice(0, P - 1), true)]);
  const rA = play(bA), rB = play(bB), rC = bC[P - 1] === bA[P - 1] ? rA : play(bC);
  out.A.push([bA, rA.won, rA.money]); out.B.push([bB, rB.won, rB.money]); out.C.push([bC[P - 1], rC.won[P - 1], rC.money[P - 1]]);
}
console.log(JSON.stringify(out));
