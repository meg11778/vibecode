#!/usr/bin/env python3
"""Ch 3.5 "Bourbon": the seven evidence charts, drawn from the result files in this folder.  python3 charts.py
House style in ../chartkit.py. GPL v3 project; engine by Jim Agniel, modified by Matt Glassman."""
import json,sys,os,math
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from chartkit import *
D=os.path.dirname(os.path.abspath(__file__)); J=lambda f:json.load(open(os.path.join(D,f)))
which=sys.argv[1:] or ['1','2','3','4','5','6','7']
BOTS="every seat playing as the project's bots"
GREEN='#1e8a3c'
def rows_chart(stem,title,sub,rows,panels,left,notes,foot,rowh=40,raw_title=False,extra=None):
    """rows: [(label_raw, [values...], strong)], panels: [(name, lo, hi, fmt)]"""
    top=62+17*(len(sub) if isinstance(sub,list) else 1)+(34 if panels[0][0] else 10); pw=(760-left-24)/len(panels); bt=18
    H=top+rowh*len(rows)+12+ (22*len(notes)) + 16*len(foot)+22
    f=Fig(760,H); f.title(title,sub,raw=True)
    for pi,(name,lo,hi,fmt) in enumerate(panels):
        px=left+pi*pw; sc=lambda v:(v-lo)/(hi-lo)*(pw-((150 if extra else 86) if len(panels)<3 else 70)); z=px+sc(0)
        f.text(px,top-12,name,12.5,600); f.line(z,top-2,z,top+rowh*len(rows)-8)
        for i,(lab,vals,strong) in enumerate(rows):
            v=vals[pi]; y=top+i*rowh+6
            if v is None: continue
            col=NEG if v<0 else (BAR if strong else MUTE); f.hbar(z,y,px+sc(v),bt,col)
            lab_=fmt(v)
            if extra and pi==0:
                m=extra[i]; lab_+=f" <tspan fill='{RED if m<0 else GREEN}'>({money(m)})</tspan>"
            f.text((px+sc(v)+7) if v>=0 else z+7,y+bt-4.5,lab_,13,700 if strong else 400,raw=True)
    for i,(lab,vals,strong) in enumerate(rows): f.text(18,top+i*rowh+6+bt-4.5,lab,13,700 if strong else 400,raw=True)
    y=top+rowh*len(rows)+14
    for n in notes: f.text(18,y,n,12.5,raw=True); y+=22
    f.foot(foot); f.save(os.path.join(D,stem)); return f
pct=lambda v:f"{v:.0f}%" if (0.95<=v<99.5 or v in (0,100)) else f"{v:.1f}%"
if '1' in which or '2' in which:
    r=J('randy.result.json'); L={l['line'].split(',')[0]+'|'+l['line']:l for l in r['lines']}; ln=r['lines']
    duck,ace_net,played,book,cash2,exitd2=ln[0],ln[1],ln[2],ln[3],ln[4],ln[5]
    n=r['deals']; setup=["Dealer, bid 2, holding "+suits('S A2 | H Q | D A32')+". Six-round, four players, spades trump.","The three seats ahead all bid zero, and the first of them leads the "+card('6S')+"."]
if '1' in which:
    rows=[("Duck with the "+card('2S'),[duck['makePct'],duck['money']['mean']],True),
          ("Take the "+card('AS')+", then exit the "+card('2D'),[exitd2['makePct'],exitd2['money']['mean']],False),
          ("Take the "+card('AS')+", as played at the table",[played['makePct'],played['money']['mean']],False)]
    rows_chart('C3.5-01-duck-or-ace',"Trick one: duck, or take the ace?",setup,rows,[('Makes the bid',0,100,pct),('Average money',-4,3,money)],268,
      [f"After the ace, no other player has a trump left {r['noOpponentTrumpLeftAfterTrick1']:.0f}% of the time, so the "+card('2S')+" must win a trick later."],
      [f"Simulated: {n:,} deals, the two unseen hands redealt to fit their zero bids; all other cards played by the project's bots.",f"Money is points minus the table's average, at $1 a point. Margins of error (95%): money within ${max(duck['money']['half'],exitd2['money']['half']):.2f}."])
