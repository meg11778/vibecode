/* Ch 3.5 "Bourbon": the deal as it was actually dealt (all four hands known, from Matt's hand diagram, 15 Dec 2026).
 * Four players, six cards, spades trump, bids 0-0-0-2, Dennis leads the S6.
 *   Dennis S6 HT H9 H3 C9 D9 | Matt S4 HJ H4 H2 C3 D5 | Bagley H5 CK C8 C4 C2 D7 | Randy (dealer) SA S2 HQ DA D3 D2
 * First the play as it happened is replayed card for card (a check on the diagram), then each of Randy's lines is played
 * with every other card chosen by the plain network. The turned card is not recorded, so every possible one is tried.
 *   node actual.js        GPL v3; engine from ohhell-play.html (Jim Agniel's calculator, modified by Matt Glassman). */
const M=require('../lib.js'),fs=require('fs'),c=M.pc,H=s=>s.split(' ').map(c).sort((a,b)=>a-b);
const P=4,n=6,trump=0,bids=[0,0,0,2],names=['Dennis','Matt','Bagley','Randy'];
const hands=[H('6S TH 9H 3H 9C 9D'),H('4S JH 4H 2H 3C 5D'),H('5H KC 8C 4C 2C 7D'),H('AS 2S QH AD 3D 2D')];
const PLAYED=[['6S','4S','KC','AS'],['AD','9D','5D','7D'],['2S','9C','JH','5H'],['3D','TH','3C','8C'],['2D','9H','4H','4C'],['QH','3H','2H','2C']];
const SA=c('AS'),S2=c('2S'),HQ=c('QH'),DA=c('AD'),D2=c('2D'),S6=c('6S');
const LINES=[['duck with the S2, then network',S2,[]],['SA, then network',SA,[]],['SA, cash DA, exit S2 (as played)',SA,[DA,S2]],['SA, lead HQ, then exit D2 (the book)',SA,[HQ,D2]],['SA, cash S2, exit D2',SA,[S2,D2]],['SA, exit D2 at once',SA,[D2]]];
const show=r=>r.tricks.map(t=>names[t.leader][0]+':'+t.cards.map(M.nm).join(' ')+'>'+names[t.winner][0]).join(' | ');
const turnedAll=[];for(let x=0;x<13;x++)if(!hands.some(h=>h.includes(x)))turnedAll.push(x);
// 1. the play as it happened
const q=PLAYED.map(t=>t.map(c));let k=0;const flat=[];q.forEach(t=>t.forEach(x=>flat.push(x)));let bad=0;
M.setKnown([turnedAll[0]]);
const real=M.playDeal({hands,bids,trump,turned:turnedAll[0],P,n,log:true,force:(s,st,lg)=>{const x=flat[k++];if(!lg.includes(x))bad++;return x;}});
const out={asPlayed:{legal:bad===0,won:real.won,points:real.pts,money:real.money,play:show(real)},lines:[]};
// 2. Randy's lines, every other card by the network
for(const L of LINES){const seen={};
  for(const turned of turnedAll){M.setKnown([turned]);const Q=L[2].slice();
    const r=M.playDeal({hands,bids,trump,turned,P,n,log:true,force:(seat,st,lg,tn)=>{if(tn===0&&seat===0)return S6;if(seat!==3)return -1;if(tn===0)return L[1];if(st.playedInTrick===0){while(Q.length){const x=Q.shift();if(st.hand.includes(x))return x;}}return -1;}});
    const key=show(r);(seen[key]=seen[key]||{turned:[],won:r.won,points:r.pts,money:r.money,play:key}).turned.push(M.nm(turned));}
  out.lines.push({line:L[0],outcomes:Object.values(seen)});}
// 3. free play: what the network does with every seat, Dennis choosing his own lead
{const seen={};for(const turned of turnedAll){M.setKnown([turned]);const r=M.playDeal({hands,bids,trump,turned,P,n,log:true});const key=show(r);(seen[key]=seen[key]||{turned:[],won:r.won,points:r.pts,money:r.money,play:key}).turned.push(M.nm(turned));}
 out.allNetwork=Object.values(seen);}
fs.writeFileSync(__dirname+'/actual.result.json',JSON.stringify(out,null,1));
console.log('as played:',JSON.stringify(out.asPlayed));
for(const l of out.lines){console.log('\n'+l.line);for(const o of l.outcomes)console.log('  turned',o.turned.join(','),'won',o.won.join('-'),'money',o.money.map(v=>v.toFixed(2)).join(' '),'\n   ',o.play);}
console.log('\nall network');for(const o of out.allNetwork)console.log('  turned',o.turned.join(','),'won',o.won.join('-'),'\n   ',o.play);
