/* Ch 3.5, claim C3.5-06: "return the opening-lead suit if it looks like a zero bidder had his guard pulled".
 * Random deals, bids drawn from the bidding network, plain network play. A deal counts when, on trick 1: a side suit was
 * led and not trumped; a zero bidder who did not win the trick followed suit; and the winner still holds a card of the suit.
 * The winner's lead to trick 2 is then played two ways on the same deal: its lowest card of that suit ("return"), and the
 * network's own choice. Grouped by the card that won trick 1 (the lower it was, the more likely the zero bidder's
 * remaining cards in the suit are all above it).
 *   node target.js <players> <cards> <deals> <seed>     GPL v3; engine by Jim Agniel, modified by Matt Glassman. */
const M=require('../lib.js'),fs=require('fs');const [P,n,N,seed]=process.argv.slice(2).map(Number);const rng=M.mulberry32(seed),trump=0,G={};
const grp=k=>G[k]=G[k]||{k:0,netReturns:0,zBustR:0,zBustN:0,zBustNother:0,nOther:0,wMakeR:0,wMakeN:0,d:M.acc(),dOther:M.acc(),zVoid:0,zAbove:0,zBelow:0};let seen=0;
for(let d=0;d<N;d++){const deck=[];for(let x=0;x<52;x++)deck.push(x);M.shuffle(deck,rng);let ti=0;while(M.suitOf(deck[ti])!==trump)ti++;const turned=deck.splice(ti,1)[0];
  const hands=[];for(let i=0;i<P;i++)hands.push(deck.slice(i*n,i*n+n).sort((a,b)=>a-b));M.setKnown([turned]);const bids=[];for(let s=0;s<P;s++)bids.push(M.drawBid(P,n,turned,s,hands[s],bids,rng()));
  const rn=M.playDeal({hands,bids,trump,turned,P,n,log:true}),t=rn.tricks[0],s=t.led,W=t.winner;if(s===trump||M.suitOf(t.winCard)!==s)continue;
  let Z=-1,zc=-1;for(let i=0;i<P;i++){const seat=(t.leader+i)%P,c=t.cards[i];if(seat!==W&&bids[seat]===0&&M.suitOf(c)===s){Z=seat;zc=c;break;}}if(Z<0)continue;
  const wLeft=hands[W].filter(c=>M.suitOf(c)===s&&c!==t.cards[(W-t.leader+P)%P]);if(!wLeft.length)continue;seen++;
  const ret=Math.min(...wLeft),rr=M.playDeal({hands,bids,trump,turned,P,n,force:(seat,st,lg,tn)=>tn===1&&seat===W&&st.playedInTrick===0?ret:-1});
  const wr=M.rank(t.winCard),zr=M.rank(zc),zLeft=hands[Z].filter(c=>M.suitOf(c)===s&&c!==zc),truth=!zLeft.length?'none left':zLeft.every(c=>c>t.winCard)?'only cards above the winner':'a lower card';
  const netLead=rn.tricks[1].cards[0],same=M.suitOf(netLead)===s,need=bids[W]-rn.tricks[0].cards.length*0-1;  // W has one trick after trick 1
  const keys=['ALL',(zr<=2?'low (2-4)':zr<=6?'middle (5-8)':'high (9+)')+' | '+(wr===12?'ace':wr>=10?'king or queen':'jack or lower'),'TRUTH: '+truth,'LEADER: '+(bids[W]===1?'has made its bid':bids[W]===0?'has gone over':'still needs tricks'),'TRUTH+LEADER: '+truth+' | '+(bids[W]===1?'has made':bids[W]===0?'over':'needs')];
  {const tc=t.cards,lowerOut=[];for(let c=s*13;c<zc;c++)if(!tc.includes(c)&&!hands[W].includes(c))lowerOut.push(c);if(!lowerOut.length){keys.push('READ: lowest card it could hold | '+(wr===12?'ace won':'ace did not win'));keys.push('READ+LEADER: lowest card, ace did not win | '+(wr===12?'-':bids[W]===1?'has made':bids[W]===0?'over':'needs'));}}
  for(const key of keys){const g=grp(key);g.k++;if(same)g.netReturns++;if(!zLeft.length)g.zVoid++;else if(truth[0]==='o')g.zAbove++;else g.zBelow++;
    if(rr.won[Z]>0)g.zBustR++;if(rn.won[Z]>0)g.zBustN++;if(rr.won[W]===bids[W])g.wMakeR++;if(rn.won[W]===bids[W])g.wMakeN++;g.d.add(rr.money[W]-rn.money[W]);
    if(!same){g.nOther++;if(rn.won[Z]>0)g.zBustNother++;if(rr.won[Z]>0)g.zBustRother=(g.zBustRother||0)+1;g.dOther.add(rr.money[W]-rn.money[W]);}}
}
const pc=(a,b)=>b?+(100*a/b).toFixed(1):null,out={P,n,deals:N,qualifying:seen,groups:Object.entries(G).map(([k,g])=>({zeroBidderCard_winner:k,cases:g.k,zeroBidderHolds:{noneLeft:pc(g.zVoid,g.k),onlyCardsAboveWinner:pc(g.zAbove,g.k),aLowerCard:pc(g.zBelow,g.k)},networkReturnsSuitPct:pc(g.netReturns,g.k),zeroBustPct:{return:pc(g.zBustR,g.k),network:pc(g.zBustN,g.k)},leaderMakePct:{return:pc(g.wMakeR,g.k),network:pc(g.wMakeN,g.k)},leaderMoneyReturnMinusNetwork:g.d.out(),whenNetworkLedAnotherSuit:{cases:g.nOther,zeroBustPctNetwork:pc(g.zBustNother,g.nOther),zeroBustPctReturn:pc(g.zBustRother||0,g.nOther),leaderMoneyReturnMinusNetwork:g.dOther.out()}}))};
fs.writeFileSync(__dirname+`/target.${P}x${n}.json`,JSON.stringify(out,null,1));console.log(JSON.stringify(out));