if '2' in which:
    order=[("Exit the "+card('2D')+" at once",exitd2),("Cash the "+card('2S')+", then exit the "+card('2D'),cash2),("Lead the "+card('QH')+", then exit the "+card('2D'),book),("Cash the "+card('AD')+", then exit the "+card('2S')+" (as played)",played)]
    rows=[(lab,[x['makePct'],x['zeroBiddersBust'],x['money']['mean']],i==0) for i,(lab,x) in enumerate(order)]
    rows_chart('C3.5-02-after-the-ace',"Trick two, after taking the ace: four ways out",["Dealer has won the "+card('AS')+" and holds "+suits('S 2 | H Q | D A32')+", needing one more trick with five to play.","Everyone else bid zero."],rows,
      [('Makes the bid',0,100,pct),('Zeros busted (of 3)',0,3,lambda v:f"{v:.1f}"),('Average money',-4,3,money)],322,
      ["The "+card('QH')+" lead beats the line played by "+money(book['money']['mean']-played['money']['mean'])[1:]+", but only by busting zero bidders: the queen wins a third trick."],
      [f"Simulated: {n:,} deals, the two unseen hands redealt to fit their zero bids; all other cards played by the project's bots.",f"Money is points minus the table's average, at $1 a point. Margins of error (95%): money within $0.05."])
if '3' in which:
    g=J('dennis-bids.result.json')['seats'][0]['bids']; a=J('dennis.result.json'); act={l['line']:l['outcomes'] for l in J('actual.result.json')['lines']}
    duck=act['duck with the S2, then network']; asp=J('actual.result.json')['asPlayed']
    assert all(o['won'][0]>0 and abs(o['money'][0]-duck[0]['money'][0])<1e-9 for o in duck) and asp['won'][0]==0
    rows=[("Before anyone else has bid",[g[0]['makePct']],False),("After the table bids 0, 0, 2 behind it",[a['networkLeads']['makePct']],False),
          ("The deal as dealt, if Randy ducks the "+card('6S'),[0],False),("The deal as dealt, as Randy played it",[100],True)]
    rows_chart('C3.5-03-the-zero-bid',"How cooked was Dennis' zero bid?",["Dennis, first to bid, with "+suits('S 6 | H T93 | C 9 | D 9')+". Six-round, four players, spades trump.","Chance the zero bid makes, and Dennis' average money in brackets:"],rows,[('',0,100,pct)],300,
      [f"Zero is still the hand's best bid: it loses {money(g[0]['money'])[1:]} a deal on average, a bid of one loses {money(g[1]['money'])[1:]}."],
      [f"Top two rows simulated: {g[0]['deals']:,} and {a['deals']:,} deals with the other three hands redealt, {BOTS}.",f"Margins of error (95%): within {max(g[0]['makeHalf'],1.0):.0f} point and ${max(g[0]['moneyHalf'],a['networkLeads']['money']['half']):.2f}. Bottom two rows are the four hands as actually dealt: one outcome each,","no margin. Money is points minus the table's average, at $1 a point."],
      extra=[g[0]['money'],a['networkLeads']['money']['mean'],duck[0]['money'][0],asp['money'][0]])
if '4' in which:
    e=J('edge.result.json'); W,H=760,470; f=Fig(W,H)
    f.title("Where skill pays most: the edge per hand, by round",["Four players. One seat is compared with itself on the same deals: the stronger bot's result","minus the weaker bot's, in dollars a hand. The thirteen-round is no trump."])
    x0,x1,y0,y1=70,620,360,112; ymax=3.0; X=lambda n:x0+(n-3)/10*(x1-x0); Y=lambda v:y0-(v/ymax)*(y0-y1)
    f.rect(X(10.5),y1-6,X(13)-X(10.5)+16,y0-y1+6,'#f3f6fa'); f.text(X(11.75)+8,y1+8,"the big rounds",11.5,fill=SUB,anchor='middle')
    for v in (0,1,2,3): f.line(x0,Y(v),x1+16,Y(v)); f.text(x0-10,Y(v)+4,f"${v}",12,fill=SUB,anchor='end')
    for n_ in range(3,14): f.text(X(n_),y0+20,str(n_),12,fill=SUB,anchor='middle')
    f.text((x0+x1)/2,y0+40,"Cards in the round",12,fill=SUB,anchor='middle')
    ser=[('bothEdge','Both',"#0b3d75",2.6),('playEdge','Card play',BAR,2),('bidEdge','Bidding',"#8a8a8a",2)]
    for key,name,col,w in ser:
        pts=[(X(o['n']),Y(o[key]['mean'])) for o in e]; f.path(pts,col,w)
        for o in e: f.line(X(o['n']),Y(o[key]['mean']-o[key]['half']),X(o['n']),Y(o[key]['mean']+o[key]['half']),col,1.2); f.dot(X(o['n']),Y(o[key]['mean']),3.2 if key!='bothEdge' else 4,col)
        last=e[-1]; f.text(x1+26,Y(last[key]['mean'])+4,name,12.5,600 if key=='bothEdge' else 400); f.text(x1+26,Y(last[key]['mean'])+19,money(last[key]['mean'])[1:]+" at 13",11.5,fill=SUB)
    f.foot([f"Simulated: {e[0]['deals']:,} deals a round. Stronger bot: the bidding network and the card-play network.","Weaker bot: the earlier bid formula and rules-based card play. The other three seats are always the stronger bots.","Bars show the margin of error (95%). Bot against bot, not people."])
    f.save(os.path.join(D,'C3.5-04-skill-by-round'))
