/* Book claim test: value of each candidate bid on one fixed hand (Oh Hell book, claim catalog).
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman. Test harness, 14 Dec 2026.
 *   node bidtest.js <config.json>      OHHELL_PAGE = path to ohhell-play.html
 * Method: the hand is fixed in one seat; the other cards are dealt at random (turned card a random trump not in the
 * hand); seats ahead bid as the bots do (drawn from the bidding network); each candidate bid is then tried on the
 * SAME deal; seats behind bid as the bots do given that bid; everyone, the fixed hand included, plays as the plain
 * network. Scored Vienna, money = own points minus the table's average.
 */
const fs=require('fs'),path=require('path'),os=require('os');
const cfg=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const page=fs.readFileSync(process.env.OHHELL_PAGE||path.join(__dirname,'..','..','ohhell-play.html'),'utf8').split('\n'),a0=page.findIndex(l=>l.includes('===== cards:')),b0=page.findIndex(l=>l.startsWith('function bustStudy'));
let inS=true;const body=page.slice(a0,b0).filter(l=>{const t=l.trim();if(t.startsWith('</script>')){inS=false;return false;}if(t.startsWith('<script')){inS=true;return false;}return inS;}).join('\n');
const stubs='const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp=path.join(os.tmpdir(),'_bt_'+process.pid+'.js');
fs.writeFileSync(tmp,stubs+body+'\nmodule.exports={bidNetProbs,bidNetCovers,playHandNet,netCovers,vienna,mulberry32,setKnown:k=>{KNOWN=k;}};\n})();');
let M;try{M=require(tmp);}finally{fs.unlinkSync(tmp);}
const R='23456789TJQKA',S='SHDC';const pc=s=>S.indexOf(s.slice(-1))*13+R.indexOf(s.slice(0,-1).replace('10','T'));
const P=cfg.players,n=cfg.cards,trump=S.indexOf(cfg.trump),hand=cfg.hand.map(pc).sort((a,b)=>a-b),cands=cfg.bids,N=cfg.deals;
if(hand.length!==n)throw new Error('hand has '+hand.length+' cards, round is '+n);
if(!M.bidNetCovers(P,n)||!M.netCovers(P,n,trump))throw new Error('networks do not cover this table');
const out={config:cfg,seats:[]};
for(const pos of cfg.seats){
  const rng=M.mulberry32((cfg.seed||1)*1000+pos);
  const pool=[];for(let c=0;c<52;c++)if(!hand.includes(c))pool.push(c);
  const acc=cands.map(()=>({k:0,make:0,pts:0,pts2:0,mon:0,mon2:0,over:0,makeOver:0,under:0,makeUnder:0,barred:0,tr:new Array(n+1).fill(0),st:[0,1].map(()=>({k:0,make:0,pts:0,pts2:0,mon:0,mon2:0}))}));
  const dif={};for(let i=0;i<cands.length;i++)for(let j=i+1;j<cands.length;j++)dif[cands[i]+'-'+cands[j]]={k:0,s:0,s2:0};
  for(let d=0;d<N;d++){
    for(let i=pool.length-1;i>0;i--){const j=(rng()*(i+1))|0;const t=pool[i];pool[i]=pool[j];pool[j]=t;}
    let ti=0;while(Math.floor(pool[ti]/13)!==trump)ti++;const turned=pool[ti];
    const rest=pool.filter((c,i)=>i!==ti);const hands=new Array(P);let k=0;
    for(let s=0;s<P;s++)hands[s]=s===pos?hand:rest.slice(k*n,(k++)*n+n).sort((a,b)=>a-b);
    M.setKnown([turned]);
    const prior=[];for(let s=0;s<pos;s++){const pb=M.bidNetProbs(P,n,turned,s,hands[s],prior.slice());let u=rng(),a=0,b=n;for(let q=0;q<=n;q++){a+=pb[q];if(u<a){b=q;break;}}prior.push(b);}
    const u=[];for(let s=0;s<P;s++)u.push(rng());
    const Bp=prior.reduce((x,y)=>x+y,0),banned=pos===P-1?n-Bp:-1,mv=[];
    for(let ci=0;ci<cands.length;ci++){
      const A=acc[ci];if(cands[ci]===banned){A.barred++;mv.push(null);continue;}
      const bids=prior.slice();bids.push(cands[ci]);let B=Bp+cands[ci];
      for(let s=pos+1;s<P;s++){const pb=M.bidNetProbs(P,n,turned,s,hands[s],bids.slice(0,s));let a=0,b=n;for(let q=0;q<=n;q++){a+=pb[q];if(u[s]<a){b=q;break;}}
        if(s===P-1&&b===n-B){b=-1;let bp=-1;for(let q=0;q<=n;q++)if(q!==n-B&&pb[q]>bp){bp=pb[q];b=q;}}bids[s]=b;B+=b;}
      const won=M.playHandNet(hands,bids,trump,P,n,turned);let tot=0,me=0;for(let s=0;s<P;s++){const v=M.vienna(bids[s],won[s],n);tot+=v;if(s===pos)me=v;}
      const mon=me-tot/P,made=won[pos]===cands[ci]?1:0;
      A.k++;A.make+=made;A.pts+=me;A.pts2+=me*me;A.mon+=mon;A.mon2+=mon*mon;A.tr[won[pos]]++;
      if(B>n){A.over++;A.makeOver+=made;}else{A.under++;A.makeUnder+=made;}
      {const T=A.st[B>n?1:0];T.k++;T.make+=made;T.pts+=me;T.pts2+=me*me;T.mon+=mon;T.mon2+=mon*mon;}
      mv.push(mon);
    }
    for(let i=0;i<cands.length;i++)for(let j=i+1;j<cands.length;j++)if(mv[i]!=null&&mv[j]!=null){const D=dif[cands[i]+'-'+cands[j]],x=mv[i]-mv[j];D.k++;D.s+=x;D.s2+=x*x;}
  }
  const ci95=(s,s2,k)=>{const m=s/k;return [m,1.96*Math.sqrt(Math.max(0,(s2/k-m*m))/k)];};
  const seat={seat:pos+1,deals:N,bids:cands.map((b,i)=>{const A=acc[i],p=A.make/A.k,[pm,ph]=ci95(A.pts,A.pts2,A.k),[mm,mh]=ci95(A.mon,A.mon2,A.k);
    return {bid:b,deals:A.k,barred:A.barred,makePct:+(100*p).toFixed(2),makeHalf:+(196*Math.sqrt(p*(1-p)/A.k)).toFixed(2),points:+pm.toFixed(3),pointsHalf:+ph.toFixed(3),money:+mm.toFixed(3),moneyHalf:+mh.toFixed(3),
      tableOverPct:+(100*A.over/A.k).toFixed(1),makeWhenUnder:A.under?+(100*A.makeUnder/A.under).toFixed(1):null,makeWhenOver:A.over?+(100*A.makeOver/A.over).toFixed(1):null,tricks:A.tr,
      split:A.st.map((T,q)=>{if(!T.k)return {state:q?'over':'under',deals:0};const tp=T.make/T.k,[a1,a2]=ci95(T.pts,T.pts2,T.k),[c1,c2]=ci95(T.mon,T.mon2,T.k);return {state:q?'over':'under',deals:T.k,makePct:+(100*tp).toFixed(2),makeHalf:+(196*Math.sqrt(tp*(1-tp)/T.k)).toFixed(2),points:+a1.toFixed(3),pointsHalf:+a2.toFixed(3),money:+c1.toFixed(3),moneyHalf:+c2.toFixed(3)};})};}),
    paired:Object.entries(dif).map(([k,D])=>{const [m,h]=ci95(D.s,D.s2,D.k);return {pair:k,deals:D.k,moneyDiff:+m.toFixed(3),half:+h.toFixed(3)};})};
  out.seats.push(seat);
  console.log('seat '+(pos+1)+': '+seat.bids.map(b=>'bid '+b.bid+' makes '+b.makePct+'% ±'+b.makeHalf+', '+b.points+' pts, $'+b.money+' ±'+b.moneyHalf+(b.barred?' (barred '+b.barred+')':'')).join(' | '));
  console.log('        '+seat.paired.map(p=>p.pair+': $'+p.moneyDiff+' ±'+p.half).join('   '));
}
fs.writeFileSync(process.argv[2].replace(/\.json$/,'')+'.result.json',JSON.stringify(out,null,1));
