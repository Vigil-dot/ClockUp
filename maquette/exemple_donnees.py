"""Données d'exemple (semaines 43 à 47) partagées par les générateurs de modèles ClockUp."""
import html

HAB = [8.75, 8.75, 8.75, 8.75, 4, 0, 0]
DN = ['LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM']
N = [('08:30', '12:30'), ('13:15', '18:00')]
F = [('08:30', '12:30')]
MONTHS = {10: 31, 11: 30}

# Couleurs reprises du thème de l'Excel
VERT1, VERT2 = '#D9F2D0', '#B4E5A2'        # en-têtes des jours (vert, éclairci 80 % / 60 %)
ORANGE1, ORANGE2 = '#FBE3D6', '#F6C6AD'    # libellés de lignes (orange)
VIOLET = '#F2CFEE'                          # dimanche / férié
BLEU1, BLEU2 = '#C1E5F5', '#83CBEB'        # bloc des totaux
BLEU_NUM = '#0F9ED5'                        # numéro de semaine
GRIS = '#E8E8E8'                            # case du numéro de semaine
POURPRE = '#7030A0'                         # total d'heures
ENCRE = '#0E2841'                           # bleu nuit (bordures, titres)


def W(n, rng, start, days):
    return dict(n=n, range=rng, start=start, days=days)


weeks = [
    W(43, '19 – 25 oct.', (19, 10), [
        dict(s=N, r=1), dict(s=N, r=1, p=1), dict(s=N, r=1), dict(s=[('08:30', '12:30'), ('13:15', '19:00')], r=1, p=1), dict(s=F), {}, {}]),
    W(44, '26 oct. – 1er nov.', (26, 10), [
        dict(s=N, r=1, p=1, note='Chantier Nancy – cuisine'), dict(s=[('08:30', '12:30'), ('13:15', '20:00')], r=1, p=1, note='Fin de pose, client absent'),
        dict(s=N, r=1, p=1, note='Chantier Toul – salle de bain'), dict(s=N, r=1, p=1, note='Attente livraison matériel'),
        dict(s=F, r=1, p=1, note='Rangement dépôt'), dict(s=[('08:00', '12:00')], r=1, note='Rattrapage retard Toul'), dict(ferie='Toussaint')]),
    W(45, '2 – 8 nov.', (2, 11), [dict(s=N, r=1, p=1), dict(s=N, r=1, p=1), dict(s=N, r=1, p=1), dict(s=N, r=1, p=1), {}, {}, {}]),
    W(46, '9 – 15 nov.', (9, 11), [
        dict(s=N, r=1), dict(s=N, r=1, p=1), dict(ferie='Armistice'), dict(s=[('08:30', '12:30'), ('13:15', '19:00')], r=1, p=1, note='Livraison en retard'), dict(s=F), {}, {}]),
    W(47, '16 – 22 nov.', (16, 11), [
        dict(cp=True), dict(s=N, r=1, p=1), dict(s=[('08:30', '12:30'), ('13:15', '18:00'), ('21:00', '23:00')], r=1, p=1, note='Dépannage client le soir'),
        dict(s=N, r=1, p=1), dict(s=F), {}, dict(s=[('08:00', '12:00')])]),
]


def toh(s):
    h, m = map(int, s.split(':'))
    return h + m / 60


def fmt(x):
    h = int(x + 1e-9)
    m = round((x - h) * 60)
    return f'{h}h{m:02d}'


def night(a, b):
    e = b + 24 if b < a else b
    n, t = 0, a
    while t < e - 1e-9:
        if (t % 24) >= 21 or (t % 24) < 6:
            n += 0.25
        t += 0.25
    return n


