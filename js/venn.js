/* Lab 5: Venn diagram with (roughly) area-proportional circles; addition rule,
   conditional probability, mutually exclusive vs independent. */
(function () {
  const { dec, $, rand, pick, practice } = PL;
  const st = { a: 0.5, b: 0.4, ab: 0.2, shade: 'union' };

  const W = 600, H = 360, RMAX = 150;
  const r4 = (x) => Math.round(x * 10000) / 10000;
  const lo = () => r4(Math.max(0, st.a + st.b - 1));
  const hi = () => r4(Math.min(st.a, st.b));
  const clampAB = () => { st.ab = r4(Math.min(hi(), Math.max(lo(), st.ab))); };

  /* ---------- controls ---------- */
  const sa = $('#v-a'), sb = $('#v-b'), sab = $('#v-ab');
  sa.oninput = () => { st.a = +sa.value; clampAB(); render(); };
  sb.oninput = () => { st.b = +sb.value; clampAB(); render(); };
  sab.oninput = () => { st.ab = +sab.value; clampAB(); render(); };
  $('#v-indep').onclick = () => { st.ab = r4(st.a * st.b); render(); };
  $('#v-me').onclick = () => {
    if (st.a + st.b > 1) st.b = r4(1 - st.a);
    st.ab = 0; render();
  };
  $('#v-shade').onchange = (e) => { st.shade = e.target.value; render(); };

  /* ---------- geometry ---------- */
  function lens(r1, r2, d) {
    if (d >= r1 + r2) return 0;
    if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
    const a1 = Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
    const a2 = Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
    return r1 * r1 * a1 + r2 * r2 * a2 - 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  }
  function geometry() {
    const rA = Math.max(RMAX * Math.sqrt(st.a), 0), rB = Math.max(RMAX * Math.sqrt(st.b), 0);
    let d;
    if (st.ab <= 0) d = rA + rB + 24;
    else {
      const target = Math.PI * RMAX * RMAX * st.ab;
      let L = Math.abs(rA - rB), R = rA + rB;
      for (let i = 0; i < 60; i++) { const m = (L + R) / 2; if (lens(rA, rB, m) > target) L = m; else R = m; }
      d = (L + R) / 2;
    }
    const xA = W / 2 + rA - (d + rA + rB) / 2;
    return { rA, rB, xA, xB: xA + d, y: H / 2 + 6, d };
  }

  /* ---------- drawing ---------- */
  function renderSvg() {
    const g = geometry(), { rA, rB, xA, xB, y } = g;
    const SH = 'var(--accent)';
    const cA = (attrs = '') => `<circle cx="${xA}" cy="${y}" r="${rA}" ${attrs}/>`;
    const cB = (attrs = '') => `<circle cx="${xB}" cy="${y}" r="${rB}" ${attrs}/>`;
    const rect = (attrs = '') => `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="22" ${attrs}/>`;
    const defs = `<defs>
      <clipPath id="vClipA">${cA()}</clipPath>
      <clipPath id="vClipB">${cB()}</clipPath>
      <mask id="vNotA">${rect('fill="#fff"')}${cA('fill="#000"')}</mask>
      <mask id="vNotB">${rect('fill="#fff"')}${cB('fill="#000"')}</mask>
      <mask id="vNeither">${rect('fill="#fff"')}${cA('fill="#000"')}${cB('fill="#000"')}</mask>
    </defs>`;
    const fill = `fill="${SH}"`;
    const shapes = {
      union: `<g opacity=".55">${cA(fill)}${cB(fill)}</g>`,
      inter: `<g opacity=".7">${cA(fill + ' clip-path="url(#vClipB)"')}</g>`,
      aonly: `<g opacity=".55">${cA(fill + ' mask="url(#vNotB)"')}</g>`,
      bonly: `<g opacity=".55">${cB(fill + ' mask="url(#vNotA)"')}</g>`,
      neither: `<g opacity=".4">${rect(fill + ' mask="url(#vNeither)"')}</g>`,
      acomp: `<g opacity=".4">${rect(fill + ' mask="url(#vNotA)"')}</g>`,
      agb: `<g opacity=".55">${rect('fill="var(--dim)" mask="url(#vNotB)"')}</g><g opacity=".22">${cB(fill)}</g><g opacity=".75">${cA(fill + ' clip-path="url(#vClipB)"')}</g>`,
      bga: `<g opacity=".55">${rect('fill="var(--dim)" mask="url(#vNotA)"')}</g><g opacity=".22">${cA(fill)}</g><g opacity=".75">${cB(fill + ' clip-path="url(#vClipA)"')}</g>`,
    };
    const outline = 'fill="none" stroke-width="2.5"';
    let lbl = '';
    const T = (x, yy, t, extra = '') => `<text class="v-label ${extra}" x="${x}" y="${yy}" text-anchor="middle">${t}</text>`;
    const aOnly = st.a - st.ab, bOnly = st.b - st.ab, nei = 1 - st.a - st.b + st.ab;
    if (rA > 2) lbl += T(xA - rA * 0.7, y - rA - 8 < 24 ? 24 : y - rA - 8, 'A', 'v-name');
    if (rB > 2) lbl += T(xB + rB * 0.7, y - rB - 8 < 24 ? 24 : y - rB - 8, 'B', 'v-name');
    // region numbers, centred in each region along the horizontal axis
    if (aOnly > 0.0001 && rA > 2) lbl += T(st.ab > 0 ? (xA - rA + Math.max(xB - rB, xA - rA)) / 2 : xA, y + 5, f(aOnly));
    if (bOnly > 0.0001 && rB > 2) lbl += T(st.ab > 0 ? (xB + rB + Math.min(xA + rA, xB + rB)) / 2 : xB, y + 5, f(bOnly));
    if (st.ab > 0.0001) lbl += T((Math.max(xA - rA, xB - rB) + Math.min(xA + rA, xB + rB)) / 2, y + 5, f(st.ab));
    lbl += T(W - 60, H - 18, `neither ${f(nei)}`);
    lbl += `<text x="18" y="28" font-size="14" font-weight="700" fill="var(--muted)">S</text>`;
    $('#v-svg').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Venn diagram">${defs}
      ${rect('fill="var(--bg)" stroke="var(--line)" stroke-width="2"')}
      ${shapes[st.shade]}
      ${rA > 0 ? cA(`${outline} stroke="var(--red)"`) : ''}
      ${rB > 0 ? cB(`${outline} stroke="var(--blue)"`) : ''}
      ${lbl}</svg>`;
  }
  const f = (x) => dec(r4(x), 4);

  /* ---------- calc ---------- */
  function renderCalc() {
    const { a, b, ab } = st;
    const A = f(a), B = f(b), AB = f(ab);
    const div = (n, d) => (d > 0 ? f(n / d) : 'undefined');
    const lines = {
      union: ['P(A or B) = P(A) + P(B) − P(A and B)', `= ${A} + ${B} − ${AB} = <span class="answer">${f(a + b - ab)}</span>`,
        'Subtract the overlap so it isn’t counted twice.'],
      inter: ['P(A and B)', `= <span class="answer">${AB}</span>`, ab === 0 ? 'No overlap: A and B are mutually exclusive.' :
        `If A and B were independent this would be P(A)·P(B) = ${A} · ${B} = ${f(a * b)}.`],
      aonly: ['P(A and not B) = P(A) − P(A and B)', `= ${A} − ${AB} = <span class="answer">${f(a - ab)}</span>`, ''],
      bonly: ['P(B and not A) = P(B) − P(A and B)', `= ${B} − ${AB} = <span class="answer">${f(b - ab)}</span>`, ''],
      neither: ['P(neither) = 1 − P(A or B)', `= 1 − ${f(a + b - ab)} = <span class="answer">${f(1 - a - b + ab)}</span>`, ''],
      acomp: ['P(not A) = 1 − P(A)', `= 1 − ${A} = <span class="answer">${f(1 - a)}</span>`, 'The complement rule.'],
      agb: ['P(A | B) = P(A and B) ÷ P(B)', `= ${AB} ÷ ${B} = <span class="answer">${div(ab, b)}</span>`,
        'B becomes the whole world (everything else is greyed out). What fraction of B is also A?'],
      bga: ['P(B | A) = P(A and B) ÷ P(A)', `= ${AB} ÷ ${A} = <span class="answer">${div(ab, a)}</span>`,
        'A becomes the whole world. What fraction of A is also B?'],
    }[st.shade];
    $('#v-calc').innerHTML = `<h3>Calculation</h3><div class="line">${lines[0]}</div><div class="line">${lines[1]}</div>${lines[2] ? `<p class="note">${lines[2]}</p>` : ''}`;

    const me = ab === 0;
    const ind = Math.abs(ab - a * b) < 0.00005;
    $('#v-badges').innerHTML = `
      <div class="badge ${me ? 'yes' : 'no'}"><b>Mutually exclusive?</b> ${me ? 'Yes' : 'No'}: P(A and B) = ${AB}</div>
      <div class="badge ${ind ? 'yes' : 'no'}"><b>Independent?</b> ${ind ? 'Yes' : 'No'}: P(A)·P(B) = ${f(a * b)} ${ind ? '=' : '≠'} ${AB}</div>
      ${me && a > 0 && b > 0 ? '<div class="badge no">Mutually exclusive events with nonzero probabilities are always <b>dependent</b>: if A happens, B can’t.</div>' : ''}`;
  }

  function render() {
    sa.value = st.a; sb.value = st.b;
    sab.min = lo(); sab.max = hi(); sab.value = st.ab;
    $('#v-a-out').textContent = f(st.a); $('#v-b-out').textContent = f(st.b); $('#v-ab-out').textContent = f(st.ab);
    $('#v-shade').value = st.shade;
    renderSvg(); renderCalc();
  }
  render();

  /* ---------- practice ---------- */
  practice($('#v-practice'), () => {
    const a = rand(2, 7) / 10, b = rand(2, 6) / 10;
    const kind = pick(['ind', 'ind', 'me', 'given']);
    let ab, info;
    if (kind === 'ind') { ab = r4(a * b); info = `A and B are <b>independent</b>`; }
    else if (kind === 'me') {
      const bb = Math.min(b, r4(1 - a));
      return mk(a, bb, 0, `A and B are <b>mutually exclusive</b>`);
    } else { ab = r4(Math.max(0.05, Math.min(a, b) - rand(1, 2) / 10)); info = `P(A and B) = ${ab}`; }
    return mk(a, b, ab, info);

    function mk(a, b, ab, info) {
      const ask = pick(['union', 'agb', 'neither', 'union', 'bga']);
      const ans = { union: a + b - ab, agb: ab / b, bga: ab / a, neither: 1 - a - b + ab }[ask];
      const what = { union: 'P(A or B)', agb: 'P(A | B)', bga: 'P(B | A)', neither: 'P(neither A nor B)' }[ask];
      const extra = kind === 'ind' ? ` (independent: P(A and B) = ${a} · ${b} = ${ab})` : '';
      return {
        q: `P(A) = ${a}, P(B) = ${b}, and ${info}. Find <b>${what}</b>.`,
        ans: r4(ans),
        solution: `${what} = <b>${f(ans)}</b>${extra}. Press “Show me” to see it on the diagram.`,
        show: () => { Object.assign(st, { a, b, ab, shade: ask }); render(); },
      };
    }
  });
})();
