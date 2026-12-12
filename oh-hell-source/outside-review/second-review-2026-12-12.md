# Oh Hell engine | Second independent review
12 December 2026 • For Matt Glassman and the engine developer

Reviewed against https://github.com/meg11778/vibecode/tree/90cdb864f85625c41861216b014de29d840bd490/oh-hell-source
Paths below start in oh-hell-source except for the two root HTML pages. See engine/README.md from line 993 through the December 4 entry. I read the second brief, the notebook and selected implementation, test drivers, summaries and raw results. I ran targeted Node tests using the published game code. I did not retrain the nets, repeat the overnight tournaments, audit every file or test humans. Dollar figures use Vienna scoring and points less table mean. All new hands here are synthetic.

## What I would do next

Keep the current playing engine as the benchmark. Spend the next laptop night on the reliability of the answer key and the report. A stronger bot can still give a bad explanation of a single hand. The strongest new evidence is a legal position where both sampling budgets miss a $4.86 difference. The most promising cheap playing experiment is to try the careful network only inside the current reader’s future play. Keep the hook result, with narrower wording.

## 1. An impossible hand can survive all the way to pricing
Confidence very high in the defect. Frequency in live play and average money effect unknown.

In a four-player 13-card no-trump hand, seats bid 8, 2, 2, 2. Seat zero wins the first five tricks and now holds ♦J 10 9 8 7 6 5 and ♣6. The other seats have shown out of diamonds and clubs, hearts and clubs, and spades and diamonds respectively. There are eight unseen spades, eight hearts, one diamond and seven clubs. Only the second opponent can hold the diamond and only the third can hold the clubs. That leaves eight choices for the spade the first opponent holds and eight choices for the heart the third holds. Exactly 64 layouts are legal.

I enumerated all 64, using the shipped bid and play likelihoods and plain-network continuation. Leading ♦5 beats ♣6 by $4.8551 in expectation. The paired differences on individual layouts are $0, $2.50 or $5. The weighting is model-dependent, but the diamond never loses under that continuation. There is no sampling error in that enumeration.

With seed 1 the normal first batch (M=360, K=45) and initial report batch (640,160) each found just two candidates. All 45 and all 160 resampled layouts violated voids. Both put the gap at $0. Both returned fit=false and very low effective counts (1.80 and 1.04). The report would mark this rough. These are calls to readLayouts before any timed retry, not a claim about every rendered report. A constant zero gap also satisfies readChoose’s zero-SE exit.

Why this slips through, engine/play_template.html lines 905–949, 1029–1090, 1190–1305. There are 12,870 + 9 + 6,435 = 19,314 individual possible hands. That exceeds the live 16,000 threshold. The report’s 20,000 threshold admits them, but independent proposals almost never fit together. readSeats declines a full deck. The walk can fall through its diversity check. After 12 failed greedy starts dealFirstFit explicitly ignores voids. The subsequent shuffle checks moving cards, with no final validity check. The legacy likelihood path does not reject every illegal history. It can also admit one unfitted layout if nothing passes before the limit. In 1,000 interleaved calls each, 943 first-fit and 677 post-shuffle calls violated voids on this fixture.

Scale check. On 2,000 random 4p13 deals with bid-network draws and plain play, I called dealHidden three times wherever there were multiple legal cards and a known opponent void. Five of 158,652 calls failed, on five deals, tricks 9–11. This deliberately bypasses routing. The exact reader can cover many such positions. Neither rate estimates live exposure.

Fix and acceptance test. Enforce card conservation, lengths, voids and replay legality before pricing. Generate feasible starts by matching cards to allowed seat slots including undealt slots. A matching is a start, not a uniform sample. For tight positions first assign forced cards, propagate capacity constraints and branch on the seat with fewest feasible hands. Count feasible completions or sum their weights. Here that turns a 19,314-hand screen into a tiny exact calculation. When no legal sample survives, return “insufficient evidence” and log why. Add the fixture, seat rotations and suit permutations. Require zero illegal layouts and agreement with enumeration. Log route attempts, failures, invalid starts, invalid final picks and changes in verdict on naturally occurring hands. Compare patched and current on identical deals, including ordinary 4p13, 5p10 and 6p8 openings, before publishing.

