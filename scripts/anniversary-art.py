"""Draws the anniversary artwork (emblem, logo, stadium, trophy) as SVG and writes apps/web/src/anniversary/art.ts.
Run from the repository root after editing: python3 scripts/anniversary-art.py
All artwork is original. It does not copy any official IPL mark."""
import json, math, random
R=random.Random(20)
def leaves():
    o=''
    for side in(-1,1):
        for i in range(3,8):
            a=math.radians(62-i*17.5); x=120+side*101*math.cos(a); y=104+97*math.sin(a)
            rot=math.degrees(a)*side; k=1-i*.045
            for off,sg in((24,1),(-26,-1)):
                o+=f'<path d="M0 0C-7 -9 -6 -20 0 -28 6 -20 7 -9 0 0Z" transform="translate({x:.1f} {y:.1f}) rotate({(-rot if side<0 else -rot)*1+ (off*-side):.1f}) scale({k:.2f})" fill="url(#g{1 if sg>0 else 2})"/>'
    return o
seam='<path d="M-14 -36Q8 0 -14 36M-4 -39Q18 0 -4 39" fill="none" stroke="#ffe9c9" stroke-width="2"/>'+''.join(f'<path d="M{-14+22*(1-(t/36)**2)*.5-2.5:.1f} {t}h5M{-4+22*(1-(t/39)**2)*.5-2.5:.1f} {t}h5" stroke="#ffe9c9" stroke-width="1.8"/>' for t in range(-28,29,7))
ball=f'<circle r="41" fill="url(#g1)"/><circle r="36" fill="url(#leather)"/><clipPath id="bc"><circle r="36"/></clipPath><g clip-path="url(#bc)">{seam}</g><path d="M-26 -14A30 30 0 0 1 -6 -29" fill="none" stroke="#ffffff90" stroke-width="4" stroke-linecap="round"/>'
stumps=''.join(f'<path d="M{x-5} 10Q{x} 4 {x+5} 10V206L{x} 216 {x-5} 206Z" fill="url(#stump)" stroke="#4a2a05" stroke-width="1.6"/><path d="M{x-5} 24h10M{x-5} 30h10" stroke="#cf1f38" stroke-width="3"/>' for x in(98,120,142))+''.join(f'<rect x="{x}" y="1" width="21" height="7" rx="3.5" fill="#cf1f38" stroke="#4a0512" stroke-width="1.4"/>' for x in(98.5,120.5))
bat='<g transform="translate(120 181) rotate(-13)"><path d="M-104 -9Q-108 0 -104 9 -100 16 -88 16H20Q31 16 38 5H46V-5H38Q31 -16 20 -16H-88Q-100 -16 -104 -9Z" fill="url(#willow)" stroke="#5b3606" stroke-width="2"/><path d="M-100 1H28L38 -4 28 -15 20 -15H-88Q-99 -15 -102 -7Z" fill="#fff6dc" opacity=".6"/><path d="M-101 1H30" stroke="#9a6424" stroke-width="1.6"/><path d="M-52 -15.500h30v31h-30Z" fill="#1c37b8"/><path d="M-22 -15.500h7v31h-7Z" fill="#cf1f38"/><rect x="40" y="-6.500" width="66" height="13" rx="5" fill="#cf1f38" stroke="#5b0616" stroke-width="1.500"/><path d="M50 -6v12M59 -6v12M68 -6v12M77 -6v12M86 -6v12M95 -6v12" stroke="#ff9aa6" stroke-width="2"/></g>'
gavel='<g transform="rotate(-42)"><rect x="-4" y="6" width="8" height="40" rx="3" fill="url(#wood)"/><rect x="-19" y="-11" width="38" height="20" rx="3" fill="url(#g1)"/><rect x="-24" y="-14" width="8" height="26" rx="2.5" fill="url(#g2)"/><rect x="16" y="-14" width="8" height="26" rx="2.5" fill="url(#g2)"/><path d="M-15 -8h30" stroke="#fff" stroke-opacity=".7" stroke-width="2"/></g>'
# stadium bowl and crowd
def curve(y0,y1,x): t=x/1600; return y0*(1-t)**2+2*y1*t*(1-t)+y0*t*t
crowd=''
for (a,b,n) in((452,592,190),(610,712,170)):
    for _ in range(n):
        x=R.uniform(0,1600); top=curve(a,a-140,x)+16; bot=curve(b,b-120,x)-12; y=R.uniform(top,bot)
        crowd+=f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{R.uniform(1.6,4.2):.1f}" fill="{R.choice(["#ffe6a6","#ffffff","#8fb0ff","#ecbd52","#ff8d9d"])}" opacity="{R.uniform(.25,.85):.2f}"/>'
