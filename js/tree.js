/* Lab 3: tree diagrams for drawing marbles, with or without replacement. */
(function () {
  const { F, fr, approx, dec, $, rand, pick, seg, stepper, practice, COLORS } = PL;
  const MC = [0, 1, 2]; // red, blue, green marbles

  const st = { counts: [5, 3, 0], draws: 2, replace: false, ev: 'exactly1', x: 0, y: 1, drawn: null };

  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const name = (i) => COLORS[i].name;
  const letter = (i) => COLORS[i].s;

  function build(counts, draws, replace) {
    const T0 = sum(counts);
    function node(cnts, depth, path, prob) {
      const n = { path, prob, children: [] };
      if (depth === draws) return n;
      const T = replace ? T0 : sum(cnts);
      cnts.forEach((c, i) => {
        if (c <= 0) return;
        const next = replace ? cnts : cnts.map((v, j) => (j === i ? v - 1 : v));
        n.children.push({ ci: i, num: c, den: T, node: node(next, depth + 1, [...path, i], prob.mul(F(c, T))) });
      });
      return n;
    }
    return node(counts, 0, [], F(1));
  }
  function test(path, s = st) {
    const { ev, x, y } = s;
    if (ev === 'all') return path.every((c) => c === x);
    if (ev === 'none') return path.every((c) => c !== x);
    if (ev === 'atLeast') return path.some((c) => c === x);
    if (ev === 'exactly1') return path.filter((c) => c === x).length === 1;
    if (ev === 'same') return path.every((c) => c === path[0]);
    return path[0] === x && path[1] === y;
  }
  function leaves(n, out = []) {
    if (!n.children.length) out.push(n); else n.children.forEach((c) => leaves(c.node, out));
    return out;
  }
  const evText = (s = st) => {
    const X = name(s.x).toLowerCase(), Y = name(s.y).toLowerCase();
    return {
      all: `all ${s.draws} marbles are ${X}`, none: `none of the marbles are ${X}`,
      atLeast: `at least one marble is ${X}`, exactly1: `exactly one marble is ${X}`,
      same: `all the marbles are the same color`, seq: `the 1st marble is ${X} and the 2nd is ${Y}`,
    }[s.ev];
  };

  /* ---------- controls ---------- */
  function renderControls() {
    const box = $('#tree-counts');
    box.innerHTML = '';
    MC.forEach((i) => {
      const row = document.createElement('div');
      row.className = 'sector';
      row.innerHTML = `<span class="dot" style="background:${COLORS[i].c}"></span><span>${name(i)}</span>`;
      row.appendChild(stepper(st.counts[i], 0, 10, (v) => {
        const c = st.counts.slice(); c[i] = v;
        if (sum(c) < 1) return;
        st.counts = c; st.drawn = null; render();
      }));
      row.appendChild(document.createElement('span'));
      box.appendChild(row);
    });
    $('#tree-bag').innerHTML = MC.flatMap((i) => Array(st.counts[i]).fill(`<span class="marble" style="background:${COLORS[i].c}" title="${name(i)}"></span>`)).join('');
    seg($('#tree-draws'), [[2, '2 draws'], [3, '3 draws']], st.draws, (v) => { st.draws = v; st.drawn = null; render(); });
    seg($('#tree-replace'), [[true, 'With'], [false, 'Without']], st.replace, (v) => { st.replace = v; st.drawn = null; render(); });
    const opts = MC.map((i) => `<option value="${i}">${name(i)}</option>`).join('');
    $('#tree-x').innerHTML = opts; $('#tree-x').value = st.x;
    $('#tree-y').innerHTML = opts; $('#tree-y').value = st.y;
    $('#tree-event').value = st.ev;
    $('#tree-y-wrap').hidden = st.ev !== 'seq';
    $('#tree-x').parentElement.hidden = st.ev === 'same';
  }
  $('#tree-event').onchange = (e) => { st.ev = e.target.value; render(); };
  $('#tree-x').onchange = (e) => { st.x = +e.target.value; render(); };
  $('#tree-y').onchange = (e) => { st.y = +e.target.value; render(); };
  $('#tree-draw').onclick = () => {
    if (!valid()) return;
    let n = build(st.counts, st.draws, st.replace);
    const path = [];
    while (n.children.length) {
      let r = Math.random() * n.children[0].den, ch = n.children[n.children.length - 1];
      for (const c of n.children) { if ((r -= c.num) < 0) { ch = c; break; } }
      path.push(ch.ci); n = ch.node;
    }
    st.drawn = path;
    render();
  };
  const valid = () => st.replace || sum(st.counts) >= st.draws;

  /* ---------- tree svg ---------- */
  function renderTree() {
    const wrap = $('#tree-svg');
    if (!valid()) { wrap.innerHTML = `<p class="hint">Without replacement you need at least ${st.draws} marbles in the bag.</p>`; return; }
    const root = build(st.counts, st.draws, st.replace);
    const nLeaves = leaves(root).length;
    const LEAF = Math.max(34, Math.min(80, 320 / nLeaves)), COL = 170, X0 = 24, TOP = 30;
    let li = 0;
    (function place(n, d) {
      n.x = X0 + d * COL;
      if (!n.children.length) { n.y = TOP + li++ * LEAF; n.hl = test(n.path); return; }
      n.children.forEach((c) => place(c.node, d + 1));
      n.y = (n.children[0].node.y + n.children[n.children.length - 1].node.y) / 2;
      n.hl = n.children.some((c) => c.node.hl);
    })(root, 0);
    const W = X0 + st.draws * COL + 260, H = TOP * 2 + (li - 1) * LEAF;
    const onDrawn = (path) => st.drawn && path.every((c, i) => st.drawn[i] === c);
    let edges = '', labels = '', nodes = '', leafTxt = '';
    (function draw(n) {
      n.children.forEach((c) => {
        const k = c.node;
        const cls = onDrawn(k.path) ? 'edge drawn' : k.hl ? 'edge hl' : 'edge';
        edges += `<line class="${cls}" x1="${n.x}" y1="${n.y}" x2="${k.x}" y2="${k.y}"/>`;
        const mx = n.x + (k.x - n.x) * 0.45, my = n.y + (k.y - n.y) * 0.45;
        const t = `${c.num}/${c.den}`;
        labels += `<rect class="plabel-bg" x="${mx - t.length * 4 - 4}" y="${my - 10}" width="${t.length * 8 + 8}" height="19" rx="4"/><text class="plabel" x="${mx}" y="${my + 4}" text-anchor="middle">${t}</text>`;
        nodes += `<circle cx="${k.x}" cy="${k.y}" r="10" fill="${COLORS[c.ci].c}" stroke="var(--card)" stroke-width="2"/><text x="${k.x}" y="${k.y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${letter(c.ci)}</text>`;
        if (!k.children.length) {
          const steps = [];
          let m = root;
          k.path.forEach((ci) => { const ch = m.children.find((q) => q.ci === ci); steps.push(`${ch.num}/${ch.den}`); m = ch.node; });
          const txt = `${k.path.map(letter).join('')}:  ${steps.join(' · ')} = ${k.prob}`;
          leafTxt += `<text class="leaf-text ${k.hl ? 'hl' : ''}" x="${k.x + 20}" y="${k.y + 4}">${txt}</text>`;
        }
        draw(k);
      });
    })(root);
    nodes = `<circle cx="${root.x}" cy="${root.y}" r="6" fill="var(--muted)"/>` + nodes;
    const heads = Array.from({ length: st.draws }, (_, d) => `<text x="${X0 + (d + 0.5) * COL}" y="14" text-anchor="middle" font-size="12" fill="var(--muted)" font-weight="600">draw ${d + 1}</text>`).join('');
    wrap.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${heads}${edges}${labels}${nodes}${leafTxt}</svg>`;
    return root;
  }

  /* ---------- calc ---------- */
  function renderCalc(root) {
    const el = $('#tree-calc');
    if (!root) { el.innerHTML = ''; return; }
    const hits = leaves(root).filter((l) => test(l.path));
    const total = hits.reduce((s, l) => s.add(l.prob), F(0));
    let h = `<h3>Calculation</h3><p class="note">Event: ${evText()}. Multiply along each highlighted branch, then add the branches.</p>`;
    if (!hits.length) h += `<div class="line">No branch fits, so P = 0.</div>`;
    else if (hits.length <= 6) {
      hits.forEach((l) => { h += `<div class="line" style="font-size:1rem">P(${l.path.map(letter).join('')}) = ${fr(l.prob)}</div>`; });
      h += `<div class="line">P = ${hits.map((l) => fr(l.prob)).join(' + ')} = <span class="answer">${fr(total)}</span> ${approx(total)}</div>`;
    } else {
      h += `<div class="line">P = sum of ${hits.length} branches = <span class="answer">${fr(total)}</span> ${approx(total)}</div>`;
    }
    if (st.ev === 'atLeast' && hits.length) {
      const none = F(1).sub(total);
      h += `<p class="note">Shortcut: P(at least one ${name(st.x).toLowerCase()}) = 1 − P(none) = 1 − ${none} = ${total}.</p>`;
    }
    // dependence check on the 2nd draw
    const c = st.x, T = sum(st.counts), cn = st.counts[c];
    if (cn > 0 && T > 1) {
      const X = name(c).toLowerCase();
      const p2 = root.children.reduce((s, ch) => {
        const k = ch.node.children.find((q) => q.ci === c);
        return k ? s.add(F(ch.num, ch.den).mul(F(k.num, k.den))) : s;
      }, F(0));
      const cond = st.replace ? F(cn, T) : F(cn - 1, T - 1);
      const ind = cond.eq(p2);
      h += `<div class="callout ${ind ? 'good' : 'bad'}">
        <b>${st.replace ? 'With' : 'Without'} replacement:</b>
        P(2nd is ${X} | 1st is ${X}) = ${fr(cond)} &nbsp;vs.&nbsp; P(2nd is ${X}) = ${fr(p2)}.
        ${ind ? 'They are equal, so the draws are <b>independent</b>.'
              : 'They differ: the first draw changed what’s left in the bag, so the draws are <b>dependent</b>.'}
      </div>`;
    }
    if (st.drawn) {
      const ok = test(st.drawn);
      $('#tree-sim').innerHTML = `You drew <b>${st.drawn.map(name).join(', ')}</b>: event ${ok ? '<b style="color:var(--good)">happened ✓</b>' : '<b style="color:var(--bad)">did not happen ✗</b>'}. (Gold path in the tree.)`;
    } else $('#tree-sim').innerHTML = '';
    el.innerHTML = h;
  }

  function render() { renderControls(); renderCalc(renderTree()); }
  render();

  /* ---------- practice ---------- */
  practice($('#tree-practice'), () => {
    const three = Math.random() < 0.3;
    const counts = [rand(2, 6), rand(2, 6), three ? rand(1, 4) : 0];
    const s = {
      counts, draws: Math.random() < 0.25 ? 3 : 2, replace: Math.random() < 0.35,
      ev: pick(['all', 'none', 'atLeast', 'exactly1', 'same', 'seq']), x: rand(0, 1), y: 0,
    };
    s.y = s.x === 0 ? 1 : 0;
    if (s.ev === 'seq') s.draws = 2;
    const ans = leaves(build(s.counts, s.draws, s.replace)).filter((l) => test(l.path, s)).reduce((a, l) => a.add(l.prob), F(0));
    const bag = MC.filter((i) => counts[i]).map((i) => `${counts[i]} ${name(i).toLowerCase()}`).join(', ');
    return {
      q: `A bag has ${bag} marbles. You draw ${s.draws} marbles <b>${s.replace ? 'with' : 'without'}</b> replacement. What is the probability that ${evText(s)}?`,
      ans, solution: `Add the matching branches of the tree: P = <b>${ans}</b> ≈ ${dec(ans)}.`,
      show: () => { Object.assign(st, s, { drawn: null }); render(); },
    };
  });
})();
