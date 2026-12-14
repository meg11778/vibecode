#!/usr/bin/env python3
"""Standard book chart for a 'bid on a hand' claim: one row per bid, three panels (makes, points, money).
Reads the result file written by bidtest.js.  python3 bidchart.py <result.json> [more result files to pool] --out <stem> [--seats first|middle|nondealer|dealer|all|N] [--title ..] [--note ..]
Built for Matt Glassman's Oh Hell book; engine by Jim Agniel (GPL v3), modified by Matt Glassman."""
import json,sys,math,argparse
ap=argparse.ArgumentParser(); ap.add_argument('results',nargs='+'); ap.add_argument('--out',required=True)
ap.add_argument('--seats',default='nondealer',help='first | middle (not first, not dealer) | nondealer | dealer | all | a number such as 3')
ap.add_argument('--title',help='replaces the hand in the title, for charts pooled over different hands')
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
INK='#191919'; SUB='#666666'; GRID='#d9d9d9'; BAR='#257de0'; MUTE='#9dc3f2'; RED='#c8322d'; NEG='#e0605f'
F="font-family='Helvetica Neue,Helvetica,Arial,DejaVu Sans,sans-serif'"
W=760; top=96; rowh=40; H=top+rowh*len(bids)+64; left=74; pw=196; gap=28; bt=18
order='SHCD'; sym={'S':'♠','H':'♥','C':'♣','D':'♦'}
hold={k:[] for k in order}
for c in cfg['hand']: hold[c[-1]].append(c[:-1])
R='AKQJT98765432'
e=[]; a=e.append
a(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' width='{W}' height='{H}' {F}>")
a(f"<rect x='0.5' y='0.5' width='{W-1}' height='{H-1}' fill='#ffffff' stroke='#000000' stroke-width='1'/>")
x=left-56
if A.title: a(f"<text x='{x}' y='34' font-size='19' font-weight='700' fill='{INK}'>{A.title}</text>")
else:
    a(f"<text x='{x}' y='34' font-size='19' font-weight='700' fill='{INK}'>")
    for k in order:
        cards=''.join(sorted(hold[k],key=lambda c:R.index(c.replace('10','T')))) or '—'
        a(f"<tspan font-family='DejaVu Sans' fill='{RED if k in 'HD' else INK}'>{sym[k]}</tspan><tspan fill='{INK}'> {cards}</tspan><tspan>   </tspan>")
    a("</text>")
a(f"<text x='{x}' y='56' font-size='12.5' fill='{SUB}'>{where}</text>")
panels=[('Makes the bid',make,0,100,lambda v:f"{v:.0f}%" if v<99.5 else f"{v:.1f}%"),('Average points',pts,0,max(15,math.ceil(max(p[0] for p in pts))),lambda v:f"{v:.1f}"),('Average money',mon,None,None,lambda v:('+' if v>=0 else '−')+f"${abs(v):.2f}")]
for pi,(title,data,lo,hi,fmt) in enumerate(panels):
    px=left+pi*(pw+gap)
    if lo is None:
        lo=min(0,math.floor(min(d[0] for d in data))); hi=max(1,math.ceil(max(d[0] for d in data)))
    sc=lambda v:(v-lo)/(hi-lo)*(pw-58)
    z=px+sc(0)
    a(f"<text x='{px}' y='{top-12}' font-size='12.5' font-weight='600' fill='{INK}'>{title}</text>")
    a(f"<line x1='{z:.1f}' y1='{top-2}' x2='{z:.1f}' y2='{top+rowh*len(bids)-6}' stroke='{GRID}' stroke-width='1'/>")
    for i,(v,h) in enumerate(data):
        y=top+i*rowh+6; x1=z; x2=px+sc(v); col=NEG if v<0 else BAR if i==best else MUTE
        lo_x,hi_x=min(x1,x2),max(x1,x2); w=max(hi_x-lo_x,1.5); rr=min(4,w/2)
        if v>=0: d=f"M{lo_x:.1f},{y} h{w-rr:.1f} a{rr},{rr} 0 0 1 {rr},{rr} v{bt-2*rr} a{rr},{rr} 0 0 1 -{rr},{rr} h-{w-rr:.1f} z"
        else: d=f"M{hi_x:.1f},{y} h-{w-rr:.1f} a{rr},{rr} 0 0 0 -{rr},{rr} v{bt-2*rr} a{rr},{rr} 0 0 0 {rr},{rr} h{w-rr:.1f} z"
        a(f"<path d='{d}' fill='{col}'/>")
        tx=(hi_x+7) if v>=0 else (z+7)
        a(f"<text x='{tx:.1f}' y='{y+bt-4.5}' font-size='13' font-weight='{700 if i==best else 400}' fill='{INK}'>{fmt(v)}</text>")
for i,b in enumerate(bids):
    y=top+i*rowh+6
    a(f"<text x='{left-14}' y='{y+bt-4.5}' font-size='13' text-anchor='end' font-weight='{700 if i==best else 400}' fill='{INK}'>Bid {b}</text>")
mh=max(m[1] for m in mon); kh=max(m[1] for m in make); n=sum(s['deals'] for s in seats)
fy=top+rowh*len(bids)+22
a(f"<text x='{x}' y='{fy}' font-size='11' fill='{SUB}'>Simulated: {n:,} deals, every seat bidding and playing as the project's bots. Money is points minus the table's average, at $1 a point.</text>")
a(f"<text x='{x}' y='{fy+16}' font-size='11' fill='{SUB}'>Margins of error (95%): make rate within {max(kh,0.1):.1f} points, money within ${mh:.2f}.</text>")
a("</svg>")
open(stem+'.svg','w',encoding='utf8').write('\n'.join(e))
json.dump({'bids':bids,'make':make,'points':pts,'money':mon,'seats':A.seats,'files':A.results},open(stem+'.pooled.json','w'),indent=1)
for i,b in enumerate(bids): print('bid',b,'make %.2f ±%.2f'%make[i],'pts %.2f ±%.2f'%pts[i],'money %+.3f ±%.3f'%mon[i])
try:
    import cairosvg; cairosvg.svg2png(url=stem+'.svg',write_to=stem+'.png',scale=2.5)
except Exception as ex: print('png not made:',ex)
