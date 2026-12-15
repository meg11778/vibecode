/* Ch 3.5, claim C3.5-07: is one night's score graph meaningful? Four-handed matches of 31 hands (13 down to 3, 4 up to 13,
 * 12 down to 3; 13 is no trump), deal rotating, all four seats bidding as the bots do and playing as the plain network.
 * Each match is played twice on the same cards: as is, and with player 0 playing its cards by the weaker rules engine from
 * hand 12 on (a stand-in for a player whose card play falls off after the first break).
 *   node match.js <matches> <seed>     GPL v3; engine by Jim Agniel, modified by Matt Glassman. */
const M=require('../lib.js'),fs=require('fs');const [N,seed]=process.argv.slice(2).map(Number);const rng=M.mulberry32(seed),P=4;
const RS=[];for(let n=13;n>=3;n--)RS.push(n);for(let n=4;n<=13;n++)RS.push(n);for(let n=12;n>=3;n--)RS.push(n);const H=RS.length;
const traj=[new Float32Array(N*H),new Float32Array(N*H),new Float32Array(N*H)],fin=[[],[],[]],made=new Uint8Array(N*H);let first8=0,any8=0,lead25=0,rank1=[0,0,0],pos=[0,0,0];const sample=[];
for(let m=0;m<N;m++){const r2g=M.mulberry32(seed*7919+m),cum=[[0,0,0,0],[0,0,0,0],[0,0,0,0]],ptsCum=[0,0,0,0];let streak=[true,true,true,true];
  for(let k=0;k<H;k++){const n=RS[k],nt=n===13,trump=nt?-1:(rng()*4)|0,deck=[];for(let x=0;x<52;x++)deck.push(x);M.shuffle(deck,rng);let turned=-1;if(!nt){let ti=0;while(M.suitOf(deck[ti])!==trump)ti++;turned=deck.splice(ti,1)[0];}
    const seatOf=p=>(p-(k%P)-1+2*P)%P,hands=new Array(P);for(let p=0;p<P;p++)hands[seatOf(p)]=deck.slice(p*n,p*n+n).sort((a,b)=>a-b);M.setKnown(nt?[]:[turned]);const bids=[];for(let s=0;s<P;s++)bids.push(M.drawBid(P,n,turned,s,hands[s],bids,rng()));
    const s0=seatOf(0),r0=M.playDeal({hands,bids,trump,turned,P,n}),r1=k<11?r0:M.playDeal({hands,bids,trump,turned,P,n,policy:s=>s===s0?'rules':'net'}),r2=(k>=11&&r2g()<1/3)?r1:r0;
    for(let p=0;p<P;p++){cum[0][p]+=r0.money[seatOf(p)];cum[1][p]+=r1.money[seatOf(p)];cum[2][p]+=r2.money[seatOf(p)];ptsCum[p]+=r0.pts[seatOf(p)];if(k<8&&r0.won[seatOf(p)]!==bids[seatOf(p)])streak[p]=false;}
    made[m*H+k]=r0.won[s0]===bids[s0]?1:0;traj[0][m*H+k]=cum[0][0];traj[1][m*H+k]=cum[1][0];traj[2][m*H+k]=cum[2][0];
    if(k===7){if(streak[0])first8++;if(streak.some(x=>x))any8++;}
    if(k===10){const srt=ptsCum.slice().sort((a,b)=>b-a);if(srt[0]-srt[1]>=25)lead25++;}}
  for(let v=0;v<3;v++){fin[v].push(cum[v][0]);if(cum[v][0]>=Math.max(...cum[v]))rank1[v]++;if(cum[v][0]>0)pos[v]++;}
}
const q=(a,p)=>{const s=Array.from(a).sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*s.length))];},bands=[0,1,2].map(v=>RS.map((_,k)=>{const col=new Float32Array(N);for(let m=0;m<N;m++)col[m]=traj[v][m*H+k];return [0.05,0.25,0.5,0.75,0.95].map(p=>+q(col,p).toFixed(2));}));
const sd=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return [m,Math.sqrt(a.reduce((x,y)=>x+(y-m)*(y-m),0)/a.length)];};
const d=fin[0].map((x,i)=>fin[1][i]-x),[dm,dsd]=sd(d),d2=fin[0].map((x,i)=>fin[2][i]-x),[dm2,dsd2]=sd(d2);let mk=0;for(let i=0;i<N*H;i++)mk+=made[i];
const out={matches:N,hands:H,rounds:RS,finalMoney:[0,1,2].map(v=>{const [m,s]=sd(fin[v]);return {mean:+m.toFixed(2),sd:+s.toFixed(2),p05:+q(fin[v],0.05).toFixed(1),p95:+q(fin[v],0.95).toFixed(1),winsNightPct:+(100*rank1[v]/N).toFixed(1),finishesAheadPct:+(100*pos[v]/N).toFixed(1)};}),
  weakerPlayCostPerNight:{mean:+dm.toFixed(2),half:+(1.96*dsd/Math.sqrt(N)).toFixed(2),sdOfDifference:+dsd.toFixed(2)},oneHandInThreeCostPerNight:{mean:+dm2.toFixed(2),half:+(1.96*dsd2/Math.sqrt(N)).toFixed(2)},win44OrMorePct:+(100*fin[0].filter(x=>x>=44).length/N).toFixed(1),
  makeRatePct:+(100*mk/(N*H)).toFixed(1),player0MakesFirst8Pct:+(100*first8/N).toFixed(2),someoneMakesFirst8Pct:+(100*any8/N).toFixed(2),someoneLeadsBy25PointsAfter11HandsPct:+(100*lead25/N).toFixed(1),bands,
  sampleNights:Array.from({length:Math.min(N,300)},(_,m)=>[0,1,2].map(v=>Array.from(traj[v].slice(m*H,m*H+H)).map(x=>+x.toFixed(2))))};
fs.writeFileSync(__dirname+'/match.result.json',JSON.stringify(out));const o2=Object.assign({},out);delete o2.bands;delete o2.sampleNights;console.log(JSON.stringify(o2));