## 2. Repair the reference before trusting another decimal
Confidence very high in the CHECK bug. Potential pruning bias is mathematically real, size unknown.

exact-endgame/key.js lines 80–103 and 160. CHECK asks for listAll: 0 to force 20,000 draws. The condition uses (opt.listAll || 6000), so zero becomes 6000. For the default enumerated cases it enumerates again. Use ?? instead of ||, assert k2.how === "drawn", handle null and save the actual draw count. Recheck nonconstant toy positions across independent seeds. Compare the standardized paired gaps with exhaustive truth. This affects the cross-check, not the main enumeration by itself.

The key drops hands below one millionth of that seat’s best weight before checking disjointness. The live readExact does not. Tiny standalone weight can be critical. Suppose two seats both favor the same singleton X with weight 1. Their alternatives are Y of weight 0.0000005 and Z of weight 0.0000011 respectively. The first seat’s discarded Y participates in about 31% of the valid joint mass. Test pruning off versus on, including skipped positions and nulls. Report the fraction of positions excluded by every cap. “All” means all retained layouts. “Drawn” has Monte Carlo uncertainty. Neither validates the opponent model, card grouping or future play, which the reference shares with the reader. For small cases add an independent brute-force dealer and price every legal card before grouping. key.js line 113 also counts array identities with new Set(L.picks). Canonicalize sorted seat hands to count distinct layouts.

## 3. Four samplers, four separate verdicts

• readExact — high confidence. Independent weighted seat draws followed by rejection of the entire clash give the desired conditional product. Stopping on a clash is fine. The risk is coverage, including K×300 exhaustion, and silent route changes. Force this route on small states, compare joint frequencies and money to unpruned enumeration, count failed attempts separately. Cache only while state, beta, likelihoods and options are fixed.

• readSeats — high confidence in the conditional update, medium in practical mixing. It builds random finite tables and cycles through conditional redraws. Each update preserves the product restricted to those tables. Four warm-up sweeps cannot guarantee equilibrium. In a toy table, seats A and B each have only X or Y. Once they split X and Y neither can move. A third seat with hundreds of alternatives can make nearly every whole layout unique. Reverse and randomize seat order, hold tables fixed across starts, then rebuild tables. Compare hand marginals, paired money gaps and between-table variance. Add joint two-seat refreshes if that fixes a measured problem. The 70% gate does not guarantee connectivity of a sampled table.

• readChain — high confidence in proposal symmetry on legal states. Sampling ordered card identities uniformly gives a swap its own reverse and a three-cycle an equally probable reverse order. Undealt cards are another owner. Rejections stay put. No missing Hastings multiplier found. The initial deal, short mixing and rejecting whole runs for insufficient diversity are separate issues. A concentrated correct posterior may fail the 90% rule. Test that gate on/off against exact positions and record fallback rates. Compare 3, 12 and 40-times-longer dispersed walks, monitoring rare key holdings and the actual paired dollar gap. Test occasional four-card cycles and full suit reallocations in tight states. I have not proved a disconnected live four-cycle case.

• simChainDeals — high confidence in symmetry. It swaps uniform slots, including undealt slots, with no three-card ring. Its target uses 0.98p + 0.02/(n+1) for earlier bids. The card reader uses raw bid probabilities. A bid with p=0.0001 at n=8 gets about 23 times as much likelihood under the former. This is a modeling choice worth isolating. Test raw versus smoothed likelihood on the same unusual auctions, separately from changing the simulated future bids. Returning K guarantees the old ESS<25 alarm will not fire for normal K. It does not establish K independent observations. At K=150 there are 3,000 proposals per walk, 900 warm-up and 42 proposals per kept draw. At the ordinary M=360,K=30 play opening the corresponding numbers are 1,200, 360 and 84. “10 steps” is a budget multiplier.

