"""Récapitulatif ClockUp (page 2) — même style que la feuille d'heures validée le 19/11/2026."""
import html, sys, datetime, random
import os
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
from exemple_donnees import weeks, HAB, MONTHS, toh, night

V8, V6 = '#EDF8E8', '#D6F0CC'
GRIS = '#E8E8E8'
CREME, ALT = '#FFFFFF', '#F3F3F3'
BLEU_T, BLEU_C = '#DCE7F3', '#F5F9FD'
ENCRE = '#0E2841'
NOM = 'Nathaniel Bernard'
MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']


def fmt(x):
    t = f'{x:.2f}'.rstrip('0').rstrip('.')
    return t.replace('.', ',')


def e(s):
    return html.escape(s)


def week_totals(w):
    total = dim = nuit = r = p = 0
    for i, d in enumerate(w['days']):
        slots = d.get('s', [])
        worked = sum((toh(b) + (24 if toh(b) < toh(a) else 0)) - toh(a) for a, b in slots)
        n = sum(night(toh(a), toh(b)) for a, b in slots)
        counted = worked
        if d.get('ferie'):
            counted = HAB[i] if i < 5 else 0
            if worked:
                dim += worked
        elif d.get('cp'):
            counted = HAB[i]
        elif i == 6 and worked:
            dim += worked
        total += counted
        nuit += n
        r += d.get('r', 0)
        p += 1 if d.get('p') else 0
    return dict(total=total, hs25=min(max(total - 39, 0), 4), hs50=max(total - 43, 0), nuit=nuit, dim=dim,
                recup=max(39 - total, 0), r=r, p=p)


KEYS = [('hs25', 'HS 25 %', True), ('hs50', 'HS 50 %', True), ('nuit', 'Nuit', True), ('dim', 'Dim. / Férié', True),
        ('recup', 'Récup', True), ('r', 'Repas', False), ('p', 'Prime dép.', False)]


def val(v, hours):
    t = fmt(v) if hours else str(int(v))
    return f'<td class="{"on" if v else "off"}">{t}</td>'


# ---------- Partie haute : la période rendue (semaines 43 à 47)
per = []
for w in weeks:
    t = week_totals(w)
    per.append((w, t))
P = {k: sum(t[k] for _, t in per) for k in ['total'] + [k for k, _, _ in KEYS]}

rows_per = ''
for i, (w, t) in enumerate(per):
    rows_per += f'<tr><td class="lab">Semaine {w["n"]}</td><td class="dt">{e(w["range"])}</td>' + \
        ''.join(val(t[k], h) for k, _, h in KEYS) + '</tr>'
rows_per += '' and '<tr class="sum"><td class="lab">Total période</td><td class="dt">S43 à S47</td>' + \
    ''.join(val(P[k], h) for k, _, h in KEYS) + '</tr>'

# ---------- Partie basse : année 2026, de la semaine 1 à la dernière semaine rendue (47)
def iso_thursday(year, wk):
    j4 = datetime.date(year, 1, 4)
    monday1 = j4 - datetime.timedelta(days=j4.weekday())
    return monday1 + datetime.timedelta(weeks=wk - 1, days=3)


random.seed(7)
by_week = {}
for wk in range(1, 43):  # semaines d'exemple
    total = random.choice([35, 39, 39, 40, 40.5, 41, 41.75, 42.5, 43, 44.25])
    by_week[wk] = dict(total=total, hs25=min(max(total - 39, 0), 4), hs50=max(total - 43, 0),
                       nuit=random.choice([0, 0, 0, 0, 2, 2.5]), dim=random.choice([0, 0, 0, 0, 0, 4]),
                       recup=max(39 - total, 0), r=random.choice([3, 4, 4, 5]), p=random.choice([2, 3, 4, 5]))
for w, t in per:
    by_week[w['n']] = t
LAST = 47
def monday(wk):
    return iso_thursday(2026, wk) - datetime.timedelta(days=3)


periods = []
prev = 0
for m in range(1, 11):
    endwk = (datetime.date(2026, m, 22) - datetime.timedelta(days=7)).isocalendar()[1]
    periods.append((m, prev + 1, endwk))
    prev = endwk
