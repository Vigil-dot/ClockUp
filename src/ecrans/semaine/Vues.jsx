import { useLayoutEffect, useRef, useState } from 'react';
import { JOURS, JOURS_COURTS, libelleDates, numeroJour } from '../../calcul/dates.js';
import { afficherTotal } from '../../calcul/temps.js';
import { Feuille } from '../../composants/Feuille.jsx';
import { Coche, Couverts, Croix, Deroule, Imprimante, Lune, Personne, Poubelle, Precedent, Reglages, Suivant, Voiture } from '../../composants/icones.jsx';
import { affichageJour, compteurs } from './affichage.js';

/**
 * 20 « Chiffres qui basculent » : chaque caractère est un bloc ; quand il change, il bascule (re-création par la clé).
 */
export function Bascule({ texte }) {
  return (
    <span className="bascule" aria-label={texte}>
      {[...texte].map((c, i) => (
        <span key={`${i}-${c}`} className="bascule-car" aria-hidden="true">
          {c === ' ' ? '\u00a0' : c}
        </span>
      ))}
    </span>
  );
}

/** Titre « Semaine N ▾ » + dates : un appui ouvre le choix de la semaine. */
function TitreSemaine({ semaine, onChoisir, enLigne = false, rendue = false }) {
  return (
    <button type="button" className={`titre-semaine${enLigne ? ' en-ligne' : ''}`} onClick={onChoisir} aria-label={`Semaine ${semaine.numero}, choisir une autre semaine`}>
      <strong>
        Semaine {semaine.numero}
        <Deroule />
      </strong>
      <span>
        {libelleDates(semaine)}
        {rendue && (
          <span className="rendue-titre" title="Semaine rendue" aria-label="Semaine rendue">
            <Coche taille={12} />
          </span>
        )}
      </span>
    </button>
  );
}

function Fleche({ sens, onClick, petite }) {
  return (
    <button type="button" className={`bouton-fleche${petite ? ' petite' : ''}`} aria-label={sens < 0 ? 'Semaine précédente' : 'Semaine suivante'} onClick={onClick}>
      {sens < 0 ? <Precedent /> : <Suivant />}
    </button>
  );
}

/** Heure sans le zéro devant, mais calée comme s'il y était (zéro invisible). */
function Heure({ valeur, className }) {
  const zero = valeur.startsWith('0');
  return (
    <span className={className}>
      {zero && <span className="zero-cache">0</span>}
      {zero ? valeur.slice(1) : valeur}
    </span>
  );
}

const valeur = (c) => <b className={c.acquis ? 'acquis' : c.enCours ? '' : 'nul'}>{c.texte}</b>;


/** Valeurs courtes des pastilles de la carte du jour (l'icône dit de quoi il s'agit). */
const PETITE = {
  repas: (t) => [<Couverts key="i" taille={12} />, t.replace('Repas ', '')],
  prime: () => [<Voiture key="i" taille={12} />, '✓'],
  nuit: (t) => [<Lune key="i" taille={11} />, t.replace('Nuit ', '')],
  dim: (t) => [<span key="i" className="tuile-lettre">D/F</span>, t.split(' ')[1]], // même libellé partout (dimanche ou férié)
};

/**
 * Pastilles de la carte du jour : petit bandeau de couleur collé juste sous le bord haut
 * (un segment par pastille présente), les valeurs dessous ; la note du jour vient en bas du bloc.
 */
function BandeauPastilles({ infos }) {
  const liste = infos;
  if (!liste.length) return <span />;
  return (
    <span className="bandeau-pastilles">
      {liste.map((i) => {
        const [icone, valeur] = PETITE[i.cle](i.texte);
        return (
          <span key={i.cle} className="segment" title={i.texte}>
            <span className={`segment-couleur pastille-${i.cle}`}>{icone}</span>
            <b>{valeur}</b>
          </span>
        );
      })}
    </span>
  );
}

/** Libellés très courts pour la barre du total en vue horizontale. */
const COURT = { compl: 'Compl.', hs25: 'HS 25%', hs50: 'HS 50%', dim: 'Dim/F.', nuit: 'Nuit', repas: 'Repas', primes: 'Prim.', recup: 'Récup' };

