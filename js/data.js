/* Lerninhalte – Quellen siehe Nachschlagen › Über & Quellen.
   Stand: Dezember 2026. */

// st = Abzeichen-Stil, s = Anzahl Sterne
const RANKS = [
  { k: 'rekr',   n: 'Rekrut',                 a: 'Rekr',   nato: 'OR-1',  g: 'Ohne Chargengrad',          st: 'none',   s: 0 },
  { k: 'gfr',    n: 'Gefreiter',              a: 'Gfr',    nato: 'OR-2',  g: 'Chargen',         st: 'charge', s: 1 },
  { k: 'kpl',    n: 'Korporal',               a: 'Kpl',    nato: 'OR-3',  g: 'Chargen',         st: 'charge', s: 2 },
  { k: 'zgf',    n: 'Zugsführer',             a: 'Zgf',    nato: 'OR-4',  g: 'Chargen',         st: 'charge', s: 3 },
  { k: 'wm',     n: 'Wachtmeister',           a: 'Wm',     nato: 'OR-5',  g: 'Unteroffiziere',  st: 'uo1',    s: 1 },
  { k: 'owm',    n: 'Oberwachtmeister',       a: 'OWm',    nato: 'OR-6',  g: 'Unteroffiziere',  st: 'uo1',    s: 2 },
  { k: 'stwm',   n: 'Stabswachtmeister',      a: 'StWm',   nato: 'OR-7',  g: 'Unteroffiziere',  st: 'uo2',    s: 1 },
  { k: 'ostwm',  n: 'Oberstabswachtmeister',  a: 'OStWm',  nato: 'OR-8',  g: 'Unteroffiziere',  st: 'uo2',    s: 2 },
  { k: 'ostv',   n: 'Offiziersstellvertreter',a: 'OStv',   nato: 'OR-9',  g: 'Unteroffiziere',  st: 'uo2',    s: 3 },
  { k: 'vzlt',   n: 'Vizeleutnant',           a: 'Vzlt',   nato: 'OR-9',  g: 'Unteroffiziere',  st: 'vzlt',   s: 1 },
  { k: 'fhr',    n: 'Fähnrich',               a: 'Fhr',    nato: 'OF(D)', g: 'Offiziere',       st: 'fhr',    s: 1 },
  { k: 'lt',     n: 'Leutnant',               a: 'Lt',     nato: 'OF-1',  g: 'Offiziere',       st: 'offz',   s: 1 },
  { k: 'olt',    n: 'Oberleutnant',           a: 'Olt',    nato: 'OF-1',  g: 'Offiziere',       st: 'offz',   s: 2 },
  { k: 'hptm',   n: 'Hauptmann',              a: 'Hptm',   nato: 'OF-2',  g: 'Offiziere',       st: 'offz',   s: 3 },
  { k: 'mjr',    n: 'Major',                  a: 'Mjr',    nato: 'OF-3',  g: 'Offiziere',       st: 'stoffz', s: 1, sub: 'Stabsoffizier' },
  { k: 'obstlt', n: 'Oberstleutnant',         a: 'Obstlt', nato: 'OF-4',  g: 'Offiziere',       st: 'stoffz', s: 2, sub: 'Stabsoffizier' },
  { k: 'obst',   n: 'Oberst',                 a: 'Obst',   nato: 'OF-5',  g: 'Offiziere',       st: 'stoffz', s: 3, sub: 'Stabsoffizier' },
  { k: 'bgdr',   n: 'Brigadier',              a: 'Bgdr',   nato: 'OF-6',  g: 'Offiziere',       st: 'gen',    s: 1, sub: 'General' },
  { k: 'genmjr', n: 'Generalmajor',           a: 'GenMjr', nato: 'OF-7',  g: 'Offiziere',       st: 'gen',    s: 2, sub: 'General' },
  { k: 'genlt',  n: 'Generalleutnant',        a: 'GenLt',  nato: 'OF-8',  g: 'Offiziere',       st: 'gen',    s: 3, sub: 'General' },
  { k: 'gen',    n: 'General',                a: 'Gen',    nato: 'OF-9',  g: 'Offiziere',       st: 'gen',    s: 3, sub: 'General', wreath: true },
];

const STARS = n => n === 1 ? '1 Stern' : n + ' Sterne';