if '5' in which:
    h=J('hook.summary.json'); keys=[k for k in ('4','7','10','12') if k in h]; nm={'4':'Four-round','7':'Seven-round','10':'Ten-round','12':'Twelve-round'}
    rows=[(nm[k],[h[k]['hookedPct'],h[k]['makeFree'],h[k]['makeLegal'],-h[k]['costEach']],False) for k in keys]
    top=130; rowh=40; left=140; bt=18; H=top+rowh*len(rows)+12+44+16*4+22; f=Fig(760,H)
    f.title("The hook: how often it bites the dealer, and what it costs",["Four players. The dealer's wanted bid is the one it would make if any bid were allowed;","the hook bars it when the bids would then add up to the number of tricks."])
    # panel 1: share of deals
    px=left; pw=150; sc=lambda v:v/50*(pw-40)
    f.text(px,top-28,"Dealer barred from the",12.5,600); f.text(px,top-12,"bid it wanted",12.5,600); f.line(px,top-2,px,top+rowh*len(rows)-8)
    for i,(lab,v,_) in enumerate(rows):
        y=top+i*rowh+6; f.hbar(px,y,px+sc(v[0]),bt,BAR); f.text(px+sc(v[0])+7,y+bt-4.5,f"{v[0]:.0f}% of deals",13); f.text(18,y+bt-4.5,lab,13)
    # panel 2: make rate wanted vs forced (dumbbell)
    px=left+pw+96; pw2=170; sc2=lambda v:(v-20)/60*pw2
    f.text(px,top-28,"On those deals, the dealer makes",12.5,600); f.text(px,top-12,"its forced bid / the bid it wanted",12.5,600)
    for t in (20,40,60,80): f.line(px+sc2(t),top-2,px+sc2(t),top+rowh*len(rows)-8); f.text(px+sc2(t),top+rowh*len(rows)+6,f"{t}%",11,fill=SUB,anchor='middle')
    for i,(lab,v,_) in enumerate(rows):
        y=top+i*rowh+6+bt/2; f.line(px+sc2(v[2]),y,px+sc2(v[1]),y,GREY,2.5); f.dot(px+sc2(v[2]),y,6,NEG); f.dot(px+sc2(v[1]),y,6,BAR)
        f.text(px+sc2(v[2])-11,y+4.5,f"{v[2]:.0f}%",12.5,anchor='end'); f.text(px+sc2(v[1])+11,y+4.5,f"{v[1]:.0f}%",12.5)
    # panel 3: cost each time
    px=left+pw+96+pw2+62; pw3=84; sc3=lambda v:v/3*pw3; z=px
    f.text(px,top-28,"Cost each time",12.5,600); f.text(px,top-12,"it happens",12.5,600); f.line(z,top-2,z,top+rowh*len(rows)-8)
    for i,k in enumerate(keys):
        y=top+i*rowh+6; c=h[k]['costEach']
        if h[k]['costEachHalf']>0.8*abs(c): f.text(z+7,y+bt-4.5,'not resolved',12.5,fill=SUB,italic=True); continue
        f.hbar(z,y,z+sc3(c),bt,NEG); f.text(z+sc3(c)+7,y+bt-4.5,money(-c),13)
    y=top+rowh*len(rows)+30
    f.raw(f"<circle cx='24' cy='{y-4}' r='5' fill='{NEG}'/><text x='36' y='{y}' font-size='12.5' fill='{INK}'>forced bid</text><circle cx='122' cy='{y-4}' r='5' fill='{BAR}'/><text x='134' y='{y}' font-size='12.5' fill='{INK}'>bid it wanted, played as if there were no hook</text>")
    f.foot(["Simulated: "+", ".join(f"{h[k]['deals']:,} deals ({nm[k].lower()})" for k in keys)+".","Bids by the game's own bid simulation, card play by the bots. Margins of error (95%): share of deals within "+f"{max(h[k]['hookedHalf'] for k in keys):.0f} points;","cost within "+", ".join(f"${h[k]['costEachHalf']:.2f} ({k} cards)" for k in keys)+".","Over every deal dealt, the hook costs the dealer "+", ".join(f"${h[k]['perDeal']:.2f} ({k} cards)" for k in keys if h[k]['costEachHalf']<=0.8*abs(h[k]['costEach']))+" a hand."])
    f.save(os.path.join(D,'C3.5-05-the-hook'))
