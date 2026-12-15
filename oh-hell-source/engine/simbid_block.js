/* ===== bidding by simulation =====
   A bot's bid, chosen the way the bid calculator prices a bid, but sized to
   take about half a second instead of half a minute.

     1. Deal the unseen cards out a few thousand times and weigh each deal by
        how well it explains the bids already made (the same likelihood the
        calculator uses). This is cheap: no cards are played.
     2. Draw `samples` deals from those in proportion to their weight, so every
        deal that gets played out counts fully.
     3. On each drawn deal, try each candidate bid: the seats still to bid
        answer from the bid model, the hand is played out with the network in
        every seat (the rules engine where the network does not apply), and the
        bot's Vienna points are compared with the table's average.
     4. Bid the candidate with the best average.

   Candidates are the bids within `window` of what the bid model expects, so
   hopeless bids are not played out. If the bids already made are too unlikely
   under the bid model to learn from, it falls back to the model's own bid.

   hand: the bot's cards. pos: its place in the bidding (0 bids first and leads).
   prior: the bids made so far, in order. model: { bid, adj } from the bid model.
   Uses the engine's globals; touches nothing on the page. */
/* "net": the bidding network models the other bidders where it covers the table; "formula": the bid formula does. */
let SIMBID_MODEL="net";      // since 17 Nov 2026: measured better at every table size tried (bid-network/bidder-test)
/* Deals that fit the bids ahead, by walking (1 Dec 2026, Matt Glassman's project). IN USE since 2 Dec 2026
   (SIMBID_CHAIN is true) after a money run of 64,460 deals: the old way gave up on up to 10% of bids (6 players
   8 cards), this never does and is 10 to 30% quicker; the dealer gains $0.028 +/-0.019 a deal with it, nothing is
   clearly worse. It does NOT explain the dealer's deficit at five and six players, which is unchanged.
   The simulation below draws whole deals and weighs each by how well it explains every bid already made. With four or
   five bids ahead almost all the weight lands on a handful of deals: the dealer's simulation at 6 players 8 cards
   rested on about 55 deals' worth, and half the time on fewer than 25, when it gives up and takes the bidding
   network's plain bid. (Found from Matt's objection that a dealer with no hook cannot be worse off than the seat
   before it: it was, because it was bidding half blind.) But the weight is a product of one factor for each seat that
   has bid. So this keeps one whole deal and changes it a swap at a time, keeping each swap with a chance equal to the
   ratio of those seats' factors: the same walk as the card reading's readChain. Every deal it returns counts fully. */
