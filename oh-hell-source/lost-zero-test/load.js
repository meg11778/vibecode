/* Loads the game page's own engine into node (with the dealer's barred bid able to be switched off, opt.free).
   Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman. */
const fs = require('fs'), path = require('path'), os = require('os');
module.exports = function (exportsList) {
  const pagePath = process.env.OHHELL_PAGE || (fs.existsSync(path.join(__dirname, 'ohhell-play.html')) ? path.join(__dirname, 'ohhell-play.html') : path.join(__dirname, '..', '..', 'ohhell-play.html'));
  const page = fs.readFileSync(pagePath, 'utf8').split('\n'), a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
  if (a < 0 || b < 0) throw new Error('page layout not recognised');
  let inScript = true; let body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
  if (!body.includes('function simChainDeals(')) throw new Error('this page has no walking sampler');
  const HOOK = 'banned = (pos===P-1) ? n-claimed : -1;'; if (!body.includes(HOOK)) throw new Error('simulateBid has changed: hook line not found');
  body = body.replace(HOOK, 'banned = (pos===P-1 && !opt.free) ? n-claimed : -1;');
  const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
  const tmp = path.join(os.tmpdir(), '_ohhell_lz_' + process.pid + '.js');
  fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={' + exportsList + ',setKnown:k=>{KNOWN=k;}};\n})();');
  try { return require(tmp); } finally { fs.unlinkSync(tmp); }
};