## 4. What a margin on one hand means

High confidence that the current formula is not a calibrated interval. Medium confidence about how much this changes decisions. I ran 120 independent seeds per fixed position, holding the pair of actions fixed. Each pair shared layouts. The ± column is an approximate 95% interval for the mean across those seeds, conditional on the engine and position. The next two columns measure noise in ONE batch. They do not measure game strength.

|Position and first action minus second|Mean gap ± margin|Observed SD|Root mean square of independent-pick SE|
|---|---:|---:|---:|
|6p8 dealer, 0 versus 2, 150 deals|−$5.995 ±0.051|$0.280|$0.303|
|6p8 opening ♠2 versus ♠A, 30 layouts|+$0.722 ±0.184|$1.016|$0.976|
|5p7 opening ♠2 versus ♠A, 30 layouts|+$1.723 ±0.190|$1.052|$0.898|

All 120 six-player play batches used the walk. At five players 111 used the seat sampler and nine fell through to the walk. The third ratio is 1.17. No universal correction factor follows from three examples. These tests isolate fixed comparisons before adaptive stopping or choosing the maximum. readChoose uses N, assessHand caps a count at K, and simulateBid.cmp treats the K picks as independent. Distinct layouts are not independent observations. The card that finishes first gets a zero cost against itself even when its identity is very uncertain.

Book protocol I recommend. Save state, auction order, rule variant, code and weights, seeds and route counts. Remove clock-dependent retries. Use a discovery run to name the challenger and independent confirmation runs to price the named pair. For “best of all” test all rivals with simultaneous intervals or reserve a separate validation set. Run 24 independent complete batches with fresh pools and starts, compute each mean paired difference, then mean ± t(23) × SD of batch means / √24. Fix the budget before confirmation. Repeat with longer walks and a different reference method. If the sign moves with the opponent or continuation model, print that dependence separately. A narrow sampling interval cannot rule out shared bias.

For hard openings, draw independent uniform whole deals, compute the product bid weight in log space and accumulate weighted paired values in independent blocks. Check weight concentration and block stability before using this as a reference. If weights collapse, use sequential Monte Carlo, adding one bid likelihood at a time or tempering it gradually, resampling when necessary and rejuvenating with legal swaps. Compare multiple independent populations. Start with 20 difficult book hands and 20 randomly selected controls. On small positions check empirical coverage and major false verdicts, including the 5p3 zero-lead case flagged at the end of exact-endgame/README.md. I would call a difference practically meaningful only if its lower confidence limit also clears an agreed threshold, provisionally the report’s $0.25. “We can’t separate them” differs from showing the whole interval lies inside ±$0.25.

## 5. The hook survives. Three conclusions need tightening.

High confidence in the main result for these bots. The December 2 lead-test compares identical earlier auctions at the usual lead. At 6p8 the dealer moves from −$0.49 to +$0.19, a gain of $0.68 ±0.09. The December 3 hooked-dealer-test estimates $0.651 ±0.043, including $0.485 from losing zero. At 4p10 the corresponding amounts are $0.290 ±0.054 and $0.125. The six-player story is compelling. Four players deserve their own sentence. The unhooked 5p10 estimate at the usual lead is only +$0.02 ±0.12. The +$0.08 is averaged over leads. More information alone does not guarantee the best seat, since bidding earlier can influence later choices. Test rank with paired differences against each rival, clustered by original deal.

