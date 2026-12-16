// A deterministic illustration keeps the example portfolio independent of external assets.
function Pines({ count, start, end, base, slope, height, color }) {
  return <g fill={color}>{Array.from({ length: count }, (_, i) => {
    const x = i / count;
    const size = height * (0.5 + 0.45 * Math.sin(i * 42) + 0.15 * Math.cos(i * 13));
    return <path key={i} transform={`translate(${start + x * (end - start)} ${base + slope * x}) scale(${size / 100})`}
      d="M0-100 -9-67 -5-69 -15-42 -8-45 -22-12 -3-15 -3 14 3 14 3-15 22-12 8-45 15-42 5-69 9-67Z"/>;
  })}</g>;
}

export function Landscape() {
  return <svg className="landscape" viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stopColor="#90bdc2"/><stop offset=".45" stopColor="#ffdfac"/><stop offset="1" stopColor="#f59672"/>
      </linearGradient>
      <linearGradient id="lake" x2=".1" y2="1">
        <stop stopColor="#fce8b7"/><stop offset="1" stopColor="#73b4ab"/>
      </linearGradient>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/></filter>
    </defs>
    <path fill="url(#sky)" d="M0 0h600v420H0z"/>
    <circle cx="346" cy="142" r="78" fill="#fff5c8"/>
    <g fill="#fff4d4" opacity=".7">
      <path d="M-10 84q92-40 161-11t120 13l-111 6zM365 111q68-8 114-28t142-3v25z"/>
      <path d="M90 123q77-8 103-5l106 7zM382 54l60-12 90 8z"/>
    </g>
    <path fill="#91a5a1" d="M0 111 96 155 172 107 206 143 221 136 304 194 382 151 407 159 516 85 600 128V325H0Z"/>
    <path fill="#d6d6bc" d="m118 141 54-34 34 36-30-16-9 8-4-10zm321-3 77-53 47 25-48-10-31 29 6-18z"/>
    <path fill="#608e89" d="M0 120 98 189 139 170 236 215 308 197 377 214 520 149 600 121V320H0Z"/>
    <path fill="#407877" d="M0 143Q200 248 309 255Q459 220 600 154V296H0Z"/>
    <path fill="url(#lake)" d="M0 260H600V420H0Z"/>
    <path fill="#245d59" d="M0 206 265 266 331 271 0 287ZM600 192 409 259 352 264 600 280Z"/>
    <Pines count={68} start={0} end={238} base={209} slope={54} height={52} color="#245d59"/>
    <Pines count={48} start={405} end={600} base={261} slope={-64} height={58} color="#245d59"/>
    <path fill="#fff4c9" d="m291 277 87-2-28 4 75 3-140 1 43-4zm-62 21 135-4 60 3zm87 15 80-2-9 4zm-80 18 122-4-38 6z"/>
    <path fill="#114542" d="M0 248 191 317 306 343 0 352ZM600 263 431 347 348 361 600 395Z"/>
    <Pines count={37} start={0} end={206} base={255} slope={72} height={118} color="#114542"/>
    <Pines count={30} start={424} end={610} base={350} slope={-78} height={143} color="#114542"/>
    <path fill="#082f31" d="M0 301Q143 329 320 421H0ZM600 303Q459 365 296 420H600Z"/>
    <Pines count={20} start={0} end={155} base={318} slope={64} height={194} color="#082f31"/>
    <Pines count={18} start={472} end={600} base={393} slope={-71} height={235} color="#082f31"/>
    <path stroke="#253f42" strokeWidth="3" fill="none" d="M227 75q12 0 18 9 4-11 16-14m-52 31q8-1 12 6 5-8 12-9m40-49q8 0 12 7 5-10 14-10"/>
    <path filter="url(#grain)" opacity=".13" d="M0 0h600v420H0z"/>
  </svg>;
}