/** Fenêtre centrée (fond flou) : total de la semaine et compteurs (liste sobre 2 colonnes). */
export function FenetreTotal({ calcul, onFermer, auDessus = false }) {
  const liste = compteurs(calcul);
  const ordonnes = [...liste.filter((c) => c.cle !== 'recup'), liste.find((c) => c.cle === 'recup')];
  const total = afficherTotal(calcul.totaux.total);
  return (
    <Feuille onFermer={onFermer} etiquette="Total semaine" className="feuille-total" centree auDessus={auDessus}>
      <div className="entete-total">
        <div>
          <strong>Total semaine</strong>
          <span>
            Semaine {calcul.semaine.numero} · {libelleDates(calcul.semaine)}
          </span>
        </div>
        <button type="button" className="bouton-rond" aria-label="Fermer" onClick={onFermer}>
          <Croix />
        </button>
      </div>
      <div className="total-fiche">
        <span>Heures de la semaine</span>
        <div>
          <strong><Bascule texte={total} /></strong>
        </div>
      </div>
      <div className="liste-compteurs carte-liste">
        {ordonnes.map((c) => (
          <div key={c.cle} className={c.acquis ? '' : 'nul'}>
            <span>{c.libelle}</span>
            {valeur(c)}
          </div>
        ))}
      </div>
    </Feuille>
  );
}

/** Total de la semaine : barre en bas ; un appui ouvre le détail dans une fenêtre centrée (fond flou). */
function TotalSemaine({ calcul, ouvertDepart = false, refBarre, enLigne = false }) {
  const [ouvert, setOuvert] = useState(ouvertDepart);
  const liste = compteurs(calcul);
  // La récup se place en dernier.
  const ordonnes = [...liste.filter((c) => c.cle !== 'recup'), liste.find((c) => c.cle === 'recup')];
  const total = afficherTotal(calcul.totaux.total); // « 47 h » en heures décimales
  return (
    <section className="totaux-semaine" aria-label="Totaux de la semaine">
      <button ref={refBarre} type="button" className="total-fiche total-volet" onClick={() => setOuvert(true)}>
        <span>{enLigne ? 'Total' : 'Total semaine'}</span>
        {enLigne && (
          <span className="resume-compteurs">
            {ordonnes.map((c) => (
              <span key={c.cle}>
                {COURT[c.cle] ?? c.court} {valeur(c)}
              </span>
            ))}
          </span>
        )}
        <div>
          <strong><Bascule texte={total} /></strong>
          <span className="chevron" aria-hidden="true">
            <Suivant />
          </span>
        </div>
      </button>
      {ouvert && <FenetreTotal calcul={calcul} onFermer={() => setOuvert(false)} />}
    </section>
  );
}

// ---------------------------------------------------------------- Menu rapide (appui long, version C du 20/11/2026)

const Copier = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M4 16V6a2 2 0 0 1 2-2h10" />
  </svg>
);
const Coller = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="6" y="5" width="12" height="16" rx="2" />
    <path d="M9 3h6v4H9z" />
  </svg>
);

/** Appui long (0,5 s sans bouger) : renvoie les gestionnaires à poser sur la carte et un test « appui long en cours ». */
function useAppuiLong(onLong) {
  const minuterie = useRef(null);
  const depart = useRef(null);
  const declenche = useRef(false);
  const annuler = () => {
    clearTimeout(minuterie.current);
    minuterie.current = null;
  };
  return {
    gestes: {
      onPointerDown: (e) => {
        declenche.current = false;
        depart.current = { x: e.clientX, y: e.clientY };
        annuler();
        minuterie.current = setTimeout(() => {
          declenche.current = true;
          navigator.vibrate?.(12);
          onLong();
        }, 500);
      },
      onPointerMove: (e) => {
        if (depart.current && Math.hypot(e.clientX - depart.current.x, e.clientY - depart.current.y) > 10) annuler();
      },
      onPointerUp: annuler,
      onPointerCancel: annuler,
      onPointerLeave: annuler,
      onContextMenu: (e) => e.preventDefault(),
    },
    // Le « clic » qui suit un appui long ne doit pas ouvrir la fiche du jour.
    clicApresAppuiLong: () => {
      const oui = declenche.current;
      declenche.current = false;
      return oui;
    },
  };
}

