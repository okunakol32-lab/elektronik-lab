'use strict';
/* ---- Multimetre çizimi ---- */
const DIAL = { off: ['OFF', -150], vdc: ['V⎓', -90], ohm: ['Ω', -35], diode: ['->|-', 25], buzz: ['Buzzer', 85], cap: ['µF', 145] };
function meterSVG(mode, reading) {
  const marks = Object.entries(DIAL).map(([k, [t, a]]) => {
    const r = a * Math.PI / 180, x = 100 + 66 * Math.sin(r), y = 172 - 58 * Math.cos(r);
    return `<text x="${x}" y="${y + 4}" text-anchor="middle" style="fill:${k === mode ? '#00f0ff' : '#8d9ab3'};font-weight:${k === mode ? 700 : 400}">${esc(t)}</text>`;
  }).join('');
  const len = String(reading).length;
  return `<svg viewBox="0 0 200 275" role="img" aria-label="Multimetre: ${esc(DIAL[mode][0])} ${esc(reading)}">
    <rect x="4" y="4" width="192" height="266" rx="18" fill="#151e31" stroke="#ff9500" stroke-width="3"/>
    <rect x="16" y="16" width="168" height="62" rx="8" fill="#03231a" stroke="#00e676"/>
    <text x="176" y="55" text-anchor="end" style="fill:#00e676;font:700 ${len > 18 ? 10 : len > 11 ? 14 : 24}px ui-monospace,monospace">${esc(reading)}</text>
    ${marks}<circle cx="100" cy="172" r="34" fill="#0b0f19" stroke="#00f0ff" stroke-width="2"/>
    <g transform="rotate(${DIAL[mode][1]} 100 172)" style="transition:transform .4s"><path d="M100 172V142" stroke="#ff9500" stroke-width="7" stroke-linecap="round"/></g>
    <circle cx="70" cy="257" r="9" fill="#000" stroke="#aaa"/><circle cx="130" cy="257" r="9" fill="#ff4d6a" stroke="#fff"/>
    <text x="70" y="244" text-anchor="middle">COM</text><text x="130" y="244" text-anchor="middle">VΩ</text></svg>`;
}

/* ---- Sanal multimetre motoru ----
   els: {t:'W'|'R'|'D'|'C', a, b, v}  (D için a=anot, b=katot) */
