'use strict';
/* Rekrut-Trainer – Lernlogik (Leitner-System), Spiele, Nachschlagen */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const DAY = 86400000;
const INTERVALS = [0, 1, 2, 4, 8, 16, 32, 60]; // Tage bis zur nächsten Abfrage je Box
const MASTER = 4;                                // ab Box 4 gilt eine Karte als „sitzt“
const MAX_BOX = INTERVALS.length - 1;
const KEY = 'rekrut-trainer.v1';

/* ---------- Speicher ---------- */
const DEFAULTS = {
  cards: {},
  settings: { color: '#141414', size: 15, newPer: 6 },
  stats: { streak: 0, lastDay: null, days: {}, answers: 0, correct: 0 },
  best: { blitz: 0, ladder: null },
};
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) return {
      ...DEFAULTS, ...s,
      settings: { ...DEFAULTS.settings, ...s.settings },
      stats: { ...DEFAULTS.stats, ...s.stats },
      best: { ...DEFAULTS.best, ...s.best },
    };
  } catch (e) { /* defekter Speicher → neu beginnen */ }
  return JSON.parse(JSON.stringify(DEFAULTS));
}
let S = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* ---------- Hilfen ---------- */
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (arr, n, not = []) => shuffle(arr.filter(x => !not.includes(x))).slice(0, n);
const uniq = a => [...new Set(a)];
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const topicName = id => (TOPICS.find(t => t.id === id) || {}).name || '';

/* ---------- Karten ---------- */
const CARDS = [];
const add = (topic, id, make) => CARDS.push({ topic, id, make });

function nearRanks(i, n, field) {
  const own = RANKS[i][field];
  const c = RANKS.map((r, j) => ({ v: r[field], d: Math.abs(j - i) + Math.random() * 2.5 }))
    .filter(x => x.v !== own).sort((a, b) => a.d - b.d).map(x => x.v);
  return uniq(c).slice(0, n);
}
const rankEx = r => `${rankHint(r)}<br><span class="muted">Abk. <b>${r.a}</b> · NATO ${r.nato}${r.sub ? ' · ' + r.sub : ''}</span>`;

// Dienstgrade – Reihenfolge: Kragenspiegel+Abkürzung, dann Feldanzug, dann Rangfolge & Gruppe
RANKS.forEach((r, i) => {
  add('dg', 'rk-' + r.k, () => ({
    q: 'Welcher Dienstgrad ist das?', sub: 'Kragenspiegel · Ausgangsuniform',
    vis: kragen(r, S.settings.color), a: r.n, d: nearRanks(i, 3, 'n'), ex: rankEx(r),
  }));
  add('dg', 'ra-' + r.k, () => Math.random() < .5
    ? { q: `Wie lautet die Abkürzung für <b>${r.n}</b>?`, a: r.a, d: nearRanks(i, 3, 'a'), ex: rankEx(r), visSmall: kragen(r, S.settings.color) }
    : { q: `Wofür steht <b class="mono">${r.a}</b>?`, a: r.n, d: nearRanks(i, 3, 'n'), ex: rankEx(r) });
});
RANKS.forEach((r, i) => add('dg', 'rf-' + r.k, () => ({
  q: 'Welcher Dienstgrad ist das?', sub: 'Abzeichen am Feldanzug',
  vis: feld(r), a: r.n, d: nearRanks(i, 3, 'n'), ex: rankEx(r),
})));
RANKS.forEach((r, i) => {
  if (i < RANKS.length - 1) add('dg', 'ro-' + r.k, () => {
    const nx = RANKS[i + 1];
    const d = uniq(nearRanks(i + 1, 5, 'n').filter(n => n !== r.n)).slice(0, 3);
    return { q: `Welcher Dienstgrad kommt <b>direkt über</b> ${r.n}?`, visSmall: kragen(r, S.settings.color),
      a: nx.n, d, ex: `Rangfolge: … ${r.n} → <b>${nx.n}</b> → ${RANKS[i + 2] ? RANKS[i + 2].n + ' …' : '(höchster Dienstgrad)'}` };
  });
  add('dg', 'rg-' + r.k, () => ({
    q: `Zu welcher Dienstgradgruppe gehört der <b>${r.n}</b>?`, visSmall: kragen(r, S.settings.color),
    a: r.g, d: ['Ohne Chargengrad', 'Chargen', 'Unteroffiziere', 'Offiziere'].filter(g => g !== r.g),
    ex: GROUP_EXPLAIN[r.g] + (r.sub ? ` Der ${r.n} ist ${r.sub === 'General' ? 'ein General' : 'ein Stabsoffizier'}.` : ''),
  }));
});
STRIPES.forEach((s, i) => add('dg', 'ms-' + i, () => ({
  q: `Ein waagrechter <b>${s.adj}</b> Streifen über dem Dienstgradabzeichen bedeutet …`, vis: stripePatch(s.hex),
  a: s.who, d: [...STRIPES.filter(x => x !== s).map(x => x.who), 'Soldaten im Auslandseinsatz'],
  ex: 'Grün = Miliz-Freiwillige · Silber = EF & Miliz-UO-Anwärter · Gold = Miliz-Offiziersanwärter.',
})));