stands=f'''<path d="M0 440Q800 300 1600 440V900H0Z" fill="#0b1550"/><path d="M0 440Q800 300 1600 440V456Q800 316 0 456Z" fill="#5f7bf0"/><path d="M0 592Q800 472 1600 592V900H0Z" fill="#142274"/><path d="M0 592Q800 472 1600 592V602Q800 482 0 602Z" fill="#ecbd52"/>{crowd}<path d="M0 712Q800 612 1600 712V900H0Z" fill="#0a3f33"/><path d="M0 712Q800 612 1600 712V724Q800 624 0 724Z" fill="#ffe6a6"/><path d="M0 780Q800 672 1600 780V900H0Z" fill="#0d5240"/>'''
def tower(x,k,cls,d,tx):
    y=70 if k==1 else 150
    lamps=''.join(f'<circle cx="{x-48*k+c*24*k:.0f}" cy="{y+14*k+r*22*k:.0f}" r="{8*k:.1f}"/>' for r in range(3) for c in range(5))
    lamp=f'<g fill="#fffdf2">{lamps}</g>'
    return f'<path d="M{x-7*k:.0f} {y+60*k:.0f}h{14*k:.0f}L{x+12*k:.0f} {470}h{-24*k:.0f}Z" fill="#26388f"/><rect x="{x-64*k:.0f}" y="{y:.0f}" width="{128*k:.0f}" height="{72*k:.0f}" rx="6" fill="#1a297a"/>', f'<g class="beam" style="--d:{d}s"><path d="M{x-50*k:.0f} {y+36*k:.0f}L{tx-260} 900H{tx+260}L{x+50*k:.0f} {y+36*k:.0f}Z" fill="url(#ray)"/><circle cx="{x}" cy="{y+36*k:.0f}" r="{150*k:.0f}" fill="url(#halo)"/>{lamp}</g>'
