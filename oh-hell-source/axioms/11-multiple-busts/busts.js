/* How many players bust, by how far the table is over or under (Matt, 30 Nov 2026).
   Random deals; every seat bids as the bidding network says the game's bots do (dealer hooked, so at least one seat
   always busts); the plain network plays every seat. Counted: the number of seats that miss their bid.
   OHHELL_ENGINE=<folder with ohhell-play.html> node busts.js <P> <n> <deals> <seed>     one JSON line.
   Modified work under GPL v3; engine from ohhell-play.html (Jim Agniel's calculator, modified by Matt Glassman). */
const fs = require('fs'), path = require('path'), os = require('os'), ENG = process.env.OHHELL_ENGINE;
const page = fs.readFileSync(path.join(ENG, 'ohhell-play.html'), 'utf8').split('\n');
const a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
let inScript = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_bu_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={playHandNet,bidNetProbs,mulberry32,suitOf,setKnown:v=>{KNOWN=v;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const [Pn, n, deals, seed] = process.argv.slice(2, 6).map(Number), rng = M.mulberry32(seed), ri = k => (rng() * k) | 0, SECS = +(process.env.SECS || 1e9), T0 = Date.now(), G = {}; let done = 0;
for (; done < deals && Date.now() - T0 < SECS * 1000; done++) { const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = ri(i + 1); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const turned = deck[Pn * n], trump = M.suitOf(turned); M.setKnown([turned]); const hands = [], bids = []; let B = 0;
  for (let q = 0; q < Pn; q++) { const hand = deck.slice(q * n, q * n + n).sort((x, y) => x - y); hands.push(hand); const pb = M.bidNetProbs(Pn, n, turned, q, hand, bids), u = rng(); let acc = 0, bb = n; for (let z = 0; z <= n; z++) { acc += pb[z]; if (u < acc) { bb = z; break; } }
    if (q === Pn - 1 && bb === n - B) { let bp = -1; for (let z = 0; z <= n; z++) if (z !== n - B && pb[z] > bp) { bp = pb[z]; bb = z; } } bids.push(bb); B += bb; }
  const won = M.playHandNet(hands, bids, trump, Pn, n, turned); let bust = 0, overs = 0, shorts = 0, zb = 0; for (let q = 0; q < Pn; q++) { if (won[q] !== bids[q]) { bust++; if (won[q] > bids[q]) overs++; else shorts++; if (bids[q] === 0) zb++; } }
  const g = G[B - n] = G[B - n] || { k: 0, hist: new Array(Pn + 1).fill(0), busts: 0, overs: 0, shorts: 0, zeroBust: 0 }; g.k++; g.hist[bust]++; g.busts += bust; g.overs += overs; g.shorts += shorts; g.zeroBust += zb; }
console.log(JSON.stringify({ P: Pn, n, deals: done, seed, G }));
