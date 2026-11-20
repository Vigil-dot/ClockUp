import html, sys
import os
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
from exemple_donnees import weeks, HAB, MONTHS, toh, night


def fmt(x):
    t = f'{x:.2f}'.rstrip('0').rstrip('.')
    return t.replace('.', ',')

V8, V6 = '#EDF8E8', '#D6F0CC'      # vert Excel (en-têtes des jours)
O8, O6 = '#FBE3D6', '#F6C6AD'      # orange Excel
B8, B6 = '#C1E5F5', '#83CBEB'      # bleu Excel (totaux)
GRIS = '#E8E8E8'
BLEU_NUM = '#0F9ED5'
VIOLET = '#DCE8F7'  # bleu clair (fériés et dimanche travaillé)
POURPRE = '#7030A0'
ENCRE = '#0E2841'
DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']


def e(s):
    return html.escape(s)


def block(w):
    total = dim = nuit = r = p = 0
    info = []
    for i, d in enumerate(w['days']):
        day = w['start'][0] + i
        over = day > MONTHS[w['start'][1]]
        num = day - MONTHS[w['start'][1]] if over else day
        mm = w['start'][1] + 1 if over else w['start'][1]
        slots = d.get('s', [])
        worked = sum((toh(b) + (24 if toh(b) < toh(a) else 0)) - toh(a) for a, b in slots)
        n = sum(night(toh(a), toh(b)) for a, b in slots)
        counted, label = worked, ''
        if d.get('ferie'):
            label = 'Férié · ' + d['ferie']
            counted = HAB[i] if i < 5 else 0
            if worked:
                dim += worked
        elif d.get('cp'):
            label, counted = 'Congé payé', HAB[i]
        elif i == 6 and worked:
            dim += worked
        total += counted
        nuit += n
        r += d.get('r', 0)
        p += d.get('p', 0)
        info.append(dict(date=f'{num:02d}/{mm:02d}', slots=slots, counted=counted, n=n, r=d.get('r', 0), p=d.get('p', 0),
                         note=d.get('note', ''), label=label, cp=bool(d.get('cp')), ferie=bool(d.get('ferie')), vio=bool(d.get('ferie')) or (i == 6 and worked), wk=i >= 5, idx=i))
    hs25 = min(max(total - 39, 0), 4)
    hs50 = max(total - 43, 0)
    recup = max(39 - total, 0)

    def bg(x, base=None):
        return ALT if x['idx'] % 2 else CREME

    def hb(x):  # couleur limitée aux cases des horaires
        if x['ferie']:
            return VIOLET
        if x['cp']:
            return GRIS
        return bg(x)

    rows = []
    rows.append('<tr class="r-jour">' + ''.join(
        f'<th colspan="2" style="background:{V8 if i % 2 == 0 else V6}">{DAYS[i]}<span>{x["date"]}</span></th>' for i, x in enumerate(info)) + '</tr>')
    for k in range(3):
        cells = ''
        for x in info:
            if x['label'] and not x['slots']:
                if k == 0:
                    cells += f'<td colspan="2" rowspan="3" class="lab sep" style="background:{hb(x)};color:#000000">{e(x["label"])}</td>'
                continue
            s = x['slots'][k] if k < len(x['slots']) else None
            cells += f'<td class="h" style="background:{hb(x)}">{s[0] if s else ""}</td><td class="h sep" style="background:{hb(x)}">{s[1] if s else ""}</td>'
        rows.append(f'<tr class="r-h{" last" if k == 2 else ""}">{cells}</tr>')

    rows.append('<tr class="r-tot">' + ''.join(
        f'<td colspan="2" class="sep" style="background:{bg(x)}">{fmt(x["counted"]) if x["counted"] else ""}</td>' for x in info) + '</tr>')

    def extra(x):
        parts = [f"{x['r']} repas" if x['r'] else '', f"{x['p']} dép." if x['p'] else '', f"{fmt(x['n'])} nuit" if x['n'] else '']
        return '<div class="ext3">' + ''.join(f'<span>{t}</span>' for t in parts) + '</div>'
    rows.append('<tr class="r-ext">' + ''.join(f'<td colspan="2" class="sep" style="background:{bg(x)}">{extra(x)}</td>' for x in info) + '</tr>')
    rows.append('<tr class="r-com">' + ''.join(
        f'<td colspan="2" class="sep" style="background:{bg(x)}">{("<span class=note>" + e(x["note"]) + "</span>") if x["note"] else ""}</td>' for x in info) + '</tr>')

    grid = ('<div class="gridwrap"><div class="wk"><span class="wkl">SEMAINE</span><span class="wkn">' + str(w['n']) +
            f'</span><span class="wkd">{e(w["range"])}</span></div>'
            '<table class="grid"><colgroup>' + '<col style="width:7.142857%">' * 14 + '</colgroup>' + ''.join(rows) + '</table></div>')

    def v(on, t):
        return f'<b>{t}</b>' if on else f'<i>{t}</i>'
    tot = f'''<div class="tot">
<div class="tt"><span>Total</span><b>{fmt(total)} h</b></div>
<div class="tg">
<span>HS 25 %</span>{v(hs25, fmt(hs25))}<span>Repas</span>{v(r, r)}
<span>HS 50 %</span>{v(hs50, fmt(hs50))}<span>Prime dép.</span>{v(p, p)}
<span>Nuit</span>{v(nuit, fmt(nuit))}<span>Récup</span>{v(recup, fmt(recup))}
<span>Dim./Férié</span>{v(dim, fmt(dim))}<span></span><i></i>
</div></div>'''
    return f'<section class="week">{grid}{tot}</section>'


