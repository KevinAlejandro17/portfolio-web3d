/** Lightweight concept art: the WebGL renderer is only loaded after entry. */
export default function WorldIllustration() {
  return (
    <svg
      className="world-illustration"
      viewBox="0 0 640 600"
      role="img"
      aria-label="Maqueta conceptual de las cuatro zonas del mundo de Kevin"
    >
      <defs>
        <pattern
          id="grid"
          width="38"
          height="22"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-30)"
        >
          <path
            d="M38 0H0V22"
            fill="none"
            stroke="#9aaea4"
            strokeWidth="0.7"
            opacity=".25"
          />
        </pattern>
        <linearGradient id="pillar" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#9ab6a0" />
          <stop offset="1" stopColor="#5d8d7c" />
        </linearGradient>
        <g id="islet">
          <path d="M-78 0L-63 31 -17 62 32 50 69 28 78 0Z" fill="#a68d70"/>
          <path d="M-78 0L-63 31 -17 62 -31 26Z" fill="#876f59"/>
          <path d="M-78 0L-78 10 -31 37 30 37 78 10 78 0Z" fill="#c9b799"/>
          <path d="M-78 0L-31 -29 30 -29 78 0 30 29 -31 29Z" fill="#afc4a1"/>
        </g>
      </defs>
      <circle cx="329" cy="274" r="218" fill="#e6e8db" />
      <circle
        cx="329"
        cy="274"
        r="251"
        fill="none"
        stroke="#c2ccbe"
        strokeDasharray="3 9"
      />
      <ellipse
        cx="329"
        cy="492"
        rx="227"
        ry="35"
        fill="#203e35"
        opacity=".08"
      />
      <path d="M165 222L474 419M161 418L462 220" stroke="#738f83" strokeDasharray="4 6" fill="none"/>
      <g transform="translate(-42 -70)">
        <use href="#islet" x="209" y="297" />
      <path d="M140 298L214 255L278 292L203 336Z" fill="#f5f1e5" />
      <path d="M168 279V157L213 131L213 305Z" fill="url(#pillar)" />
      <path d="M213 131L252 154V282L213 305Z" fill="#568274" />
      <path d="M168 157L213 131L252 154L207 180Z" fill="#abc8ae" />
      <path d="M181 185L199 174V246L181 257Z" fill="#e4ecda" />
      </g>
      <g transform="translate(46 -46)">
        <use href="#islet" x="422" y="271" />
      <path d="M348 265L414 227L494 273L429 311Z" fill="#f5f1e5" />
      <path d="M366 250V177L402 156V271Z" fill="#8ba9c6" />
      <path d="M402 156L436 176V251L402 271Z" fill="#557799" />
      <path d="M366 177L402 156L436 176L400 197Z" fill="#b4cadb" />
      <path d="M430 279V224L459 207V296Z" fill="#8ba9c6" />
      <path d="M459 207L486 223V280L459 296Z" fill="#557799" />
      <path d="M430 224L459 207L486 223L457 240Z" fill="#b4cadb" />
      </g>
      <g transform="translate(320 311)">
        <use href="#islet" transform="scale(1.35)"/>
        <text y="-2" textAnchor="middle" fontSize="26" fill="#193b36" fontWeight="700">Kevin Abadia</text>
        <g transform="translate(0 28) rotate(25)">
          <path d="M0 -17L-32 12 -18 15 0 9 18 15 32 12Z" fill="#c65e38"/>
          <ellipse rx="10" ry="23" fill="#fff7db"/>
          <ellipse cy="-5" rx="7" ry="11" fill="#193b36"/>
        </g>
      </g>
      <g transform="translate(-54 37)">
        <use href="#islet" x="217" y="383" />
      <path d="M151 381L219 341L284 379L216 419Z" fill="#f5f1e5" />
      <ellipse
        cx="217"
        cy="350"
        rx="35"
        ry="47"
        fill="none"
        stroke="#b36e58"
        strokeWidth="19"
        transform="rotate(-30 217 350)"
      />
      <ellipse
        cx="214"
        cy="346"
        rx="35"
        ry="47"
        fill="none"
        stroke="#df9e80"
        strokeWidth="13"
        transform="rotate(-30 214 346)"
      />
      </g>
      <g transform="translate(51 34)">
        <use href="#islet" x="424" y="389" />
      <path d="M365 387L424 353L481 386L422 421Z" fill="#f5f1e5" />
      <path d="M384 373V328L421 306L421 394Z" fill="#debf78" />
      <path d="M421 306L461 329V371L421 394Z" fill="#bea25f" />
      <path d="M384 328L421 306L461 329L424 351Z" fill="#f1d899" />
      <path
        d="M399 334L423 347L447 334"
        fill="none"
        stroke="#806d42"
        strokeWidth="2"
      />
      </g>
      <g fill="#172d30" fontSize="12" letterSpacing="1">
        <text x="32" y="135">01 / Sobre mí</text>
        <text x="502" y="131">02 / Proyectos</text>
        <text x="19" y="351">03 / Habilidades</text>
        <text x="515" y="336">04 / Contacto</text>
      </g>
      <g fill="none" stroke="#72877a">
        <path d="M549 84V113M535 99H563" />
      </g>
      <circle cx="118" cy="97" r="8" fill="#dc916c" />
    </svg>
  );
}
