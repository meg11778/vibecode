#!/usr/bin/env python3
"""Standard book chart for a 'bid on a hand' claim: one row per bid, three panels (makes, points, money).
Reads the result file written by bidtest.js.  python3 bidchart.py <result.json> [more result files to pool] --out <stem> [--seats first|middle|nondealer|dealer|all|N] [--title ..] [--note ..]
Built for Matt Glassman's Oh Hell book; engine by Jim Agniel (GPL v3), modified by Matt Glassman."""
import json,sys,math,argparse
ap=argparse.ArgumentParser(); ap.add_argument('results',nargs='+'); ap.add_argument('--out',required=True)
ap.add_argument('--seats',default='nondealer',help='first | middle (not first, not dealer) | nondealer | dealer | all | a number such as 3')
ap.add_argument('--title',help='replaces the hand in the title, for charts pooled over different hands')
ap.add_argument('--split',action='store_true',help='two bars a bid: tables that end underbid and tables that end overbid')
ap.add_argument('--note',help='replaces the seat sentence')
A=ap.parse_args(); stem=A.out
runs=[json.load(open(f)) for f in A.results]; cfg=runs[0]['config']
def pick(P):
    k=A.seats
    return {'first':[1],'dealer':[P],'all':list(range(1,P+1)),'nondealer':list(range(1,P)),'middle':list(range(2,P))}[k] if not k.isdigit() else [int(k)]
seats=[s for r in runs for s in r['seats'] if s['seat'] in pick(r['config']['players'])]
if not seats: raise SystemExit('no seats of that kind in the result files')
bids=[b['bid'] for b in seats[0]['bids']]
def pool(key,half):          # every seat of every run counts equally
    out=[]
    for i,_ in enumerate(bids):
        v=[s['bids'][i][key] for s in seats]; h=[s['bids'][i][half] for s in seats]
        out.append((sum(v)/len(v), math.sqrt(sum(x*x for x in h))/len(h)))
    return out
