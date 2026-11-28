/* Same decisions, two builds:   node compare.js <old results> <new results...>   (prints the "all" block and the mid-hand sizes for each) */
const fs = require('fs'), { execFileSync } = require('child_process'), os = require('os'), path = require('path');
const L = f => fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse), k = r => r.P + '/' + r.n + '/' + r.seed + '/' + r.d;
const neu = [].concat(...process.argv.slice(3).map(L)), have = new Set(neu.map(k)), old = L(process.argv[2]).filter(r => have.has(k(r)));
const a = path.join(os.tmpdir(), 'cmp_old.jsonl'), b = path.join(os.tmpdir(), 'cmp_new.jsonl'); fs.writeFileSync(a, old.map(JSON.stringify).join('\n') + '\n'); fs.writeFileSync(b, neu.map(JSON.stringify).join('\n') + '\n');
const show = (t, f) => { console.log('\n########## ' + t); console.log(execFileSync(process.execPath, [path.join(__dirname, 'summary.js'), f], { encoding: 'utf8' }).split('\n').filter(l => /^===|LIVE READER|where it matters|carried by|reported cost|calls a mistake|calls fine/.test(l)).join('\n')); };
show('BEFORE (' + old.length + ' decisions)', a); show('AFTER (' + neu.length + ' decisions)', b);