if '7' in which:
    m=J('match.result.json'); RS=m['rounds']; W,H=760,548; f=Fig(W,H); fm=m['finalMoney']
    f.title("One night tells you almost nothing",["Running money for one player over a four-handed, 31-hand match. Blue: an average player; the band holds","nine nights in ten. Red: the same nights if that player's card play falls apart after the first break."])
    x0,x1,y0,y1=64,560,424,112; lo,hi=-60,60; X=lambda k:x0+k/31*(x1-x0); Y=lambda v:y0-(v-lo)/(hi-lo)*(y0-y1)
    for v in range(-60,61,20): f.line(x0,Y(v),x1,Y(v),GRID if v else '#8a8a8a',1); f.text(x0-10,Y(v)+4,money(v,0) if v else '$0',12,fill=SUB,anchor='end')
    b=m['bands']; band=lambda v,a,c:[(X(k+1),Y(b[v][k][a])) for k in range(31)]+[(X(k+1),Y(b[v][k][c])) for k in range(30,-1,-1)]
    f.path([(X(0),Y(0))]+band(0,0,4)[:31]+band(0,0,4)[31:]+[(X(0),Y(0))],'none',0,fill=BAND,opacity=0.75)
    for s in m['sampleNights'][:28]: f.path([(X(0),Y(0))]+[(X(k+1),Y(max(lo,min(hi,s[0][k])))) for k in range(31)],'#7f8fa3',0.7,opacity=0.55)
    f.line(X(11),y1-4,X(11),y0,'#555555',1,dash='4 3'); f.text(X(11)+6,y1+6,"first break",11.5,fill=SUB)
    f.path([(X(0),Y(0))]+[(X(k+1),Y(b[0][k][2])) for k in range(31)],BAR,2.6)
    f.path([(X(11),Y(b[0][10][2]))]+[(X(k+1),Y(b[2][k][2])) for k in range(11,31)],NEG,2.2,dash='6 4')
    f.path([(X(11),Y(b[0][10][2]))]+[(X(k+1),Y(b[1][k][2])) for k in range(11,31)],RED,2.4)
    for k in range(31):
        if k in (0,10,20,30) or RS[k] in (8,): f.text(X(k+1),y0+18,str(RS[k]),11.5,fill=SUB,anchor='middle')
    f.text((x0+x1)/2,y0+38,"Hand by hand (cards in the round shown at the turns)",12,fill=SUB,anchor='middle')
    lx=x1+14
    f.text(lx,Y(b[0][30][4])+4,"best night in 20",11.5,fill=SUB); f.text(lx,Y(b[0][30][0])+4,"worst night in 20",11.5,fill=SUB)
    f.text(lx,Y(b[0][30][2])-4,"Typical night",12.5,600); f.text(lx,Y(b[0][30][2])+11,"average player",11.5,fill=SUB)
    f.text(lx,Y(b[2][30][2])+13,"Every third hand",12.5,600); f.text(lx,Y(b[2][30][2])+28,f"played badly: {money(m['oneHandInThreeCostPerNight']['mean'],0)}",11.5,fill=SUB)
    f.text(lx,Y(b[1][30][2])+22,"Every hand",12.5,600); f.text(lx,Y(b[1][30][2])+37,f"played badly: {money(m['weakerPlayCostPerNight']['mean'],0)}",11.5,fill=SUB)
    f.foot([f"Simulated: {m['matches']:,} matches (13 down to 3, up to 13, down to 3), all four seats the project's bots. Grey lines: 28 of those nights.","\"Played badly\" means the weaker rules-based card play in place of the network's, from hand 12 on.",f"An average player wins $44 or more on {m['win44OrMorePct']:.0f}% of nights, and someone opens 8 for 8 in {m['someoneMakesFirst8Pct']:.0f}% of matches.",f"Even playing every hand badly after the break, the player still finishes the night ahead {fm[1]['finishesAheadPct']:.0f}% of the time."])
    f.save(os.path.join(D,'C3.5-07-one-night'))
