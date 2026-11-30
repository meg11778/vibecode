/* node busts_sum.js b_5x3.json ...  : busts per deal by over/under */
const fs = require('fs'), R = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))).sort((a, b) => a.P - b.P || a.n - b.n);
const CATS = [['under 3+', -99, -3], ['under 2', -2, -2], ['under 1', -1, -1], ['over 1', 1, 1], ['over 2+', 2, 99], ['all deals', -99, 99]];
const agg = (r, lo, hi) => { const o = { k: 0, hist: new Array(r.P + 1).fill(0), busts: 0, overs: 0, shorts: 0 }; for (const [k, g] of Object.entries(r.G)) if (+k >= lo && +k <= hi) { o.k += g.k; o.busts += g.busts; o.overs += g.overs; o.shorts += g.shorts; g.hist.forEach((v, i) => o.hist[i] += v); } return o; };
const pc = (x, k) => (100 * x / k).toFixed(0).padStart(3) + '%';
for (const what of ['TWO OR MORE BUSTS (share of deals)', 'THREE OR MORE BUSTS (share of deals)', 'AVERAGE NUMBER OF BUSTS', 'SHARE OF DEALS IN EACH SITUATION', 'OF THE BUSTS, SHARE THAT WENT OVER THEIR BID']) { console.log('\n' + what + '\n' + 'table'.padEnd(22) + CATS.map(c => c[0].padStart(11)).join(''));
  for (const r of R) { const tot = agg(r, -99, 99).k; console.log((r.P + ' players, ' + r.n + ' cards').padEnd(22) + CATS.map(c => { const g = agg(r, c[1], c[2]); if (g.k < 300) return '-'.padStart(11);
    const v = what.startsWith('TWO') ? pc(g.hist.slice(2).reduce((s, x) => s + x, 0), g.k) : what.startsWith('THREE') ? pc(g.hist.slice(3).reduce((s, x) => s + x, 0), g.k) : what.startsWith('AVERAGE') ? (g.busts / g.k).toFixed(2) : what.startsWith('SHARE OF DEALS') ? pc(g.k, tot) : pc(g.overs, g.busts); return v.padStart(11); }).join('')); } }