// Barette
BERETS.forEach(b => {
  const badge = b.k === 'un' ? 'un' : 'eagle';
  add('bar', 'bb-' + b.k, () => ({
    q: 'Wer trägt dieses Barett?', sub: 'Farbe: ' + b.c, vis: beret(b.hex, badge),
    a: b.who, d: sample(BERETS.filter(x => x !== b).map(x => x.who), 3), ex: `<b>${b.c}</b>: ${b.more}`,
  }));
  add('bar', 'bw-' + b.k, () => ({
    q: `Welche Barettfarbe tragen: <b>${b.who}</b>?`,
    a: b.c, d: sample(BERETS.filter(x => x !== b).map(x => x.c), 3),
    sw: Object.fromEntries(BERETS.map(x => [x.c, x.hex])), ex: `${b.who} → <b>${b.c}</b>. ${b.more}`,
  }));
});
BERET_EAGLE.forEach((e, i) => add('bar', 'be-' + i, () => ({
  q: `Barettadler in <b>${e.c}</b> – wer trägt ihn?`, vis: beret('#2f4a2a', 'eagle', e.hex),
  a: e.who, d: BERET_EAGLE.filter(x => x !== e).map(x => x.who),
  ex: 'Metallgrau → Rekruten & Chargen · Silber → Unteroffiziere · Gold → Offiziere · Gold auf Rot → Generale.',
})));
add('bar', 'bx-none', () => ({ q: 'Wer trägt <b>kein</b> Barett, sondern eine eigene Kopfbedeckung?', a: 'Luftstreitkräfte & Gebirgsjäger',
  d: ['Garde & Militärpolizei', 'Jäger & Pioniere', 'Jagdkommando & Heeressportler'], ex: 'Luftstreitkräfte und Gebirgsjäger haben eigene Kopfbedeckungen.' }));
add('bar', 'bx-jakdo', () => ({ q: 'Was ersetzt beim Jagdkommando nach dem Grundkurs den Bundesadler am Barett?', vis: beret('#5a5d2e', 'jakdo'),
  a: 'Das Jagdkommando-Abzeichen', d: ['Ein Edelweiß', 'Ein goldener Stern', 'Ein Fallschirmspringerabzeichen'],
  ex: 'Olivgrünes Barett: zuerst mit Bundesadler, nach bestandenem Grundkurs mit Jagdkommando-Abzeichen.' }));
add('bar', 'bx-edel', () => ({ q: 'Welches Abzeichen tragen Gebirgsjäger an ihrer Kopfbedeckung?', a: 'Edelweiß',
  d: ['Enzian', 'Gämse', 'Bundesadler in Gold'], ex: 'Das Edelweiß ist das Zeichen der Gebirgstruppe.' }));

// Waffenfarben
WCOLORS.forEach((w, i) => {
  const edge = w.c === 'Scharlachrot' ? '#ffffff' : w.c === 'Gold' ? RED : null;
  add('wf', 'wc-' + i, () => ({
    q: 'Welche Waffengattung hat diese Waffenfarbe?', sub: 'Farbe: ' + w.c, vis: colorPatch(w.hex, edge),
    a: w.who, d: sample(WCOLORS.filter(x => x !== w).map(x => x.who), 3), ex: `<b>${w.c}</b> → ${w.who}. ${w.more || ''}`,
  }));
  add('wf', 'ww-' + i, () => ({
    q: `Welche Waffenfarbe haben: <b>${w.who}</b>?`, a: w.c, d: sample(WCOLORS.filter(x => x !== w).map(x => x.c), 3),
    sw: Object.fromEntries(WCOLORS.map(x => [x.c, x.hex])), ex: `${w.who} → <b>${w.c}</b>. ${w.more || ''}`,
  }));
});

// Heereswissen
UNITS.forEach((u, i) => {
  if (i < UNITS.length - 1) add('heer', 'hu-' + i, () => ({ q: `Welche Einheit ist die nächstgrößere über der <b>${u.n}</b>?`,
    a: UNITS[i + 1].n, d: sample(UNITS.map(x => x.n), 3, [UNITS[i + 1].n, u.n]),
    ex: 'Trupp → Gruppe → Zug → Kompanie → Bataillon → Brigade' }));
  add('heer', 'hl-' + i, () => ({ q: `Wer führt eine <b>${u.n}</b>?`, a: u.lead, d: sample(UNITS.map(x => x.lead), 3, [u.lead]),
    ex: `${u.n}: ${u.size} Soldaten (Richtwert), geführt vom ${u.lead}.` }));
});
ABBR.forEach(x => add('heer', 'hk-' + x.a, () => ({ q: `Wofür steht <b class="mono">${x.a}</b>?`, a: x.l,
  d: sample(ABBR.map(y => y.l), 3, [x.l]), ex: `${x.a} = ${x.l}` })));
QA_HEER.forEach(x => add('heer', 'hq-' + x.id, () => ({ q: x.q, a: x.a, d: x.d })));
BRIGADES.forEach((b, i) => add('heer', 'hb-' + i, () => ({ q: `Wo hat die <b>${b.n}</b> ihr Kommando?`, a: b.seat,
  d: sample(uniq([...BRIGADES.map(x => x.seat), 'Graz', 'Salzburg', 'Wien']), 3, [b.seat]), ex: BRIGADES.map(x => `${x.n}: ${x.seat}`).join(' · ') })));
MILKDO.filter(m => m.l !== 'Wien').forEach(m => add('heer', 'hm-' + m.l, () => ({ q: `Wo sitzt das Militärkommando <b>${m.l}</b>?`, a: m.seat,
  d: sample(MILKDO.map(x => x.seat), 3, [m.seat]), ex: `Militärkommando ${m.l}: ${m.seat}` })));

// Waffen
QA_WEAPONS.forEach(x => add('waf', 'w-' + x.id, () => ({ q: x.q, a: x.a, d: x.d })));

// NATO-Alphabet
NATO_ABC.forEach(w => add('nato', 'na-' + w[0], () => Math.random() < .7
  ? { q: 'Wie lautet dieser Buchstabe im NATO-Alphabet?', vis: `<div class="letter">${w[0]}</div>`, a: w, d: sample(NATO_ABC, 3, [w]) }
  : { q: `Welcher Buchstabe ist <b>${w}</b>?`, vis: '', a: w[0], d: sample(NATO_ABC.map(x => x[0]), 3, [w[0]]) }));

const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));

/* ---------- Leitner-Logik ---------- */
const st = id => S.cards[id];
const isDue = (id, now = Date.now()) => { const s = st(id); return s && s.due <= now; };
const inTopic = t => CARDS.filter(c => !t || c.topic === t);

