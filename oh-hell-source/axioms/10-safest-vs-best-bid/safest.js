/* Safest bid against most profitable bid (Matt, 30 Nov 2026, for Bust Out, where a bust costs the next hand too).
   The game's bots bid by simulation: each candidate bid is played out on sampled deals and the bid with the most money
   is chosen. The same simulation also counts how often each candidate bid is MADE. This script asks how often the
   bid the bot chooses (most money) is not the bid most often made, and what the safer bid would cost.
   Random deals; a random seat is the bidder; the seats before it bid as the bidding network says the bots do.
   SAMPLES = deals the simulation plays for each bid (the game uses 150; more gives steadier make rates).
   OHHELL_ENGINE=<folder with ohhell-play.html> node safest.js <P> <n> <decisions> <seed>     one JSON line per decision.
   Modified work under GPL v3; engine from ohhell-play.html (Jim Agniel's calculator, modified by Matt Glassman). */
const fs = require('fs'), path = require('path'), os = require('os'), ENG = process.env.OHHELL_ENGINE;
const page = fs.readFileSync(path.join(ENG, 'ohhell-play.html'), 'utf8').split('\n');
const a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
let inScript = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_sf_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={simulateBid,bidNetProbs,bidNetBid,mulberry32,suitOf,setKnown:v=>{KNOWN=v;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const [Pn, n, want, seed] = process.argv.slice(2, 6).map(Number), rng = M.mulberry32(seed), ri = k => (rng() * k) | 0, K = +(process.env.SAMPLES || 150), SECS = +(process.env.SECS || 1e9), T0 = Date.now();
for (let d = 0; d < want && Date.now() - T0 < SECS * 1000; d++) { const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = ri(i + 1); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const turned = deck[Pn * n], trump = M.suitOf(turned), pos = ri(Pn); M.setKnown([turned]); const prior = []; let B = 0;
  for (let q = 0; q < pos; q++) { const hand = deck.slice(q * n, q * n + n).sort((x, y) => x - y), pb = M.bidNetProbs(Pn, n, turned, q, hand, prior), u = rng(); let acc = 0, bb = n; for (let z = 0; z <= n; z++) { acc += pb[z]; if (u < acc) { bb = z; break; } } prior.push(bb); B += bb; }
  const mine = deck.slice(pos * n, pos * n + n).sort((x, y) => x - y), nb = M.bidNetBid(Pn, n, turned, pos, mine, prior), all = []; for (let z = 0; z <= n; z++) all.push(z);
  const s = M.simulateBid(mine, trump, turned, n, Pn, pos, prior, { adj: nb, bid: nb }, (seed * 7919 + d * 31 + 7) >>> 0, { samples: K });
  console.log(JSON.stringify({ P: Pn, n, pos, dealer: pos === Pn - 1, ahead: B, bid: s.bid, why: s.why || null, ess: s.ess, table: s.table || null })); }