periods.append((11, prev + 1, LAST))

Y = {k: 0 for k in [k for k, _, _ in KEYS]}
rows_year = ''
for m, a, b in periods:
    wks = range(a, b + 1)
    agg = {k: sum(by_week[w][k] for w in wks) for k, _, _ in KEYS}
    for k in Y:
        Y[k] += agg[k]
    d1, d2 = monday(a), monday(b) + datetime.timedelta(days=6)
    rows_year += f'<tr><td class="lab">{MOIS[m - 1]}</td><td class="dt">S{a} à S{b}</td><td class="dt">{d1:%d/%m} – {d2:%d/%m}</td>' + \
        ''.join(val(agg[k], h) for k, _, h in KEYS) + '</tr>'
rows_year += '' and f'<tr class="sum"><td class="lab">Total 2026</td><td class="dt">S1 à S{LAST}</td><td class="dt"></td>' + \
    ''.join(val(Y[k], h) for k, _, h in KEYS) + '</tr>'


def head_cells(labels):
    return ''.join(f'<th style="background:{V8 if i % 2 == 0 else V6}">{l}</th>' for i, l in enumerate(labels))


def total_block(title, sub, D, hours_total=None):
    def v(k, h):
        x = D[k]
        t = fmt(x) if h else str(int(x))
        return f'<b>{t}</b>' if x else f'<i>{t}</i>'
    big = f'<b>{fmt(hours_total)} h</b>' if hours_total is not None else ''
    return f'''<div class="totb">
<div class="tt"><span>{title}<small>{sub}</small></span>{big}</div>
<div class="tg">
<span>HS 25 %</span>{v('hs25', True)}<span>Repas</span>{v('r', False)}
<span>HS 50 %</span>{v('hs50', True)}<span>Prime dép.</span>{v('p', False)}
<span>Nuit</span>{v('nuit', True)}<span>Récup</span>{v('recup', True)}
<span>Dim. / Férié</span>{v('dim', True)}<span></span><i></i>
</div></div>'''