make=pool('makePct','makeHalf'); pts=pool('points','pointsHalf'); mon=pool('money','moneyHalf')
names={1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten',11:'eleven',12:'twelve',13:'thirteen'}
ordn={1:'First',2:'Second',3:'Third',4:'Fourth',5:'Fifth',6:'Sixth'}
Ps=sorted({r['config']['players'] for r in runs}); Ns=sorted({r['config']['cards'] for r in runs})
span=lambda v:names[v[0]] if len(v)==1 else names[v[0]]+' to '+names[v[-1]]
seatNote=A.note or {'first':'First to bid (on the opening lead).','dealer':'In the dealer\'s seat.','all':'Average of every seat.','nondealer':'Average of the seats ahead of the dealer.','middle':'Average of the seats between the first bidder and the dealer.'}.get(A.seats) or ordn[int(A.seats)]+' to bid.'
where=(span(Ns).capitalize()+('-round' if len(Ns)==1 else ' cards'))+', '+span(Ps)+' players, '+dict(S='spades',H='hearts',D='diamonds',C='clubs')[cfg['trump']]+' trump. '+seatNote
best=max(range(len(bids)),key=lambda i:mon[i][0])
def poolsplit(q,key,half):      # weighted by the number of deals in that state
    out=[]
    for i,_ in enumerate(bids):
        xs=[s['bids'][i]['split'][q] for s in seats]; xs=[x for x in xs if x['deals']]
        k=sum(x['deals'] for x in xs)
        out.append((sum(x['deals']*x[key] for x in xs)/k, math.sqrt(sum((x['deals']*x[half])**2 for x in xs))/k, k) if k else None)
    return out
INK='#191919'; SUB='#666666'; GRID='#d9d9d9'; BAR='#257de0'; MUTE='#9dc3f2'; RED='#c8322d'; NEG='#e0605f'; NEGL='#f0b1b0'
F="font-family='Helvetica Neue,Helvetica,Arial,DejaVu Sans,sans-serif'"
rows=[]            # each: bid index, sub-label, (make, points, money), strong shade?, first row of its bid?
if A.split:
    sp=[[poolsplit(q,k,h) for k,h in (('makePct','makeHalf'),('points','pointsHalf'),('money','moneyHalf'))] for q in (0,1)]
    for i,_ in enumerate(bids):
        tot=sum(sp[q][0][i][2] for q in (0,1) if sp[q][0][i])
        for q,nm in ((0,'underbid'),(1,'overbid')):
            if sp[q][0][i]: rows.append((i,f"{nm}, {100*sp[q][0][i][2]/tot:.0f}% of deals",[sp[q][m][i] for m in range(3)],q==0,q==0 or not sp[0][0][i]))
else:
    for i,_ in enumerate(bids): rows.append((i,None,[make[i],pts[i],mon[i]],i==best,True))
left=206 if A.split else 74; pw=186 if A.split else 196; gap=28; bt=16 if A.split else 18; top=96
ys=[]; y=top
for r_ in rows:
    if r_[4] and ys: y+=40 if not A.split else 46
    elif ys: y+=24
    ys.append(y+6)
bottom=ys[-1]+bt+10; W=left+3*pw+2*gap+ (14 if A.split else 42); H=bottom+52
order='SHCD'; sym={'S':'♠','H':'♥','C':'♣','D':'♦'}
hold={k:[] for k in order}
for c in cfg['hand']: hold[c[-1]].append(c[:-1])
R='AKQJT98765432'
e=[]; a=e.append
a(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' width='{W}' height='{H}' {F}>")
a(f"<rect x='0.5' y='0.5' width='{W-1}' height='{H-1}' fill='#ffffff' stroke='#000000' stroke-width='1'/>")
x=18
if A.title: a(f"<text x='{x}' y='34' font-size='19' font-weight='700' fill='{INK}'>{A.title}</text>")
else:
    a(f"<text x='{x}' y='34' font-size='19' font-weight='700' fill='{INK}'>")
    for k in order:
        cards=''.join(sorted(hold[k],key=lambda c:R.index(c.replace('10','T')))) or '—'
        a(f"<tspan font-family='DejaVu Sans' fill='{RED if k in 'HD' else INK}'>{sym[k]}</tspan><tspan fill='{INK}'> {cards}</tspan><tspan>   </tspan>")
    a("</text>")
a(f"<text x='{x}' y='56' font-size='12.5' fill='{SUB}'>{where}</text>")
allv=lambda m:[r_[2][m][0] for r_ in rows]
panels=[('Makes the bid',0,0,100,lambda v:f"{v:.0f}%" if v<99.5 else f"{v:.1f}%"),('Average points',1,0,max(15,math.ceil(max(allv(1)))),lambda v:f"{v:.1f}"),('Average money',2,min(0,math.floor(min(allv(2)))),max(1,math.ceil(max(allv(2)))),lambda v:('+' if v>=0 else '−')+f"${abs(v):.2f}")]
for pi,(title,m,lo,hi,fmt) in enumerate(panels):
    px=left+pi*(pw+gap); sc=lambda v:(v-lo)/(hi-lo)*(pw-62); z=px+sc(0)
    a(f"<text x='{px}' y='{top-12}' font-size='12.5' font-weight='600' fill='{INK}'>{title}</text>")
    a(f"<line x1='{z:.1f}' y1='{top-2}' x2='{z:.1f}' y2='{bottom}' stroke='{GRID}' stroke-width='1'/>")
    for r_,y in zip(rows,ys):
        v=r_[2][m][0]; strong=r_[3]; col=(NEG if (strong or not A.split) else NEGL) if v<0 else (BAR if strong else MUTE)
        x1=z; x2=px+sc(v); lo_x,hi_x=min(x1,x2),max(x1,x2); w=max(hi_x-lo_x,1.5); rr=min(4,w/2)
        if v>=0: d=f"M{lo_x:.1f},{y} h{w-rr:.1f} a{rr},{rr} 0 0 1 {rr},{rr} v{bt-2*rr} a{rr},{rr} 0 0 1 -{rr},{rr} h-{w-rr:.1f} z"
        else: d=f"M{hi_x:.1f},{y} h-{w-rr:.1f} a{rr},{rr} 0 0 0 -{rr},{rr} v{bt-2*rr} a{rr},{rr} 0 0 0 {rr},{rr} h{w-rr:.1f} z"
        a(f"<path d='{d}' fill='{col}'/>")
        tx=(hi_x+7) if v>=0 else (z+7)
        a(f"<text x='{tx:.1f}' y='{y+bt-4}' font-size='13' font-weight='{700 if (strong and not A.split) else 400}' fill='{INK}'>{fmt(v)}</text>")
for r_,y in zip(rows,ys):
    i=r_[0]
    if A.split:
        if r_[4]: a(f"<text x='{x}' y='{y+bt-4}' font-size='13' font-weight='700' fill='{INK}'>Bid {bids[i]}</text>")
        a(f"<text x='{left-14}' y='{y+bt-4}' font-size='12' text-anchor='end' fill='{SUB}'>{r_[1]}</text>")
    else: a(f"<text x='{left-14}' y='{y+bt-4.5}' font-size='13' text-anchor='end' font-weight='{700 if r_[3] else 400}' fill='{INK}'>Bid {bids[i]}</text>")
mh=max(r_[2][2][1] for r_ in rows); kh=max(r_[2][0][1] for r_ in rows); n=sum(s['deals'] for s in seats)
fy=bottom+20
a(f"<text x='{x}' y='{fy}' font-size='11' fill='{SUB}'>Simulated: {n:,} deals, every seat bidding and playing as the project's bots. Money is points minus the table's average, at $1 a point.</text>")
extra=" Underbid: fewer tricks bid than dealt; overbid: more." if A.split else ""
a(f"<text x='{x}' y='{fy+16}' font-size='11' fill='{SUB}'>Margins of error (95%): make rate within {max(kh,0.1):.1f} points, money within ${mh:.2f}.{extra}</text>")
a("</svg>")
open(stem+'.svg','w',encoding='utf8').write('\n'.join(e))
json.dump({'bids':bids,'seats':A.seats,'files':A.results,'split':bool(A.split),'rows':[{'bid':bids[r_[0]],'state':r_[1],'make':r_[2][0],'points':r_[2][1],'money':r_[2][2]} for r_ in rows]},open(stem+'.pooled.json','w'),indent=1)
for r_ in rows: print('bid',bids[r_[0]],r_[1] or '','make %.1f ±%.1f'%tuple(r_[2][0][:2]),'pts %.2f'%r_[2][1][0],'money %+.2f ±%.2f'%tuple(r_[2][2][:2]))
try:
    import cairosvg; cairosvg.svg2png(url=stem+'.svg',write_to=stem+'.png',scale=2.5)
except Exception as ex: print('png not made:',ex)
