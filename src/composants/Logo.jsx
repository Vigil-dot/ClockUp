// Icône B « le cadran qui grimpe » + logo texte « Clock Up ».
export function Icone({ taille = 60 }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" rx="22" fill="#1C1F24" />
      <g transform="translate(0 -3)">
        <path className="icone-cadran" d="M50 23A30 30 0 1 0 80 53" fill="none" stroke="#F28C4E" strokeWidth="7" strokeLinecap="round" />
        <path className="icone-fleche" d="M80 39l-8 11h16z" fill="#F28C4E" />
        <g className="icone-aiguilles">
          <path d="M50 53V35" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          <path d="M50 53l11 7" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
        </g>
        <circle cx="50" cy="53" r="4.5" fill="#F28C4E" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <div className="logo">
      <Icone />
      <span className="logo-texte">
        Clock<span>Up</span>
      </span>
    </div>
  );
}