// Erkennungsmerkmal je Dienstgrad (aus den offiziellen Abbildungen abgeleitet)
function rankHint(r) {
  switch (r.st) {
    case 'none':   return 'Kein Abzeichen: leerer Kragenspiegel bzw. leeres Feldanzug-Abzeichen.';
    case 'charge': return `Nur Sterne, kein Rand, keine Borte → ${STARS(r.s)} = ${r.n}.`;
    case 'uo1':    return `Silberner Rand + <b>1</b> Borte (Feldanzug: 1 Balken) + ${STARS(r.s)}.`;
    case 'uo2':    return `Silberner Rand + <b>2</b> Borten (Feldanzug: 2 Balken) + ${STARS(r.s)}.`;
    case 'vzlt':   return 'Großes Silberfeld mit <b>goldenem</b> Stern, gold-silberner Rand.';
    case 'fhr':    return 'Goldener Rand, goldene Borten (Feldanzug: 2 goldene Balken), <b>silberner</b> Stern.';
    case 'offz':   return `Goldener Rand, keine Borte, ${STARS(r.s)} in Gold.`;
    case 'stoffz': return `Goldener Rand + <b>Goldfeld</b> unten (Stabsoffizier), ${STARS(r.s)}.`;
    case 'gen':    return r.wreath ? 'Ganz in Gold (rot eingefasst), <b>Lorbeerkranz</b> um 3 Sterne.'
                                   : `Ganz in Gold mit rotem Rand (General), ${STARS(r.s)} in Silber.`;
  }
}

const GROUP_EXPLAIN = {
  'Ohne Chargengrad': 'Rekruten haben noch keinen Chargengrad.',
  'Chargen': 'Chargen = Gefreiter, Korporal, Zugsführer.',
  'Unteroffiziere': 'Unteroffiziere reichen vom Wachtmeister bis zum Vizeleutnant.',
  'Offiziere': 'Offiziere reichen vom Fähnrich bis zum General.',
};

// Miliz / EF – Zusatzstreifen über dem Dienstgradabzeichen
const STRIPES = [
  { c: 'grün', adj: 'grüner', hex: '#3f8f3a', who: 'Miliz-Freiwillige (Rekruten & Chargen)' },
  { c: 'silber', adj: 'silberner', hex: '#cfd3d6', who: 'Einjährig-Freiwillige (EF) & Miliz-UO-Anwärter' },
  { c: 'gold', adj: 'goldener', hex: '#d4a72c', who: 'Miliz-Offiziersanwärter (als Wachtmeister)' },
];

/* Barette – Quelle: Wikipedia „Waffenfarbe (Austria)“, Abschnitt Beret colors */
const BERETS = [
  { k: 'jgr',  c: 'Jägergrün',     hex: '#2f4a2a', who: 'Jäger (Infanterie)', more: 'Auch Militärkommanden, Schulen und Akademie (nicht JgB 25).' },
  { k: 'sw',   c: 'Schwarz',       hex: '#141414', who: 'Panzer & Panzergrenadiere', more: 'Panzertruppe, Panzergrenadiere, Panzerartillerie, großteils 3. & 4. Brigade.' },
  { k: 'srot', c: 'Scharlachrot',  hex: '#c8151f', who: 'Garde', more: 'Gardebataillon in Wien, Repräsentation und Ehrenformation.' },
  { k: 'rot',  c: 'Rot',           hex: '#8d1620', who: 'Jägerbataillon 25 (Luftlande)', more: 'Das Luftlandebataillon in Klagenfurt.' },
  { k: 'krot', c: 'Korallrot',     hex: '#e0604f', who: 'Militärpolizei', more: 'Militärstreifen und Militärpolizei.' },
  { k: 'rbr',  c: 'Rostbraun',     hex: '#8a3f1e', who: 'Kampfunterstützungstruppen', more: 'Kampfunterstützende Truppen.' },
  { k: 'hgr',  c: 'Hechtgrau',     hex: '#727f83', who: 'ABC-Abwehr', more: 'ABC-Abwehrschule und AFDRU (Katastrophenhilfe-Einheit).' },
  { k: 'dbl',  c: 'Dunkelblau',    hex: '#1c2a52', who: 'Logistik & Sanität', more: 'Heereslogistikschule, Logistikverbände, Militärmedizinisches Zentrum.' },
  { k: 'ggr',  c: 'Gelbgrün',      hex: '#9db13a', who: 'Heeressportler', more: 'Spitzensportler des Heeressportzentrums.' },
  { k: 'oliv', c: 'Olivgrün',      hex: '#5a5d2e', who: 'Jagdkommando', more: 'Mit Bundesadler; nach dem Jagdkommando-Grundkurs ersetzt das Jagdkommando-Abzeichen den Adler.' },
  { k: 'un',   c: 'UN-Blau',       hex: '#4b92db', who: 'UN-Einsätze', more: 'Für Soldaten im Dienst der Vereinten Nationen.' },
];