1. “Free” still has a restricted menu. lead.js and hooked.js change the banned line, but bidnet_block.js masks the hook even when simulating a free dealer. simbid_block.js centers its ±2 menu on this masked bid and adds the formula choice. In the first 325 batches of hooked-dealer-test/results-laptop-2026-12-03.jsonl, 629 of 6,439 deals with an in-range ban omitted the barred number from the free table. I found zero changed bids outside the recorded bite category in those 6,500 deals. Omission is not proof of a profitable missed bid. Four of 623 lost-zero cases chose something other than one. Say “usually bid one.” Reprice the dealer once with all bids on common layouts. Take the maximum with and without the restriction, identical tie rules, then score both on the real deal. Report the change and its paired interval. Separately retrain or recalibrate earlier bidders if asking about a league that abolishes the rule.

2. “Reading recovers 30 cents” needs a second arm. lost-zero-test/forced.js measures reading versus plain play with the legal bid fixed. How much reading reduces the hook penalty is gain on the forced bid MINUS gain when allowed zero on those same hands. The +$0.66 no-bite group is a different population. Replay four cells on each frozen lost-zero deal, dealer plain/read × legal/free, with opponents plain for the first pass. Estimate the difference of differences per deal. When readers face a free dealer, unmask and recalibrate that dealer’s bid likelihood first. Otherwise the supposedly free bid has probability zero under the original model. High confidence in this distinction, unknown direction.

3. Beating always-under and always-over establishes useful discrimination. It does not prove the threshold is optimal. Pooling the twelve near-tie bins in the December 3 summary by count gives over minus under about +$0.44 ±0.27 across 2,479 hands within $0.50. This is exploratory, calculated from rounded independent group summaries. Only the 1,326 rated slightly under would be changed by a tilt toward over. There the estimate is +$0.37 ±0.37, roughly half a cent per original deal across 95,420 deals even if it holds. Freeze that rule and test on untouched auctions before tuning. Low priority. The squeeze result likewise rejects a blanket strategy of forcing zero off the table. Its close-call estimate +$0.04 ±0.50 leaves substantial uncertainty about tiebreaks. Bust Out or targeting a particular rival requires a different payoff.

Suggested book wording, not an accepted edit. “In our six-player simulations, the dealer lost about 65 to 70 cents a hand to the hook in an eight-card round. Nearly three quarters of that came from one lousy circumstance — everybody else had already bid all eight tricks, and the dealer wanted to bid zero.”

## 6. What deserves a laptop night

A. Test continuation before training. High confidence in the priority, uncertain gain. At 4p with trump, freeze the current likelihood, auction, candidate groups and sampled layouts. Compare current/current, careful/current, current/careful and careful/careful for the focal player/opponents after the first action. Use 1,000 random decisions plus a separately reported challenge set of trump openings, lone top trump and already-over positions. Score changed choices on independent deals with a common actual opponent policy. Then run the winning version paired against baseline for 3,000–5,000 deals, recording time and money. A network that never opens trump cannot influence the already-forced first card in a rollout. The question is whether its later play changes what you choose now. Do not retune beta in this test.

B. Revisit both deferred training tests only after a cheap screen. train-money-3/rollout.js uses playedBy, bidCheck, slack and a mix of continuation policies that the encoded student cannot fully identify. This is partly legitimate public history lost in compression. It is not automatically cheating. The parked determinize also needs the legality repair. Freeze 1,000 observations and compare the former teacher, a teacher limited to student information, and a history-aware reader, each twice with independent samples. Measure within-teacher repeat noise before attributing disagreements to information. On held-out deals compare equal-budget softmax training with regression on legal Q minus the legal mean. selfplay.js stores values in cents with −32768 for illegal cards. Mask before centering, split by source deal or file, and measure independently priced regret plus paired game money. Keep an unchanged likelihood net or calibrate score scale out of sample. Spend a week only after a reproducible improvement. If the teacher advantage vanishes outside targeted examples, keep the rollout net. A short-horizon value head earns its place by better money at equal wall time, not by prediction error alone.

