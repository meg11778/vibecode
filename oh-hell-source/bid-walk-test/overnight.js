/* The walking-bid test, overnight (1 Dec 2026).   node overnight.js [hours]     (default 8)
 * Runs bidwalk.js on every processor core but one, round and round the table sizes, adding to results.jsonl in this
 * folder. Ctrl+C stops it; everything finished is kept and the same command carries on. Read with: node summary.js
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman. */
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const hours = +(process.argv[2] || 8), until = Date.now() + hours * 3600e3, workers = Math.max(1, +(process.argv[3] || os.cpus().length - 1)), BATCH = +(process.argv[4] || 20), out = path.join(__dirname, 'results.jsonl');
// big five- and six-player rounds, where late seats bid on the thinnest samples, and smaller rounds for comparison
const cells = [[5, 10], [6, 8], [4, 10], [6, 6], [5, 8], [4, 7]];
// every batch gets its own seed, however often a size comes round and however often the run is restarted
let next = 0; try { next = fs.readFileSync(out, 'utf8').split('\n').filter(Boolean).length + 1000 * ((Date.now() / 60000) | 0) % 1000000; } catch (e) { next = 1000 * ((Date.now() / 60000) | 0) % 1000000; }
let lines = 0, dealsDone = 0, running = 0, stopping = false; const t0 = Date.now();
process.on('SIGINT', () => { if (stopping) process.exit(0); stopping = true; console.log('\nStopping: letting the batches in progress finish (Ctrl+C again to stop at once).'); });
function launch() {
  if (stopping || Date.now() > until) { if (!running) { console.log('Finished. ' + lines + ' batches (' + dealsDone + ' deals) added to results.jsonl'); process.exit(0); } return; }
  const k = next++, [P, n] = cells[k % cells.length], seed = 87000000 + k;
  const ch = spawn(process.execPath, [path.join(__dirname, 'bidwalk.js'), P, n, BATCH, seed], { stdio: ['ignore', 'pipe', 'inherit'] }); running++; let buf = '';
  ch.stdout.on('data', d => { buf += d; });
  ch.on('close', () => { running--; const l = buf.trim(); if (l.startsWith('{') && l.endsWith('}')) { fs.appendFileSync(out, l + '\n'); lines++; dealsDone += BATCH; }
    console.log(new Date().toLocaleTimeString() + '  ' + dealsDone + ' deals so far (' + ((Date.now() - t0) / 60000).toFixed(0) + ' min; ' + Math.max(0, (until - Date.now()) / 3600e3).toFixed(1) + ' h left)'); launch(); });
}
console.log('Walking-bid test: ' + hours + ' hours on ' + workers + ' cores, ' + BATCH + ' deals a batch. Results go to results.jsonl. Ctrl+C stops it; nothing finished is lost.');
for (let w = 0; w < workers; w++) launch();
