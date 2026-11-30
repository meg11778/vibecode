/* Axiom 9 (Matt, 30 Nov 2026): "when a hand goes overbid, a much higher proportion of the trumps are in play than we
   would randomly expect."
   Random deals; a card is turned for trump (it is out of play); every seat bids as the bidding network says the game's
   bots do (a draw from its probabilities, dealer hooked). Counted: the cards of the trump suit dealt to the hands,
   grouped by how far the bids are over or under the tricks. Zero bids are counted too. No cards are played.
   OHHELL_ENGINE=<folder with ohhell-play.html> node trumps.js <P> <deals per round size> <seed>     one JSON line per round size.
   Modified work under GPL v3; engine from ohhell-play.html (Jim Agniel's calculator, modified by Matt Glassman). */
const fs = require('fs'), path = require('path'), os = require('os'), ENG = process.env.OHHELL_ENGINE;
const page = fs.readFileSync(path.join(ENG, 'ohhell-play.html'), 'utf8').split('\n');
const a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
let inScript = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_tp_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={bidNetProbs,mulberry32,suitOf,setKnown:v=>{KNOWN=v;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const [Pn, deals, seed] = process.argv.slice(2, 5).map(Number), rng = M.mulberry32(seed), ri = k => (rng() * k) | 0, N0 = +(process.env.NMIN || 1), N1 = +(process.env.NMAX || Math.floor(51 / Pn));
for (let n = N0; n <= N1; n++) { const G = {}, bidHist = {}; let bad = 0;
  for (let d = 0; d < deals; d++) { const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = ri(i + 1); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    const turned = deck[Pn * n], trump = M.suitOf(turned); M.setKnown([turned]); let T = 0, B = 0, top = 0; const bids = [];
    for (let q = 0; q < Pn; q++) { const hand = deck.slice(q * n, q * n + n).sort((x, y) => x - y); for (const c of hand) if (M.suitOf(c) === trump) { T++; if (c % 13 >= 10) top++; }
      const pb = M.bidNetProbs(Pn, n, turned, q, hand, bids); if (!pb || !(pb[0] >= 0)) { bad++; break; } const u = rng(); let acc = 0, bb = n; for (let z = 0; z <= n; z++) { acc += pb[z]; if (u < acc) { bb = z; break; } }
      if (q === Pn - 1 && bb === n - B) { let bp = -1; for (let z = 0; z <= n; z++) if (z !== n - B && pb[z] > bp) { bp = pb[z]; bb = z; } } bids.push(bb); B += bb; }
    if (bids.length < Pn) continue; const k = B - n, g = G[k] = G[k] || { k: 0, sum: 0, top: 0, hist: new Array(14).fill(0), zeros: 0, zh: new Array(Pn + 1).fill(0) }; g.k++; g.sum += T; g.top += top; g.hist[T]++; const z0 = bids.filter(x => x === 0).length; g.zeros += z0; g.zh[z0]++; }
  console.log(JSON.stringify({ P: Pn, n, deals, bad, expected: 12 * Pn * n / 51, G })); }