C. Test the opponent model where it can change a decision. High confidence in design, medium in payoff. At the hook compare matched eligible hands, including the same definition of wanting the barred bid. At 5p7 reproduce the second-seat-after-zero lone king examples, then sample random hands of that shape. A selected $2.50 pricing miss is not a $2.50 loss to the observer. Label fresh hands with repeated current simulation bids. Fit a tiny held-out probability adjustment with legal masks. Cross two switches independently — inference from bids already observed and generating replies behind us. Use the current simulator as the actual bidder in both worlds. A dealer cannot be a prior bidder for anyone else in the auction, so the dealer correction enters future replies and post-auction reading only. Start with penultimate-seat candidate tables and opening plays. On the same real deals price only changed actions, count unchanged as zero, report prevalence × conditional gain with deal-level intervals. Check log loss and calibration separately. Keep any enriched stress sample out of the population estimate unless reweighted.

D. Measure the game actually shipped. High confidence in the gap. Compare one focal plain/read switch against all-plain and all-reading opponents on identical auctions and deals. All-reading versus all-plain table average is mechanically zero. Use the live botPlay tie randomization, since forced.js and several arena paths take readChoose(...).card directly. Use decision-indexed randomness, rotate seats, cluster by deal. Start at 4p10 and 6p8 with 300–500 deals per cell to estimate variance and cost. To explain $0.66 versus $0.29, cross old/new reader and dealer/other on matched sizes with the same bidding, then stratify by hook status. Avoid comparing a selected no-bite subgroup to all hands. Recheck beta and equivalent-card likelihood against actual readers. The reader pools touching plays but the live choice can also randomize mirror suits. Test rank/suit permutations and the distribution of observed representatives.

E. Human bids. High confidence about limits. Match seat, size, prior bids, hook eligibility and variant. Compare simulation bidders as well as raw bid-network draws. A barred zero is observable. Wanting zero is latent. Nine nights can identify differences in auction patterns, with large night-to-night uncertainty. They cannot identify what people bid holding a particular king, the causal price of the hook, or playing strength. Fit at most a shrunk zero/one-under adjustment, leave one night out and test auction prediction and sensitivity of book conclusions. Separate Bust Out, whose survival objective changes incentives. Collect a consented random subset of full deals before card-conditioned claims.

## 7. What I would mark stale

In addition to the brief’s list, flag the old fixed-seed report thresholds, the CHECK comparison, coverage of omitted positions, and all conclusions that treat exact draws as exact dollar values. Recheck the November 28 seat result under today’s gates, and close-call stopping against fixed budgets at equal cost. The November 29 A−C contrast includes the exact change too. Use A−B to isolate seats. Do not add the November 23 and November 30 gains from different mixes. Recheck the 14 axioms by type. Bid frequency, probability of making, money and survival answer different questions. Replicate selected examples on fresh hands drawn by a written rule. Use the shipped game and calculator separately. They model future bidders differently. No new evidence here supports changing the three-player rules, the one-card solver or the calculator.

The bridge-style techniques worth trying first are constraint propagation, sampling hidden hands conditional on the auction, and paired comparisons on common deals. For high-value disputes add a small information-set search that shares decisions across indistinguishable histories. Compare against the existing observation-only rollout. A double-dummy continuation may diagnose tactical opportunities but can make different choices with hidden information a real player lacks. It should not serve as the book’s answer key.

## Reproduction

Save the following block as review.cjs beside the trusted repository copy of ohhell-play.html. Run node review.cjs for the void case, add --money for the three paired comparisons, or --natural for the direct sampler incidence check. No dependencies. For the opening tests the output after route counts is mean, observed SD, independent-pick SE, ratio, and 95% half-width of the mean. The first test reports M, K, chain flag, effective count, fit, candidate count, invalid picks and paired gap. This is diagnostic code. No repository changes were made.