const BERET_EAGLE = [
  { c: 'Metallgrau',   hex: '#8d9396', who: 'Rekruten & Chargen (Rekr–Zgf)' },
  { c: 'Silber',       hex: '#d9dde0', who: 'Unteroffiziere (Wm–Vzlt)' },
  { c: 'Gold',         hex: '#d4a72c', who: 'Offiziere (Fhr–Obst)' },
  { c: 'Gold auf Rot', hex: '#d4a72c', bg: '#c8151f', who: 'Generale (Bgdr–Gen)' },
];

/* Waffenfarben (Kragenspiegel) – Quelle: Wikipedia „Waffenfarbe (Österreich)“ */
const WCOLORS = [
  { c: 'Grasgrün',     hex: '#00703e', who: 'Jäger' },
  { c: 'Schwarz',      hex: '#141414', who: 'Panzer & Panzergrenadiere' },
  { c: 'Scharlachrot', hex: '#d0202a', who: 'Garde', more: 'Mit weißem Vorstoß.' },
  { c: 'Gelbgrün',     hex: '#a3b43a', who: 'Jagdkommando & Heeressportzentrum' },
  { c: 'Gelb',         hex: '#e2b900', who: 'Aufklärer' },
  { c: 'Rot',          hex: '#c8102e', who: 'Artillerie & Fliegerabwehr' },
  { c: 'Stahlgrün',    hex: '#4a7468', who: 'Pioniere' },
  { c: 'Hechtgrau',    hex: '#7d8b8f', who: 'ABC-Abwehr' },
  { c: 'Rostbraun',    hex: '#93441f', who: 'Fernmelde- / Führungsunterstützung' },
  { c: 'Violett',      hex: '#6a2c8a', who: 'Luftstreitkräfte' },
  { c: 'Dunkelblau',   hex: '#1d2f5f', who: 'Versorgung / Logistik' },
  { c: 'Gold',         hex: '#d4a72c', who: 'Generale', more: 'Mit roter Paspel.' },
];

// Farbmuster für Antwort-Knöpfe
const SWATCH = {};
[...BERETS, ...WCOLORS, ...BERET_EAGLE, ...STRIPES].forEach(x => { if (!SWATCH[x.c]) SWATCH[x.c] = x.hex; });

/* Waffen – Quellen: Wikipedia (Steyr AUG, Glock 17, MG 74, Handwaffen des Bundesheeres) */
const WEAPONS = [
  { name: 'Sturmgewehr 77 (StG 77)', base: 'Steyr AUG', cal: '5,56 × 45 mm NATO', mag: '30 Schuss (Kurvenmagazin, auch 42)', weight: 'ca. 3,3 kg', extra: 'Bullpup, Gasdrucklader, 1,5-fach Optik (A1)' },
  { name: 'Pistole 80 (P 80)',       base: 'Glock 17',  cal: '9 × 19 mm',         mag: '17 Patronen', weight: 'ca. 0,63 kg (leer)', extra: 'Seit 1983 im Bundesheer, ersetzte die P38' },
  { name: 'Maschinengewehr 74 (MG 74)', base: 'Weiterentwicklung MG 42/MG 3', cal: '7,62 × 51 mm NATO', mag: 'Munitionsgurt', weight: 'ca. 12 kg', extra: 'ca. 850 Schuss/min, Bedienung MG 1 & MG 2 (MG-Trupp)' },
  { name: 'Panzerabwehrrohr 66/79 (PAR)', base: 'Carl Gustaf', cal: '84 mm', mag: 'Einzellader', weight: '–', extra: 'Panzerabwehr der Infanterie' },
];

