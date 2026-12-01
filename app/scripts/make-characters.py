"""Genera los personajes de Myfinance (estilo plano con personalidad, igual que Tití).
Uso: python scripts/make-characters.py   (desde app/)  ->  public/characters/*.svg y public/characters/cutout/*.svg
Cada personaje es 300x420; la versión "full" trae fondo ultramar, la "cutout" va sin fondo.
"""
import os

INK = '#1a1b2e'
CREAM = '#FFF8EA'
CREAM_D = '#EADFC4'
GOLD = '#F5B82E'
GOLD_D = '#C88F0F'
BLUE = '#3F51C9'
BLUE_D = '#2B3A9E'
MOUTH = '#5B2A2A'
BLUSH = '#FF8F73'

STYLE_BASE = """
    #root { transform-origin: 150px 395px; animation: bounce 1.2s ease-in-out infinite; }
    #eyes { animation: blink 3.4s infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes bounce { 0%,100% { transform: scale(1,1); } 50% { transform: scale(1.04,0.955); } }
    @keyframes blink { 0%,91%,100% { transform: scaleY(1); } 95% { transform: scaleY(0.1); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
"""


def eyes(xs, y, w=17, h=21, look=(0, 0)):
    out = ['<g id="eyes">']
    for x in xs:
        out.append(f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{h}" fill="#fff"/>')
        out.append(f'<ellipse cx="{x + look[0]}" cy="{y + 3 + look[1]}" rx="{w * .58:.1f}" ry="{h * .66:.1f}" fill="{INK}"/>')
        out.append(f'<circle cx="{x + look[0] + w * .3:.1f}" cy="{y - h * .22 + look[1]:.1f}" r="{w * .3:.1f}" fill="#fff"/>')
        out.append(f'<circle cx="{x + look[0] - w * .28:.1f}" cy="{y + h * .42 + look[1]:.1f}" r="{w * .14:.1f}" fill="#fff"/>')
    out.append('</g>')
    return ''.join(out)


def brows(xs, y, tilt=(0, 0), w=15, color=INK):
    # tilt: cuánto sube el extremo interior (negativo = más alto)
    l, r = xs
    return (
        f'<path d="M{l - w} {y + 4} Q{l} {y - 6 + tilt[0]} {l + w} {y + 2 + tilt[0]}" fill="none" stroke="{color}" stroke-width="6" stroke-linecap="round"/>'
        f'<path d="M{r - w} {y + 2 + tilt[1]} Q{r} {y - 6 + tilt[1]} {r + w} {y + 4}" fill="none" stroke="{color}" stroke-width="6" stroke-linecap="round"/>'
    )


def mouth(cx, y, w=26, depth=1.4, tongue='#FF8F73'):
    return (
        f'<path d="M{cx - w} {y} Q{cx} {y + w * depth:.0f} {cx + w} {y} Z" fill="{MOUTH}" stroke="{MOUTH}" stroke-width="3" stroke-linejoin="round"/>'
        f'<path d="M{cx - w * .5:.0f} {y + w * .78:.0f} Q{cx} {y + w * .45:.0f} {cx + w * .5:.0f} {y + w * .78:.0f} Q{cx} {y + w * 1.12:.0f} {cx - w * .5:.0f} {y + w * .78:.0f} Z" fill="{tongue}"/>'
    )


def cheeks(xs, y, rx=10, ry=6, color=BLUSH, op=.7):
    return ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{color}" opacity="{op}"/>' for x in xs)


def wrap(body, extra_style='', defs=''):
    return body, extra_style, defs


# ───────────────────────── Granizo (vaso de granizado) ─────────────────────────
def granizo():
    SL, SL_D, SL_L = '#FF5E7E', '#D63A5C', '#FFB3C1'
    body = f'''
  <g id="root">
    <path d="M130 300 L128 348" stroke="{CREAM_D}" stroke-width="17" stroke-linecap="round"/>
    <path d="M170 300 L172 348" stroke="{CREAM_D}" stroke-width="17" stroke-linecap="round"/>
    <ellipse cx="122" cy="362" rx="27" ry="14" fill="{BLUE_D}"/><ellipse cx="121" cy="358" rx="27" ry="13" fill="{BLUE}"/><path d="M104 360 Q122 366 140 360" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
    <ellipse cx="178" cy="362" rx="27" ry="14" fill="{BLUE_D}"/><ellipse cx="179" cy="358" rx="27" ry="13" fill="{BLUE}"/><path d="M160 360 Q178 366 196 360" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M98 230 C72 238 58 258 62 280" fill="none" stroke="{CREAM_D}" stroke-width="17" stroke-linecap="round"/>
    <circle cx="62" cy="288" r="16" fill="#fff"/>
    <path d="M92 160 L208 160 L192 300 Q150 314 108 300 Z" fill="{CREAM}"/>
    <path d="M178 160 L208 160 L192 300 Q184 302 172 305 Z" fill="{CREAM_D}"/>
    <path d="M103 268 L197 268 L194 290 Q150 303 106 290 Z" fill="{BLUE}"/>
    <path d="M103 268 L197 268 L196 274 L104 274 Z" fill="{GOLD}"/>
    <path d="M104 178 L112 288" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>
    <g id="slush">
      <ellipse cx="150" cy="160" rx="62" ry="12" fill="{CREAM}"/>
      <path d="M88 162 C76 122 98 92 122 102 C128 70 178 70 184 102 C206 94 224 126 212 162 Z" fill="{SL_D}" transform="translate(0 4)"/>
      <path d="M88 160 C76 120 98 90 122 100 C128 68 178 68 184 100 C206 92 224 124 212 160 Z" fill="{SL}"/>
      <circle cx="116" cy="130" r="8" fill="{SL_L}"/><circle cx="160" cy="108" r="6" fill="{SL_L}"/><circle cx="190" cy="138" r="9" fill="{SL_L}"/><circle cx="138" cy="146" r="4" fill="{SL_L}"/>
      <path d="M104 112 Q112 98 126 100" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
    </g>
    <g id="straw">
      <path d="M170 104 L206 30 L222 38 L186 112 Z" fill="{GOLD}"/>
      <path d="M180 88 L194 60 L201 64 L187 92 Z" fill="{BLUE}"/><path d="M188 72 L198 52 L205 56 L195 76 Z" fill="#fff" opacity=".0"/>
    </g>
    {eyes([126, 174], 208, 17, 22, (1, 0))}
    {brows([126, 174], 176, (-4, -4), 14)}
    {mouth(150, 240, 27, 1.3)}
    {cheeks([108, 192], 238, 9, 5.5)}
    <g id="arm-r">
      <path d="M202 230 C232 220 246 198 242 172" fill="none" stroke="{CREAM_D}" stroke-width="17" stroke-linecap="round"/>
      <circle cx="241" cy="162" r="16" fill="#fff"/>
    </g>
  </g>'''
    style = '''
    #straw { transform-origin: 177px 104px; animation: sway 1.4s ease-in-out infinite alternate; }
    #slush { transform-origin: 150px 160px; animation: wobble 1.2s ease-in-out infinite; }
    #arm-r { transform-origin: 204px 228px; animation: wave 0.7s ease-in-out infinite alternate; }
    @keyframes sway { from { transform: rotate(-6deg); } to { transform: rotate(8deg); } }
    @keyframes wobble { 0%,100% { transform: scale(1,1); } 50% { transform: scale(0.97,1.05); } }
    @keyframes wave { from { transform: rotate(-8deg); } to { transform: rotate(12deg); } }
'''
    return body, style


# ───────────────────────── Brownie (chocolate) ─────────────────────────
def brownie():
    B, B_D, B_L, FR, FR_L = '#7A4A32', '#5C3422', '#9B6244', '#4A2A1C', '#6B3F29'
    body = f'''
  <g id="root">
    <path d="M124 296 L124 340" stroke="{B_D}" stroke-width="22" stroke-linecap="round"/>
    <path d="M176 296 L176 340" stroke="{B_D}" stroke-width="22" stroke-linecap="round"/>
    <ellipse cx="122" cy="356" rx="29" ry="14" fill="{CREAM_D}"/><ellipse cx="121" cy="352" rx="29" ry="13" fill="{CREAM}"/><path d="M96 356 Q122 362 148 356" stroke="{GOLD}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse cx="178" cy="356" rx="29" ry="14" fill="{CREAM_D}"/><ellipse cx="179" cy="352" rx="29" ry="13" fill="{CREAM}"/><path d="M152 356 Q178 362 204 356" stroke="{GOLD}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M72 234 C50 244 44 266 52 284" fill="none" stroke="{B_D}" stroke-width="19" stroke-linecap="round"/><circle cx="53" cy="291" r="15" fill="{B_L}"/>
    <path d="M228 234 C250 244 256 266 248 284" fill="none" stroke="{B_D}" stroke-width="19" stroke-linecap="round"/><circle cx="247" cy="291" r="15" fill="{B_L}"/>
    <rect x="68" y="152" width="164" height="152" rx="36" fill="{B_D}"/>
    <rect x="68" y="146" width="164" height="152" rx="36" fill="{B}"/>
    <path d="M214 160 Q234 190 226 262 Q222 284 200 292 L206 160 Z" fill="{B_D}" opacity=".35"/>
    <path d="M68 186 Q68 146 106 146 L194 146 Q232 146 232 186 L232 192 Q224 214 212 196 Q202 220 190 196 Q178 208 168 194 Q156 212 144 194 Q130 206 120 194 Q108 214 96 194 Q80 208 68 192 Z" fill="{FR}"/>
    <ellipse cx="110" cy="160" rx="24" ry="6" fill="{FR_L}" transform="rotate(-6 110 160)"/>
    <ellipse cx="182" cy="168" rx="13" ry="8" fill="#D9A066" transform="rotate(-18 182 168)"/><ellipse cx="150" cy="162" rx="9" ry="6" fill="#C48A52" transform="rotate(20 150 162)"/>
    <circle cx="86" cy="250" r="3" fill="{B_L}"/><circle cx="214" cy="262" r="3.5" fill="{B_L}"/><circle cx="92" cy="272" r="2.5" fill="{B_D}"/>
    {eyes([124, 176], 232, 17, 21, (0, 1))}
    {brows([124, 176], 205, (0, 0), 14, '#2B170E')}
    {mouth(150, 262, 27, 1.2)}
    {cheeks([100, 200], 260, 10, 6)}
  </g>'''
    return body, ''


# ───────────────────────── Don Prestón (moneda) ─────────────────────────
def don_preston():
    body = f'''
  <g id="root">
    <path d="M132 250 L128 342" stroke="{BLUE_D}" stroke-width="18" stroke-linecap="round"/>
    <path d="M168 250 L172 342" stroke="{BLUE_D}" stroke-width="18" stroke-linecap="round"/>
    <ellipse cx="120" cy="358" rx="30" ry="14" fill="{INK}"/><ellipse cx="120" cy="354" rx="30" ry="13" fill="#2c2f4d"/><ellipse cx="108" cy="350" rx="11" ry="4" fill="#fff" opacity=".35"/>
    <ellipse cx="180" cy="358" rx="30" ry="14" fill="{INK}"/><ellipse cx="180" cy="354" rx="30" ry="13" fill="#2c2f4d"/><ellipse cx="168" cy="350" rx="11" ry="4" fill="#fff" opacity=".35"/>
    <path d="M70 200 C46 216 42 250 56 272" fill="none" stroke="{GOLD_D}" stroke-width="15" stroke-linecap="round"/><circle cx="57" cy="280" r="15" fill="#fff"/>
    <g id="arm-r"><path d="M230 200 C256 188 262 156 250 132" fill="none" stroke="{GOLD_D}" stroke-width="15" stroke-linecap="round"/><circle cx="249" cy="122" r="15" fill="#fff"/></g>
    <circle cx="150" cy="166" r="92" fill="{GOLD_D}"/>
    <circle cx="150" cy="160" r="91" fill="{GOLD}"/>
    <circle cx="150" cy="160" r="80" fill="none" stroke="#FFD66B" stroke-width="5"/>
    <circle cx="150" cy="160" r="86" fill="none" stroke="{GOLD_D}" stroke-width="3" stroke-dasharray="3 8" opacity=".6"/>
    <path d="M86 118 Q104 80 146 72" stroke="#FFE9A8" stroke-width="9" fill="none" stroke-linecap="round" opacity=".8"/>
    <g id="hat">
      <ellipse cx="150" cy="82" rx="64" ry="13" fill="{BLUE_D}"/>
      <path d="M108 80 L112 28 Q150 18 188 28 L192 80 Z" fill="{BLUE}"/>
      <path d="M170 30 L188 30 L192 80 L176 82 Z" fill="{BLUE_D}" opacity=".45"/>
      <path d="M109 66 L191 66 L192 78 L108 78 Z" fill="{GOLD}"/>
    </g>
    {eyes([122, 178], 144, 16, 19, (0, 0))}
    {brows([122, 178], 118, (-6, -6), 18, CREAM)}
    <path d="M150 178 Q130 164 110 174 Q92 182 96 200 Q108 190 124 192 Q140 194 150 186 Q160 194 176 192 Q192 190 204 200 Q208 182 190 174 Q170 164 150 178 Z" fill="{CREAM}"/>
    <path d="M96 200 Q108 190 124 192 Q140 194 150 186 Q160 194 176 192 Q192 190 204 200 Q196 212 182 204 Q166 198 150 204 Q134 198 118 204 Q104 212 96 200 Z" fill="{CREAM_D}" opacity=".55"/>
    <ellipse cx="150" cy="212" rx="13" ry="9" fill="{MOUTH}"/><path d="M142 214 Q150 208 158 214 Q150 220 142 214 Z" fill="#FF8F73"/>
    {cheeks([98, 202], 168, 8, 5, BLUSH, .55)}
    <path d="M150 252 L120 238 L120 266 Z" fill="{BLUE}"/><path d="M150 252 L180 238 L180 266 Z" fill="{BLUE}"/><circle cx="150" cy="252" r="9" fill="{BLUE_D}"/><circle cx="150" cy="252" r="4" fill="{GOLD}"/>
  </g>'''
    style = '''
    #arm-r { transform-origin: 232px 200px; animation: wave 0.9s ease-in-out infinite alternate; }
    #hat { transform-origin: 150px 82px; animation: tip 2.4s ease-in-out infinite; }
    @keyframes wave { from { transform: rotate(-6deg); } to { transform: rotate(10deg); } }
    @keyframes tip { 0%,80%,100% { transform: rotate(0); } 88% { transform: rotate(-5deg) translateY(-3px); } }
'''
    return body, style


# ───────────────────────── Cerdito Meta (alcancía) ─────────────────────────
def cerdito():
    P, P_D, P_L, SN, HOOF = '#FF9FB0', '#E2728A', '#FFC4CF', '#FF7E96', '#8A2E47'
    body = f'''
  <g id="root">
    <path d="M250 232 Q276 226 270 204 Q264 188 248 198" fill="none" stroke="{P_D}" stroke-width="9" stroke-linecap="round"/>
    <ellipse cx="106" cy="302" rx="22" ry="30" fill="{P_D}"/><ellipse cx="106" cy="326" rx="22" ry="8" fill="{HOOF}"/>
    <ellipse cx="194" cy="302" rx="22" ry="30" fill="{P_D}"/><ellipse cx="194" cy="326" rx="22" ry="8" fill="{HOOF}"/>
    <path d="M98 162 L84 112 L136 142 Z" fill="{P_D}"/><path d="M99 150 L92 126 L118 142 Z" fill="{P_L}"/>
    <path d="M202 162 L216 112 L164 142 Z" fill="{P_D}"/><path d="M201 150 L208 126 L182 142 Z" fill="{P_L}"/>
    <ellipse cx="150" cy="232" rx="106" ry="84" fill="{P_D}"/>
    <ellipse cx="150" cy="225" rx="106" ry="82" fill="{P}"/>
    <ellipse cx="104" cy="186" rx="42" ry="15" fill="{P_L}" opacity=".75" transform="rotate(-22 104 186)"/>
    <ellipse cx="132" cy="312" rx="22" ry="22" fill="{P}"/><ellipse cx="168" cy="312" rx="22" ry="22" fill="{P}"/>
    <ellipse cx="132" cy="326" rx="22" ry="8" fill="{HOOF}" opacity=".0"/>
    <ellipse cx="150" cy="146" rx="34" ry="7.5" fill="{HOOF}"/>
    <g id="coin">
      <circle cx="150" cy="108" r="25" fill="{GOLD_D}"/><circle cx="150" cy="105" r="24" fill="{GOLD}"/><circle cx="150" cy="105" r="17" fill="none" stroke="#FFD66B" stroke-width="3.5"/>
      <path d="M150 94 L150 116 M158 99 Q150 92 142 99 Q142 106 150 105 Q158 104 158 111 Q158 118 150 118 Q142 118 142 111" fill="none" stroke="{GOLD_D}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M132 118 L127 124 M168 118 L173 124 M150 70 L150 62" stroke="{GOLD}" stroke-width="4" stroke-linecap="round"/>
    </g>
    <ellipse cx="150" cy="260" rx="40" ry="28" fill="{P_D}"/>
    <ellipse cx="150" cy="256" rx="40" ry="28" fill="{SN}"/>
    <ellipse cx="136" cy="256" rx="6" ry="9" fill="{HOOF}"/><ellipse cx="164" cy="256" rx="6" ry="9" fill="{HOOF}"/>
    {eyes([112, 188], 208, 16, 20, (2, 0))}
    {brows([112, 188], 180, (-5, -5), 14, '#8A2E47')}
    <path d="M136 282 Q150 294 164 282" fill="none" stroke="{HOOF}" stroke-width="5" stroke-linecap="round"/>
    {cheeks([78, 222], 250, 11, 7, '#FF6F8E', .8)}
  </g>'''
    style = '''
    #coin { animation: drop 1.8s ease-in-out infinite; }
    @keyframes drop { 0%,100% { transform: translateY(-6px); } 50% { transform: translateY(14px); } }
'''
    return body, style


def build(body, style, with_bg):
    bg = ''
    if with_bg:
        bg = ('<defs><radialGradient id="bg" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="#6F7FE8"/><stop offset="1" stop-color="#3F51C9"/></radialGradient></defs>'
              '<rect width="300" height="420" rx="36" fill="url(#bg)"/>'
              '<circle cx="150" cy="200" r="120" fill="#fff" opacity=".07"/>')
    shadow = '<ellipse cx="150" cy="396" rx="84" ry="8" fill="#000" opacity=".2"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420" width="300" height="420">{bg}'
            f'<style>{STYLE_BASE}{style}</style>{shadow}{body}</svg>')


if __name__ == '__main__':
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'characters')
    for name, fn in [('granizo', granizo), ('brownie', brownie), ('don-preston', don_preston), ('cerdito-meta', cerdito)]:
        body, style = fn()
        for sub, bgflag in [('', True), ('cutout', False)]:
            d = os.path.join(root, sub)
            os.makedirs(d, exist_ok=True)
            with open(os.path.join(d, f'{name}.svg'), 'w', encoding='utf-8') as f:
                f.write(build(body, style, bgflag))
    print('ok')
