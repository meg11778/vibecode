/* Bid gradients (Matt, 2 Dec 2026): hands that share a best bid but make it 95%, 85%, 75% ... of the time, with what
   each is worth. Second to bid; the first seat has bid FIRSTBID (default 0); spades trump.
   Each hand is played at every bid from 0 to 3 on the same deals: a random other spade is turned, the first seat's
   hand is random but kept with the bidding network's probability of making that first bid, the seats behind bid as
   the bots do, the plain network plays every seat. Money = points minus the table's average.
   RANDOM=<k> screens k random hands; a file lists hands, one per line ("QS 7H 2D").
   OHHELL_ENGINE=<folder> [RANDOM=k] node gradient.js <P> <n> <deals> <seed> [file]     one JSON line per hand.
   Modified work under GPL v3; engine from ohhell-play.html (Jim Agniel's calculator, modified by Matt Glassman). */
const fs = require('fs'), path = require('path'), os = require('os'), ENG = process.env.OHHELL_ENGINE;
const page = fs.readFileSync(path.join(ENG, 'ohhell-play.html'), 'utf8').split('\n');
const a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
let inScript = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_bg_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={playHandNet,bidNetProbs,vienna,mulberry32,suitOf,setKnown:v=>{KNOWN=v;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const Pn = +process.argv[2], n = +process.argv[3], count = +process.argv[4], seed = +process.argv[5], file = process.argv[6], trump = 0, ME = 1, FB = +(process.env.FIRSTBID || 0), RANDOM = +(process.env.RANDOM || 0), rng = M.mulberry32(seed), ri = k => (rng() * k) | 0, MAXB = Math.min(n, 3);
const show = h => h.slice().sort((p, q) => ((p / 13) | 0) - ((q / 13) | 0) || q - p).map(c => '23456789TJQKA'[c % 13] + 'SHDC'[(c / 13) | 0]).join(' ');
const parse = t => t.trim().split(/\s+/).map(x => 'SHDC'.indexOf(x.slice(-1).toUpperCase()) * 13 + '23456789TJQKA'.indexOf(x.slice(0, -1).toUpperCase().replace('10', 'T'))).sort((p, q) => p - q);
const shuffle = d => { for (let i = d.length - 1; i > 0; i--) { const j = ri(i + 1); const t = d[i]; d[i] = d[j]; d[j] = t; } return d; };
const list = file ? fs.readFileSync(file, 'utf8').split('\n').map(l => l.split('#')[0].trim()).filter(Boolean).map(parse) : [];
for (let i = 0; i < RANDOM; i++) list.push(shuffle([...Array(52).keys()]).slice(0, n).sort((p, q) => p - q));
for (const mine of list) { const spadesLeft = []; for (let c = 0; c < 13; c++) if (!mine.includes(c)) spadesLeft.push(c);
  const rec = { P: Pn, n, hand: show(mine), deals: 0, bid: [] }; for (let z = 0; z <= MAXB; z++) rec.bid.push({ m: 0, m2: 0, made: 0, over: 0 });
  for (let d = 0; d < count; d++) { const turned = spadesLeft[ri(spadesLeft.length)]; M.setKnown([turned]); const used = new Set(mine); used.add(turned); const deck = []; for (let c = 0; c < 52; c++) if (!used.has(c)) deck.push(c);
    let first; for (;;) { shuffle(deck); first = deck.slice(0, n).sort((p, q) => p - q); if (rng() < M.bidNetProbs(Pn, n, turned, 0, first, [])[FB]) break; }
    const hands = [first, mine]; for (let q = 2; q < Pn; q++) hands.push(deck.slice((q - 1) * n, q * n).sort((p, q2) => p - q2)); const us = []; for (let q = 0; q < Pn; q++) us.push(rng()); rec.deals++;
    for (let mb = 0; mb <= MAXB; mb++) { const bids = [FB, mb]; let B = FB + mb; for (let q = 2; q < Pn; q++) { const pb = M.bidNetProbs(Pn, n, turned, q, hands[q], bids); let acc = 0, bb = n; for (let z = 0; z <= n; z++) { acc += pb[z]; if (us[q] < acc) { bb = z; break; } }
        if (q === Pn - 1 && bb === n - B) { let bp = -1; for (let z = 0; z <= n; z++) if (z !== n - B && pb[z] > bp) { bp = pb[z]; bb = z; } } bids.push(bb); B += bb; }
      const won = M.playHandNet(hands, bids, trump, Pn, n, turned); let tot = 0; for (let q = 0; q < Pn; q++) tot += M.vienna(bids[q], won[q], n); const money = M.vienna(mb, won[ME], n) - tot / Pn, s = rec.bid[mb];
      s.m += money; s.m2 += money * money; if (won[ME] === mb) s.made++; if (won[ME] > mb) s.over++; } }
  console.log(JSON.stringify(rec)); }