let SIMBID_CHAIN=true;
function simChainDeals(hand, pool, n, P, pos, prior, turned, K, rng){
  const N=pool.length, nC=3, steps=Math.max(900, Math.round(SIMBID_CHAIN_STEPS*K/nC)), warm=Math.round(steps*0.3), per=Math.ceil(K/nC), picks=[];
  const memo=[]; for(let s=0;s<pos;s++) memo.push(new Map());
  const fac=(s,cards)=>{ const key=cards.slice().sort((a,b)=>a-b).join("."); let v=memo[s].get(key); if(v===undefined){ v=Math.log(0.98*bidNetProbs(P,n,turned,s,cards,prior.slice(0,s))[prior[s]] + 0.02/(n+1)); memo[s].set(key,v); } return v; };
  for(let ch=0; ch<nC && picks.length<K; ch++){
    const cards=pool.slice(); for(let i=N-1;i>0;i--){ const j=(rng()*(i+1))|0, t=cards[i]; cards[i]=cards[j]; cards[j]=t; }
    // places 0..n-1 belong to the first other seat, the next n to the second, and so on; what is left over is undealt
    const seatOf=[]; for(let s=0;s<P;s++) if(s!==pos) seatOf.push(s);
    const owner=i=>{ const k=(i/n)|0; return k<seatOf.length ? seatOf[k] : -1; };
    const handOf=s=>{ const k=seatOf.indexOf(s); return cards.slice(k*n,k*n+n); };
    const lf=new Float64Array(P); for(let s=0;s<pos;s++) lf[s]=fac(s,handOf(s));
    const want=Math.min(per,K-picks.length), every=Math.max(1,Math.floor((steps-warm)/want)); let taken=0;
    for(let t=0;t<steps && taken<want;t++){
      const i=(rng()*N)|0, j=(rng()*N)|0, a=owner(i), b=owner(j);
      if(a!==b){
        const x=cards[i]; cards[i]=cards[j]; cards[j]=x;
        const na = a>=0 && a<pos ? fac(a,handOf(a)) : 0, nb = b>=0 && b<pos ? fac(b,handOf(b)) : 0;
        const d=(a>=0 && a<pos ? na-lf[a] : 0)+(b>=0 && b<pos ? nb-lf[b] : 0);
        if(d>=0 || rng()<Math.exp(d)){ if(a>=0 && a<pos) lf[a]=na; if(b>=0 && b<pos) lf[b]=nb; }
        else { const y=cards[i]; cards[i]=cards[j]; cards[j]=y; }
      }
      if(t>=warm && (t-warm)%every===every-1){ const hands=new Array(P); for(let s=0;s<P;s++) hands[s] = s===pos ? hand : handOf(s); picks.push(hands); taken++; }
    }
  }
  return picks.length===K ? picks : null;
}
let SIMBID_CHAIN_STEPS=60;
function simulateBid(hand, trump, turned, n, P, pos, prior, model, seed, opt){
  opt = opt || {};
  const K = opt.samples || 150, WIN = opt.window == null ? 2 : opt.window, MAXDRAW = opt.maxDraws || 6000;
  const rng = mulberry32(seed >>> 0), cfg = { profiles:{} };
  const mine = new Set(hand), pool = [];
  KNOWN = (turned >= 0) ? [turned] : [];
  for(let c=0;c<52;c++) if(!mine.has(c) && c!==turned) pool.push(c);
  const claimed = prior.reduce((a,b)=>a+b,0), banned = (pos===P-1) ? n-claimed : -1;
  // Which picture of the other bidders to use: the bidding network where it applies ("net"), otherwise the bid formula.
  const useNet = (opt.model || SIMBID_MODEL)==="net" && typeof bidNetCovers==="function" && bidNetCovers(P,n);
  const c0 = useNet ? bidNetBid(P,n,turned,pos,hand,prior) : Math.round(model.adj), cands = [];
  const also = opt.also || [];
  for(let b=0;b<=n;b++) if(b!==banned && (Math.abs(b-c0)<=WIN || b===model.bid || also.includes(b))) cands.push(b);
  const fallback = useNet ? c0 : model.bid, fbBy = useNet ? "bidding network" : "formula";
  if(cands.length<2) return { bid:fallback, by:fbBy, why:"only one bid in range" };

  // 1. candidate deals and their weights
  const need = (P-1)*n, deals = [], wts = [];
  let wSum = 0, wSum2 = 0;
  const chainPicks = useNet && pos>0 && (opt.chain!=null ? opt.chain : SIMBID_CHAIN) ? simChainDeals(hand, pool, n, P, pos, prior, turned, K, rng) : null;
  const target = chainPicks ? 0 : pos===0 ? K : MAXDRAW;
  for(let d=0; d<target; d++){
    for(let i=0;i<need;i++){ const j=i+((rng()*(pool.length-i))|0); const t=pool[i]; pool[i]=pool[j]; pool[j]=t; }
    const hands = new Array(P); let k=0;
    for(let s=0;s<P;s++) hands[s] = (s===pos) ? hand : pool.slice(k*n, (k++)*n+n);
    let w=1, Bo=0;
    for(let s=0;s<pos && w>0;s++){
      w *= useNet ? 0.98*bidNetProbs(P,n,turned,s,hands[s],prior.slice(0,s))[prior[s]] + 0.02/(n+1)      // a small floor, so one odd bid cannot rule every deal out
                  : bidLikelihood(muFor(hands[s],trump,n,P,s)*auctionFactor(n,P,Bo,P-s), n, -1, prior[s], profOf(cfg,s));
      Bo += prior[s];
    }
    if(w>0){ deals.push(hands); wts.push(w); wSum+=w; wSum2+=w*w; }
    // enough distinct, well-weighted deals to draw K from
    if(pos>0 && d%200===199 && wSum2>0 && (wSum*wSum)/wSum2 >= 3*K) break;
  }
  const ess = chainPicks ? K : wSum2>0 ? (wSum*wSum)/wSum2 : 0;
  if(ess < 25) return { bid:fallback, by:fbBy, why:"the bids so far do not fit the bid model", ess:+ess.toFixed(1) };

  // 2. draw K deals in proportion to weight (systematic resampling)
  const picks = chainPicks || []; if(!chainPicks){ let acc=0, i=0; const stepW=wSum/K, u0=rng()*stepW;
    for(let k=0;k<K;k++){ const x=u0+k*stepW; while(i<wts.length-1 && acc+wts[i]<x){ acc+=wts[i]; i++; } picks.push(deals[i]); } }

  // 3. play every candidate out on each drawn deal
  const net = netCovers(P,n,trump);
  const vals = opt.cmp!=null ? cands.map(()=>new Float32Array(K)) : null; let pk=0;
  const sum = cands.map(()=>0), made = cands.map(()=>0), raw = new Array(P).fill(0), u = new Array(P).fill(0);
  for(const hands of picks){
    for(let s=pos+1;s<P;s++){
      if(useNet){ u[s]=rng(); continue; }          // one draw a seat, reused for every candidate bid
      raw[s]=muFor(hands[s],trump,n,P,s);
      const a=Math.max(rng(),1e-12), b2=rng();
      u[s]=Math.sqrt(-2*Math.log(a))*Math.cos(2*Math.PI*b2);
    }
    for(let ci=0;ci<cands.length;ci++){
      const bids=new Array(P).fill(0); let B=0;
      for(let s=0;s<pos;s++){ bids[s]=prior[s]; B+=prior[s]; }
      bids[pos]=cands[ci]; B+=cands[ci];
      for(let s=pos+1;s<P;s++){
        if(useNet){            // the seats behind bid as the network says the simulation would, drawn from its spread
          const pb=bidNetProbs(P,n,turned,s,hands[s],bids.slice(0,s)); let acc=0, b=n;
          for(let q=0;q<=n;q++){ acc+=pb[q]; if(u[s]<acc){ b=q; break; } }
          if(s===P-1 && b===n-B){ b=-1; let bestp=-1; for(let q=0;q<=n;q++) if(q!==n-B && pb[q]>bestp){ bestp=pb[q]; b=q; } }
          bids[s]=b; B+=b; continue; }
        const pr=profOf(cfg,s);
        const e=Math.max(0,Math.min(n, raw[s]*auctionFactor(n,P,B,P-s)+pr.bias+u[s]*sigLik(n,pr)));
        const b=bidAt(e,n,(s===P-1)?n-B:-1); bids[s]=b; B+=b;
      }
      const won = net ? playHandNet(hands,bids,trump,P,n,turned) : playHand(hands,bids,trump,P,n);
      let tot=0, me=0;
      for(let s=0;s<P;s++){ const v=vienna(bids[s],won[s],n); tot+=v; if(s===pos) me=v; }
      sum[ci]+=me-tot/P; if(won[pos]===cands[ci]) made[ci]++;
      if(vals) vals[ci][pk]=me-tot/P;
    }
    pk++;
  }
  // 4. best average; a tie goes to the bid model's own choice
  let best=0;
  for(let ci=1;ci<cands.length;ci++) if(sum[ci]>sum[best] || (sum[ci]===sum[best] && cands[ci]===fallback)) best=ci;
  // what one particular bid gave up against the best, with its sampling error
  // (opt.cmpWith, 15 Dec 2026: against a bid NAMED BEFOREHAND instead of this sample's own best, so the comparison is
  //  not flattered by choosing and pricing on the same deals; the cost can then come out below zero.)
  let cmp=null; const mi = vals ? cands.indexOf(opt.cmp) : -1, ri = opt.cmpWith!=null && cands.indexOf(opt.cmpWith)>=0 ? cands.indexOf(opt.cmpWith) : best;
  if(mi>=0){ const cost=(sum[ri]-sum[mi])/K; let d2=0;
    for(let k=0;k<K;k++){ const d=vals[ri][k]-vals[mi][k]-cost; d2+=d*d; }
    cmp={ bid:opt.cmp, against:cands[ri], cost:+cost.toFixed(2), se:+Math.sqrt(d2/K/(K-1)).toFixed(2) }; }
  // the spread of each bid's result from deal to deal (only when the per-deal figures were kept)
  const sdOf = ci => { if(!vals) return undefined; const m=sum[ci]/K; let v=0; for(let k=0;k<K;k++){ const d=vals[ci][k]-m; v+=d*d; } return +Math.sqrt(v/Math.max(1,K-1)).toFixed(2); };
  return { cmp, bid:cands[best], by:"simulation", samples:K, drawn:deals.length, ess:Math.round(ess), chain:!!chainPicks,
           table:cands.map((b,ci)=>{ const row={ bid:b, edge:+(sum[ci]/K).toFixed(2), makes:Math.round(100*made[ci]/K) }; if(vals) row.sd=sdOf(ci); return row; }) };
}
