/** Prénom et nom dans deux cases côte à côte. */
export function ChampsNom({ prenom, nom, onChange, autoFocus }) {
  return (
    <div className="deux-champs">
      <div className="champ">
        <label htmlFor="prenom">Prénom</label>
        <input
          id="prenom"
          type="text"
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="next"
          maxLength={30}
          autoFocus={autoFocus}
          value={prenom}
          onChange={(e) => onChange({ prenom: e.target.value, nom })}
        />
      </div>
      <div className="champ">
        <label htmlFor="nom">Nom</label>
        <input
          id="nom"
          type="text"
          autoComplete="family-name"
          autoCapitalize="words"
          enterKeyHint="next"
          maxLength={30}
          value={nom}
          onChange={(e) => onChange({ prenom, nom: e.target.value })}
        />
      </div>
    </div>
  );
}