function counts(t) {
  const cs = inTopic(t), now = Date.now();
  let neu = 0, due = 0, learn = 0, master = 0;
  for (const c of cs) {
    const s = st(c.id);
    if (!s) { neu++; continue; }
    if (s.due <= now) due++;
    if (s.b >= MASTER) master++; else learn++;
  }
  return { total: cs.length, neu, due, learn, master };
}

// Reihenfolge neuer Karten: Themen gemischt, Dienstgrade bevorzugt
const NEW_PATTERN = ['dg', 'dg', 'bar', 'dg', 'wf', 'heer', 'dg', 'waf', 'nato'];
function newCards(t, n) {
  if (t) return inTopic(t).filter(c => !st(c.id)).slice(0, n);
  const pools = Object.fromEntries(TOPICS.map(x => [x.id, inTopic(x.id).filter(c => !st(c.id))]));
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 500) {
    const tp = NEW_PATTERN[guard % NEW_PATTERN.length];
    const p = pools[tp];
    if (p.length) out.push(p.shift());
    if (Object.values(pools).every(x => !x.length)) break;
  }
  return out;
}

function buildSession(t, mode) {
  const size = S.settings.size;
  let quiz = [], fresh = [];
  if (mode === 'extra') {
    // Schwachstellen: niedrigste Box zuerst, dann häufigste Fehler
    quiz = inTopic(t).filter(c => st(c.id))
      .sort((a, b) => (st(a.id).b - st(b.id).b) || (st(b.id).ng - st(a.id).ng) || Math.random() - .5)
      .slice(0, size);
    if (quiz.length < 4) fresh = newCards(t, Math.min(S.settings.newPer, size));
  } else {
    const now = Date.now();
    const due = inTopic(t).filter(c => isDue(c.id, now)).sort((a, b) => st(a.id).due - st(b.id).due);
    const nNew = Math.max(0, Math.min(S.settings.newPer, size - Math.min(due.length, size - 3)));
    fresh = newCards(t, nNew);
    quiz = due.slice(0, size - fresh.length);
  }
  // Durchmischen (Interleaving) und neue Karten verteilt einbauen: erst zeigen, 3 Karten später abfragen
  const items = shuffle(quiz).map(c => ({ c, kind: 'quiz' }));
  fresh.forEach((c, k) => {
    const pos = Math.min(items.length, Math.round((k + 0.5) * (items.length + 1) / (fresh.length + 0.5)));
    items.splice(pos, 0, { c, kind: 'intro' });
    items.splice(Math.min(items.length, pos + 4), 0, { c, kind: 'quiz', fresh: true });
  });
  return items;
}

function grade(id, ok, firstTry) {
  const now = Date.now();
  let s = S.cards[id] || { b: 0, due: now, ok: 0, ng: 0 };
  if (firstTry) {
    s.b = ok ? Math.min(MAX_BOX, Math.max(1, s.b + 1)) : 1;
    s.due = now + INTERVALS[s.b] * DAY - 2 * 3600000; // 2 h Puffer: gleiche Uhrzeit am Folgetag passt
    if (ok) s.ok++; else s.ng++;
    S.stats.answers++; if (ok) S.stats.correct++;
  }
  s.last = now;
  S.cards[id] = s;
  save();
}

function markDay() {
  const today = dayKey();
  const st = S.stats;
  if (st.lastDay !== today) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    st.streak = st.lastDay === dayKey(y) ? st.streak + 1 : 1;
    st.lastDay = today;
  }
  st.days[today] = (st.days[today] || 0) + 1;
  save();
}

/* ---------- Navigation ---------- */
const app = () => $('#app');
let view = { s: 'home' };
let timers = [];
const clearTimers = () => { timers.forEach(clearTimeout); timers.forEach(clearInterval); timers = []; };

function go(s, p = {}, replace = false) {
  clearTimers();
  view = { s, ...p };
  const state = { s, ...p };
  delete state.session;
  if (replace) history.replaceState(state, ''); else history.pushState(state, '');
  render();
}
window.addEventListener('popstate', e => {
  clearTimers();
  const st = e.state || { s: 'home' };
  view = ['session', 'blitz', 'ladder', 'summary'].includes(st.s) ? { s: 'home' } : st;
  render();
});

function render() {
  const full = ['session', 'blitz', 'ladder', 'summary'].includes(view.s);
  document.body.classList.toggle('fullscreen', full);
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.go === view.s));
  ({ home: renderHome, topics: renderTopics, ref: renderRef, stats: renderStats,
     session: renderSession, summary: renderSummary, blitz: renderBlitz, ladder: renderLadder }[view.s] || renderHome)();
  window.scrollTo(0, 0);
}

/* ---------- Startseite ---------- */
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (view.s === 'home') render(); });

function bar(c) {
  const m = c.master / c.total * 100, l = c.learn / c.total * 100;
  return `<div class="bar"><i class="m" style="width:${m}%"></i><i class="l" style="width:${l}%"></i></div>`;
}

