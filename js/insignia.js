/* Zeichnet Dienstgradabzeichen (Kragenspiegel & Feldanzug) und Barette als SVG.
   Nachgezeichnet nach den Abbildungen auf bundesheer.at – stilisiert. */

const GOLD = '#d9ab2e', GOLD_D = '#9c7414', SILVER = '#dfe3e6', SILVER_D = '#8e969b', RED = '#d1202a';

// Gemeinsame Definitionen (einmal ins Dokument eingefügt)
const SVG_DEFS = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f3d36b"/><stop offset=".5" stop-color="${GOLD}"/><stop offset="1" stop-color="#a87b16"/>
    </linearGradient>
    <linearGradient id="gSilver" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="${SILVER}"/><stop offset="1" stop-color="#9aa2a7"/>
    </linearGradient>
    <pattern id="pGold" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <rect width="6" height="6" fill="url(#gGold)"/><line x1="0" y1="0" x2="0" y2="6" stroke="${GOLD_D}" stroke-width="1.4" opacity=".55"/>
    </pattern>
    <pattern id="pSilverZ" width="16" height="22" patternUnits="userSpaceOnUse">
      <rect width="16" height="22" fill="url(#gSilver)"/>
      <polyline points="0,15 8,7 16,15" fill="none" stroke="${SILVER_D}" stroke-width="1.4"/>
    </pattern>
    <pattern id="pGoldZ" width="16" height="22" patternUnits="userSpaceOnUse">
      <rect width="16" height="22" fill="url(#gGold)"/>
      <polyline points="0,15 8,7 16,15" fill="none" stroke="${GOLD_D}" stroke-width="1.4"/>
    </pattern>
    <clipPath id="cKragen" clipPathUnits="userSpaceOnUse"><path d="M8,50 L50,6 L92,50 L92,128 Q92,134 86,134 L14,134 Q8,134 8,128 Z"/></clipPath>
    <clipPath id="cFeld" clipPathUnits="userSpaceOnUse"><path d="M20,38 L50,12 L80,38 L80,88 L20,88 Z"/></clipPath>
  </defs>