/** La carte retournée : rangée d'actions à la place des horaires. */
function ActionsJour({ cle, libelle, actions, onFermer }) {
  const faire = (quoi) => {
    onFermer();
    actions.rapide(cle, quoi);
  };
  const boutons = [
    ['habituel', 'Habituel', <Coche key="i" taille={17} />, 'princ'],
    ['conge', 'Congé', <i key="i" className="point point-conge" />, ''],
    ['maladie', 'Maladie', <i key="i" className="point point-maladie" />, ''],
    ['copier', 'Copier', <Copier key="i" />, ''],
    ...(actions.copie ? [['coller', 'Coller', <Coller key="i" />, '']] : []),
    ['effacer', 'Effacer', <Poubelle key="i" taille={17} />, 'rouge'],
  ];
  return (
    <div className="jour jour-actions" role="toolbar" aria-label={`${libelle} : actions rapides`}>
      {boutons.map(([quoi, texte, icone, classe]) => (
        <button key={quoi} type="button" className={`action-rapide ${classe}`} onClick={() => faire(quoi)}>
          {icone}
          <span>{texte}</span>
        </button>
      ))}
      <button type="button" className="action-fermer" aria-label="Fermer le menu" onClick={onFermer}>
        <Croix taille={16} />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- Vertical (écran 1)

/**
 * Hauteur d'une carte de jour pour que la semaine tienne dans l'écran (appli installée) :
 * place restante entre le haut de la liste et la barre « Total semaine », partagée en 7.
 */
function useHauteurJour(refListe, refBarre, refCorps) {
  const [hauteur, setHauteur] = useState(null);
  useLayoutEffect(() => {
    const calculer = () => {
      const liste = refListe.current;
      const barre = refBarre.current;
      const corps = refCorps.current;
      if (!liste || !barre || !corps) return;
      const haut = liste.getBoundingClientRect().top + window.scrollY;
      const style = getComputedStyle(corps);
      const bas = parseFloat(style.paddingBottom) || 0;
      const ecart = parseFloat(style.rowGap) || 14;
      const espacement = parseFloat(getComputedStyle(liste).rowGap) || 8;
      const dispo = window.innerHeight - haut - ecart - barre.offsetHeight - bas;
      setHauteur(Math.max(76, Math.floor((dispo - 6 * espacement) / 7)));
    };
    calculer();
    window.addEventListener('resize', calculer);
    return () => window.removeEventListener('resize', calculer);
  }, [refListe, refBarre, refCorps]);
  return hauteur;
}

export function VueVerticale({ calcul, aujourdhui, actions, totalOuvert, rendue, chargement = false, menuDepart = null }) {
  const { semaine, jours } = calcul;
  const refListe = useRef(null);
  const refBarre = useRef(null);
  const refCorps = useRef(null);
  const hauteurJour = useHauteurJour(refListe, refBarre, refCorps);
  const [menuJour, setMenuJour] = useState(menuDepart); // jour dont la carte est retournée (appui long)
  const choisiParAppui = useRef(null);
  const appui = useAppuiLong(() => setMenuJour(choisiParAppui.current));
  return (
    <main className="semaine-v">
      <header className="semaine-entete entete-ligne">
        <div className="navigation-semaine">
          <Fleche sens={-1} onClick={actions.precedente} petite />
          <TitreSemaine semaine={semaine} onChoisir={actions.choisir} rendue={rendue} />
          <Fleche sens={1} onClick={actions.suivante} petite />
        </div>
        <div className="boutons-haut">
          <button type="button" className="bouton-carre" aria-label="Mon compte" onClick={actions.compte}>
            <Personne />
          </button>
          <button type="button" className="bouton-carre" aria-label="Paramètres" onClick={actions.parametres}>
            <Reglages />
          </button>
        </div>
      </header>

      <div className="semaine-corps" ref={refCorps}>
        <div className="bulles-actions">
          <button type="button" className="bulle bulle-normale" onClick={actions.normale}>
            Semaine normale
          </button>
          <button type="button" className="bulle bulle-export" onClick={actions.exporter}>
            <Imprimante taille={16} />
            Ma feuille
          </button>
        </div>

        <div
          className={`liste-jours${chargement ? ' chargement' : ''}${rendue ? ' semaine-rendue' : ''}`}
          ref={refListe}
          style={hauteurJour ? { '--h-jour': `${hauteurJour}px` } : undefined}
        >
          {jours.map((d) => {
            const a = affichageJour(d);
            const vide = a.genre === 'vide' && !a.note;
            const libelle = `${JOURS[d.jour - 1]} ${numeroJour(d.cle)}`;
            const contenu = (
              <>
                <span className="jour-date">
                  <small>{JOURS_COURTS[d.jour - 1].toUpperCase()}</small>
                  <b>{numeroJour(d.cle)}</b>
                </span>
                {/* 3 zones fixes, identiques chaque jour : créneaux | pastilles | total */}
                <span className="jour-zones">
                  <span className={`zone-creneaux n${a.creneaux.length}`}>
                    {vide && (
                      <button
                        type="button"
                        className="bulle-ajout"
                        onClick={(e) => {
                          e.stopPropagation();
                          actions.ajouterHoraire(d.cle);
                        }}
                      >
                        Ajouter horaire
                      </button>
                    )}
                    {a.etiquette && <span className="jour-etiquette">{a.etiquette}</span>}
                    {a.creneaux.map((c) => (
                      <span key={c} className="jour-creneau">
                        <Heure className="h-debut" valeur={c.split('–')[0]} />
                        <span className="tiret">–</span>
                        <Heure className="h-fin" valeur={c.split('–')[1]} />
                      </span>
                    ))}
                    {a.sousTitre && <span className="jour-info">{a.sousTitre}</span>}
                  </span>
                  <span className="zone-pastilles">
                    {vide && (
                      <button
                        type="button"
                        className="bulle-ajout"
                        onClick={(e) => {
                          e.stopPropagation();
                          actions.saisir(d.cle);
                        }}
                      >
                        Détails
                      </button>
                    )}
                    {!vide && <BandeauPastilles infos={a.infos} />}
                    {a.note && (
                      <span className="jour-note">
                        <span>{a.note}</span>
                      </span>
                    )}
                  </span>
                  <span className="zone-total">
                    {vide && d.habituel > 0 && (
                      <button
                        type="button"
                        className="bulle-ajout bulle-habituel"
                        title="Remplir avec les horaires habituels"
                        onClick={(e) => {
                          e.stopPropagation();
                          actions.habituel(d.cle);
                        }}
                      >
                        Auto
                      </button>
                    )}
                    {a.total}
                    {a.compteSeul && <small>Noté pour comptage</small>}
                  </span>
                </span>
              </>
            );
            const classe = `jour jour-${vide ? 'vide' : a.genre}${d.cle === aujourdhui ? ' aujourdhui' : ''}`;
            if (menuJour === d.cle) {
              return <ActionsJour key={d.cle} cle={d.cle} libelle={libelle} actions={actions} onFermer={() => setMenuJour(null)} />;
            }
            const gestes = {
              ...appui.gestes,
              onPointerDown: (e) => {
                choisiParAppui.current = d.cle;
                appui.gestes.onPointerDown(e);
              },
            };
            const ouvrir = () => {
              if (appui.clicApresAppuiLong()) return;
              setMenuJour(null);
              actions.saisir(d.cle);
            };
            // Jour vide : la carte contient la bulle « Ajouter horaire » (un bouton ne peut pas en contenir un autre).
            return vide ? (
              <div
                key={d.cle}
                className={classe}
                role="button"
                tabIndex={0}
                aria-label={`${libelle}, rien de saisi`}
                {...gestes}
                onClick={ouvrir}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && actions.saisir(d.cle)}
              >
                {contenu}
              </div>
            ) : (
              <button key={d.cle} type="button" className={classe} {...gestes} onClick={ouvrir}>
                {contenu}
              </button>
            );
          })}
        </div>

        <TotalSemaine calcul={calcul} ouvertDepart={totalOuvert} refBarre={refBarre} />
      </div>
    </main>
  );
}

// ---------------------------------------------------------------- Horizontal (écran 12)

export function VueHorizontale({ calcul, aujourdhui, actions, rendue }) {
  const { semaine, jours } = calcul;
  return (
    <main className="semaine-h">
      <header className="semaine-h-entete">
        <div className="navigation-semaine">
          <Fleche sens={-1} onClick={actions.precedente} petite />
          <TitreSemaine semaine={semaine} onChoisir={actions.choisir} enLigne rendue={rendue} />
          <Fleche sens={1} onClick={actions.suivante} petite />
        </div>
        <span className="espace" />
        <button type="button" className="bulle bulle-normale" onClick={actions.normale}>
          Semaine normale
        </button>
        <button type="button" className="bulle bulle-export" onClick={actions.exporter}>
          <Imprimante taille={16} />
          Ma feuille
        </button>
        <button type="button" className="bouton-carre" aria-label="Mon compte" onClick={actions.compte}>
          <Personne />
        </button>
        <button type="button" className="bouton-carre" aria-label="Paramètres" onClick={actions.parametres}>
          <Reglages />
        </button>
      </header>

      <div className="colonnes-jours">
        {jours.map((d) => {
          const a = affichageJour(d);
          const vide = a.genre === 'vide' && !a.note;
          return (
            <button
              key={d.cle}
              type="button"
              className={`colonne-jour jour-${vide ? 'vide' : a.genre}${d.cle === aujourdhui ? ' aujourdhui' : ''}`}
              onClick={() => actions.saisir(d.cle)}
            >
              <span className="colonne-tete">
                <small>{JOURS_COURTS[d.jour - 1].toUpperCase()}</small>
                <b>{numeroJour(d.cle)}</b>
              </span>
              {vide ? (
                <span className="colonne-vide">
                  <span
                    role="button"
                    tabIndex={0}
                    className="bulle-ajout"
                    onClick={(e) => {
                      e.stopPropagation();
                      actions.ajouterHoraire(d.cle);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        actions.ajouterHoraire(d.cle);
                      }
                    }}
                  >
                    Ajouter horaire
                  </span>
                  <span
                    role="button"
                    tabIndex={0}
                    className="bulle-ajout"
                    onClick={(e) => {
                      e.stopPropagation();
                      actions.saisir(d.cle);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        actions.saisir(d.cle);
                      }
                    }}
                  >
                    Détails
                  </span>
                  {d.habituel > 0 && (
                  <span
                      role="button"
                      tabIndex={0}
                      className="bulle-ajout"
                      onClick={(e) => {
                        e.stopPropagation();
                        actions.habituel(d.cle);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          actions.habituel(d.cle);
                        }
                      }}
                    >
                      Auto
                    </span>
                  )}
                </span>
              ) : (
                <span className="colonne-corps">
                  {a.etiquette && <span className="jour-etiquette">{a.etiquette}</span>}
                  {a.creneaux.length > 0 && (
                    <span className="colonne-creneaux">
                      {a.creneaux.map((c) => (
                        <span key={c} className="jour-creneau">
                          <Heure className="h-debut" valeur={c.split('–')[0]} />
                          <span className="tiret">–</span>
                          <Heure className="h-fin" valeur={c.split('–')[1]} />
                        </span>
                      ))}
                    </span>
                  )}
                  {a.sousTitre && <span className="jour-info">{a.sousTitre}</span>}
                  <BandeauPastilles infos={a.infos} />
                  {a.note && <span className="colonne-note">{a.note}</span>}
                  <span className="colonne-total">
                    {a.total}
                    {a.compteSeul && <small>Noté pour comptage</small>}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      <TotalSemaine calcul={calcul} enLigne />
    </main>
  );
}
