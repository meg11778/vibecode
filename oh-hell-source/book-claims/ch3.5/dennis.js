/* Ch 3.5, claim C3.5-03: the zero bid on S6 HT H9 H3 C9 D9 (the hand as dealt), first to bid, four players, six cards, when the table
 * ends far under (auction 0-0-0-2). Other hands random, kept in proportion to the bidding network's chance of those bids.
 * All seats play as the plain network.   node dennis.js <deals> <seed>      GPL v3; engine by Jim Agniel, modified by Matt Glassman. */
const M=require('../lib.js'),fs=require('fs');const [N,seed]=process.argv.slice(2).map(Number);const rng=M.mulberry32(seed||1);
const P=4,n=6,trump=0,DEN=['6S','TH','9H','3H','9C','9D'].map(M.pc).sort((a,b)=>a-b),S6=M.pc('6S');
const pool=[];for(let x=0;x<52;x++)if(!DEN.includes(x))pool.push(x);
let used=0,tried=0;const A={free:{make:0,mon:M.acc(),lead:{}},s6:{make:0,mon:M.acc()}};
while(used<N){tried++;M.shuffle(pool,rng);let ti=0;while(M.suitOf(pool[ti])!==trump)ti++;const turned=pool[ti],rest=pool.filter((x,i)=>i!==ti);
  const hands=[DEN,0,1,2].map((h,i)=>i===0?DEN:rest.slice((i-1)*6,i*6).sort((a,b)=>a-b));M.setKnown([turned]);
  const p=M.bidNetProbs(P,n,turned,1,hands[1],[0])[0]*M.bidNetProbs(P,n,turned,2,hands[2],[0,0])[0]*M.bidNetProbs(P,n,turned,3,hands[3],[0,0,0])[2];if(rng()>=p*4)continue;used++;
  const bids=[0,0,0,2];
  let r=M.playDeal({hands,bids,trump,turned,P,n,log:true});A.free.mon.add(r.money[0]);if(r.won[0]===0)A.free.make++;const l=M.nm(r.tricks[0].cards[0]);A.free.lead[l]=(A.free.lead[l]||0)+1;
  r=M.playDeal({hands,bids,trump,turned,P,n,force:(s,st,lg,tn)=>tn===0&&s===0?S6:-1});A.s6.mon.add(r.money[0]);if(r.won[0]===0)A.s6.make++;
}
const out={deals:used,tried,networkLeads:{makePct:+(100*A.free.make/used).toFixed(1),money:A.free.mon.out(),lead:A.free.lead},leadsS6:{makePct:+(100*A.s6.make/used).toFixed(1),money:A.s6.mon.out()}};
fs.writeFileSync(__dirname+'/dennis.result.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out));
