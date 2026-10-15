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
      <path
        d="M63 331L318 183L579 334L324 485Z"
        fill="#d8d1bd"
        stroke="#8c9e91"
      />
      <path
        d="M63 331V359L324 512V485ZM324 485V512L579 361V334Z"
        fill="#b6bca8"
        stroke="#8c9e91"
      />
      <path d="M63 331L318 183L579 334L324 485Z" fill="url(#grid)" />
      <path
        d="M88 331L319 198L554 334M324 468V485"
        fill="none"
        stroke="#f7f4e9"
        strokeWidth="4"
      />
      <path
        d="M182 263L444 413M186 412L443 263"
        fill="none"
        stroke="#f7f4e9"
        strokeWidth="13"
      />
      <path d="M140 298L214 255L278 292L203 336Z" fill="#f5f1e5" />
      <path d="M168 279V157L213 131L213 305Z" fill="url(#pillar)" />
      <path d="M213 131L252 154V282L213 305Z" fill="#568274" />
      <path d="M168 157L213 131L252 154L207 180Z" fill="#abc8ae" />
      <path d="M181 185L199 174V246L181 257Z" fill="#e4ecda" />
      <path d="M348 265L414 227L494 273L429 311Z" fill="#f5f1e5" />
      <path d="M366 250V177L402 156V271Z" fill="#8ba9c6" />
      <path d="M402 156L436 176V251L402 271Z" fill="#557799" />
      <path d="M366 177L402 156L436 176L400 197Z" fill="#b4cadb" />
      <path d="M430 279V224L459 207V296Z" fill="#8ba9c6" />
      <path d="M459 207L486 223V280L459 296Z" fill="#557799" />
      <path d="M430 224L459 207L486 223L457 240Z" fill="#b4cadb" />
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
      <circle cx="318" cy="332" r="24" fill="#b6c6ae" />
      <circle cx="318" cy="332" r="10" fill="#f4f0e6" />
      <g fill="#172d30" fontSize="11" letterSpacing="2">
        <text x="80" y="161">
          01 / ABOUT
        </text>
        <text x="448" y="143">
          02 / PROJECTS
        </text>
        <text x="30" y="421">
          03 / SKILLS
        </text>
        <text x="472" y="445">
          04 / CONTACT
        </text>
      </g>
      <g fill="none" stroke="#72877a">
        <path d="M154 166L168 175M457 153L422 175M115 417L170 389M486 428L452 404" />
        <path d="M549 84V113M535 99H563" />
      </g>
      <circle cx="118" cy="97" r="8" fill="#dc916c" />
    </svg>
  );
}