CREME, ALT = '#FFFFFF', '#F3F3F3'
BLEU_T, BLEU_C = '#DCE7F3', '#F5F9FD'

css = f'''
@page {{ size: A4 landscape; margin: 0; }}
* {{ box-sizing: border-box; }}
html, body {{ margin: 0; background: #FFFFFF; }}
body {{ font-family: Inter, "Aptos Narrow", Arial, sans-serif; color: #000000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.page {{ width: 297mm; height: 210mm; padding: 6mm 8mm 5mm; display: flex; flex-direction: column; gap: 2.5mm; }}
header {{ display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 0.5mm solid {ENCRE}; padding-bottom: 1.5mm; }}
.idt {{ display: flex; align-items: center; gap: 3mm; }}
.logo {{ width: 9mm; height: 9mm; border: 0.3mm dashed #888; border-radius: 1.5mm; display: flex; align-items: center; justify-content: center; font-size: 6pt; color: #666; }}
.ent {{ font-size: 7.5pt; color: #5B616B; }}
h1 {{ margin: 0; font-size: 13pt; color: {ENCRE}; }}
.per {{ text-align: right; font-size: 10pt; font-weight: 700; color: {ENCRE}; }}
.per span {{ display: block; font-size: 7pt; font-weight: 400; color: #5B616B; }}
.weeks {{ flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 3mm; }}
.week {{ display: flex; gap: 3mm; align-items: flex-start; }}
.gridwrap {{ flex: 1; min-width: 0; display: grid; grid-template-columns: 16mm minmax(0, 1fr); border: 0.45mm solid {ENCRE}; border-radius: 2mm; overflow: hidden; }}
.wk {{ width: 16mm; flex-shrink: 0; background: {GRIS}; border-right: 0.35mm solid {ENCRE}; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }}
.wkl {{ font-size: 5.5pt; letter-spacing: .1em; color: #5B616B; }}
.wkn {{ font-size: 18pt; font-weight: 800; color: #000000; line-height: 1.05; }}
.wkd {{ font-size: 6.4pt; color: #3D424A; line-height: 1.2; margin-top: .4mm; padding: 0 .6mm; }}
table.grid {{ width: 100%; border-collapse: collapse; table-layout: fixed; }}
.grid th, .grid td {{ border-bottom: 0.15mm solid #D3D7DC; border-left: 0.15mm solid #E4E7EA; padding: 0 1mm; height: 5.2mm; font-size: 9.6pt; line-height: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; vertical-align: middle; }}
.grid tr > *:first-child {{ border-left: none; }}
.grid .sep {{ border-right: 0.25mm solid #9AA1A9; }}
.grid tr > .sep:last-child {{ border-right: none; }}
.r-jour th {{ height: 7.2mm; font-size: 10.4pt; font-weight: 700; color: #000000; border-right: 0.25mm solid #9AA1A9; border-bottom: 0.25mm solid #9AA1A9; }}
.r-jour th:last-child {{ border-right: none; }}
.r-jour th span {{ font-weight: 400; color: #000000; margin-left: 1.2mm; font-size: 7.4pt; }}
.r-sub td {{ height: 3mm; font-size: 6pt; color: #8A9099; text-transform: uppercase; letter-spacing: .04em; }}
.r-h td {{ font-variant-numeric: tabular-nums; font-size: 11pt; border-bottom-color: #EEF0F2; }}
.r-h.last td {{ border-bottom: 0.25mm solid #9AA1A9; }}
.grid td.lab {{ border-left: 0.25mm solid #9AA1A9; border-bottom: 0.25mm solid #9AA1A9; white-space: normal; line-height: 1.2; font-style: italic; font-size: 8.6pt; color: #000000; }}
.grid tr > td.lab:first-child {{ border-left: none; }}
.r-tot td {{ height: 7mm; font-weight: 700; font-size: 12pt; color: #000000; border-bottom: 0.25mm solid #9AA1A9; }}
.ext3 {{ display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); width: 100%; height: 5.6mm; }}
.ext3 span {{ font-size: 7.4pt; color: #000000; display: flex; align-items: center; justify-content: center; white-space: nowrap; border-left: 0.15mm solid #E4E7EA; }}
.ext3 span:first-child {{ border-left: none; }}
.ext {{ font-size: 8pt; color: #3D424A; line-height: 1.3; }}
.grid tr.r-ext td {{ height: 5.6mm; padding: 0; }}
.tag {{ display: inline-block; font-size: 7.4pt; font-weight: 700; padding: .25mm .9mm; border-radius: .8mm; margin: 0 .3mm; line-height: 1.1; }}
.tr, .tp, .tn {{ background: transparent; color: #2A2F35; box-shadow: none; border: 0.2mm solid #9AA1A9; }}


.r-com td {{ height: 5.8mm; white-space: normal; line-height: 1.15; padding: .4mm 1mm; border-bottom: none; }}
.note {{ font-style: italic; font-size: 8pt; color: #000000; }}
.tot {{ width: 50mm; flex-shrink: 0; border: 0.35mm solid #4B5058; border-radius: 2mm; overflow: hidden; background: {BLEU_C}; }}
.tt {{ background: {BLEU_T}; display: flex; justify-content: space-between; align-items: baseline; padding: 1mm 2mm; font-size: 8pt; font-weight: 700; color: #000000; border-bottom: 0.25mm solid #4B5058; }}
.tt b {{ font-size: 11.5pt; color: #000000; }}
.tg {{ display: grid; grid-template-columns: auto 1fr auto 1fr; column-gap: 1.6mm; row-gap: .8mm; padding: 1.4mm 2mm 1.6mm; font-size: 7.2pt; align-items: baseline; }}
.tg span {{ color: #2F3A45; }}
.tg b, .tg i {{ text-align: right; font-style: normal; }}
.tg b {{ font-weight: 700; color: #111; }}
.tg i {{ color: #8A9099; }}
'''

def one_page(ws, num, tot):
    return f'''<div class="page">
<header><div class="idt"><div class="logo">Logo</div><div><div class="ent">[Nom de l'entreprise]</div><h1>Feuille d'heures — Nathaniel Bernard</h1></div></div>
<div class="per">Semaines 43 à 47 · du 19 octobre au 22 novembre 2026<span>Page {num} / {tot} · exportée le 22/11/2026</span></div></header>
<div class="weeks">{"".join(block(w) for w in ws)}</div>
</div>'''

chunks = [weeks[i:i + 4] for i in range(0, len(weeks), 4)]
page = f'''<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>ClockUp – Feuille RH</title><style>{css}
.page {{ page-break-after: always; }}
.page:last-child {{ page-break-after: auto; }}
.weeks.solo {{ justify-content: flex-start; }}
</style></head>
<body>{"".join(one_page(c, n + 1, len(chunks)) for n, c in enumerate(chunks))}</body></html>'''
open(os.path.join(ICI, 'feuille_rh_modele.html'), 'w', encoding='utf-8').write(page)
print('ok')