css = f'''
@page {{ size: A4 landscape; margin: 0; }}
* {{ box-sizing: border-box; }}
html, body {{ margin: 0; background: #FFFFFF; }}
body {{ font-family: Inter, Arial, sans-serif; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.page {{ width: 297mm; height: 210mm; padding: 6mm 8mm 5mm; display: flex; flex-direction: column; gap: 4.5mm; }}
header {{ display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 0.5mm solid {ENCRE}; padding-bottom: 1.5mm; }}
.idt {{ display: flex; align-items: center; gap: 3mm; }}
.logo {{ width: 9mm; height: 9mm; border: 0.3mm dashed #888; border-radius: 1.5mm; display: flex; align-items: center; justify-content: center; font-size: 6pt; color: #666; }}
.ent {{ font-size: 7.5pt; color: #5B616B; }}
h1 {{ margin: 0; font-size: 13pt; color: {ENCRE}; }}
.per {{ text-align: right; font-size: 10pt; font-weight: 700; color: {ENCRE}; }}
.per span {{ display: block; font-size: 7pt; font-weight: 400; color: #5B616B; }}
h2 {{ margin: 0 0 1.6mm; font-size: 10.5pt; font-weight: 700; color: #000; display: flex; align-items: baseline; gap: 2mm; }}
h2 small {{ font-size: 8pt; font-weight: 400; color: #5B616B; }}
.part {{ display: flex; gap: 4mm; align-items: flex-start; }}
.tablewrap {{ width: 200mm; border: 0.45mm solid {ENCRE}; border-radius: 2mm; overflow: hidden; }}
table {{ width: 100%; border-collapse: collapse; table-layout: fixed; font-variant-numeric: tabular-nums; }}
th {{ font-size: 8pt; font-weight: 700; height: 7.4mm; border-left: 0.25mm solid #9AA1A9; border-bottom: 0.25mm solid #9AA1A9; }}
th:first-child {{ border-left: none; background: {GRIS} !important; }}
td {{ background: {CREME}; height: 7mm; font-size: 9pt; text-align: center; border-left: 0.15mm solid #E4E7EA; border-bottom: 0.15mm solid #D3D7DC; white-space: nowrap; }}
td:first-child {{ border-left: none; }}
td.lab {{ text-align: left; padding-left: 2mm; font-weight: 700; background: {GRIS}; border-right: 0.35mm solid {ENCRE}; }}
td.dt {{ font-size: 7.6pt; color: #000; }}
td.tot {{ font-weight: 700; border-right: 0.25mm solid #9AA1A9; }}
td.on {{ font-weight: 700; }}
td.off {{ color: #A3A7AE; }}
tr.sum td {{ border-top: 0.35mm solid {ENCRE}; border-bottom: none; height: 7.6mm; background: #E9E9E9; }}
tr.sum td.lab {{ background: #D9D9D9; }}
tr:nth-child(odd):not(.sum) td:not(.lab) {{ background: {ALT}; }}
tr:last-child td {{ border-bottom: none; }}
.totb {{ flex: 1; border: 0.35mm solid #4B5058; border-radius: 2mm; overflow: hidden; background: {BLEU_C}; }}
.tt {{ background: {BLEU_T}; display: flex; justify-content: space-between; align-items: center; padding: 1.6mm 3mm; font-size: 10pt; font-weight: 700; border-bottom: 0.25mm solid #4B5058; }}
.tt small {{ display: block; font-size: 7pt; font-weight: 400; color: #3D424A; }}
.tt b {{ font-size: 14pt; }}
.tg {{ display: grid; grid-template-columns: auto 1fr auto 1fr; column-gap: 3mm; row-gap: 1.6mm; padding: 2.4mm 3mm 2.6mm; font-size: 9pt; align-items: baseline; }}
.tg b, .tg i {{ text-align: right; font-style: normal; }}
.tg b {{ font-weight: 700; }}
.tg i {{ color: #A3A7AE; }}
.note {{ font-size: 7pt; color: #5B616B; margin-top: 1.2mm; }}
.check {{ white-space: nowrap; justify-content: space-between; display: flex; gap: 6mm; align-items: center; font-size: 8.6pt; border: 0.25mm solid #9AA1A9; border-radius: 2mm; padding: 2mm 3mm; }}
.box {{ display: inline-block; width: 3.6mm; height: 3.6mm; border: 0.4mm solid #000; border-radius: .6mm; vertical-align: -0.6mm; margin-right: 1.6mm; }}
'''

hdr_per = head_cells(['Semaine', 'Dates'] + [l for _, l, _ in KEYS])
hdr_year = head_cells(['Mois de paie', 'Semaines', 'Du … au'] + [l for _, l, _ in KEYS])

page = f'''<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>ClockUp – Récapitulatif</title><style>{css}</style></head>
<body><div class="page">
<header><div class="idt"><div class="logo">Logo</div><div><div class="ent">[Nom de l'entreprise]</div><h1>Récapitulatif — {NOM}</h1></div></div>
<div class="per">Semaines 43 à 47 · du 19 octobre au 22 novembre 2026<span>Récapitulatif · exporté le 22/11/2026</span></div></header>

<section>
<h2>Période rendue <small>semaines 43 à 47</small></h2>
<div class="part">
<div class="tablewrap"><table><colgroup><col style="width:25mm"><col style="width:30mm">{'<col>' * 7}</colgroup>
<tr>{hdr_per}</tr>{rows_per}</table></div>
{total_block('Total période', 'semaines 43 à 47', P)}
</div>
</section>

<section>
<h2>Année 2026 <small>de la semaine 1 à la semaine 47 (dernière semaine rendue)</small></h2>
<div class="part">
<div class="tablewrap"><table><colgroup><col style="width:25mm"><col style="width:22mm"><col style="width:25mm">{'<col>' * 7}</colgroup>
<tr>{hdr_year}</tr>{rows_year}</table></div>
<div style="flex:1; display:flex; flex-direction:column; gap:3mm">
{total_block('Total année 2026', 'semaines 1 à 47', Y)}
</div>
</div>
<div class="note">Une ligne = une feuille rendue (même découpage que l'export). Chiffres d'exemple pour les semaines 1 à 42.</div>
</section>
</div></body></html>'''
open(os.path.join(ICI, 'recap_modele.html'), 'w', encoding='utf-8').write(page)
print('ok')
