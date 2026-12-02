/* Shared helpers: exact fractions, formatting, the practice-question card. */
(function () {
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };

  class Frac {
    constructor(n, d = 1) {
      if (d < 0) { n = -n; d = -d; }
      const g = gcd(n, d);
      this.n = n / g; this.d = d / g;
    }
    add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
    div(o) { return new Frac(this.n * o.d, this.d * o.n); }
    pow(k) { let r = new Frac(1); for (let i = 0; i < k; i++) r = r.mul(this); return r; }
    eq(o) { return this.n === o.n && this.d === o.d; }
    get v() { return this.n / this.d; }
    toString() { return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
  }
  const F = (n, d) => new Frac(n, d);

  /** stacked fraction html; pass raw numbers to show an unreduced fraction */
  function fr(n, d) {
    if (n instanceof Frac) { d = n.d; n = n.n; }
    if (d === 1) return `<span>${n}</span>`;
    return `<span class="frac"><span class="n">${n}</span><span class="d">${d}</span></span>`;
  }
  const dec = (x, p = 4) => {
    const v = x instanceof Frac ? x.v : x;
    if (v === 0 || v === 1) return String(v);
    return (+v.toFixed(p)).toString();
  };
  const approx = (x) => `<span class="dec">≈ ${dec(x)}</span>`;

  const $ = (sel, root = document) => root.querySelector(sel);
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function seg(container, options, current, onPick) {
    container.innerHTML = '';
    options.forEach(([val, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (val === current) b.className = 'on';
      b.onclick = (e) => { e.preventDefault(); onPick(val); };
      container.appendChild(b);
    });
  }

  function stepper(value, min, max, onChange) {
    const s = document.createElement('span');
    s.className = 'stepper';
    s.innerHTML = `<button type="button" aria-label="decrease">−</button><span>${value}</span><button type="button" aria-label="increase">+</button>`;
    const [minus, , plus] = s.children;
    minus.disabled = value <= min; plus.disabled = value >= max;
    minus.onclick = () => onChange(Math.max(min, value - 1));
    plus.onclick = () => onChange(Math.min(max, value + 1));
    return s;
  }

  /** parse "3/8", "0.375", ".375", "37.5%" */
  function parseAnswer(s) {
    s = String(s).trim().replace(/\s+/g, '');
    if (!s) return null;
    if (s.endsWith('%')) { const v = parseFloat(s); return isNaN(v) ? null : v / 100; }
    if (s.includes('/')) {
      const [a, b] = s.split('/').map(Number);
      return (isFinite(a) && isFinite(b) && b !== 0) ? a / b : null;
    }
    const v = Number(s);
    return isFinite(v) ? v : null;
  }
  function close(x, ans) {
    const tol = ans < 0.01 ? 0.02 * ans : 0.0006;
    return Math.abs(x - ans) <= tol;
  }

  /**
   * Practice card. gen() -> { q: html, ans: Frac|number, solution: html, show?: fn }
   */
  function practice(container, gen) {
    let cur;
    container.innerHTML = `
      <h3>Practice</h3>
      <p class="q"></p>
      <div class="row">
        <input type="text" placeholder="e.g. 5/12 or 0.417" aria-label="your answer">
        <button class="btn primary" data-a="check">Check</button>
        <button class="btn" data-a="show">Show me</button>
        <button class="btn ghost" data-a="reveal">Reveal</button>
        <button class="btn ghost" data-a="new">New question</button>
      </div>
      <div class="fb" hidden></div>`;
    const q = $('.q', container), inp = $('input', container), fb = $('.fb', container);
    const showBtn = $('[data-a=show]', container);
    const say = (cls, html) => { fb.hidden = false; fb.className = 'fb ' + cls; fb.innerHTML = html; };
    function next() {
      cur = gen();
      q.innerHTML = cur.q;
      inp.value = '';
      fb.hidden = true;
      showBtn.hidden = !cur.show;
    }
    function check() {
      const x = parseAnswer(inp.value);
      if (x === null) return say('bad', 'Type a fraction (like 3/8), a decimal, or a percent.');
      const ansV = cur.ans instanceof Frac ? cur.ans.v : cur.ans;
      if (close(x, ansV)) say('good', `<b>Correct!</b> ${cur.solution}`);
      else say('bad', 'Not quite. Try again, or press <b>Show me</b> to load it into the lab.');
    }
    $('[data-a=check]', container).onclick = check;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    $('[data-a=new]', container).onclick = next;
    $('[data-a=reveal]', container).onclick = () => say('show', cur.solution);
    showBtn.onclick = () => {
      cur.show();
      say('show', 'Loaded into the lab above. Look at the picture and the calculation, then try your answer.');
      container.closest('.lab').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    next();
  }

  const COLORS = [
    { name: 'Red', c: '#e5484d', s: 'R' },
    { name: 'Blue', c: '#3b82f6', s: 'B' },
    { name: 'Green', c: '#22a06b', s: 'G' },
    { name: 'Yellow', c: '#e0a100', s: 'Y' },
    { name: 'Purple', c: '#8b5cf6', s: 'P' },
    { name: 'Orange', c: '#f97316', s: 'O' },
  ];

  window.PL = { Frac, F, fr, dec, approx, $, rand, pick, seg, stepper, practice, COLORS };
})();
