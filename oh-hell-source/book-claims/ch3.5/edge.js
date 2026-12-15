/* Ch 3.5, claim C3.5-04: do the big four-handed rounds give the most room to outplay people?
 * One seat (rotating) is compared with itself on the same deal: bidding network's top bid + network play (the stronger bot)
 * against (a) the same bid with the rules engine playing its cards, (b) the formula's bid with network play, (c) both weaker.
 * The other three seats bid as the bots do and play as the plain network. 13 cards is no trump.
 *   node edge.js <deals per round> <seed> <rounds e.g. 3,4,5>     GPL v3; engine by Jim Agniel, modified by Matt Glassman. */
const M=require('../lib.js'),fs=require('fs');const N=+process.argv[2],seed=+process.argv[3],RS=process.argv[4].split(',').map(Number);const P=4,out=[];
for(const n of RS){const rng=M.mulberry32(seed*100+n),nt=n===13,trump=nt?-1:0;const play=M.acc(),bid=M.acc(),both=M.acc(),base=M.acc();let differ=0,mk=[0,0,0,0];
  for(let d=0;d<N;d++){const deck=[];for(let x=0;x<52;x++)deck.push(x);M.shuffle(deck,rng);let turned=-1;if(!nt){let ti=0;while(M.suitOf(deck[ti])!==trump)ti++;turned=deck.splice(ti,1)[0];}
    const hands=[0,1,2,3].map(i=>deck.slice(i*n,i*n+n).sort((a,b)=>a-b));M.setKnown(nt?[]:[turned]);const me=d%P,u=[rng(),rng(),rng(),rng()];
    const run=(formula,rules)=>{const bids=[];for(let s=0;s<P;s++)bids.push(s===me?(formula?M.formulaBid(P,n,trump,s,hands[s],bids):M.topBid(P,n,turned,s,hands[s],bids,true)):M.drawBid(P,n,turned,s,hands[s],bids,u[s]));
      const r=M.playDeal({hands,bids,trump,turned,P,n,policy:s=>s===me&&rules?'rules':'net'});return {m:r.money[me],made:r.won[me]===bids[me],b:bids[me]};};
    const S=run(false,false),WP=run(false,true),WB0=run(true,false),same=WB0.b===S.b,WB=same?S:WB0,WW=same?WP:run(true,true);if(!same)differ++;
    base.add(S.m);play.add(S.m-WP.m);bid.add(S.m-WB.m);both.add(S.m-WW.m);[S,WP,WB,WW].forEach((x,i)=>{if(x.made)mk[i]++;});}
  const o={n,deals:N,strongMoney:base.out(),playEdge:play.out(),bidEdge:bid.out(),bothEdge:both.out(),bidsDifferPct:+(100*differ/N).toFixed(1),makePct:mk.map(x=>+(100*x/N).toFixed(1))};out.push(o);console.log(JSON.stringify(o));}
fs.writeFileSync(__dirname+'/edge.result.json',JSON.stringify(out,null,1));