</svg>`;

const KRAGEN_PATH = 'M8,50 L50,6 L92,50 L92,128 Q92,134 86,134 L14,134 Q8,134 8,128 Z';
const FELD_PATH = 'M20,38 L50,12 L80,38 L80,88 L20,88 Z';

function star6(cx, cy, r, fill, stroke) {
  let d = '';
  for (let i = 0; i < 12; i++) {
    const ang = -Math.PI / 2 + i * Math.PI / 6;
    const rr = i % 2 === 0 ? r : r * 0.42;
    d += (i ? 'L' : 'M') + (cx + rr * Math.cos(ang)).toFixed(2) + ',' + (cy + rr * Math.sin(ang)).toFixed(2);
  }
  return `<path d="${d}Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8" stroke-linejoin="round"/>` +
         `<circle cx="${cx}" cy="${cy}" r="${(r * 0.18).toFixed(2)}" fill="${stroke}" opacity=".5"/>`;
}

function stars(pos, r, metal) {
  const fill = metal === 'gold' ? 'url(#gGold)' : 'url(#gSilver)';
  const stroke = metal === 'gold' ? GOLD_D : SILVER_D;
  return pos.map(([x, y]) => star6(x, y, r, fill, stroke)).join('');
}

function wreath(cx, cy, R, color) {
  let s = '';
  // phi: 0° = unten, 180° = oben; Kranz oben offen
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const phi = 28 + i * 17;
      const p = phi * Math.PI / 180;
      const x = cx + side * R * Math.sin(p);
      const y = cy + R * Math.cos(p);
      const rot = side * (90 - phi) + side * 18;
      s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(R * 0.11).toFixed(1)}" ry="${(R * 0.24).toFixed(1)}" fill="${color}" stroke="#8e969b" stroke-width=".5" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }
  }
  return s;
}

// Sternpositionen
const P_LOW = { 1: [[50, 106]], 2: [[34, 106], [66, 106]], 3: [[34, 112], [66, 112], [50, 88]] };
const P_UO1 = { 1: [[50, 86]], 2: [[33, 86], [67, 86]] };
const P_UO2 = { 1: [[50, 76]], 2: [[33, 76], [67, 76]], 3: [[33, 78], [67, 78], [50, 56]] };
const P_ST  = { 1: [[50, 104]], 2: [[35, 108], [65, 108]], 3: [[35, 112], [65, 112], [50, 88]] };

/** Kragenspiegel (Ausgangsuniform), Hintergrund = Waffenfarbe */
function kragen(r, bg = '#141414') {
  let body = '', border = '';
  const silverCord = `<path d="${KRAGEN_PATH}" fill="none" stroke="${SILVER}" stroke-width="5"/><path d="${KRAGEN_PATH}" fill="none" stroke="${SILVER_D}" stroke-width="5" stroke-dasharray="1.2 2.4"/>`;
  const goldCord = `<path d="${KRAGEN_PATH}" fill="none" stroke="${GOLD}" stroke-width="5"/><path d="${KRAGEN_PATH}" fill="none" stroke="${GOLD_D}" stroke-width="5" stroke-dasharray="1.2 2.4"/>`;
  const wide = (fill) => `<rect x="0" y="104" width="100" height="24" fill="${fill}"/>`;
  const narrow = (fill, y = 92) => `<rect x="0" y="${y}" width="100" height="7" fill="${fill}"/>`;

  switch (r.st) {
    case 'charge': body = stars(P_LOW[r.s], 12.5, 'silver'); break;
    case 'uo1': body = wide('url(#pSilverZ)') + stars(P_UO1[r.s], 12, 'silver'); border = silverCord; break;
    case 'uo2': body = narrow('url(#gSilver)') + wide('url(#pSilverZ)') + stars(P_UO2[r.s], 12, 'silver'); border = silverCord; break;
    case 'vzlt':
      body = `<rect x="0" y="70" width="100" height="58" fill="url(#pSilverZ)"/>` + stars([[50, 99]], 14, 'gold');
      border = `<path d="${KRAGEN_PATH}" fill="none" stroke="${GOLD}" stroke-width="5"/><path d="${KRAGEN_PATH}" fill="none" stroke="${SILVER}" stroke-width="5" stroke-dasharray="3 3"/>`;
      break;
    case 'fhr': body = narrow('url(#gGold)', 93) + wide('url(#pGoldZ)') + stars([[50, 76]], 13, 'silver'); border = goldCord; break;
    case 'offz': body = stars(P_LOW[r.s], 12.5, 'gold'); border = goldCord; break;
    case 'stoffz':
      body = `<path d="M0,134 L0,86 L50,44 L100,86 L100,134 Z" fill="url(#pGold)"/>` + stars(P_ST[r.s], 11.5, 'silver');
      border = goldCord; break;
    case 'gen':
      body = `<rect width="100" height="140" fill="url(#pGold)"/>` +
             `<path d="M15,53 L50,16 L85,53 L85,124 Q85,127 82,127 L18,127 Q15,127 15,124 Z" fill="none" stroke="${RED}" stroke-width="2.6"/>` +
             (r.wreath ? wreath(50, 98, 22, SILVER) + stars([[40, 104], [60, 104], [50, 86]], 7.5, 'silver')
                       : stars(P_ST[r.s], 11.5, 'silver'));
      border = goldCord; break;
  }
  return `<svg class="ins kragen" viewBox="0 0 100 140" role="img" aria-label="Kragenspiegel">
    <path d="${KRAGEN_PATH}" fill="${bg}" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/>
    <g clip-path="url(#cKragen)">${body}</g>${border}</svg>`;
}

/** Dienstgradabzeichen am Feldanzug (Anzug 03) */
function feld(r) {
  const olive = '#55603f';
  let body = '', outline = '';
  const line = (c) => `<path d="${FELD_PATH}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="miter"/>`;
  const bar = (y, c) => `<rect x="20" y="${y}" width="60" height="6" fill="${c}"/>`;
  const S1 = { 1: [[50, 64]], 2: [[36, 64], [64, 64]], 3: [[36, 70], [64, 70], [50, 50]] };
  const SU1 = { 1: [[50, 60]], 2: [[37, 60], [63, 60]] };
  const SU2 = { 1: [[50, 56]], 2: [[37, 56], [63, 56]], 3: [[37, 57], [63, 57], [50, 41]] };
  const SST = { 1: [[50, 50]], 2: [[37, 52], [63, 52]], 3: [[37, 54], [63, 54], [50, 38]] };
  const SILV = '#e9ebe4', GLD = '#e8c64a';
  const fs = (pos, c, r = 10) => pos.map(([x, y]) => star6(x, y, r, c, c === GLD ? '#8c6d12' : '#9aa097')).join('');

  switch (r.st) {
    case 'charge': body = fs(S1[r.s], SILV); break;
    case 'uo1': body = fs(SU1[r.s], SILV) + bar(76, SILV); outline = line(SILV); break;
    case 'uo2': body = fs(SU2[r.s], SILV) + bar(68, SILV) + bar(77, SILV); outline = line(SILV); break;
    case 'vzlt': body = `<rect x="20" y="58" width="60" height="30" fill="${SILV}"/>` + fs([[50, 73]], GLD); outline = line(GLD); break;
    case 'fhr': body = fs([[50, 54]], SILV) + bar(68, GLD) + bar(77, GLD); outline = line(GLD); break;
    case 'offz': body = fs(S1[r.s], GLD); outline = line(GLD); break;
    case 'stoffz': body = `<path d="M20,88 L20,77 L50,62 L80,77 L80,88 Z" fill="${GLD}"/>` + fs(SST[r.s], GLD); outline = line(GLD); break;
    case 'gen':
      body = `<path d="${FELD_PATH}" fill="url(#pGold)"/>` +
        (r.wreath ? wreath(50, 62, 19, SILV) + fs([[41, 67], [59, 67], [50, 54]], SILV, 6) : fs(S1[r.s], SILV));
      outline = line(GLD); break;
  }
  return `<svg class="ins feld" viewBox="0 0 100 100" role="img" aria-label="Feldanzug-Abzeichen">
    <rect x="2" y="2" width="96" height="96" rx="6" fill="${olive}"/>
    <rect x="2" y="2" width="96" height="96" rx="6" fill="none" stroke="#3d4630" stroke-width="2"/>
    ${body}${outline}</svg>`;
}

