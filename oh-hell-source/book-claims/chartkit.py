"""House style for the book's evidence charts (Matt Glassman's Oh Hell book). SVG built by hand, PNG via cairosvg.
Style: thin black box, title in ink, grey sub-line and footnotes, blue for the main series (dark = the point being made,
light = the rest), red for a loss or the weaker line, text always in ink. GPL v3 project; engine by Jim Agniel."""
import math
INK='#191919'; SUB='#666666'; GRID='#d9d9d9'; BAR='#257de0'; MUTE='#9dc3f2'; RED='#c8322d'; NEG='#e0605f'; NEGL='#f0b1b0'; BAND='#cfe1f8'; BANDR='#f6cfce'; GREY='#b8b8b8'
FONT="font-family='Helvetica Neue,Helvetica,Arial,DejaVu Sans,sans-serif'"
SYM={'S':'♠','H':'♥','C':'♣','D':'♦'}
def esc(s): return str(s).replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
def suits(text):
    """'S A2 | H Q | D A32' -> tspans with coloured suit symbols"""
    out=[]
    for part in text.split('|'):
        part=part.strip(); k=part[0]; rest=part[1:].strip() or '—'
        out.append(f"<tspan font-family='DejaVu Sans' fill='{RED if k in 'HD' else INK}'>{SYM[k]}</tspan><tspan fill='{INK}'> {esc(rest)}</tspan>")
    return '<tspan>   </tspan>'.join(out)
def card(c):
    """'6S' -> inline tspans '6♠' """
    k=c[-1]; return f"<tspan fill='{INK}'>{esc(c[:-1].replace('T','10'))}</tspan><tspan font-family='DejaVu Sans' fill='{RED if k in 'HD' else INK}'>{SYM[k]}</tspan>"
class Fig:
    def __init__(s,W,H): s.W=W; s.H=H; s.e=[f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' width='{W}' height='{H}' {FONT}>",f"<rect x='0.5' y='0.5' width='{W-1}' height='{H-1}' fill='#ffffff' stroke='#000000' stroke-width='1'/>"]
    def raw(s,x): s.e.append(x)
    def text(s,x,y,t,size=13,weight=400,fill=INK,anchor='start',raw=False,italic=False):
        s.e.append(f"<text x='{x:.1f}' y='{y:.1f}' font-size='{size}' font-weight='{weight}' fill='{fill}' text-anchor='{anchor}'{' font-style=\"italic\"' if italic else ''}>{t if raw else esc(t)}</text>")
    def title(s,t,sub=None,raw=False,x=18):
        s.text(x,34,t,19,700,raw=raw)
        if sub:
            for i,l in enumerate(sub if isinstance(sub,list) else [sub]): s.text(x,56+i*17,l,12.5,fill=SUB,raw=raw)
    def foot(s,lines,x=18):
        y=s.H-14-(len(lines)-1)*16
        for i,l in enumerate(lines): s.text(x,y+i*16,l,11,fill=SUB)
    def line(s,x1,y1,x2,y2,col=GRID,w=1,dash=None): s.e.append(f"<line x1='{x1:.1f}' y1='{y1:.1f}' x2='{x2:.1f}' y2='{y2:.1f}' stroke='{col}' stroke-width='{w}'{f' stroke-dasharray=\"{dash}\"' if dash else ''}/>")
    def rect(s,x,y,w,h,fill,r=0,stroke=None): s.e.append(f"<rect x='{x:.1f}' y='{y:.1f}' width='{max(w,0):.1f}' height='{h:.1f}' fill='{fill}' rx='{r}'{f' stroke=\"{stroke}\"' if stroke else ''}/>")
    def hbar(s,z,y,x2,h,col):
        """horizontal bar from baseline z to x2 with a rounded data end"""
        lo,hi=min(z,x2),max(z,x2); w=max(hi-lo,1.5); rr=min(4,w/2)
        if x2>=z: d=f"M{lo:.1f},{y} h{w-rr:.1f} a{rr},{rr} 0 0 1 {rr},{rr} v{h-2*rr} a{rr},{rr} 0 0 1 -{rr},{rr} h-{w-rr:.1f} z"
        else: d=f"M{hi:.1f},{y} h-{w-rr:.1f} a{rr},{rr} 0 0 0 -{rr},{rr} v{h-2*rr} a{rr},{rr} 0 0 0 {rr},{rr} h{w-rr:.1f} z"
        s.e.append(f"<path d='{d}' fill='{col}'/>")
    def path(s,pts,col,w=2,fill='none',opacity=1,dash=None): s.e.append(f"<path d='M"+' L'.join(f'{x:.1f},{y:.1f}' for x,y in pts)+f"{' Z' if fill!='none' else ''}' fill='{fill}' stroke='{col}' stroke-width='{w}' opacity='{opacity}' stroke-linejoin='round' stroke-linecap='round'{f' stroke-dasharray=\"{dash}\"' if dash else ''}/>")
    def dot(s,x,y,r,col,ring=True): s.e.append(f"<circle cx='{x:.1f}' cy='{y:.1f}' r='{r}' fill='{col}'{' stroke=\"#ffffff\" stroke-width=\"2\"' if ring else ''}/>")
    def save(s,stem,scale=2.5):
        open(stem+'.svg','w',encoding='utf8').write('\n'.join(s.e+['</svg>']))
        import cairosvg; cairosvg.svg2png(url=stem+'.svg',write_to=stem+'.png',scale=scale)
def money(v,d=2): return ('+' if v>=0 else '−')+f"${abs(v):.{d}f}"