T=[tower(150,1,'',.12,560),tower(1450,1,'',.36,1040),tower(480,.66,'',.6,900),tower(1120,.66,'',.84,700)]
scene='<svg class="scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+''.join(t[0] for t in T)+'<use href="#stands"/>'+''.join(t[1] for t in T)+'</svg>'
trophy='''<ellipse cx="260" cy="520" rx="210" ry="26" fill="#03061a" opacity=".55"/>
<path d="M96 470h328l22 52H74Z" fill="#0b1347"/><path d="M96 470h328l4 10H92Z" fill="url(#gh)"/><rect x="150" y="424" width="220" height="48" rx="4" fill="#142274"/><rect x="150" y="424" width="220" height="7" fill="url(#gh)"/>
<text x="260" y="460" text-anchor="middle" font-family="Cinzel,serif" font-weight="800" font-size="25" fill="#ffe6a6">2008 to 2027</text>
<path d="M204 424c4-34 34-38 40-74h32c6 36 36 40 40 74Z" fill="url(#gh)"/><path d="M276 350c6 36 36 40 40 74h-34c-6-30-16-40-18-74Z" fill="#7a4c0c" opacity=".45"/>
<rect x="226" y="338" width="68" height="16" rx="8" fill="url(#gh)"/>
<path d="M142 92C58 70 44 206 168 246M378 92c84-22 98 114-26 154" fill="none" stroke="#7a4c0c" stroke-width="24" stroke-linecap="round"/><path d="M142 88C58 66 44 202 168 242M378 88c84-22 98 114-26 154" fill="none" stroke="url(#gh)" stroke-width="18" stroke-linecap="round"/>
<path d="M124 48h272c4 150-30 262-104 292h-64C154 310 120 198 124 48Z" fill="url(#gh)"/>
<path d="M396 48c4 150-30 262-104 292h-34c70-50 92-160 92-292Z" fill="#7a4c0c" opacity=".42"/><path d="M150 66c0 110 22 190 62 238-52-46-72-140-74-238Z" fill="#fffbe6" opacity=".85"/>
<ellipse cx="260" cy="48" rx="136" ry="20" fill="#7a4c0c"/><path d="M124 48a136 20 0 0 0 272 0" fill="none" stroke="#fff3c8" stroke-width="6"/>
<svg x="158" y="86" width="204" height="190" viewBox="0 0 240 216"><circle cx="120" cy="108" r="104" fill="#0c1650"/><use href="#em20" x="17" y="13" width="206" height="185"/></svg>'''
g=lambda i,st,d='x1="0" y1="0" x2="0" y2="1"':f'<linearGradient id="{i}" {d}>'+''.join(f'<stop offset="{o}" stop-color="{c}"'+(f' stop-opacity="{a}"' if a!=1 else '')+'/>' for o,c,a in st)+'</linearGradient>'
defs='<svg class="defs" aria-hidden="true"><defs>'+g('g1',[(0,'#fff6d6',1),(.38,'#ffda80',1),(.68,'#dd9f2e',1),(1,'#ffe39c',1)])+g('g2',[(0,'#f4c863',1),(1,'#a56a14',1)])+g('gh',[(0,'#8a5512',1),(.2,'#ffe39a',1),(.42,'#f4c45a',1),(.7,'#c98a22',1),(1,'#7a4c0c',1)],'')+g('stump',[(0,'#c98a3e',1),(.35,'#fff0cb',1),(1,'#b0702a',1)],'')+g('willow',[(0,'#ffe9bd',1),(.5,'#eabf78',1),(1,'#b87a34',1)])+g('wood',[(0,'#b5702c',1),(1,'#6d3b10',1)],'')+g('shield',[(0,'#3a55d6',1),(1,'#0d1756',1)])+g('ray',[(0,'#eef3ff',.5),(.75,'#bccbff',.06),(1,'#bccbff',0)])+'<radialGradient id="leather" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff5a6b"/><stop offset=".5" stop-color="#cf1f38"/><stop offset="1" stop-color="#6e0a1c"/></radialGradient><radialGradient id="halo"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".35" stop-color="#cfdcff" stop-opacity=".25"/><stop offset="1" stop-color="#cfdcff" stop-opacity="0"/></radialGradient></defs>'
defs+=f'<symbol id="em20" viewBox="0 -6 240 232">{leaves()}{stumps}{bat}<text x="72" y="134" text-anchor="middle" font-family="Cinzel,serif" font-weight="900" font-size="118" fill="url(#g1)" stroke="#4a2a05" stroke-width="4" paint-order="stroke">2</text><circle cx="150" cy="94" r="43.500" fill="#4a2a05"/><g transform="translate(150 94)">{ball}</g></symbol>'
defs+=f'<symbol id="mark" viewBox="0 0 64 64"><path d="M32 2 58 13v21c0 14-11 23-26 28C17 57 6 48 6 34V13Z" fill="url(#g1)"/><path d="M32 6.500 54 16v18c0 11.500-9 19-22 23.500C19 53 10 45.500 10 34V16Z" fill="url(#shield)"/><g transform="translate(27 27) scale(.62)">{gavel}</g><path d="M19 49h26" stroke="url(#g1)" stroke-width="4" stroke-linecap="round"/><g transform="translate(20 41) scale(.12)">{ball.replace("bc","bc2")}</g></symbol>'
defs+=f'<symbol id="gavel" viewBox="-60 -60 120 120"><g transform="scale(1.25)">{gavel}</g></symbol><symbol id="stands" viewBox="0 0 1600 900">{stands}</symbol><symbol id="cup" viewBox="0 0 520 550">{trophy}</symbol></svg>'
use=lambda i,c='',vb='':f'<svg class="{c}" viewBox="{vb}" aria-hidden="true"><use href="#{i}"/></svg>'
EM=lambda c='':use('em20',c,'0 0 240 216'); MK=use('mark','','0 0 64 64')
js = lambda h: json.dumps(h, ensure_ascii=False)
out = '// Generated by scripts/anniversary-art.py. Edit that file, not this one.\n'
for name, value in (('DEFS', defs), ('EMBLEM', EM()), ('EMBLEM_BIG', EM('em')), ('MARK', MK), ('SCENE', scene), ('TROPHY', use('cup', 'trophy', '0 0 520 550')), ('GAVEL', use('gavel', 'gav', '0 0 120 120'))):
    out += f'export const {name} = {js(value)}\n'
open('apps/web/src/anniversary/art.ts', 'w', encoding='utf8').write(out)