const QA_WEAPONS = [
  { id: 'stg-cal',  q: 'Welches Kaliber hat das StG 77?', a: '5,56 × 45 mm NATO', d: ['9 × 19 mm', '7,62 × 51 mm NATO', '84 mm'] },
  { id: 'stg-mag',  q: 'Wie viele Schuss fasst das Standardmagazin des StG 77?', a: '30', d: ['17', '20', '50'] },
  { id: 'stg-base', q: 'Auf welcher Waffe basiert das StG 77?', a: 'Steyr AUG', d: ['Glock 17', 'HK G36', 'FN FAL'] },
  { id: 'stg-kg',   q: 'Wie schwer ist das StG 77 ungefähr (leeres Magazin)?', a: 'ca. 3,3 kg', d: ['ca. 1,2 kg', 'ca. 6,5 kg', 'ca. 12 kg'] },
  { id: 'stg-bau',  q: 'Welche Bauform hat das StG 77?', a: 'Bullpup (Magazin hinter dem Abzug)', d: ['Klassisch (Magazin vor dem Abzug)', 'Revolver', 'Unterhebel'] },
  { id: 'p80-base', q: 'Die Pistole 80 ist welches Modell?', a: 'Glock 17', d: ['Steyr M9', 'Walther P38', 'SIG P226'] },
  { id: 'p80-cal',  q: 'Welches Kaliber hat die Pistole 80?', a: '9 × 19 mm', d: ['5,56 × 45 mm NATO', '7,62 × 51 mm NATO', '.45 ACP'] },
  { id: 'p80-mag',  q: 'Wie viele Patronen fasst das Standardmagazin der P 80?', a: '17', d: ['8', '13', '30'] },
  { id: 'mg-cal',   q: 'Welches Kaliber hat das MG 74?', a: '7,62 × 51 mm NATO', d: ['5,56 × 45 mm NATO', '9 × 19 mm', '12,7 mm'] },
  { id: 'mg-feed',  q: 'Wie wird das MG 74 mit Munition versorgt?', a: 'Munitionsgurt', d: ['30er-Magazin', 'Trommelmagazin', 'Einzellader'] },
  { id: 'mg-kg',    q: 'Wie schwer ist das MG 74 ungefähr?', a: 'ca. 12 kg', d: ['ca. 3,3 kg', 'ca. 6 kg', 'ca. 25 kg'] },
  { id: 'mg-crew',  q: 'Wie heißen die zwei Soldaten am MG 74?', a: 'MG 1 und MG 2', d: ['Schütze A und B', 'Richtschütze und Ladeschütze', 'MG-Führer und Melder'] },
  { id: 'mg-rate',  q: 'Ungefähre Kadenz (Feuerrate) des MG 74?', a: 'ca. 850 Schuss/min', d: ['ca. 300 Schuss/min', 'ca. 1.500 Schuss/min', 'ca. 120 Schuss/min'] },
  { id: 'par-cal',  q: 'Welches Kaliber hat das Panzerabwehrrohr 66/79?', a: '84 mm', d: ['40 mm', '120 mm', '66 mm'] },
];

