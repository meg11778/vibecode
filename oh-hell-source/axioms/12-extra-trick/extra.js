/* The extra trick in underbid hands (Matt, 1 Dec 2026): who takes it, when and how; and how dangerous it is to be on
   lead with your bid made before anyone has gone over.
   Random deals, bids drawn from the bidding network (dealer hooked), plain network plays every seat. Only deals bid
   UNDER the tricks are used. Everything is judged from the cards as they actually lay:
     a lead is BEATABLE if another seat holds a higher card of its suit, or (side suit) is void in it and holds a trump;
     a made seat on lead has NO EXIT if none of its cards is beatable;
     a seat that wins a trick somebody else led was FORCED if every card it could legally have played would have won
     against the cards the others actually played.
   OHHELL_ENGINE=<folder with ohhell-play.html> node extra.js <P> <n> <deals> <seed>     one JSON line.
   Modified work under GPL v3; engine from ohhell-play.html (Jim Agniel's calculator, modified by Matt Glassman). */
const fs = require('fs'), path = require('path'), os = require('os'), ENG = process.env.OHHELL_ENGINE;
const page = fs.readFileSync(path.join(ENG, 'ohhell-play.html'), 'utf8').split('\n');
const a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
let inScript = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_ex_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={netChoose,legalCards,beatsCard,bidNetProbs,mulberry32,suitOf,setKnown:v=>{KNOWN=v;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const [Pn, n, deals, seed] = process.argv.slice(2, 6).map(Number), rng = M.mulberry32(seed), ri = k => (rng() * k) | 0, SECS = +(process.env.SECS || 1e9), T0 = Date.now();
const SPOT = {}, FIRST = {}, LEADS = {}, AFTER = {}; let done = 0, under = 0;
const add = (T, key, f) => { const g = T[key] = T[key] || {}; for (const [k, v] of Object.entries(f)) g[k] = (g[k] || 0) + v; };
for (; done < deals && Date.now() - T0 < SECS * 1000; done++) { const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = ri(i + 1); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const turned = deck[Pn * n], trump = M.suitOf(turned); M.setKnown([turned]); const h = [], bids = []; let B = 0;
  for (let q = 0; q < Pn; q++) { const hand = deck.slice(q * n, q * n + n).sort((x, y) => x - y); h.push(hand); const pb = M.bidNetProbs(Pn, n, turned, q, hand, bids), u = rng(); let acc = 0, bb = n; for (let z = 0; z <= n; z++) { acc += pb[z]; if (u < acc) { bb = z; break; } }
    if (q === Pn - 1 && bb === n - B) { let bp = -1; for (let z = 0; z <= n; z++) if (z !== n - B && pb[z] > bp) { bp = pb[z]; bb = z; } } bids.push(bb); B += bb; }
  if (B >= n) continue; under++; const ub = n - B === 1 ? 'under by 1' : 'under by 2+';
  const won = new Array(Pn).fill(0), seen = new Uint8Array(52), voids = h.map(() => [false, false, false, false]), isT = c => M.suitOf(c) === trump;
  const beatable = (c, s) => { const su = M.suitOf(c); for (let q = 0; q < Pn; q++) { if (q === s) continue; let has = false, tr = false; for (const x of h[q]) { if (M.suitOf(x) === su) { has = true; if (x > c) return true; } else if (M.suitOf(x) === trump) tr = true; } if (!has && tr && su !== trump) return true; } return false; };
  let turn = 0, anyOver = false, firstDone = false; const pend = [];
  for (let t = 0; t < n; t++) { const r = n - t, leader = turn, rb = r >= 7 ? '7+' : String(r), before = won.slice(), handsAt = h.map(z => z.slice());
    let needSum = 0; for (let q = 0; q < Pn; q++) if (won[q] < bids[q]) needSum += bids[q] - won[q]; const spare = r - needSum;
    const lstat = won[leader] === bids[leader] ? (anyOver ? 'made, someone already over' : 'made, nobody over yet') : won[leader] > bids[leader] ? 'already over' : 'still needs tricks';
    const exit = h[leader].some(c => beatable(c, leader));
    // play the trick
    let led = -1, winCard = -1, winner = leader, trick = [], cards = new Array(Pn).fill(-1);
    for (let i = 0; i < Pn; i++) { const s = (leader + i) % Pn, lg = M.legalCards(h[s], led);
      const c = lg.length === 1 ? lg[0] : M.netChoose({ hand: h[s], seen, voids, lens: h.map(z => z.length), bids, won, turn: s, led, winCard, winner, playedInTrick: i, trick, turned, trump, n, P: Pn }, true).card;
      if (i === 0) var ledBeatable = beatable(c, s);
      h[s].splice(h[s].indexOf(c), 1); seen[c] = 1; trick.push(c); cards[s] = c; if (i === 0) led = M.suitOf(c); else if (M.suitOf(c) !== led) voids[s][led] = true; if (M.beatsCard(c, winCard, trump)) { winCard = c; winner = s; } }
    won[winner]++; turn = winner;
    // every lead: does a beatable lead get beaten?
    add(LEADS, lstat + ' | ' + (ledBeatable ? 'beatable lead' : 'unbeatable lead') + ' | ' + rb + ' left', { k: 1, leaderWon: winner === leader ? 1 : 0 });
    // made seats at the start of this trick, spare tricks still out
    if (spare > 0) for (let q = 0; q < Pn; q++) if (before[q] === bids[q]) { const key = (q === leader ? 'on lead' : 'not on lead') + ' | ' + (anyOver ? 'someone already over' : 'nobody over yet') + ' | ' + rb + ' left';
        const f = { k: 1, tookThis: winner === q ? 1 : 0 }; if (q === leader) { f.noExit = exit ? 0 : 1; f.ledBeatable = ledBeatable ? 1 : 0; f.duckedInto = ledBeatable && winner === q ? 1 : 0; } pend.push({ key, q, f }); }
    // the first extra trick of the deal
    const wentOver = before[winner] === bids[winner];
    if (wentOver && !anyOver) { let how;
      if (winner === leader) how = !exit ? 'on lead, no exit (knuckled)' : ledBeatable ? 'on lead, beatable lead ducked by everyone' : 'on lead, led a winner though it had an exit';
      else { const lg = M.legalCards(handsAt[winner], led); let bestO = -1; for (let q = 0; q < Pn; q++) if (q !== winner && M.beatsCard(cards[q], bestO, trump)) bestO = cards[q];
        const forced = lg.every(x => M.beatsCard(x, bestO, trump) && (M.suitOf(x) === led || M.suitOf(x) === trump)); how = forced ? (led === trump ? 'followed, forced to win a TRUMP lead' : 'followed, forced to win a side-suit lead') : 'followed, could have ducked but took it'; }
      for (const k of ['all', ub, rb + ' left']) add(FIRST, k + ' || ' + how, { k: 1 });
      firstDone = true; // what the trick's winner faces next, if it is now stuck on lead
    }
    if (wentOver) anyOver = true;
  }
  for (const e of pend) { e.f.endOver = won[e.q] > bids[e.q] ? 1 : 0; add(SPOT, e.key, e.f); }
}
console.log(JSON.stringify({ P: Pn, n, deals: done, under, seed, SPOT, FIRST, LEADS }));
