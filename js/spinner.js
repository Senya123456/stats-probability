/* Lab 2: spinner with editable sections; repeated independent spins. */
(function () {
  const { F, fr, approx, dec, $, rand, pick, seg, stepper, practice, COLORS } = PL;

  const PRESETS = {
    equal4: [[0, 1], [1, 1], [2, 1], [3, 1]],
    halves: [[0, 4], [1, 2], [2, 1], [3, 1]],
    three: [[0, 3], [1, 2], [2, 1]],
    two: [[0, 1], [1, 2]],
  };
  const st = {
    sectors: PRESETS.halves.map(([ci, parts]) => ({ ci, parts })),
    n: 2, ev: 'atLeast', x: 0, y: 1,
    rot: 0, results: [], trials: 0, hits: 0, busy: false,
  };

  const total = () => st.sectors.reduce((s, x) => s + x.parts, 0);
  const pOf = (ci) => { const s = st.sectors.find((x) => x.ci === ci); return F(s ? s.parts : 0, total()); };
  const name = (ci) => COLORS[ci].name;
  const color = (ci) => COLORS[ci].c;

  /* ---------- controls ---------- */
  function renderSectors() {
    const box = $('#spin-sectors');
    box.innerHTML = '';
    st.sectors.forEach((s, i) => {
      const row = document.createElement('div');
      row.className = 'sector';
      row.innerHTML = `<span class="dot" style="background:${color(s.ci)}"></span><span>${name(s.ci)} <span class="hint">${fr(pOf(s.ci))}</span></span>`;
      row.appendChild(stepper(s.parts, 1, 12, (v) => { s.parts = v; changed(); }));
      const x = document.createElement('button');
      x.className = 'x-btn'; x.textContent = '×'; x.title = 'remove';
      x.disabled = st.sectors.length <= 2;
      x.style.visibility = st.sectors.length <= 2 ? 'hidden' : 'visible';
      x.onclick = () => { st.sectors.splice(i, 1); changed(); };
      row.appendChild(x);
      box.appendChild(row);
    });
    $('#spin-add').disabled = st.sectors.length >= COLORS.length;
  }
  $('#spin-add').onclick = () => {
    const used = new Set(st.sectors.map((s) => s.ci));
    const ci = COLORS.findIndex((_, i) => !used.has(i));
    if (ci >= 0) { st.sectors.push({ ci, parts: 1 }); changed(); }
  };
  $('#spin-preset').onchange = (e) => {
    const p = PRESETS[e.target.value];
    if (p) { st.sectors = p.map(([ci, parts]) => ({ ci, parts })); changed(); }
    e.target.value = '';
  };
  $('#spin-event').onchange = (e) => { st.ev = e.target.value; if (st.ev === 'seq') st.n = 2; resetTally(); render(); };
  $('#spin-x').onchange = (e) => { st.x = +e.target.value; resetTally(); render(); };
  $('#spin-y').onchange = (e) => { st.y = +e.target.value; resetTally(); render(); };
  $('#spin-reset').onclick = () => { resetTally(); render(); };

  function changed() {
    const cis = st.sectors.map((s) => s.ci);
    if (!cis.includes(st.x)) st.x = cis[0];
    if (!cis.includes(st.y)) st.y = cis[1] ?? cis[0];
    resetTally(); render();
  }
  function resetTally() { st.trials = 0; st.hits = 0; st.results = []; }

  function renderSelects() {
    const opts = st.sectors.map((s) => `<option value="${s.ci}">${name(s.ci)}</option>`).join('');
    $('#spin-x').innerHTML = opts; $('#spin-x').value = st.x;
    $('#spin-y').innerHTML = opts; $('#spin-y').value = st.y;
    $('#spin-y-wrap').hidden = st.ev !== 'seq';
    $('#spin-event').value = st.ev;
    seg($('#spin-n'), [1, 2, 3, 4, 5].map((k) => [k, String(k)]), st.n, (k) => {
      st.n = k; if (st.ev === 'seq' && k !== 2) st.ev = 'all'; resetTally(); render();
    });
  }

  /* ---------- wheel ---------- */
  const R = 140, C = 150;
  const pt = (deg, r) => { const t = (deg * Math.PI) / 180; return [C + r * Math.sin(t), C - r * Math.cos(t)]; };
  function sectorSpans() {
    const T = total(); let a = 0;
    return st.sectors.map((s) => { const span = (360 * s.parts) / T; const o = { ...s, a0: a, a1: a + span }; a += span; return o; });
  }
  function renderWheel() {
    const spans = sectorSpans();
    const T = total();
    let svg = `<svg viewBox="0 0 300 300" width="300" height="300" aria-label="spinner">`;
    // draw each equal "part" as a thin divider so students can see the equal parts
    spans.forEach((s) => {
      if (spans.length === 1) { svg += `<circle cx="${C}" cy="${C}" r="${R}" fill="${color(s.ci)}"/>`; return; }
      const [x0, y0] = pt(s.a0, R), [x1, y1] = pt(s.a1, R);
      const large = s.a1 - s.a0 > 180 ? 1 : 0;
      svg += `<path d="M${C},${C} L${x0},${y0} A${R},${R} 0 ${large} 1 ${x1},${y1} Z" fill="${color(s.ci)}" stroke="#fff" stroke-width="2.5"/>`;
    });
    for (let i = 0; i < T; i++) {
      const [x, y] = pt((360 * i) / T, R);
      svg += `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}" stroke="rgba(255,255,255,.35)" stroke-width="1"/>`;
    }
    spans.forEach((s) => {
      const [x, y] = pt((s.a0 + s.a1) / 2, R * 0.64);
      const p = F(s.parts, T);
      const label = p.d === 1 ? '1' : `${p.n}/${p.d}`;
      svg += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="${s.a1 - s.a0 < 40 ? 13 : 17}" font-weight="700" fill="#fff" stroke="rgba(0,0,0,.35)" stroke-width="3" paint-order="stroke">${label}</text>`;
    });
    svg += `<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`;
    svg += `<circle cx="${C}" cy="${C}" r="9" fill="#fff" stroke="rgba(0,0,0,.35)" stroke-width="2"/></svg>`;
    $('#wheel').innerHTML = svg;
  }

  /* ---------- spinning ---------- */
  function weightedPick() {
    let r = Math.random() * total();
    for (const s of st.sectors) { if ((r -= s.parts) < 0) return s.ci; }
    return st.sectors[st.sectors.length - 1].ci;
  }
  function spinTo(ci) {
    const s = sectorSpans().find((x) => x.ci === ci);
    const margin = Math.min(6, (s.a1 - s.a0) / 4);
    const target = s.a0 + margin + Math.random() * (s.a1 - s.a0 - 2 * margin);
    // pointer is at the top (0°). Rotating by R moves angle θ to θ+R, so we need R ≡ −target.
    const base = st.rot + 360 * 3;
    const want = ((-target % 360) + 360) % 360;
    st.rot = base + ((want - (base % 360)) + 360) % 360;
    $('#wheel').style.transform = `rotate(${st.rot}deg)`;
  }
  function eventHappened(res) {
    if (st.ev === 'all') return res.every((c) => c === st.x);
    if (st.ev === 'none') return res.every((c) => c !== st.x);
    if (st.ev === 'atLeast') return res.some((c) => c === st.x);
    return res[0] === st.x && res[1] === st.y;
  }
  $('#spin-go').onclick = async () => {
    if (st.busy) return;
    st.busy = true; $('#spin-go').disabled = true;
    st.results = [];
    renderResults();
    for (let i = 0; i < st.n; i++) {
      const ci = weightedPick();
      spinTo(ci);
      await new Promise((r) => setTimeout(r, 1350));
      st.results.push(ci);
      renderResults();
    }
    st.trials++; if (eventHappened(st.results)) st.hits++;
    renderResults(true);
    st.busy = false; $('#spin-go').disabled = false;
  };
  function renderResults(done) {
    $('#spin-results').innerHTML = st.results.map((c, i) => `<span class="chip" style="background:${color(c)}">${i + 1}: ${name(c)}</span>`).join('');
    const sim = $('#spin-sim');
    if (done) {
      const ok = eventHappened(st.results);
      sim.innerHTML = `<span class="result-msg ${ok ? 'yes' : 'no'}">${ok ? '✓ The event happened' : '✗ The event did not happen'}</span><br>`;
    } else sim.innerHTML = '';
    if (st.trials) sim.innerHTML += `Tally: <b>${st.hits}</b> of <b>${st.trials}</b> trials (${(st.hits / st.trials).toFixed(3)}) vs. theoretical <b>${dec(theory().p, 3)}</b>`;
    else if (!st.results.length) sim.innerHTML = `Press Spin to run one trial (${st.n} spin${st.n > 1 ? 's' : ''}).`;
  }

  /* ---------- theory ---------- */
  function theory() {
    const p = pOf(st.x), q = F(1).sub(p), n = st.n;
    if (st.ev === 'all') return { p: p.pow(n), p1: p, q };
    if (st.ev === 'none') return { p: q.pow(n), p1: p, q };
    if (st.ev === 'atLeast') return { p: F(1).sub(q.pow(n)), p1: p, q };
    return { p: p.mul(pOf(st.y)), p1: p, q };
  }
  const pw = (f, n) => n === 1 ? `(${fr(f)})` : `(${fr(f)})<sup>${n}</sup>`;
  function renderCalc() {
    const { p, p1, q } = theory(), n = st.n, X = name(st.x);
    let h = '<h3>Calculation</h3>';
    h += `<div class="line" style="font-size:1rem">One spin: P(${X}) = ${fr(st.sectors.find((s) => s.ci === st.x).parts, total())}${pOf(st.x).d !== total() ? ' = ' + fr(p1) : ''}</div>`;
    if (st.ev === 'all') {
      h += `<p class="note">Spins are independent, so multiply: ${X} on spin 1 <b>and</b> spin 2${n > 2 ? ' <b>and</b> …' : ''}.</p>`;
      h += `<div class="line">P(all ${n} are ${X}) = ${Array(n).fill(fr(p1)).join(' · ')} = ${pw(p1, n)} = ${fr(p)} ${approx(p)}</div>`;
    } else if (st.ev === 'none') {
      h += `<p class="note">P(not ${X}) = 1 − ${fr(p1)} = ${fr(q)} on each spin. Multiply across the ${n} independent spins.</p>`;
      h += `<div class="line">P(no ${X}) = ${pw(q, n)} = ${fr(p)} ${approx(p)}</div>`;
    } else if (st.ev === 'atLeast') {
      h += `<p class="note">“At least one” is the <b>complement</b> of “none.” Find P(none) and subtract from 1.</p>`;
      h += `<div class="line">P(at least one ${X}) = 1 − P(no ${X}) = 1 − ${pw(q, n)} = 1 − ${fr(q.pow(n))} = ${fr(p)} ${approx(p)}</div>`;
    } else {
      const Y = name(st.y);
      h += `<p class="note">The two spins are independent, so P(${X} then ${Y}) = P(${X}) · P(${Y}).</p>`;
      h += `<div class="line">P(${X}, then ${Y}) = ${fr(p1)} · ${fr(pOf(st.y))} = ${fr(p)} ${approx(p)}</div>`;
    }
    h += `<div class="callout">Why independent? The spinner has no memory. The result of one spin doesn’t change the sections for the next spin.</div>`;
    $('#spin-calc').innerHTML = h;
  }

  function render() {
    renderSectors(); renderSelects(); renderWheel(); renderCalc(); renderResults();
  }
  render();

  /* ---------- practice ---------- */
  practice($('#spin-practice'), () => {
    const pk = pick(Object.keys(PRESETS));
    const sectors = PRESETS[pk].map(([ci, parts]) => ({ ci, parts }));
    const T = sectors.reduce((s, x) => s + x.parts, 0);
    const xs = pick(sectors), ys = pick(sectors.filter((s) => s !== xs));
    const ev = pick(['all', 'none', 'atLeast', 'atLeast', 'seq']);
    const n = ev === 'seq' ? 2 : rand(2, 4);
    const p = F(xs.parts, T), q = F(1).sub(p);
    const desc = sectors.map((s) => `${name(s.ci).toLowerCase()} ${fr(s.parts, T)}`).join(', ');
    const X = name(xs.ci).toLowerCase(), Y = name(ys.ci).toLowerCase();
    let ans, qs, sol;
    if (ev === 'all') { ans = p.pow(n); qs = `all ${n} spins land on ${X}`; sol = `(${p})<sup>${n}</sup> = <b>${ans}</b>`; }
    if (ev === 'none') { ans = q.pow(n); qs = `none of the ${n} spins land on ${X}`; sol = `(${q})<sup>${n}</sup> = <b>${ans}</b>`; }
    if (ev === 'atLeast') { ans = F(1).sub(q.pow(n)); qs = `at least one of ${n} spins lands on ${X}`; sol = `1 − (${q})<sup>${n}</sup> = <b>${ans}</b>`; }
    if (ev === 'seq') { ans = p.mul(F(ys.parts, T)); qs = `the first spin is ${X} and the second is ${Y}`; sol = `${p} · ${F(ys.parts, T)} = <b>${ans}</b>`; }
    return {
      q: `A spinner has these sections: ${desc}. What is the probability that ${qs}?`,
      ans, solution: `${sol} ≈ ${dec(ans)}`,
      show: () => { Object.assign(st, { sectors, n, ev, x: xs.ci, y: ys.ci }); resetTally(); render(); },
    };
  });
})();