/* Heereswissen */
const BRIGADES = [
  { n: '3. Jägerbrigade', seat: 'Mautern' },
  { n: '4. Panzergrenadierbrigade', seat: 'Hörsching' },
  { n: '6. Gebirgsbrigade', seat: 'Absam' },
  { n: '7. Jägerbrigade', seat: 'Klagenfurt' },
];
const MILKDO = [
  { l: 'Burgenland', seat: 'Eisenstadt' }, { l: 'Kärnten', seat: 'Klagenfurt' },
  { l: 'Niederösterreich', seat: 'St. Pölten' }, { l: 'Oberösterreich', seat: 'Hörsching' },
  { l: 'Salzburg', seat: 'Wals-Siezenheim' }, { l: 'Steiermark', seat: 'Graz' },
  { l: 'Tirol', seat: 'Innsbruck' }, { l: 'Vorarlberg', seat: 'Bregenz' }, { l: 'Wien', seat: 'Wien' },
];
const UNITS = [
  { n: 'Trupp',     size: 'ca. 2–5',       lead: 'Truppkommandant' },
  { n: 'Gruppe',    size: 'ca. 8–10',      lead: 'Gruppenkommandant (GrpKdt)' },
  { n: 'Zug',       size: 'ca. 30–40',     lead: 'Zugskommandant (ZgKdt)' },
  { n: 'Kompanie',  size: 'ca. 100–150',   lead: 'Kompaniekommandant (KpKdt)' },
  { n: 'Bataillon', size: 'ca. 500–800',   lead: 'Bataillonskommandant' },
  { n: 'Brigade',   size: 'mehrere Tausend', lead: 'Brigadekommandant' },
];
const ABBR = [
  { a: 'ÖBH',    l: 'Österreichisches Bundesheer' },
  { a: 'BMLV',   l: 'Bundesministerium für Landesverteidigung' },
  { a: 'GWD',    l: 'Grundwehrdienst / Grundwehrdiener' },
  { a: 'EF',     l: 'Einjährig-Freiwilliger' },
  { a: 'UO',     l: 'Unteroffizier' },
  { a: 'Kdt',    l: 'Kommandant' },
  { a: 'GrpKdt', l: 'Gruppenkommandant' },
  { a: 'ZgKdt',  l: 'Zugskommandant' },
  { a: 'KpKdt',  l: 'Kompaniekommandant' },
  { a: 'MilKdo', l: 'Militärkommando' },
  { a: 'KPE',    l: 'Kaderpräsenzeinheit' },
  { a: 'dRes',   l: 'der Reserve (Dienstgrad-Zusatz)' },
  { a: 'dG',     l: 'des Generalstabsdienstes (Dienstgrad-Zusatz)' },
];
const QA_HEER = [
  { id: 'gwd-dauer', q: 'Wie lange dauert der Grundwehrdienst?', a: '6 Monate', d: ['8 Monate', '9 Monate', '12 Monate'] },
  { id: 'milkdo-n',  q: 'Wie viele Militärkommanden hat das Bundesheer?', a: '9 (eines je Bundesland)', d: ['4', '6', '12'] },
  { id: 'brig-n',    q: 'Wie viele Brigaden haben die Landstreitkräfte?', a: '4', d: ['2', '6', '9'] },
  { id: 'jakdo-ort', q: 'Wo ist das Jagdkommando stationiert?', a: 'Wiener Neustadt', d: ['Klagenfurt', 'Graz', 'Salzburg'] },
  { id: 'geb-brig',  q: 'Welche Brigade ist die Gebirgsbrigade?', a: '6. Brigade', d: ['3. Brigade', '4. Brigade', '7. Brigade'] },
  { id: 'anrede-m',  q: 'Wie sprichst du einen Wachtmeister richtig an?', a: '„Herr Wachtmeister“', d: ['„Herr Wm“', '„Wachtmeister!“', '„Herr Feldwebel“'] },
  { id: 'anrede-w',  q: 'Wie sprichst du eine Soldatin im Dienstgrad Leutnant an?', a: '„Frau Leutnant“', d: ['„Frau Leutnantin“', '„Leutnant!“', '„Fräulein Leutnant“'] },
  { id: 'nato-or',   q: 'Was bedeutet der NATO-Code „OR“ (z. B. OR-5)?', a: 'Other Ranks: Mannschaften & Unteroffiziere', d: ['Officer Rank: Offiziere', 'Operational Reserve', 'Ordnungsruf'] },
  { id: 'nato-of',   q: 'Was bedeutet der NATO-Code „OF“ (z. B. OF-3)?', a: 'Officer: Offiziersdienstgrade', d: ['Other Forces: Miliz', 'Official Function', 'Mannschaften'] },
  { id: 'dg-zahl',   q: 'Wie viele Dienstgrade gibt es im Bundesheer?', a: '21', d: ['15', '18', '25'] },
  { id: 'stern-form',q: 'Welche Form haben die Sterne auf den Dienstgradabzeichen?', a: 'Sechszackig', d: ['Fünfzackig', 'Vierzackig', 'Achtzackig'] },
  { id: 'gruss-who', q: 'Wer spricht wen mit „Herr/Frau + Dienstgrad“ an?', a: 'Soldaten unterschiedlicher Dienstgrade untereinander', d: ['Nur Rekruten ihre Vorgesetzten', 'Nur Offiziere', 'Nur Zivilisten'] },
];

const NATO_ABC = ['Alfa','Bravo','Charlie','Delta','Echo','Foxtrot','Golf','Hotel','India','Juliett','Kilo','Lima','Mike','November','Oscar','Papa','Quebec','Romeo','Sierra','Tango','Uniform','Victor','Whiskey','X-ray','Yankee','Zulu'];

const TOPICS = [
  { id: 'dg',   name: 'Dienstgrade',   desc: 'Abzeichen, Abkürzungen, Rangfolge' },
  { id: 'bar',  name: 'Barette',       desc: 'Farbe, Träger, Barettadler' },
  { id: 'wf',   name: 'Waffenfarben',  desc: 'Kragenspiegel-Farben der Waffengattungen' },
  { id: 'heer', name: 'Heereswissen',  desc: 'Gliederung, Struktur, Abkürzungen, Anrede' },
  { id: 'waf',  name: 'Waffen',        desc: 'StG 77, P 80, MG 74, PAR' },
  { id: 'nato', name: 'NATO-Alphabet', desc: 'Alfa, Bravo, Charlie …' },
];
