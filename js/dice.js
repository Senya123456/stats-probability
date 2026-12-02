/* Lab 1: two dice and the 6x6 sample space, with optional "given" condition. */
(function () {
  const { F, fr, approx, $, rand, pick, practice } = PL;

  const EVENTS = {
    sumEq:   { label: 'Sum equals …',           p: 'sum',  t: (a, b, k) => a + b === k, txt: (k) => `the sum is ${k}` },
    sumGe:   { label: 'Sum is at least …',      p: 'sum',  t: (a, b, k) => a + b >= k,  txt: (k) => `the sum is at least ${k}` },
    sumLe:   { label: 'Sum is at most …',       p: 'sum',  t: (a, b, k) => a + b <= k,  txt: (k) => `the sum is at most ${k}` },
    doubles: { label: 'Doubles',                p: null,   t: (a, b) => a === b,        txt: () => 'doubles are rolled' },
    oneFace: { label: 'At least one die is …',  p: 'face', t: (a, b, f) => a === f || b === f, txt: (f) => `at least one die shows ${f}` },
    noFace:  { label: 'Neither die is …',       p: 'face', t: (a, b, f) => a !== f && b !== f, txt: (f) => `neither die shows ${f}` },
    red:     { label: 'Red die is …',           p: 'face', t: (a, b, f) => a === f,     txt: (f) => `the red die shows ${f}` },
    blue:    { label: 'Blue die is …',          p: 'face', t: (a, b, f) => b === f,     txt: (f) => `the blue die shows ${f}` },
    sumEven: { label: 'Sum is even',            p: null,   t: (a, b) => (a + b) % 2 === 0, txt: () => 'the sum is even' },
    bothEven:{ label: 'Both dice are even',     p: null,   t: (a, b) => a % 2 === 0 && b % 2 === 0, txt: () => 'both dice are even' },
    redBig:  { label: 'Red die > blue die',     p: null,   t: (a, b) => a > b,          txt: () => 'the red die is greater than the blue die' },
  };
  const RANGE = { sum: [2, 12], face: [1, 6] };
  const DEFAULT = { sum: 7, face: 6 };

  const st = { ev: 'sumEq', k: 7, given: 'none', gk: 6, last: null, n: 0, hits: 0 };

  const evSel = $('#dice-event'), pIn = $('#dice-param');
  const gSel = $('#dice-given'), gIn = $('#dice-gparam');
  const grid = $('#dice-grid');

  evSel.innerHTML = Object.entries(EVENTS).map(([k, e]) => `<option value="${k}">${e.label}</option>`).join('');
  gSel.innerHTML = '<option value="none">— none —</option>' + evSel.innerHTML;

  const inA = (a, b) => EVENTS[st.ev].t(a, b, st.k);
  const inB = (a, b) => st.given === 'none' || EVENTS[st.given].t(a, b, st.gk);
  const evText = (key, k) => EVENTS[key].txt(k);

  function syncParam(sel, input, key, val) {
    const p = EVENTS[key] && EVENTS[key].p;
    input.hidden = !p;
    if (p) { input.min = RANGE[p][0]; input.max = RANGE[p][1]; input.value = val; }
  }
  function clampParam(key, v) {
    const p = EVENTS[key] && EVENTS[key].p;
    if (!p) return v;
    v = Number.isFinite(v) ? v : DEFAULT[p];
    return Math.min(RANGE[p][1], Math.max(RANGE[p][0], v));
  }

  evSel.onchange = () => { st.ev = evSel.value; st.k = clampParam(st.ev, DEFAULT[EVENTS[st.ev].p]); resetSim(); render(); };
  pIn.oninput = () => { st.k = clampParam(st.ev, parseInt(pIn.value, 10)); resetSim(false); render(false); };
  gSel.onchange = () => { st.given = gSel.value; if (st.given !== 'none') st.gk = clampParam(st.given, DEFAULT[EVENTS[st.given].p]); resetSim(); render(); };
  gIn.oninput = () => { st.gk = clampParam(st.given, parseInt(gIn.value, 10)); resetSim(false); render(false); };

  /* ---- dice faces ---- */
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function drawDie(el, v) {
    el.innerHTML = Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[v].includes(i) ? 'on' : ''}"></i>`).join('');
    el.setAttribute('aria-label', `die showing ${v}`);
  }
  const d1 = $('#die1'), d2 = $('#die2');
  drawDie(d1, 3); drawDie(d2, 4);

  function rollOnce() {
    const a = rand(1, 6), b = rand(1, 6);
    if (inB(a, b)) { st.n++; if (inA(a, b)) st.hits++; }
    st.last = [a, b];
    return [a, b];
  }
  $('#dice-roll').onclick = () => {
    const [a, b] = rollOnce();
    [d1, d2].forEach((d) => { d.classList.remove('rolling'); void d.offsetWidth; d.classList.add('rolling'); });
    let t = 0;
    const iv = setInterval(() => {
      drawDie(d1, rand(1, 6)); drawDie(d2, rand(1, 6));
      if (++t > 5) { clearInterval(iv); drawDie(d1, a); drawDie(d2, b); renderGrid(); renderSim(); }
    }, 60);
  };
  $('#dice-roll100').onclick = () => {
    for (let i = 0; i < 100; i++) rollOnce();
    drawDie(d1, st.last[0]); drawDie(d2, st.last[1]);
    renderGrid(); renderSim();
  };
  $('#dice-reset').onclick = () => { resetSim(); renderGrid(); renderSim(); };
  function resetSim() { st.n = 0; st.hits = 0; st.last = null; }

  /* ---- grid ---- */
  function renderGrid() {
    let h = `<tr><th class="corner-lbl"><span style="color:var(--red)">red ↓</span><br><span style="color:var(--blue)">blue →</span></th>`;
    for (let b = 1; b <= 6; b++) h += `<th class="blue-h">${b}</th>`;
    h += '</tr>';
    for (let a = 1; a <= 6; a++) {
      h += `<tr><th class="red-h">${a}</th>`;
      for (let b = 1; b <= 6; b++) {
        const cls = [];
        if (!inB(a, b)) cls.push('out');
        else if (inA(a, b)) cls.push('in-a');
        if (st.last && st.last[0] === a && st.last[1] === b) cls.push('hit');
        h += `<td class="${cls.join(' ')}" title="red ${a}, blue ${b}"><b>${a + b}</b>(${a},${b})</td>`;
      }
      h += '</tr>';
    }
    grid.innerHTML = h;
  }

  function counts() {
    let nA = 0, nB = 0, nAB = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
      const A = EVENTS[st.ev].t(a, b, st.k);
      const B = inB(a, b);
      if (A) nA++; if (B) nB++; if (A && B) nAB++;
    }
    return { nA, nB, nAB };
  }

  function renderSim() {
    const el = $('#dice-sim');
    if (!st.n) { el.innerHTML = st.given !== 'none' && st.last ? 'That roll doesn’t meet the “given” condition, so it isn’t counted.' : 'Roll to compare experimental vs. theoretical probability.'; return; }
    const { nB, nAB } = counts();
    const theo = nB ? nAB / nB : 0;
    const cond = st.given !== 'none' ? ` (counting only the ${st.n} rolls where ${evText(st.given, st.gk)})` : '';
    el.innerHTML = `A happened <b>${st.hits}</b> of <b>${st.n}</b> times${cond}: experimental <b>${(st.hits / st.n).toFixed(3)}</b> vs. theoretical <b>${theo.toFixed(3)}</b>.`;
  }

  function renderCalc() {
    const { nA, nB, nAB } = counts();
    const A = evText(st.ev, st.k);
    let h = '<h3>Calculation</h3>';
    if (st.given === 'none') {
      const p = F(nA, 36);
      h += `<p class="note">A = “${A}”. Count the highlighted cells.</p>`;
      h += `<div class="line">P(A) = ${fr('favorable', 'total')} = ${fr(nA, 36)} ${p.d !== 36 ? '= ' + fr(p) : ''} ${approx(p)}</div>`;
    } else {
      const B = evText(st.given, st.gk);
      if (!nB) {
        h += `<p class="note">The condition “${B}” can never happen, so P(A | B) is undefined.</p>`;
      } else {
        const p = F(nAB, nB), pA = F(nA, 36);
        h += `<p class="note">A = “${A}”, B = “${B}”. Knowing B happened rules out the faded cells, so the sample space shrinks from 36 to <b>${nB}</b>.</p>`;
        h += `<div class="line">P(A | B) = ${fr('outcomes in A and B', 'outcomes in B')} = ${fr(nAB, nB)} ${p.d !== nB ? '= ' + fr(p) : ''} ${approx(p)}</div>`;
        h += `<div class="line" style="font-size:1rem">Compare: P(A) = ${fr(nA, 36)} ${pA.d !== 36 ? '= ' + fr(pA) : ''} ${approx(pA)}</div>`;
        const ind = p.eq(pA);
        h += `<div class="callout ${ind ? 'good' : 'bad'}">${ind
          ? `<b>Independent.</b> P(A | B) = P(A): knowing B happened doesn’t change the chance of A.`
          : `<b>Dependent.</b> P(A | B) ≠ P(A): knowing B happened changes the chance of A.`}</div>`;
      }
    }
    $('#dice-calc').innerHTML = h;
  }

  function render(syncInputs = true) {
    evSel.value = st.ev; gSel.value = st.given;
    if (syncInputs) { syncParam(evSel, pIn, st.ev, st.k); syncParam(gSel, gIn, st.given, st.gk); }
    renderGrid(); renderCalc(); renderSim();
  }
  render();

  /* ---- practice ---- */
  function randEvent() {
    const key = pick(Object.keys(EVENTS));
    const p = EVENTS[key].p;
    const k = p === 'sum' ? rand(3, 11) : p === 'face' ? rand(1, 6) : null;
    return [key, k];
  }
  practice($('#dice-practice'), () => {
    const [ev, k] = randEvent();
    let given = 'none', gk = null;
    if (Math.random() < 0.4) {
      do { [given, gk] = randEvent(); } while (given === ev);
    }
    let nA = 0, nB = 0, nAB = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
      const A = EVENTS[ev].t(a, b, k), B = given === 'none' || EVENTS[given].t(a, b, gk);
      if (A) nA++; if (B) nB++; if (A && B) nAB++;
    }
    if (given !== 'none' && nB === 0) given = 'none';
    const ans = given === 'none' ? F(nA, 36) : F(nAB, nB);
    const q = given === 'none'
      ? `A red die and a blue die are rolled. What is the probability that ${evText(ev, k)}?`
      : `A red die and a blue die are rolled. Given that ${evText(given, gk)}, what is the probability that ${evText(ev, k)}?`;
    const sol = given === 'none'
      ? `${nA} of the 36 outcomes work, so P = ${nA}/36 = <b>${ans}</b> ≈ ${PL.dec(ans)}.`
      : `${nB} outcomes satisfy the condition; ${nAB} of those are in A. P = ${nAB}/${nB} = <b>${ans}</b> ≈ ${PL.dec(ans)}.`;
    return {
      q, ans, solution: sol,
      show: () => { Object.assign(st, { ev, k: k ?? st.k, given, gk: gk ?? st.gk }); resetSim(); render(); },
    };
  });
})();
