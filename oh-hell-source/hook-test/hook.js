/* What does the hook cost the dealer? (30 Nov 2026, Matt Glassman's project; test 6 of the outside review.)
 *
 *   node hook.js <players> <cards> <deals> <seed>      -> one JSON line on stdout
 *
 * The puzzle: when the bots' picture of the other bidders changed from the bid formula to the bidding network
 * (17 Nov), the dealer's result in big 5- and 6-player rounds fell (5 players 10 cards: -$0.08 to -$0.41) and overbid
 * hands doubled. Is that the hook biting more often, or the dealer's hands being worth less whatever it may bid?
 *
 * Each deal is bid twice, by the game's bid simulation with the OLD picture (formula) and with the NEW one (network).
 * In each, once the seats ahead have bid, the dealer's bid is found two ways: the legal one (the game's own), and the
 * one it would choose if the hook did not exist. Both are then played out on the real deal by the plain network.
 * The choice comes from the dealer's simulation, the value from the real cards, so choosing cannot flatter itself.
 * The seats ahead bid the same in both, so "free minus legal" is the price of the hook at that auction: it says
 * nothing about a game played permanently without a hook.
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman.
 */
const fs = require('fs'), path = require('path'), os = require('os');
const pagePath = process.env.OHHELL_PAGE || (fs.existsSync(path.join(__dirname, 'ohhell-play.html')) ? path.join(__dirname, 'ohhell-play.html') : path.join(__dirname, '..', '..', 'ohhell-play.html'));
const page = fs.readFileSync(pagePath, 'utf8').split('\n'), a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
if (a < 0 || b < 0) throw new Error('page layout not recognised');
let inScript = true; let body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
// the one change: the dealer's forbidden bid can be allowed, for the "no hook" answer
const HOOK = 'banned = (pos===P-1) ? n-claimed : -1;'; if (!body.includes(HOOK)) throw new Error('simulateBid has changed: hook line not found');
body = body.replace(HOOK, 'banned = (pos===P-1 && !opt.free) ? n-claimed : -1;');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_ohhell_hook_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={simulateBid,muFor,auctionFactor,bidAt,playHandNet,playHand,netCovers,vienna,mulberry32,suitOf,setKnown:k=>{KNOWN=k;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const [P, n, deals, seed] = process.argv.slice(2, 6).map(Number), rng = M.mulberry32(seed);
const out = { P, n, deals, seed, old: [], neu: [] }, t0 = Date.now();
for (let d = 0; d < deals; d++) {
  const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = (rng() * (i + 1)) | 0; const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const hands = []; for (let q = 0; q < P; q++) hands.push(deck.slice(q * n, (q + 1) * n).sort((x, y) => x - y)); const turned = P * n < 52 ? deck[P * n] : -1, trump = turned >= 0 ? M.suitOf(turned) : -1;
  const sd = (seed * 1000 + d) >>> 0;
  for (const [key, model] of [['old', 'formula'], ['neu', 'net']]) {
    const bid = (pos, prior, free) => { M.setKnown(turned >= 0 ? [turned] : []); const est = M.muFor(hands[pos], trump, n, P, pos), claimed = prior.reduce((x, y) => x + y, 0), adj = Math.max(0, Math.min(n, est * M.auctionFactor(n, P, claimed, P - pos)));
      const f = { bid: M.bidAt(adj, n, pos === P - 1 && !free ? n - claimed : -1), est, adj }, r = M.simulateBid(hands[pos], trump, turned, n, P, pos, prior, f, (sd ^ Math.imul(pos + 1, 0x9e3779b1)) >>> 0, { model, free }); return r.bid; };
    const prior = []; for (let pos = 0; pos < P - 1; pos++) prior.push(bid(pos, prior, false));
    const B = prior.reduce((x, y) => x + y, 0), ban = n - B, legal = bid(P - 1, prior, false), free = bid(P - 1, prior, true);
    const value = b => { const bids = prior.concat([b]), won = M.netCovers(P, n, trump) ? M.playHandNet(hands, bids, trump, P, n, turned) : M.playHand(hands, bids, trump, P, n); let tot = 0; const v = bids.map((x, s) => M.vienna(x, won[s], n)); for (const x of v) tot += x; return { me: v[P - 1] - tot / P, made: won[P - 1] === b ? 1 : 0, first: v[0] - tot / P }; };
    const L = value(legal), F = free === legal ? L : value(free);
    // B: bids ahead of the dealer; ban: the bid the hook forbids (below 0 when the seats ahead already bid more than there are tricks)
    out[key].push([B, ban, legal, free, +L.me.toFixed(3), +F.me.toFixed(3), L.made, F.made, +L.first.toFixed(3)]);
  }
}
out.seconds = +((Date.now() - t0) / 1000).toFixed(1);
console.log(JSON.stringify(out));
