/* Ch 3.5 "Bourbon", claims C3.5-01, -02, -03: the dealer's hand at trick 1 and trick 2, and the zero bidder's chances.
 * Four players, six cards, spades trump. Seat 0 (first to bid, leads): S6 HT H9 H3 C9 D9 (the hand as dealt), bid 0. Seats 1, 2 bid 0 with
 * random hands kept in proportion to how likely the bidding network is to bid 0 on them. Seat 3 (dealer): SA S2 HQ DA D3 D2, bid 2.
 * Seat 0 leads the S6; seats 1 and 2 play as the plain network; then the dealer's lines are each played on the same deal.
 *   node randy.js <deals> <seed>
 * GPL v3; engine from ohhell-play.html (Jim Agniel's calculator, modified by Matt Glassman). */
const M=require('../lib.js'),fs=require('fs');const [N,seed]=process.argv.slice(2).map(Number);const rng=M.mulberry32(seed||1);
const P=4,n=6,trump=0,c=M.pc,DEN=['6S','TH','9H','3H','9C','9D'].map(c).sort((a,b)=>a-b),RAN=['AS','2S','QH','AD','3D','2D'].map(c).sort((a,b)=>a-b);
const SA=c('AS'),S2=c('2S'),HQ=c('QH'),DA=c('AD'),D2=c('2D'),D3=c('3D'),S6=c('6S');
// a line: card on trick 1, then cards to lead in order whenever the dealer is on lead; after that the network
const LINES=[['duck with the S2, then network',S2,[]],['SA, then network',SA,[]],['SA, cash DA, exit S2 (as played)',SA,[DA,S2]],['SA, lead HQ, then exit D2 (the book)',SA,[HQ,D2]],['SA, cash S2, exit D2',SA,[S2,D2]],['SA, exit D2 at once',SA,[D2]],['duck, then (if in) HQ first',S2,[HQ]]];
const A=LINES.map(()=>({make:0,mon:M.acc(),tr:new Array(n+1).fill(0),denBust:0,zeroBusts:0,s2won:0,short:0,over:0}));
const dif=LINES.map(()=>M.acc());let tried=0,used=0,noSpadesLeft=0,t1higher=0,duckDenWins=0;
const pool=[];for(let x=0;x<52;x++)if(!DEN.includes(x)&&!RAN.includes(x))pool.push(x);
while(used<N){tried++;M.shuffle(pool,rng);let ti=0;while(M.suitOf(pool[ti])!==trump)ti++;const turned=pool[ti],rest=pool.filter((x,i)=>i!==ti);
  const hands=[DEN,rest.slice(0,6).sort((a,b)=>a-b),rest.slice(6,12).sort((a,b)=>a-b),RAN];M.setKnown([turned]);
  const p1=M.bidNetProbs(P,n,turned,1,hands[1],[0])[0],p2=M.bidNetProbs(P,n,turned,2,hands[2],[0,0])[0];if(rng()>=p1*p2)continue;used++;
  const bids=[0,0,0,2];const sp=hands[1].concat(hands[2]).filter(x=>M.suitOf(x)===trump).length;
  const res=LINES.map(L=>{const Q=L[2].slice();let t1spades=0,s2w=false;
    const r=M.playDeal({hands,bids,trump,turned,P,n,log:true,force:(seat,st,lg,tn)=>{if(tn===0&&seat===0)return S6;if(seat!==3)return -1;if(tn===0)return L[1];if(st.playedInTrick===0){while(Q.length){const x=Q.shift();if(st.hand.includes(x))return x;}}return -1;}});
    for(const t of r.tricks)if(t.winner===3&&t.winCard===S2)s2w=true;
    return {r,s2w};});
  const t1=res[0].r.tricks[0];const spPlayed=t1.cards.slice(1,3).filter(x=>M.suitOf(x)===trump).length;if(sp-spPlayed===0)noSpadesLeft++;if(t1.cards.slice(1,3).some(x=>M.suitOf(x)===trump&&x>S6))t1higher++;if(res[0].r.tricks[0].winner===0)duckDenWins++;
  res.forEach(({r,s2w},li)=>{const a=A[li],w=r.won[3];a.tr[w]++;if(w===2)a.make++;if(w<2)a.short++;if(w>2)a.over++;a.mon.add(r.money[3]);(a.den=a.den||M.acc()).add(r.money[0]);if(r.won[0]>0)a.denBust++;a.zeroBusts+=(r.won[0]>0)+(r.won[1]>0)+(r.won[2]>0);if(s2w)a.s2won++;dif[li].add(r.money[3]-res[1].r.money[3]);});
}
const out={P,n,deals:used,tried,acceptRate:+(used/tried).toFixed(4),noOpponentTrumpLeftAfterTrick1:+(100*noSpadesLeft/used).toFixed(1),higherSpadePlayedAhead:+(100*t1higher/used).toFixed(1),duckLetsS6Win:+(100*duckDenWins/used).toFixed(1),
  lines:LINES.map((L,li)=>{const a=A[li];return {line:L[0],makePct:+(100*a.make/used).toFixed(1),shortPct:+(100*a.short/used).toFixed(1),overPct:+(100*a.over/used).toFixed(1),money:a.mon.out(),dennisMoney:a.den.out(),vsAceThenNetwork:dif[li].out(),tricks:a.tr.map(x=>+(100*x/used).toFixed(1)),dennisBustPct:+(100*a.denBust/used).toFixed(1),zeroBiddersBust:+(a.zeroBusts/used).toFixed(2),s2WinsATrickPct:+(100*a.s2won/used).toFixed(1)};})};
fs.writeFileSync(__dirname+'/randy.result.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