/** Barett (Seitenansicht) */
function beret(hex, badge = 'eagle', eagle = GOLD) {
  const shade = 'rgba(0,0,0,.28)', light = 'rgba(255,255,255,.10)';
  const b = badge === 'jakdo'
    ? `<path d="M37,30 L41,30 L42,52 L39,58 L36,52 Z" fill="${SILVER}" stroke="#555" stroke-width=".6"/><rect x="33" y="44" width="12" height="2.5" fill="${SILVER}"/>`
    : badge === 'un'
      ? `<circle cx="39" cy="42" r="8" fill="#fff"/><circle cx="39" cy="42" r="5" fill="none" stroke="${hex}" stroke-width="1.4"/>`
      : `<path d="M31,36 Q39,30 47,36 L46,48 Q39,54 32,48 Z" fill="${eagle}" stroke="rgba(0,0,0,.4)" stroke-width=".7"/>
         <path d="M35,40 L39,37 L43,40 L41,46 L37,46 Z" fill="rgba(0,0,0,.25)"/>`;
  return `<svg class="ins beret" viewBox="0 0 130 80" role="img" aria-label="Barett">
    <path d="M10,54 C4,30 44,10 86,14 C114,17 128,32 123,45 C119,55 104,58 88,58 L26,63 C17,63 12,60 10,54 Z" fill="${hex}"/>
    <path d="M10,54 C4,30 44,10 86,14 C114,17 128,32 123,45 C119,55 104,58 88,58 L26,63 C17,63 12,60 10,54 Z" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="1.2"/>
    <path d="M60,20 C88,16 116,24 118,38 C104,30 84,26 60,20 Z" fill="${light}"/>
    <path d="M14,58 Q60,70 104,57 L104,62 Q60,76 14,64 Z" fill="${shade}"/>
    ${b}</svg>`;
}

/** Farbfeld als leerer Kragenspiegel */
function colorPatch(hex, edge) {
  const e = edge ? `<path d="${KRAGEN_PATH}" fill="none" stroke="${edge}" stroke-width="4"/>` : '';
  return `<svg class="ins kragen" viewBox="0 0 100 140" role="img" aria-label="Farbe"><path d="${KRAGEN_PATH}" fill="${hex}"/>${e}<path d="${KRAGEN_PATH}" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="1"/></svg>`;
}

/** Zusatzstreifen (Miliz/EF) über einem Abzeichen */
function stripePatch(hex) {
  return `<svg class="ins feld" viewBox="0 0 100 100" role="img" aria-label="Zusatzstreifen">
    <rect x="2" y="2" width="96" height="96" rx="6" fill="#55603f"/>
    <rect x="20" y="16" width="60" height="9" fill="${hex}" stroke="rgba(0,0,0,.3)"/>
    ${star6(50, 62, 10, '#e9ebe4', '#9aa097')}</svg>`;
}