```js
// Oh Hell review, 12 Dec 2026. Harness adapted from exact-endgame/key.js.
// Built on Jim Agniel's calculator, modified by Matt Glassman. GNU GPL v3.
const page=require('fs').readFileSync('ohhell-play.html','utf8').split(/\r?\n/);
const a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
if (a < 0 || b < 0) throw new Error('page layout not recognised');
let inScript = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const api=new Function(stubs+'let result;\n'+body+'\nresult={suitOf,netChoose,beatsCard,legalCards,readLayouts,mulberry32,dealFirstFit,dealHidden,bidNetProbs,seatPlayLL,playOut,simChainDeals,playHandNet,vienna,READ};\n})();return result;')
const {suitOf,netChoose,beatsCard,legalCards,readLayouts,mulberry32,dealFirstFit,dealHidden,bidNetProbs,seatPlayLL,playOut,simChainDeals,playHandNet,vienna,READ}=api();
const hist=[], seen=new Uint8Array(52), voids=Array.from({length:4},()=>Array(4).fill(false));
for(const row of [[38,0,26,39],[37,13,27,40],[12,1,2,41],[25,14,28,16],[51,15,3,42]]){
 row.forEach((card,seat)=>{hist.push({seat,card});seen[card]=1;if(suitOf(card)!==suitOf(row[0])) voids[seat][suitOf(row[0])]=true})}
const hand=[29,30,31,32,33,34,35,43], S={Pn:4,n:13,order:[0,1,2,3],turn:0,bids:[8,2,2,2],turned:-1,trump:-1,hist,hand,seen,voids,lens:[8,8,8,8]};
const unseen=Array.from({length:52},(_,i)=>i).filter(i=>!seen[i]&&!hand.includes(i));
const bad=h=>h.some((cs,q)=>q&&cs.some(c=>voids[q][suitOf(c)]));

Object.assign(S,{won:[5,0,0,0],trick:[],led:-1,winCard:-1,winner:0,playedInTrick:0});
let rng=mulberry32(1),badStart=0,badFinal=0;for(let i=0;i<1000;i++){badStart+=bad(dealFirstFit(unseen,S.lens,voids,4,rng,0));badFinal+=bad(dealHidden(unseen,S.lens,voids,4,rng,0))}
let gap=h=>playOut(S,S,h,29,true,0)-playOut(S,S,h,43,true,0),sum=0,wt=0,vals=new Set();
for(let s=4;s<=11;s++)for(let t=17;t<=24;t++){
let h=[hand,[s,...unseen.filter(c=>suitOf(c)===1&&c!==t)],unseen.filter(c=>c===36||suitOf(c)===0&&c!==s),[t,...unseen.filter(c=>suitOf(c)===3)]];
let w=1;for(let q=1;q<=3;q++){let f=h[q].concat(hist.filter(e=>e.seat===q).map(e=>e.card)).sort((a,b)=>a-b);w*=bidNetProbs(4,13,-1,q,f,S.bids.slice(0,q))[S.bids[q]]*Math.exp(seatPlayLL(S,q,f))}
let v=gap(h); vals.add(v);sum+=w*v;wt+=w}
console.log('fails',badStart,badFinal,'exact',sum/wt,vals);
for(const [M,K] of [[360,45],[640,160]]){READ.exact=K===160?20000:16000;let L=readLayouts({...S},mulberry32(1),M,K);console.log(M,K,L.chain,L.ess,L.fit,L.cands.length,L.picks.filter(bad).length,L.picks.map(gap).reduce((a,b)=>a+b)/K)}
if(process.argv.includes('--money')){
for(const [P,n,mode,bids] of [[6,8,'bid',[1,2,1,1,2]],[6,8,'play',[1,2,1,1,2,0]],[5,7,'play',[1,1,2,1,1]]]){
const hand=[0,7,12,16,19,30,38,40].slice(0,n), turned=5,pos=mode==='bid'?P-1:0;
const pool=Array.from({length:52},(_,i)=>i).filter(i=>i!==turned&&!hand.includes(i));
const S={Pn:P,n,order:Array.from({length:P},(_,i)=>i),turn:pos,bids,turned,trump:0,hist:[],hand,seen:new Uint8Array(52),voids:Array.from({length:P},()=>Array(4).fill(false)),lens:Array(P).fill(n),won:Array(P).fill(0),trick:[],led:-1,winCard:-1,winner:0,playedInTrick:0};
let rows=[],routes={};const avg=a=>a.reduce((x,y)=>x+y)/a.length;
for(let i=1;i<=120;i++){
let rng=mulberry32(i),L=mode==='bid'?{picks:simChainDeals(hand,pool,n,P,pos,bids,turned,150,rng)}:readLayouts(S,rng,360,30);
let id=mode==='bid'?'bid':L.seats?'seats':L.chain?'chain':'other';routes[id]=(routes[id]||0)+1;
function v(h,c){if(!pos)return playOut(S,S,h,c,true,0);let b=bids.concat(c),w=playHandNet(h,b,0,P,n,turned),p=w.map((x,j)=>vienna(b[j],x,n));return p[pos]-avg(p)}
let a=L.picks.map(h=>v(h,0)-v(h,pos?2:12)),m=avg(a);
rows.push([m,avg(a.map(x=>(x-m)**2))/(a.length-1)])}
let m=avg(rows.map(r=>r[0])),var1=avg(rows.map(r=>(r[0]-m)**2))*120/119,var0=avg(rows.map(r=>r[1]));
console.log([P,n,mode,routes,m,Math.sqrt(var1),Math.sqrt(var0),Math.sqrt(var1/var0),1.98*Math.sqrt(var1/120)])}
}
if(process.argv.includes('--natural')){


let rng=mulberry32(777),rnd=mulberry32(778),hits=0,tries=0,affected=0,states=0,by={},cases=0;
for(let d=0;d<2000;d++){
let deck=Array.from({length:52},(_,i)=>i);for(let i=51;i>0;i--){let j=Math.floor(rng()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
let h=[0,1,2,3].map(q=>deck.slice(q*13,q*13+13)),bids=[];for(let q=0;q<4;q++){let p=bidNetProbs(4,13,-1,q,h[q],bids),u=rng(),b=0;while(b<13&&(u-=p[b])>0)b++;bids.push(b)}
let turn=0,won=[0,0,0,0],seen=new Uint8Array(52),voids=h.map(()=>[false,false,false,false]),fail=false;
for(let t=0;t<12;t++){
let led=-1,winCard=-1,winner=turn,trick=[];
for(let i=0;i<4;i++){
let hand=h[turn],lens=h.map(a=>a.length),legal=legalCards(hand,led);
if(legal.length>1&&voids.some((v,q)=>q!==turn&&v.some(Boolean))){
let unseen=h.flatMap((x,q)=>q===turn?[]:x).sort((a,b)=>a-b),bad=0;
for(let j=0;j<3;j++){let x=dealHidden(unseen,lens,voids,4,rnd,turn);tries++;if(x.some((cs,q)=>q!==turn&&cs.some(c=>voids[q][suitOf(c)]))){hits++;bad++;fail=true;by[t+1]=(by[t+1]||0)+1}}
states++;affected+=+(bad>0)}
let c=legal.length===1?legal[0]:netChoose({hand,seen,voids,lens,bids,won,turn,led,winCard,winner,playedInTrick:i,trick,turned:-1,trump:-1,n:13,P:4},true).card;
hand.splice(hand.indexOf(c),1);seen[c]=1;trick.push(c);if(i===0)led=suitOf(c);else if(suitOf(c)!==led)voids[turn][led]=true;
if(beatsCard(c,winCard,-1)){winCard=c;winner=turn}turn=(turn+1)%4
}turn=winner;won[turn]++}cases+=+fail}
console.log({cases,states,affected,tries,hits,by})
}
```