function renderHome() {
  const c = counts();
  const nNew = Math.min(S.settings.newPer, c.neu);
  const n = Math.min(S.settings.size, c.due + nNew);
  const mins = Math.max(1, Math.round(n * 8 / 60));
  const done = S.stats.lastDay === dayKey();
  app().innerHTML = `
    <header class="hero">
      <div class="flag"></div>
      <h1>Rekrut-Trainer</h1>
      <p>Dienstgrade · Barette · Heereswissen</p>
    </header>
    <section class="card order">
      <div class="order-head"><span class="tag">Tagesbefehl</span><span class="streak" title="Tage in Folge">▲ ${S.stats.streak} ${S.stats.streak === 1 ? 'Tag' : 'Tage'}${done ? ' ✓' : ''}</span></div>
      ${n > 0 ? `
        <div class="order-stats"><div><b>${Math.min(c.due, S.settings.size)}</b><span>fällig</span></div><div><b>${Math.min(nNew, S.settings.size)}</b><span>neu</span></div><div><b>~${mins}</b><span>Minuten</span></div></div>
        <button class="btn primary big" data-act="drill">Drill starten</button>`
      : `<p class="ok-msg">Alles erledigt für heute. Morgen geht's weiter!</p>
         <button class="btn big" data-act="extra">Extra-Runde: Schwachstellen</button>`}
    </section>
    <section class="card">
      <div class="row-between"><h2>Gesamtfortschritt</h2><span class="muted">${c.master}/${c.total} sitzen</span></div>
      ${bar(c)}
      <div class="legend"><span><i class="m"></i>sitzt</span><span><i class="l"></i>in Arbeit</span><span><i></i>neu</span></div>
    </section>
    <h2 class="sec">Schnelltraining</h2>
    <div class="grid2">
      <button class="tile" data-act="blitz"><b>Wer ist höher?</b><span>60-Sekunden-Blitz${S.best.blitz ? ` · Rekord ${S.best.blitz}` : ''}</span></button>
      <button class="tile" data-act="ladder"><b>Rangleiter</b><span>Dienstgrade ordnen${S.best.ladder != null ? ` · Bestwert ${S.best.ladder} Fehler` : ''}</span></button>
    </div>
    ${installEvt ? `<button class="btn ghost wide" data-act="install">App auf dem Handy installieren</button>` : ''}
    <p class="foot muted">Funktioniert offline · Fortschritt bleibt auf diesem Gerät</p>`;
  bindActs();
}

function bindActs() {
  $$('[data-act]').forEach(b => b.onclick = () => {
    const a = b.dataset.act;
    if (a === 'drill') startSession(null, 'srs');
    else if (a === 'extra') startSession(null, 'extra');
    else if (a === 'blitz') go('blitz');
    else if (a === 'ladder') go('ladder');
    else if (a === 'install' && installEvt) { installEvt.prompt(); installEvt = null; }
    else if (a.startsWith('t:')) startSession(a.slice(2), 'srs');
    else if (a.startsWith('x:')) startSession(a.slice(2), 'extra');
  });
}

/* ---------- Themen ---------- */
function renderTopics() {
  app().innerHTML = `<h1 class="page">Themen</h1>
    <p class="muted intro">Lerne gezielt ein Thema. „Lernen“ nimmt fällige und neue Karten, „Wiederholen“ deine schwächsten.</p>
    ${TOPICS.map(t => {
      const c = counts(t.id);
      return `<section class="card topic">
        <div class="row-between"><h2>${t.name}</h2><span class="muted">${c.master}/${c.total}</span></div>
        <p class="muted small">${t.desc}</p>${bar(c)}
        <div class="row gap">
          <button class="btn primary" data-act="t:${t.id}">Lernen${c.due ? ` (${c.due} fällig)` : c.neu ? '' : ''}</button>
          <button class="btn" data-act="x:${t.id}" ${c.total - c.neu === 0 ? 'disabled' : ''}>Wiederholen</button>
        </div></section>`;
    }).join('')}`;
  bindActs();
}

/* ---------- Lernrunde ---------- */
let SES = null;

function startSession(topic, mode) {
  let items = buildSession(topic, mode);
  if (!items.length && mode === 'srs') items = buildSession(topic, 'extra');
  if (!items.length) { alert('In diesem Thema gibt es gerade nichts zu lernen.'); return; }
  SES = { topic, items, i: 0, right: 0, wrong: 0, seen: new Set(), firstWrong: new Set(), t0: Date.now(), retries: {} };
  go('session');
}

function renderSession() {
  if (!SES) return go('home', {}, true);
  const it = SES.items[SES.i];
  if (!it) return finishSession();
  const q = it.q || (it.q = it.c.make());
  const pct = SES.i / SES.items.length * 100;
  const head = `<div class="ses-top"><button class="icon" data-x aria-label="Beenden">✕</button>
      <div class="bar thin"><i class="m" style="width:${pct}%"></i></div><span class="muted small">${SES.i + 1}/${SES.items.length}</span></div>`;

  if (it.kind === 'intro') {
    app().innerHTML = `${head}
      <section class="qcard intro-card">
        <span class="tag new">Neu · merken</span>
        ${q.vis ? `<div class="vis">${q.vis}</div>` : q.visSmall ? `<div class="vis small">${q.visSmall}</div>` : ''}
        <p class="q">${q.q}</p>
        ${q.sub ? `<p class="sub">${q.sub}</p>` : ''}
        <div class="answer-reveal">${swatchHtml(q, q.a)}${q.a}</div>
        ${q.ex ? `<div class="ex">${q.ex}</div>` : ''}
        <button class="btn primary big" data-next>Verstanden</button>
      </section>`;
    $('[data-next]').onclick = () => { it.q = null; SES.i++; renderSession(); };
  } else {
    const opts = shuffle([q.a, ...q.d.slice(0, 3)]);
    app().innerHTML = `${head}
      <section class="qcard">
        <span class="tag">${topicName(it.c.topic)}</span>
        ${q.vis ? `<div class="vis">${q.vis}</div>` : q.visSmall ? `<div class="vis small">${q.visSmall}</div>` : ''}
        <p class="q">${q.q}</p>
        ${q.sub ? `<p class="sub">${q.sub}</p>` : ''}
        <div class="opts">${opts.map((o, k) => `<button class="opt" data-o="${k}">${swatchHtml(q, o)}<span>${o}</span></button>`).join('')}</div>
        <div class="feedback" hidden></div>
      </section>`;
    $$('.opt').forEach(b => b.onclick = () => answer(it, q, opts[+b.dataset.o], b));
  }
  $('[data-x]').onclick = () => { if (SES.i === 0 || confirm('Runde beenden? Bisherige Antworten sind gespeichert.')) { finishSession(); } };
}

function swatchHtml(q, label) {
  const hex = q.sw && q.sw[label];
  return hex ? `<i class="sw" style="background:${hex}"></i>` : '';
}

