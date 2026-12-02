/* Lab 4: two-way tables, conditional probability, independence, segmented bars. */
(function () {
  const { F, fr, approx, dec, $, rand, pick, practice } = PL;
  const BAR = ['#4f46e5', '#f97316', '#22a06b', '#e5484d'];

  const PRESETS = {
    transport: { rows: ['Junior', 'Senior'], cols: ['Drives', 'Bus', 'Walk'], d: [[30, 45, 25], [60, 20, 20]] },
    pets: { rows: ['Left-handed', 'Right-handed'], cols: ['Cat person', 'Dog person'], d: [[12, 18], [48, 72]] },
    sport: { rows: ['Plays a sport', 'No sport'], cols: ['Honor roll', 'Not honor roll'], d: [[42, 78], [38, 92]] },
  };
  const clone = (p) => ({ rows: p.rows.slice(), cols: p.cols.slice(), d: p.d.map((r) => r.slice()) });
  const st = { ...clone(PRESETS.transport), a: 0, b: 0, sel: 'AgB' };

  const rowT = (r) => st.d[r].reduce((s, x) => s + x, 0);
  const colT = (c) => st.d.reduce((s, r) => s + r[c], 0);
  const grand = () => st.d.reduce((s, r) => s + r.reduce((t, x) => t + x, 0), 0);

  /* each result: label, numerator count, denominator count, which cells to light up */
  function results() {
    const { a, b } = st, A = st.rows[a], B = st.cols[b];
    const cell = st.d[a][b], rA = rowT(a), cB = colT(b), G = grand();
    const rowCells = st.cols.map((_, c) => `${a},${c}`), colCells = st.rows.map((_, r) => `${r},${b}`);
    return [
      { id: 'A', lbl: `P(${A})`, n: rA, d: G, num: [`${a},T`], den: ['T,T'], why: `Row total ÷ grand total` },
      { id: 'B', lbl: `P(${B})`, n: cB, d: G, num: [`T,${b}`], den: ['T,T'], why: `Column total ÷ grand total` },
      { id: 'AB', lbl: `P(${A} and ${B})`, n: cell, d: G, num: [`${a},${b}`], den: ['T,T'], why: `The one cell in both ÷ grand total` },
      { id: 'AoB', lbl: `P(${A} or ${B})`, n: rA + cB - cell, d: G, num: [...new Set([...rowCells, ...colCells])], den: ['T,T'],
        why: `P(A) + P(B) − P(A and B) = (${rA} + ${cB} − ${cell}) ÷ ${G}` },
      { id: 'AgB', lbl: `P(${A} | ${B})`, n: cell, d: cB, num: [`${a},${b}`], den: [`T,${b}`], why: `Only look at the “${B}” column` },
      { id: 'BgA', lbl: `P(${B} | ${A})`, n: cell, d: rA, num: [`${a},${b}`], den: [`${a},T`], why: `Only look at the “${A}” row` },
    ];
  }
  const val = (r) => (r.d ? F(r.n, r.d) : null);

  /* ---------- table ---------- */
  function renderTable() {
    const R = results().find((r) => r.id === st.sel);
    const cls = (key) => (R.num.includes(key) ? 'num-hl' : '') + (R.den.includes(key) ? ' den-hl' : '');
    let h = '<thead><tr><th></th>';
    st.cols.forEach((c, j) => { h += `<th class="${cls(`H,${j}`)}"><input type="text" data-col="${j}" value="${esc(c)}"></th>`; });
    h += '<th>Total</th></tr></thead><tbody>';
    st.rows.forEach((r, i) => {
      h += `<tr><th class="rowh"><input type="text" data-row="${i}" value="${esc(r)}"></th>`;
      st.cols.forEach((_, j) => { h += `<td class="${cls(`${i},${j}`)}"><input type="number" min="0" data-cell="${i},${j}" value="${st.d[i][j]}"></td>`; });
      h += `<td class="tot ${cls(`${i},T`)}">${rowT(i)}</td></tr>`;
    });
    h += '<tr><th class="rowh">Total</th>';
    st.cols.forEach((_, j) => { h += `<td class="tot ${cls(`T,${j}`)}">${colT(j)}</td>`; });
    h += `<td class="tot ${cls('T,T')}">${grand()}</td></tr></tbody>`;
    $('#tw-table').innerHTML = h;
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  $('#tw-table').addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.cell) {
      const [i, j] = t.dataset.cell.split(',').map(Number);
      st.d[i][j] = Math.max(0, Math.round(+t.value || 0));
    } else if (t.dataset.row) st.rows[+t.dataset.row] = t.value.trim() || `Row ${+t.dataset.row + 1}`;
    else if (t.dataset.col) st.cols[+t.dataset.col] = t.value.trim() || `Col ${+t.dataset.col + 1}`;
    render();
  });

  /* ---------- side controls ---------- */
  function renderSelects() {
    $('#tw-a').innerHTML = st.rows.map((r, i) => `<option value="${i}">${esc(r)}</option>`).join('');
    $('#tw-b').innerHTML = st.cols.map((c, j) => `<option value="${j}">${esc(c)}</option>`).join('');
    $('#tw-a').value = st.a; $('#tw-b').value = st.b;
  }
  $('#tw-a').onchange = (e) => { st.a = +e.target.value; render(); };
  $('#tw-b').onchange = (e) => { st.b = +e.target.value; render(); };
  $('#tw-preset').onchange = (e) => { Object.assign(st, clone(PRESETS[e.target.value]), { a: 0, b: 0 }); render(); };
  $('#tw-addrow').onclick = () => { if (st.rows.length < 4) { st.rows.push(`Row ${st.rows.length + 1}`); st.d.push(st.cols.map(() => 10)); render(); } };
  $('#tw-delrow').onclick = () => { if (st.rows.length > 2) { st.rows.pop(); st.d.pop(); st.a = Math.min(st.a, st.rows.length - 1); render(); } };
  $('#tw-addcol').onclick = () => { if (st.cols.length < 4) { st.cols.push(`Col ${st.cols.length + 1}`); st.d.forEach((r) => r.push(10)); render(); } };
  $('#tw-delcol').onclick = () => { if (st.cols.length > 2) { st.cols.pop(); st.d.forEach((r) => r.pop()); st.b = Math.min(st.b, st.cols.length - 1); render(); } };

  function renderResults() {
    const box = $('#tw-results');
    box.innerHTML = results().map((r) => {
      const v = val(r);
      return `<button class="res ${r.id === st.sel ? 'on' : ''}" data-id="${r.id}"><span>${esc(r.lbl)}</span><span class="v">${v ? `${r.n}/${r.d}` : '—'}</span></button>`;
    }).join('');
    box.querySelectorAll('.res').forEach((b) => { b.onclick = () => { st.sel = b.dataset.id; render(); }; });
  }

  /* ---------- segmented bars ---------- */
  function renderMosaic() {
    const bar = (counts, total, faded) => `<div class="mosaic-bar">${counts.map((n, j) => {
      const pct = total ? (100 * n) / total : 0;
      return `<div style="flex-basis:${pct}%;background:${BAR[j % BAR.length]}" class="${faded(j) ? 'faded' : ''}" title="${esc(st.cols[j])}: ${n}/${total}">${pct >= 9 ? Math.round(pct) + '%' : ''}</div>`;
    }).join('')}</div>`;
    let h = '';
    st.rows.forEach((r, i) => {
      h += `<div class="mosaic-row"><span class="lbl" title="${esc(r)}" style="${i === st.a ? 'color:var(--accent)' : ''}">${esc(r)}</span>${bar(st.d[i], rowT(i), (j) => i === st.a && j !== st.b)}</div>`;
    });
    h += `<div class="mosaic-row all"><span class="lbl">All</span>${bar(st.cols.map((_, j) => colT(j)), grand(), () => false)}</div>`;
    h += `<div class="mosaic-legend">${st.cols.map((c, j) => `<span><i class="sw" style="background:${BAR[j % BAR.length]}"></i>${esc(c)}</span>`).join('')}</div>`;
    $('#tw-mosaic').innerHTML = h;
  }

  /* ---------- calc ---------- */
  function renderCalc() {
    const rs = results(), R = rs.find((r) => r.id === st.sel);
    const A = esc(st.rows[st.a]), B = esc(st.cols[st.b]);
    let h = `<h3>Calculation</h3><p class="note">${esc(R.why)}. Highlighted cells are the numerator; outlined cells are the denominator.</p>`;
    const v = val(R);
    h += v ? `<div class="line">${esc(R.lbl)} = ${fr(R.n, R.d)} ${v.d !== R.d ? '= ' + fr(v) : ''} ${approx(v)}</div>`
           : `<div class="line">${esc(R.lbl)} is undefined (denominator is 0).</div>`;
    const pA = val(rs[0]), pAgB = val(rs[4]);
    if (pA && pAgB) {
      const ind = pA.eq(pAgB);
      h += `<div class="callout ${ind ? 'good' : 'bad'}"><b>Independence check:</b> P(${A} | ${B}) = ${fr(rs[4].n, rs[4].d)} ${approx(pAgB)} &nbsp;vs.&nbsp; P(${A}) = ${fr(rs[0].n, rs[0].d)} ${approx(pA)}.
        ${ind ? `Equal, so “${A}” and “${B}” are <b>independent</b>.` : `Not equal, so “${A}” and “${B}” are <b>not independent</b>: knowing ${B} changes the chance of ${A}.`}</div>`;
    }
    $('#tw-calc').innerHTML = h;
  }

  function render() { renderSelects(); renderTable(); renderResults(); renderMosaic(); renderCalc(); }
  render();

  /* ---------- practice ---------- */
  // each problem carries its own copy of the table, so it never depends on what's in the lab
  function tableHtml(t) {
    const rT = (i) => t.d[i].reduce((s, x) => s + x, 0), cT = (j) => t.d.reduce((s, r) => s + r[j], 0);
    let h = `<table class="mini"><tr><th></th>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}<th>Total</th></tr>`;
    t.rows.forEach((r, i) => { h += `<tr><th>${esc(r)}</th>${t.d[i].map((v) => `<td>${v}</td>`).join('')}<td><b>${rT(i)}</b></td></tr>`; });
    h += `<tr><th>Total</th>${t.cols.map((_, j) => `<td><b>${cT(j)}</b></td>`).join('')}<td><b>${t.d.flat().reduce((s, x) => s + x, 0)}</b></td></tr></table>`;
    return h;
  }
  practice($('#tw-practice'), () => {
    const key = pick(Object.keys(PRESETS)), snap = clone(PRESETS[key]);
    const a = rand(0, snap.rows.length - 1), b = rand(0, snap.cols.length - 1);
    const saved = { ...clone(st), a: st.a, b: st.b, sel: st.sel };
    Object.assign(st, clone(snap), { a, b });
    const R = pick(results().filter((r) => r.d > 0));
    Object.assign(st, saved);
    const ans = F(R.n, R.d);
    return {
      q: `Using this table, find <b>${esc(R.lbl)}</b>.${tableHtml(snap)}`,
      ans, solution: `${esc(R.why)}: ${R.n}/${R.d} = <b>${ans}</b> ≈ ${dec(ans)}.`,
      show: () => { Object.assign(st, clone(snap), { a, b, sel: R.id }); $('#tw-preset').value = key; render(); },
    };
  });
})();
