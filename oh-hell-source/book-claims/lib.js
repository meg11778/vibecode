/* Book-claims test library: loads the engine out of ohhell-play.html and plays deals with scripted cards.
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman. 15 Dec 2026.
 * OHHELL_PAGE = path to ohhell-play.html (default: the repository root's copy). */
const fs=require('fs'),path=require('path'),os=require('os');
const page=fs.readFileSync(process.env.OHHELL_PAGE||path.join(__dirname,'..','..','ohhell-play.html'),'utf8').split('\n'),a0=page.findIndex(l=>l.includes('===== cards:')),b0=page.findIndex(l=>l.startsWith('function bustStudy'));
let inS=true;const body=page.slice(a0,b0).filter(l=>{const t=l.trim();if(t.startsWith('</script>')){inS=false;return false;}if(t.startsWith('<script')){inS=true;return false;}return inS;}).join('\n');
const stubs='const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp=path.join(os.tmpdir(),'_bc_'+process.pid+'.js');
fs.writeFileSync(tmp,stubs+body+'\nmodule.exports={netChoose,rulesChoose,legalCards,beatsCard,suitOf,bidNetProbs,bidNetCovers,netCovers,vienna,mulberry32,muFor,auctionFactor,bidAt,playHandNet,setKnown:k=>{KNOWN=k;}};\n})();');
let M;try{M=require(tmp);}finally{fs.unlinkSync(tmp);}
const R='23456789TJQKA',S='SHDC';
M.pc=s=>S.indexOf(s.slice(-1))*13+R.indexOf(s.slice(0,-1).replace('10','T'));
M.nm=c=>R[c%13]+S[(c/13)|0];
M.rank=c=>c%13;
M.shuffle=(a,rng)=>{for(let i=a.length-1;i>0;i--){const j=(rng()*(i+1))|0;const t=a[i];a[i]=a[j];a[j]=t;}return a;};
/* a bid drawn from the bidding network (the dealer's barred bid replaced by its most likely allowed one) */
M.drawBid=(P,n,turned,pos,hand,prior,u)=>{const pb=M.bidNetProbs(P,n,turned,pos,hand,prior);let a=0,b=n;for(let q=0;q<=n;q++){a+=pb[q];if(u<a){b=q;break;}}
  if(pos===P-1){const ban=n-prior.reduce((x,y)=>x+y,0);if(b===ban){let bp=-1;for(let q=0;q<=n;q++)if(q!==ban&&pb[q]>bp){bp=pb[q];b=q;}}}return b;};
M.topBid=(P,n,turned,pos,hand,prior,hook)=>{const pb=M.bidNetProbs(P,n,turned,pos,hand,prior);const ban=(hook&&pos===P-1)?n-prior.reduce((x,y)=>x+y,0):-1;let b=-1,bp=-1;for(let q=0;q<=n;q++)if(q!==ban&&pb[q]>bp){bp=pb[q];b=q;}return b;};
M.formulaBid=(P,n,trump,pos,hand,prior)=>{const claimed=prior.reduce((x,y)=>x+y,0),est=M.muFor(hand,trump,n,P,pos),adj=Math.max(0,Math.min(n,est*M.auctionFactor(n,P,claimed,P-pos)));return M.bidAt(adj,n,pos===P-1?n-claimed:-1);};
/* Play one deal. o: hands, bids, trump, turned, P, n; policy(seat,trickNo)->'net'|'rules' (default net);
   force(seat,st,legal,trickNo)->card or -1; log:true keeps the tricks. Seat 0 leads. */
M.playDeal=o=>{const P=o.P,n=o.n,h=o.hands.map(z=>z.slice()),won=new Array(P).fill(0),seen=new Uint8Array(52),voids=h.map(()=>[false,false,false,false]),tricks=[];
  let turn=0,led=-1,winCard=-1,winner=0,i=0,trick=[],tn=0,leader=0;
  for(let left=P*n;left>0;left--){const lg=M.legalCards(h[turn],led);let c=-1;
    const st={hand:h[turn],seen,voids,lens:h.map(z=>z.length),bids:o.bids,won,turn,led,winCard,winner,playedInTrick:i,trick,turned:o.turned,trump:o.trump,n,P};
    if(o.force){c=o.force(turn,st,lg,tn);if(c>=0&&!lg.includes(c))c=-1;}
    if(c<0)c=lg.length===1?lg[0]:((o.policy?o.policy(turn,tn):'net')==='rules'?M.rulesChoose(st):M.netChoose(st,true).card);
    h[turn].splice(h[turn].indexOf(c),1);seen[c]=1;trick.push(c);if(i===0){led=M.suitOf(c);leader=turn;}else if(M.suitOf(c)!==led)voids[turn][led]=true;if(M.beatsCard(c,winCard,o.trump)){winCard=c;winner=turn;}
    if(++i===P){won[winner]++;if(o.log)tricks.push({leader,cards:trick.slice(),winner,led,winCard});if(o.onTrick)o.onTrick(tn,{leader,cards:trick,winner,led,winCard},h,won);turn=winner;i=0;led=-1;winCard=-1;trick=[];tn++;}else turn=(turn+1)%P;}
  let tot=0;const pts=won.map((w,q)=>{const v=M.vienna(o.bids[q],w,n);tot+=v;return v;});
  return {won,pts,money:pts.map(v=>v-tot/P),tricks};};
/* running mean with a 95% half-width */
M.acc=()=>({k:0,s:0,s2:0,add(x){this.k++;this.s+=x;this.s2+=x*x;},mean(){return this.k?this.s/this.k:null;},half(){if(this.k<2)return null;const m=this.s/this.k;return 1.96*Math.sqrt(Math.max(0,this.s2/this.k-m*m)/this.k);},out(d=3){return this.k?{n:this.k,mean:+this.mean().toFixed(d),half:+this.half().toFixed(d)}:{n:0};}});
module.exports=M;