function answer(it, q, chosen, btn) {
  const ok = chosen === q.a;
  const id = it.c.id;
  const firstTry = !SES.seen.has(id);
  SES.seen.add(id);
  grade(id, ok, firstTry);
  if (firstTry) ok ? SES.right++ : SES.wrong++;
  $$('.opt').forEach(b => { b.disabled = true; if (b.textContent === q.a) b.classList.add('right'); });
  if (!ok) {
    btn.classList.add('wrong'); vibrate(80);
    // Fehler: Karte kommt in dieser Runde nochmals (max. 2×)
    SES.retries[id] = (SES.retries[id] || 0) + 1;
    if (SES.retries[id] <= 2) SES.items.splice(Math.min(SES.items.length, SES.i + 4), 0, { c: it.c, kind: 'quiz' });
  }
  const fb = $('.feedback');
  fb.hidden = false;
  fb.className = 'feedback ' + (ok ? 'good' : 'bad');
  fb.innerHTML = `<b>${ok ? 'Richtig!' : 'Leider falsch.'}</b> ${!ok ? `Richtig ist: <b>${q.a}</b>` : ''}
    ${q.ex ? `<div class="ex">${q.ex}</div>` : ''}<button class="btn primary big" data-next>Weiter</button>`;
  const next = () => { clearTimers(); SES.i++; renderSession(); };
  $('[data-next]').onclick = next;
  if (ok) timers.push(setTimeout(next, q.ex ? 1600 : 900));
  fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function finishSession() {
  if (SES && SES.seen.size) markDay();
  go('summary', {}, true);
}

function renderSummary() {
  if (!SES) return go('home', {}, true);
  const total = SES.right + SES.wrong;
  const pct = total ? Math.round(SES.right / total * 100) : 0;
  const mins = Math.max(1, Math.round((Date.now() - SES.t0) / 60000));
  const c = counts();
  const tomorrow = CARDS.filter(x => st(x.id) && st(x.id).due <= Date.now() + DAY).length;
  app().innerHTML = `
    <section class="qcard center">
      <span class="tag">Runde abgeschlossen</span>
      <div class="big-num">${pct}<small>%</small></div>
      <p>${SES.right} von ${total} beim ersten Versuch richtig · ${mins} min</p>
      <div class="order-stats"><div><b>${c.master}</b><span>sitzen</span></div><div><b>${S.stats.streak}</b><span>Tage in Folge</span></div><div><b>${tomorrow}</b><span>morgen fällig</span></div></div>
      <p class="muted small">${pct >= 90 ? 'Sehr stark! Die Abstände werden jetzt größer.' : pct >= 60 ? 'Gut. Fehler kommen früher wieder dran.' : 'Kein Problem: Genau so lernt man. Falsches kommt morgen wieder.'}</p>
      <button class="btn primary big" data-again>Noch eine Runde</button>
      <button class="btn wide" data-home>Zur Übersicht</button>
    </section>`;
  const topic = SES.topic;
  $('[data-again]').onclick = () => startSession(topic, 'srs');
  $('[data-home]').onclick = () => { SES = null; go('home', {}, true); };
}

/* ---------- Spiel: Wer ist höher? ---------- */
function renderBlitz() {
  let score = 0, errors = [], left = 60, cur = null, locked = false;
  app().innerHTML = `
    <div class="ses-top"><button class="icon" data-x aria-label="Beenden">✕</button>
      <div class="bar thin"><i class="m" id="tbar" style="width:100%"></i></div><span class="score" id="score">0</span></div>
    <section class="qcard blitz">
      <p class="q">Wer ist <b>höher</b>?</p>
      <div class="pair" id="pair"></div>
      <p class="muted small center" id="names">&nbsp;</p>
    </section>`;
  $('[data-x]').onclick = () => go('home', {}, true);
  const next = () => {
    let i = Math.floor(Math.random() * RANKS.length), j;
    do { j = i + (Math.floor(Math.random() * 9) - 4); } while (j === i || j < 0 || j >= RANKS.length);
    const style = Math.random() < .5 ? 'k' : 'f';
    cur = [i, j]; locked = false;
    const draw = r => style === 'k' ? kragen(r, S.settings.color) : feld(r);
    $('#pair').innerHTML = cur.map((x, k) => `<button class="pick" data-k="${k}">${draw(RANKS[x])}</button>`).join('');
    $('#names').innerHTML = '&nbsp;';
    $$('.pick').forEach(b => b.onclick = () => pick(+b.dataset.k));
  };
  const pick = k => {
    if (locked) return; locked = true;
    const [i, j] = cur, win = i > j ? 0 : 1, ok = k === win;
    const btns = $$('.pick');
    btns[win].classList.add('right'); if (!ok) { btns[k].classList.add('wrong'); vibrate(80); errors.push([RANKS[i], RANKS[j]]); left = Math.max(0, left - 3); }
    else score++;
    $('#score').textContent = score;
    $('#names').innerHTML = `${RANKS[i].n} ${i > j ? '>' : '<'} ${RANKS[j].n}`;
    timers.push(setTimeout(next, ok ? 450 : 1300));
  };
  const tick = setInterval(() => {
    left -= 0.1;
    const b = $('#tbar'); if (b) b.style.width = Math.max(0, left / 60 * 100) + '%';
    if (left <= 0) { clearTimers(); endBlitz(score, errors); }
  }, 100);
  timers.push(tick);
  next();
}
function endBlitz(score, errors) {
  const rec = score > S.best.blitz; if (rec) { S.best.blitz = score; save(); }
  markDay();
  app().innerHTML = `<section class="qcard center">
    <span class="tag">Zeit abgelaufen</span><div class="big-num">${score}</div>
    <p>${rec ? 'Neuer Rekord!' : `Rekord: ${S.best.blitz}`}</p>
    ${errors.length ? `<div class="ex left"><b>Deine Fehler:</b><ul>${errors.slice(0, 8).map(([a, b]) => {
      const [lo, hi] = RANKS.indexOf(a) < RANKS.indexOf(b) ? [a, b] : [b, a];
      return `<li>${hi.n} (${hi.a}) ist höher als ${lo.n} (${lo.a})</li>`; }).join('')}</ul></div>` : '<p class="muted">Fehlerfrei!</p>'}
    <button class="btn primary big" data-again>Nochmal</button><button class="btn wide" data-home>Zur Übersicht</button></section>`;
  $('[data-again]').onclick = () => go('blitz', {}, true);
  $('[data-home]').onclick = () => go('home', {}, true);
}

/* ---------- Spiel: Rangleiter ---------- */
function renderLadder() {
  const ROUNDS = 4;
  let round = 0, errors = 0, set = [], step = 0;
  const t0 = Date.now();
  const newRound = () => {
    const start = Math.floor(Math.random() * (RANKS.length - 7));
    const idx = sample([...Array(7).keys()].map(x => x + start), 5).sort((a, b) => a - b);
    set = idx; step = 0;
    draw(shuffle(idx));
  };
  const draw = order => {
    app().innerHTML = `
      <div class="ses-top"><button class="icon" data-x aria-label="Beenden">✕</button>
        <div class="bar thin"><i class="m" style="width:${round / ROUNDS * 100}%"></i></div><span class="muted small">${round + 1}/${ROUNDS}</span></div>
      <section class="qcard">
        <p class="q">Tippe von <b>niedrig</b> nach <b>hoch</b></p>
        <div class="ladder">${order.map(i => `<button class="rung" data-i="${i}">${kragen(RANKS[i], S.settings.color)}<span>${RANKS[i].n}</span><em></em></button>`).join('')}</div>
        <p class="muted small center">Fehler: <b id="err">${errors}</b></p>
      </section>`;
    $('[data-x]').onclick = () => go('home', {}, true);
    $$('.rung').forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      if (b.classList.contains('done')) return;
      if (i === set[step]) {
        b.classList.add('done'); b.querySelector('em').textContent = step + 1; step++;
        if (step === set.length) { round++; timers.push(setTimeout(() => round < ROUNDS ? newRound() : end(), 500)); }
      } else { errors++; vibrate(80); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); $('#err').textContent = errors; }
    });
  };
  const end = () => {
    const rec = S.best.ladder == null || errors < S.best.ladder; if (rec) { S.best.ladder = errors; save(); }
    markDay();
    const secs = Math.round((Date.now() - t0) / 1000);
    app().innerHTML = `<section class="qcard center"><span class="tag">Rangleiter geschafft</span>
      <div class="big-num">${errors}<small> Fehler</small></div><p>${secs} Sekunden${rec ? ' · Bestwert!' : ''}</p>
      <button class="btn primary big" data-again>Nochmal</button><button class="btn wide" data-home>Zur Übersicht</button></section>`;
    $('[data-again]').onclick = () => go('ladder', {}, true);
    $('[data-home]').onclick = () => go('home', {}, true);
  };
  newRound();
}