const VMeter = {
  nets(els) {
    const parent = {};
    const find = n => (parent[n] === undefined || parent[n] === n) ? n : (parent[n] = find(parent[n]));
    els.filter(e => e.t === 'W').forEach(e => { parent[find(e.a)] = find(e.b); });
    return find;
  },
  resistance(els, a, b) {
    const f = this.nets(els), A = f(a), B = f(b);
    if (A === B) return 0.2;
    const res = els.filter(e => e.t === 'R').map(e => [f(e.a), f(e.b), e.v]).filter(e => e[0] !== e[1]);
    const seen = new Set([B]), stack = [B];
    while (stack.length) { const n = stack.pop(); res.forEach(([x, y]) => { const o = x === n ? y : y === n ? x : null; if (o && !seen.has(o)) { seen.add(o); stack.push(o); } }); }
    if (!seen.has(A)) return Infinity;
    const ids = [...seen].filter(n => n !== B), k = ids.length;
    const M = ids.map(() => new Array(k + 1).fill(0));
    res.forEach(([x, y, r]) => {
      const i = ids.indexOf(x), j = ids.indexOf(y), g = 1 / r;
      if (i >= 0) M[i][i] += g;
      if (j >= 0) M[j][j] += g;
      if (i >= 0 && j >= 0) { M[i][j] -= g; M[j][i] -= g; }
    });
    M[ids.indexOf(A)][k] = 1;
    for (let c = 0; c < k; c++) for (let r = 0; r < k; r++) {
      if (r === c || !M[r][c]) continue;
      const q = M[r][c] / M[c][c];
      for (let j = c; j <= k; j++) M[r][j] -= q * M[c][j];
    }
    const i = ids.indexOf(A);
    return M[i][k] / M[i][i];
  },
  fmtR: r => !isFinite(r) ? 'OL' : r >= 1e6 ? (r / 1e6).toFixed(2) + ' MΩ' : r >= 1000 ? (r / 1000).toFixed(3) + ' kΩ' : r.toFixed(1) + ' Ω',
  measure(sc, mode, red, black, powered) {
    if (mode === 'off') return { text: '', beep: false };
    if (!red || !black) return { text: mode === 'vdc' ? '0.00 V' : mode === 'cap' ? '0.000 nF' : 'OL', beep: false };
    if (mode === 'vdc') {
      const d = powered ? sc.v[red] - sc.v[black] : 0;
      const pulse = powered && (sc.pulse || []).some(n => n === red || n === black) && d !== 0;
      return { text: (Math.abs(d) < 0.005 ? '0.00' : d.toFixed(2)) + ' V' + (pulse ? ' ~' : ''), beep: false };
    }
    if (powered) return { text: 'Önce enerjiyi kes!', beep: false, danger: true };
    const R = this.resistance(sc.els, red, black);
    if (mode === 'ohm') return { text: this.fmtR(R), beep: false };
    if (mode === 'buzz') return { text: R < 30 ? this.fmtR(R) + ' BİİP' : R < 2000 ? this.fmtR(R) : 'OL', beep: R < 30 };
    const f = this.nets(sc.els), A = f(red), B = f(black);
    if (mode === 'diode') {
      if (A === B) return { text: '0.000 V BİİP', beep: true };
      const fwd = sc.els.find(e => e.t === 'D' && f(e.a) === A && f(e.b) === B);
      const viaR = R * 0.001;
      if (fwd) return { text: Math.min(fwd.v, viaR).toFixed(3) + ' V', beep: false };
      return { text: viaR < 2 ? viaR.toFixed(3) + ' V' : 'OL', beep: R < 30 };
    }
    if (A === B) return { text: 'OL / Err', beep: false };
    const caps = sc.els.filter(e => e.t === 'C' && ((f(e.a) === A && f(e.b) === B) || (f(e.a) === B && f(e.b) === A)));
    const c = caps.reduce((s, e) => s + e.v, 0);
    return { text: !c ? '0.000 nF' : c >= 1e-6 ? (c * 1e6).toFixed(1) + ' µF' : (c * 1e9).toFixed(1) + ' nF', beep: false };
  },
  beep() {
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.frequency.value = 2200; g.gain.value = 0.05; o.connect(g); g.connect(this.ctx.destination);
      o.start(); o.stop(this.ctx.currentTime + 0.18);
    } catch (e) { /* ses desteklenmiyor */ }
  }
};

