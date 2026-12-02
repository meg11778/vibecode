/* The bots' bid simulation uses the walking sampler (switched on 2 Dec 2026, Matt Glassman's project).
   node bid_walk.js   - loads the engine out of ohhell-play.html (no browser needed).
   1. As published, a seat with bids ahead of it draws its deals by walking, and never gives up.
   2. The first bidder (nothing to fit) does not walk.
   3. { chain:false } gives the old way back.
   Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman. */
const fs = require('fs'), path = require('path'), os = require('os');
const page = fs.readFileSync(process.argv[2] || path.resolve(__dirname, '../../../ohhell-play.html'), 'utf8').split('\n'), a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
let ins = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { ins = false; return false; } if (t.startsWith('<script')) { ins = true; return false; } return ins; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_ohhell_bwt_' + process.pid + '.js'); fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={simulateBid,muFor,auctionFactor,bidAt,mulberry32,suitOf,setKnown:k=>{KNOWN=k;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const rng = M.mulberry32(11); let walked = 0, gaveUp = 0, late = 0, firstWalked = 0, oldWalked = 0, legal = 0;
for (const [P, n] of [[6, 8], [5, 10], [4, 7]]) for (let d = 0; d < 3; d++) {
  const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const hands = []; for (let q = 0; q < P; q++) hands.push(deck.slice(q * n, (q + 1) * n).sort((x, y) => x - y)); const turned = P * n < 52 ? deck[P * n] : -1, trump = turned >= 0 ? M.suitOf(turned) : -1, prior = [];
  for (let pos = 0; pos < P; pos++) { M.setKnown(turned >= 0 ? [turned] : []); const est = M.muFor(hands[pos], trump, n, P, pos), claimed = prior.reduce((x, y) => x + y, 0), adj = Math.max(0, Math.min(n, est * M.auctionFactor(n, P, claimed, P - pos)));
    const f = { bid: M.bidAt(adj, n, pos === P - 1 ? n - claimed : -1), est, adj }, r = M.simulateBid(hands[pos], trump, turned, n, P, pos, prior, f, 1000 + d * 10 + pos);
    if (pos === 0) { if (r.chain) firstWalked++; } else { late++; if (r.chain) walked++; if (r.by !== 'simulation') gaveUp++; }
    if (pos === P - 1) { if (r.bid !== n - claimed && r.bid >= 0 && r.bid <= n) legal++; const o = M.simulateBid(hands[pos], trump, turned, n, P, pos, prior, f, 1000 + d * 10 + pos, { chain: false }); if (o.chain) oldWalked++; }
    prior.push(r.bid); } }
ok(walked === late && late > 0, 'every seat with bids ahead of it walks (' + walked + ' of ' + late + ')');
ok(gaveUp === 0, 'none of them gives up and takes the plain network bid');
ok(firstWalked === 0, 'the first bidder does not walk');
ok(legal === 9, 'the dealer never makes the barred bid (9 auctions)');
ok(oldWalked === 0, '{chain:false} gives the old way back');
console.log(fail ? fail + ' FAILED' : 'all passed'); process.exit(fail ? 1 : 0);