if '6' in which:
    t=J('target.4x7.json'); G={g['zeroBidderCard_winner']:g for g in t['groups']}
    order=[('TRUTH: none left',"Out of the suit"),('TRUTH: a lower card',"A card below the first winner"),('TRUTH: only cards above the winner',"Only higher cards: guard gone")]
    tot=sum(G[k]['cases'] for k,_ in order); top=150; rowh=46; bt=18; left=250; H=top+rowh*3+92+16*3+22; f=Fig(760,H)
    f.title("Returning the suit at a zero bidder: when does it pay?",["Four players, seven cards. A zero bidder has followed low to the first trick and the winner still holds the suit.","The winner leads it straight back, compared with the other lead the bot would have chosen."])
    f.text(18,top-28,"What the zero bidder has",12.5,600); f.text(18,top-12,"left in the suit",12.5,600)
    px=left; pw=96; f.text(px,top-12,"How often",12.5,600); f.line(px,top-2,px,top+rowh*3-10)
    p2=left+pw+54; pw2=150; sc2=lambda v:(v-10)/60*pw2; f.text(p2,top-28,"Zero bidder busts:",12.5,600); f.text(p2,top-12,"other lead, then suit returned",12.5,600)
    for tk in (10,30,50,70): f.line(p2+sc2(tk),top-2,p2+sc2(tk),top+rowh*3-10); f.text(p2+sc2(tk),top+rowh*3+6,f"{tk}%",11,fill=SUB,anchor='middle')
    p3=p2+pw2+52; pw3=96; z=p3+pw3*0.7; sc3=lambda v:v/1.0*(pw3*0.7)
    f.text(p3,top-28,"Leader's money",12.5,600); f.text(p3,top-12,"from returning it",12.5,600); f.line(z,top-2,z,top+rowh*3-10)
    for i,(k,lab) in enumerate(order):
        g=G[k]; o=g['whenNetworkLedAnotherSuit']; y=top+i*rowh+6; strong=(i==2)
        f.text(18,y+bt-4.5,lab,13,700 if strong else 400)
        share=100*g['cases']/tot; f.hbar(px,y,px+share/60*(pw-10),bt,BAR if strong else MUTE); f.text(px+share/60*(pw-10)+7,y+bt-4.5,f"{share:.0f}%",13,700 if strong else 400)
        a,b_=o['zeroBustPctNetwork'],o['zeroBustPctReturn']; yy=y+bt/2; up=b_>a
        f.line(p2+sc2(a),yy,p2+sc2(b_),yy,GREY,2.5); f.dot(p2+sc2(a),yy,6,GREY); f.dot(p2+sc2(b_),yy,6,BAR if up else NEG)
        f.text(p2+sc2(a)+(-11 if up else 11),yy+4.5,f"{a:.0f}%",12.5,anchor='end' if up else 'start'); f.text(p2+sc2(b_)+(11 if up else -11),yy+4.5,f"{b_:.0f}%",12.5,700,anchor='start' if up else 'end')
        d=o['leaderMoneyReturnMinusNetwork']['mean']; f.hbar(z,y,z+sc3(d),bt,NEG if d<0 else BAR); f.text((z+sc3(d)+7) if d>=0 else z+7,y+bt-4.5,money(d),13,700 if strong else 400)
    y=top+rowh*3+36; A=G['ALL']; oa=A['whenNetworkLedAnotherSuit']; S=G['READ: lowest card it could hold | ace did not win']
    f.raw(f"<circle cx='24' cy='{y-4}' r='5' fill='{GREY}'/><text x='36' y='{y}' font-size='12.5' fill='{INK}'>the bot's other lead</text><circle cx='176' cy='{y-4}' r='5' fill='{BAR}'/><circle cx='190' cy='{y-4}' r='5' fill='{NEG}'/><text x='202' y='{y}' font-size='12.5' fill='{INK}'>suit returned (blue: more busts; red: fewer)</text>")
    f.text(18,y+26,f"As a habit, returning the suit loses {money(oa['leaderMoneyReturnMinusNetwork']['mean'])[1:]} a time.",12.5)
    f.text(18,y+46,f"Even when the zero bidder is seen to play the lowest card he could hold, he is stuck only {S['zeroBidderHolds']['onlyCardsAboveWinner']:.0f}% of the time.",12.5)
    f.foot([f"Simulated: {t['deals']:,} deals, {oa['cases']:,} where the winner's own choice was a different suit; every seat the project's bots.",f"Margins of error (95%): money within ${max(G[k]['whenNetworkLedAnotherSuit']['leaderMoneyReturnMinusNetwork']['half'] for k,_ in order):.2f}; bust rates within 2 points. Bots, not people: a player who reads the table may know more."])
    f.save(os.path.join(D,'C3.5-06-returning-the-suit'))