/* ---- Canlı simülatör ---- */
const Sim = {
  on: true, burnt: false, I: 0, offset: 0, last: 0,
  LED: { red: [2.0, '#ff3b4e'], green: [2.2, '#00e676'], blue: [3.0, '#3b9dff'] },
  init() {
    $('#simStage').innerHTML = `<svg viewBox="0 0 400 290" aria-label="Pil, anahtar, direnç ve LED devresi">
      <path class="wire" id="loop" d="M60 130V50H130M180 50H230M290 50H340V130M340 170V240H60V150"/>
      <path class="sym" d="M42 130h36M50 150h20"/><text x="36" y="134" text-anchor="end">+</text><text id="tV" x="82" y="144" class="val"></text>
      <g id="sw" style="cursor:pointer" role="button" tabindex="0" aria-label="Anahtar"><rect x="122" y="15" width="66" height="55" fill="transparent"/><circle class="sym" cx="132" cy="50" r="4"/><circle class="sym" cx="178" cy="50" r="4"/><path class="sym" id="blade"/><text x="155" y="80" text-anchor="middle">Anahtar</text></g>
      <rect class="box" x="230" y="39" width="60" height="22"/><text id="tR" x="260" y="80" text-anchor="middle" class="val"></text>
      <circle id="glow" cx="340" cy="150" r="46" opacity="0"/>
      <path id="ledBody" class="sym" d="M340 130v8M325 138h30l-15 22zM325 160h30M340 160v10"/><path class="sym" d="M362 142l14-10M362 154l14-10"/>
      <g id="boom"></g><g id="dots"></g></svg>`;
    this.path = $('#loop');
    this.len = this.path.getTotalLength();
    $('#dots').innerHTML = Array.from({ length: 22 }, () => '<circle r="3.5" fill="#00f0ff"/>').join('');
    this.dots = $$('#dots circle');
    ['slV', 'slR', 'ledColor'].forEach(id => $('#' + id).addEventListener('input', () => this.update()));
    const toggle = () => { this.on = !this.on; this.update(); };
    $('#swBtn').onclick = toggle;
    $('#sw').addEventListener('click', toggle);
    $('#sw').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    $('#newLed').onclick = () => { this.burnt = false; $('#boom').innerHTML = ''; this.update(); };
    this.update();
    requestAnimationFrame(t => this.frame(t));
  },
  update() {
    const V = +$('#slV').value, R = +$('#slR').value, [vf, color] = this.LED[$('#ledColor').value];
    let I = this.on && !this.burnt && V > vf ? (V - vf) / R : 0;
    if (I > 0.030) {
      this.burnt = true; I = 0;
      $('#boom').innerHTML = '<path class="boom" fill="#ff9500" d="M340 110l9 26 28-12-16 26 26 12-28 4 10 28-24-18-12 26-4-30-28 8 20-22-26-16 30 0z"/>';
      const st = $('#simStage'); st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake');
    }
    this.I = I;
    $('#outV').textContent = V.toFixed(1) + ' V'; $('#outR').textContent = R + ' Ω';
    $('#tV').textContent = V.toFixed(1) + ' V'; $('#tR').textContent = R + ' Ω';
    $('#blade').setAttribute('d', this.on ? 'M132 50L178 50' : 'M132 50L170 24');
    $('#swBtn').textContent = this.on ? '⏻ Anahtar: KAPALI devre (açık konuma al)' : '⏻ Anahtar: AÇIK devre (kapat)';
    $('#glow').setAttribute('fill', color); $('#glow').setAttribute('opacity', Math.min(0.8, I / 0.025 * 0.7));
    $('#ledBody').style.stroke = this.burnt ? '#555' : color;
    $('#newLed').hidden = !this.burnt;
    const vfNow = this.burnt ? 0 : I ? vf : 0;
    const vr = I * R, p = I * I * R;
    $('#stI').textContent = (I * 1000).toFixed(1) + ' mA';
    $('#stVr').textContent = vr.toFixed(2) + ' V';
    $('#stVf').textContent = (this.burnt && this.on ? V : vfNow || (this.on ? Math.min(V, vf) : 0)).toFixed(2) + ' V';
    $('#stP').textContent = (p * 1000).toFixed(0) + ' mW';
    const a = $('#simAlert');
    const [cls, msg] = this.burnt ? ['bad', '💥 LED yandı! Akım 30 mA sınırını aştı. Direnci büyüt veya gerilimi düşür, sonra yeni LED tak.']
      : !this.on ? ['warn', 'Anahtar açık: akım yok.']
      : p > 0.25 ? ['bad', '🔥 Direnç 1/4 W sınırını aşıyor!']
      : I > 0.020 ? ['warn', '⚠️ Aşırı akım: LED ömrü kısalır.']
      : I > 0 ? ['ok', '✓ Güvenli çalışma bölgesi'] : ['warn', 'Gerilim LED eşiğinin altında.'];
    a.className = 'alert ' + cls; a.textContent = msg;
  },
  frame(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000 || 0); this.last = t;
    if ($('#page-lab').classList.contains('on')) {
      this.offset = (this.offset + dt * this.I * 9000) % this.len;
      this.dots.forEach((d, i) => {
        const p = this.path.getPointAtLength((this.offset + i * this.len / this.dots.length) % this.len);
        d.setAttribute('cx', p.x); d.setAttribute('cy', p.y); d.setAttribute('opacity', this.I ? 1 : 0);
      });
    }
    requestAnimationFrame(x => this.frame(x));
  }
};
