/* node extra_sum.js x_5x5.json x_5x7.json x_5x10.json */
const fs = require('fs'), pc = (x, k) => k ? (100 * x / k).toFixed(1).padStart(5) + '%' : '    - ', RB = ['7+', '6', '5', '4', '3', '2', '1'];
for (const f of process.argv.slice(2)) { const r = JSON.parse(fs.readFileSync(f, 'utf8')); console.log(`\n================ ${r.P} players, ${r.n} cards: ${r.under} underbid deals of ${r.deals} ================`);
  console.log('\nA. A seat that has exactly made its bid, at the start of a trick, spare tricks still out');
  console.log('   tricks left |  NOBODY OVER YET, ON LEAD: count  takes it  ends over | not on lead: takes it  ends over ||  SOMEONE ALREADY OVER, on lead: takes it  ends over | not on lead: takes it  ends over');
  for (const rb of RB) { const g = k => r.SPOT[k + ' | ' + rb + ' left'] || { k: 0 }, a = g('on lead | nobody over yet'), b = g('not on lead | nobody over yet'), c = g('on lead | someone already over'), d = g('not on lead | someone already over'); if (a.k < 200) continue;
    console.log('   ' + rb.padEnd(11) + ' |' + String(a.k).padStart(31) + pc(a.tookThis, a.k).padStart(10) + pc(a.endOver, a.k).padStart(11) + ' |' + pc(b.tookThis, b.k).padStart(22) + pc(b.endOver, b.k).padStart(11) + ' ||' + pc(c.tookThis, c.k).padStart(39) + pc(c.endOver, c.k).padStart(11) + ' |' + pc(d.tookThis, d.k).padStart(22) + pc(d.endOver, d.k).padStart(11)); }
  console.log('\nB. The made seat on lead, nobody over yet: can it get out?');
  console.log('   tricks left |  no exit at all | led a beatable card | ... and everyone ducked it | led a winner though it had an exit');
  for (const rb of RB) { const a = r.SPOT['on lead | nobody over yet | ' + rb + ' left']; if (!a || a.k < 200) continue;
    console.log('   ' + rb.padEnd(11) + ' |' + pc(a.noExit, a.k).padStart(15) + '  |' + pc(a.ledBeatable, a.k).padStart(18) + '   |' + (pc(a.duckedInto, a.ledBeatable) + ' of those').padStart(24) + '    |' + pc(a.k - a.ledBeatable - a.noExit, a.k).padStart(18)); }
  console.log('\nC. Does a beatable lead get ducked more when the leader has made? (share of beatable leads that the leader ends up winning)');
  console.log('   tricks left | made, nobody over yet | made, someone already over | still needs tricks | already over');
  for (const rb of RB) { const g = s => r.LEADS[s + ' | beatable lead | ' + rb + ' left'] || { k: 0 }, cs = ['made, nobody over yet', 'made, someone already over', 'still needs tricks', 'already over'].map(g); if (cs[0].k < 200) continue;
    console.log('   ' + rb.padEnd(11) + ' |' + cs.map((c, i) => (c.k >= 200 ? pc(c.leaderWon, c.k) : '    - ').padStart([20, 26, 19, 13][i])).join('  |')); }
  console.log('\nD. How the FIRST extra trick of the deal is taken');
  const hows = ['on lead, no exit (knuckled)', 'on lead, beatable lead ducked by everyone', 'on lead, led a winner though it had an exit', 'followed, forced to win a TRUMP lead', 'followed, forced to win a side-suit lead', 'followed, could have ducked but took it'];
  const col = k => { const v = hows.map(h => (r.FIRST[k + ' || ' + h] || { k: 0 }).k), tot = v.reduce((s, x) => s + x, 0); return { v, tot }; };
  const groups = ['all', 'under by 1', 'under by 2+'].concat(RB.map(x => x + ' left')).filter(k => col(k).tot >= 300);
  console.log('   ' + ''.padEnd(46) + groups.map(g => g.padStart(12)).join('')); hows.forEach((h, i) => console.log('   ' + h.padEnd(46) + groups.map(g => { const c = col(g); return pc(c.v[i], c.tot).padStart(12); }).join('')));
  console.log('   ' + 'ON LEAD, total'.padEnd(46) + groups.map(g => { const c = col(g); return pc(c.v[0] + c.v[1] + c.v[2], c.tot).padStart(12); }).join(''));
  console.log('   ' + 'when it happens (share of deals)'.padEnd(46) + groups.map(g => g.endsWith('left') ? pc(col(g).tot, col('all').tot).padStart(12) : ''.padStart(12)).join('')); }