/* ---------- Nachschlagen ---------- */
const REF_TABS = [['dg', 'Dienstgrade'], ['system', 'So erkennst du sie'], ['bar', 'Barette'], ['wf', 'Waffenfarben'], ['waf', 'Waffen'], ['heer', 'Heer'], ['nato', 'NATO-Alphabet'], ['method', 'Lernmethode'], ['info', 'Über & Quellen']];

function renderRef() {
  const tab = view.tab || 'dg';
  app().innerHTML = `<h1 class="page">Nachschlagen</h1>
    <nav class="chips">${REF_TABS.map(([k, l]) => `<button class="chip ${k === tab ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</nav>
    <div class="ref">${REF[tab]()}</div>`;
  $$('[data-tab]').forEach(b => b.onclick = () => go('ref', { tab: b.dataset.tab }, true));
  const on = $('.chip.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
}

const REF = {
  dg: () => {
    let last = '';
    return RANKS.map(r => {
      const grp = r.sub ? (r.sub === 'General' ? 'Generale' : 'Stabsoffiziere') : r.g === 'Offiziere' ? 'Offiziere' : r.g;
      const h = grp !== last ? `<h3 class="grp">${grp}</h3>` : ''; last = grp;
      return `${h}<div class="rank-row">${kragen(r, S.settings.color)}${feld(r)}
        <div><b>${r.n}</b> <span class="mono abbr">${r.a}</span><br><span class="muted small">NATO ${r.nato}</span><p class="small">${rankHint(r)}</p></div></div>`;
    }).join('') + `<h3 class="grp">Zusatzstreifen (Miliz / EF)</h3>` + STRIPES.map(s =>
      `<div class="rank-row">${stripePatch(s.hex)}<div><b>${s.adj[0].toUpperCase() + s.adj.slice(1)} Streifen</b><p class="small">${s.who}</p></div></div>`).join('');
  },
  system: () => `
    <div class="card"><h2>Die 3-Sekunden-Methode</h2>
    <p>Nicht 21 Bilder auswendig lernen, sondern <b>ein System</b>: Erst die <b>Stufe</b> am Rand und an den Borten erkennen, dann die <b>Sterne zählen</b> (1–2–3).</p>
    <ol class="steps">
      <li><b>Nur Sterne, kein Rand</b> → Chargen: 1 Gefreiter · 2 Korporal · 3 Zugsführer</li>
      <li><b>Silberner Rand + 1 Borte</b> → 1 Wachtmeister · 2 Oberwachtmeister</li>
      <li><b>Silberner Rand + 2 Borten</b> → 1 Stabswachtmeister · 2 Oberstabswachtmeister · 3 Offiziersstellvertreter</li>
      <li><b>Großes Silberfeld, goldener Stern</b> → Vizeleutnant</li>
      <li><b>Goldborten + silberner Stern</b> → Fähnrich</li>
      <li><b>Goldener Rand, goldene Sterne</b> → 1 Leutnant · 2 Oberleutnant · 3 Hauptmann</li>
      <li><b>Goldfeld unten</b> (Stabsoffiziere) → 1 Major · 2 Oberstleutnant · 3 Oberst</li>
      <li><b>Alles Gold, roter Rand</b> (Generale) → 1 Brigadier · 2 Generalmajor · 3 Generalleutnant · Kranz = General</li>
    </ol>
    <p class="small muted">Merksatz: <i>Silber = Unteroffizier, Gold = Offizier. Je mehr Metall, desto höher.</i> Am Feldanzug werden die Borten zu Balken, das System bleibt gleich.</p></div>
    <div class="card"><h2>Namen-Logik</h2>
    <p>Die Vorsilben folgen immer dem gleichen Muster: <b>Ober-</b> &lt; <b>Stabs-</b> &lt; <b>Oberstabs-</b>.<br>
    Wachtmeister → <b>Ober</b>wachtmeister → <b>Stabs</b>wachtmeister → <b>Oberstabs</b>wachtmeister.<br>
    Bei den Offizieren: Leutnant → <b>Ober</b>leutnant, Oberst → Oberst<b>leutnant</b> ist <i>darunter</i> (Oberstleutnant &lt; Oberst).</p>
    <p class="small muted">Stolperfalle: <b>Generalmajor &lt; Generalleutnant</b>, obwohl Major sonst höher ist als Leutnant.</p></div>
    <div class="card"><h2>Anrede</h2><p>Soldaten unterschiedlicher Dienstgrade sprechen einander mit <b>„Herr“ bzw. „Frau“ + Dienstgrad</b> an, z. B. „Herr Wachtmeister“, „Frau Leutnant“. Der Familienname darf angefügt werden.</p></div>`,
  bar: () => `<p class="muted small">Barettfarbe = Truppengattung bzw. Verband. Getragen v. a. zum Dienstanzug und zu besonderen Anlässen.</p>` +
    BERETS.map(b => `<div class="rank-row">${beret(b.hex, b.k === 'un' ? 'un' : 'eagle')}<div><b>${b.c}</b><br>${b.who}<p class="small muted">${b.more}</p></div></div>`).join('') +
    `<div class="card"><h2>Barettadler</h2>${BERET_EAGLE.map(e => `<p><i class="sw" style="background:${e.hex};${e.bg ? `box-shadow:0 0 0 3px ${e.bg}` : ''}"></i> <b>${e.c}</b>: ${e.who}</p>`).join('')}
     <p class="small muted">Luftstreitkräfte und Gebirgsjäger tragen kein Barett, sondern eigene Kopfbedeckungen (Gebirgsjäger mit Edelweiß).</p></div>`,
  wf: () => `<p class="muted small">Waffenfarbe = Hintergrundfarbe des Kragenspiegels (Ausgangsuniform). Sie zeigt die Waffengattung.</p>` +
    WCOLORS.map(w => `<div class="rank-row slim">${colorPatch(w.hex, w.c === 'Scharlachrot' ? '#fff' : w.c === 'Gold' ? RED : null)}<div><b>${w.c}</b><br>${w.who}${w.more ? `<p class="small muted">${w.more}</p>` : ''}</div></div>`).join(''),
  waf: () => WEAPONS.map(w => `<div class="card"><h2>${w.name}</h2><table class="kv">
      <tr><td>Basis</td><td>${w.base}</td></tr><tr><td>Kaliber</td><td>${w.cal}</td></tr><tr><td>Munition</td><td>${w.mag}</td></tr>
      <tr><td>Gewicht</td><td>${w.weight}</td></tr><tr><td>Merkmal</td><td>${w.extra}</td></tr></table></div>`).join(''),
  heer: () => `
    <div class="card"><h2>Grundwehrdienst</h2><p><b>6 Monate.</b> Am Anfang die Basisausbildung: militärische Grundlagen, Umgang mit Ausrüstung, Orientierung im Gelände, Verhalten in der Kaserne, danach Ausbildung zum Einsatzsoldaten.</p>
      <p class="small muted">Neu: Am 9.12.2026 hat der Nationalrat eine Wehrdienst-Reform beschlossen (in Kraft ab 1.1.2027): u. a. höhere Bezahlung, danach ein Monat Truppenausbildung und verpflichtende Milizübungen. Die Details erfährst du bei der Einberufung bzw. auf bundesheer.at.</p></div>
    <div class="card"><h2>Gliederung</h2><table class="kv">${UNITS.map(u => `<tr><td><b>${u.n}</b></td><td>${u.size}<br><span class="muted small">${u.lead}</span></td></tr>`).join('')}</table>
      <p class="small muted">Stärken sind Richtwerte und je nach Truppe unterschiedlich.</p></div>
    <div class="card"><h2>Brigaden</h2><table class="kv">${BRIGADES.map(b => `<tr><td>${b.n}</td><td>${b.seat}</td></tr>`).join('')}</table>
      <p class="small">Dazu u. a. das <b>Jagdkommando</b> (Wiener Neustadt) und die Luftstreitkräfte.</p></div>
    <div class="card"><h2>Militärkommanden</h2><p class="small muted">Eines je Bundesland.</p><table class="kv">${MILKDO.map(m => `<tr><td>${m.l}</td><td>${m.seat}</td></tr>`).join('')}</table></div>
    <div class="card"><h2>Abkürzungen</h2><table class="kv">${ABBR.map(a => `<tr><td class="mono"><b>${a.a}</b></td><td>${a.l}</td></tr>`).join('')}</table></div>`,
  nato: () => `<div class="nato">${NATO_ABC.map(w => `<div><b>${w[0]}</b><span>${w}</span></div>`).join('')}</div>`,
  method: () => `
    <div class="card"><h2>Warum diese App so funktioniert</h2>
    <p>Die Lernforschung (u. a. die große Übersichtsstudie von Dunlosky et al., 2013) zeigt: Am meisten bringen zwei Techniken, nämlich <b>Abfragen</b> statt Durchlesen und <b>verteiltes Wiederholen</b> statt Pauken.</p>
    <ul>
      <li><b>Aktives Abrufen:</b> Jede Karte ist eine Frage. Das Erinnern selbst festigt das Wissen, Durchlesen fühlt sich nur so an.</li>
      <li><b>Wachsende Abstände (Leitner-System):</b> Richtig → die Karte kommt nach 1, 2, 4, 8, 16 … Tagen wieder. Falsch → zurück an den Start. So lernst du nur, was du noch nicht kannst.</li>
      <li><b>Fehler sofort nochmal:</b> Falsche Karten kommen in derselben Runde ein paar Karten später erneut.</li>
      <li><b>Mischen (Interleaving):</b> Themen und ähnliche Dienstgrade werden gemischt. Dadurch lernst du, sie zu <i>unterscheiden</i>.</li>
      <li><b>Bild + Wort:</b> Abzeichen und Barette werden immer gezeigt, nicht nur beschrieben.</li>
      <li><b>System statt Einzelfakten:</b> Siehe „So erkennst du sie“: 8 Regeln statt 21 Bilder.</li>
    </ul></div>
    <div class="card"><h2>Dein Plan</h2>
    <ul><li><b>1 Drill pro Tag</b> (3–5 Min.) reicht. Besser täglich kurz als einmal lang.</li>
    <li>Ideal: eine Runde morgens, Blitz-Spiel zwischendurch.</li>
    <li>Nach ca. <b>2 Wochen</b> sitzen die Dienstgrade sicher, nach 3–4 Wochen der Rest.</li>
    <li>Schlaf hilft beim Merken: Eine kurze Runde am Abend lohnt sich.</li></ul></div>`,
  info: () => `
    <div class="card"><h2>Über diese App</h2><p>Inoffizielle Lernhilfe zur Vorbereitung auf den Grundwehrdienst. <b>Keine Veröffentlichung des Österreichischen Bundesheeres.</b> Im Zweifel gilt, was dein Kader sagt.</p>
    <p class="small muted">Inhalte recherchiert im Dezember 2026. Abzeichen sind nach den offiziellen Abbildungen nachgezeichnet (stilisiert).</p></div>
    <div class="card"><h2>Quellen</h2><ul class="small">
      <li>bundesheer.at: Dienstgrade &amp; Farben; Grundwehrdienst; Waffengattungen; wehrdienst.bundesheer.at</li>
      <li>RIS: Verordnung über die Dienstgrade (BGBl. II Nr. 125/2004)</li>
      <li>Wikipedia: Dienstgrade des Bundesheeres; Waffenfarbe (Österreich); Waffenfarbe (Austria) mit Barettfarben; Bundesheer; Steyr AUG; Glock 17; MG 74; Liste von Handwaffen des Bundesheeres</li>
      <li>Dunlosky et al. (2013): Improving Students' Learning With Effective Learning Techniques, Psychological Science in the Public Interest 14(1)</li>
    </ul></div>`,
};

/* ---------- Status & Einstellungen ---------- */
function renderStats() {
  const acc = S.stats.answers ? Math.round(S.stats.correct / S.stats.answers * 100) : 0;
  const days = Object.keys(S.stats.days).length;
  app().innerHTML = `<h1 class="page">Status</h1>
    <section class="card"><div class="order-stats">
      <div><b>${S.stats.streak}</b><span>Tage in Folge</span></div><div><b>${days}</b><span>Lerntage</span></div><div><b>${acc}%</b><span>Trefferquote</span></div></div>
      ${week()}</section>
    <section class="card">${TOPICS.map(t => { const c = counts(t.id); return `<div class="row-between"><b>${t.name}</b><span class="muted small">${c.master} sitzen · ${c.learn} in Arbeit · ${c.neu} neu</span></div>${bar(c)}`; }).join('<div class="sp"></div>')}</section>
    <h2 class="sec">Einstellungen</h2>
    <section class="card settings">
      <label>Waffenfarbe der Kragenspiegel
        <select id="setColor">${WCOLORS.filter(w => w.c !== 'Gold').map(w => `<option value="${w.hex}" ${w.hex === S.settings.color ? 'selected' : ''}>${w.c} · ${w.who}</option>`).join('')}</select></label>
      <label>Karten pro Drill
        <select id="setSize">${[10, 15, 20, 30].map(n => `<option ${n === S.settings.size ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Neue Karten pro Drill
        <select id="setNew">${[3, 6, 10, 15].map(n => `<option ${n === S.settings.newPer ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <button class="btn danger" id="reset">Fortschritt zurücksetzen</button>
    </section>
    <p class="foot muted">Rekrut-Trainer · ${CARDS.length} Lernkarten · offline verfügbar</p>`;
  $('#setColor').onchange = e => { S.settings.color = e.target.value; save(); };
  $('#setSize').onchange = e => { S.settings.size = +e.target.value; save(); };
  $('#setNew').onchange = e => { S.settings.newPer = +e.target.value; save(); };
  $('#reset').onclick = () => { if (confirm('Wirklich den gesamten Lernfortschritt löschen?')) { S = JSON.parse(JSON.stringify(DEFAULTS)); save(); render(); } };
}
function week() {
  const out = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date(); d.setDate(d.getDate() - k);
    const n = S.stats.days[dayKey(d)] || 0;
    out.push(`<div class="day ${n ? 'on' : ''}"><i></i><span>${'SMDMDFS'[d.getDay()]}</span></div>`);
  }
  return `<div class="week">${out.join('')}</div>`;
}

/* ---------- Start ---------- */
document.body.insertAdjacentHTML('afterbegin', SVG_DEFS);
$$('#nav button').forEach(b => b.onclick = () => go(b.dataset.go, {}, view.s !== 'home' && b.dataset.go !== 'home' ? true : false));
history.replaceState({ s: 'home' }, '');
render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
