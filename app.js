'use strict';
/* ---- Bildirim ---- */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600);
}

/* ---- Quiz + aralıklı tekrar (Leitner) ---- */
const COLORS = [['Siyah', '#111'], ['Kahverengi', '#7a3e12'], ['Kırmızı', '#d62828'], ['Turuncu', '#f77f00'], ['Sarı', '#ffd60a'], ['Yeşil', '#2b9348'], ['Mavi', '#1d6fd6'], ['Mor', '#7b2cbf'], ['Gri', '#8a8a8a'], ['Beyaz', '#f4f4f4']];
const fmtOhm = v => v >= 1e6 ? +(v / 1e6).toFixed(2) + ' MΩ' : v >= 1000 ? +(v / 1000).toFixed(2) + ' kΩ' : v + ' Ω';
const colorQ = (v) => {
  const s = String(v), d1 = +s[0], d2 = +s[1], mul = s.length - 2;
  return { id: 'renk-' + v, kat: 'Renk kodu', soru: `Bu direncin değeri nedir? (${[d1, d2, mul].map(i => COLORS[i][0]).join(' – ')} – Altın)`,
    bands: [COLORS[d1][1], COLORS[d2][1], COLORS[mul][1], '#d4af37'], sec: [fmtOhm(v), fmtOhm(v * 10), fmtOhm(v / 10), fmtOhm(v * 100)],
    acik: `${d1}, ${d2} ve çarpan ×10^${mul}: ${fmtOhm(v)}. Altın = %5.` };
};
const QQ = (id, kat, soru, dogru, y1, y2, y3, acik) => ({ id, kat, soru, sec: [dogru, y1, y2, y3], acik });
const QUESTIONS = [
  ...[220, 470, 1000, 4700, 10000, 33000, 100000, 1000000, 150, 6800].map(colorQ),
  QQ('ohm1', 'Ohm kanunu', '12 V, 1 kΩ dirence uygulanırsa akım kaç olur?', '12 mA', '120 mA', '1,2 mA', '83 mA', 'I = V / R = 12 / 1000 = 0,012 A.'),
  QQ('ohm2', 'Ohm kanunu', '9 V pil, Vf = 2 V LED, 10 mA için seri direnç?', '700 Ω (680 Ω kullanılır)', '900 Ω', '200 Ω', '70 Ω', 'R = (9 − 2) / 0,01 = 700 Ω.'),
  QQ('ohm3', 'Ohm kanunu', '100 Ω üzerinden 50 mA geçerse direncin gücü?', '0,25 W', '5 W', '0,5 W', '0,025 W', 'P = I²R = 0,05² × 100 = 0,25 W.'),
  QQ('ohm4', 'Ohm kanunu', 'İki adet 1 kΩ direnç paralel bağlanırsa toplam?', '500 Ω', '2 kΩ', '1 kΩ', '250 Ω', 'Eşit iki paralel direnç değerin yarısıdır.'),
  QQ('diyot1', 'Diyot', '1N4007 üzerindeki gri şerit neyi gösterir?', 'Katot', 'Anot', 'Gerilim sınıfı', 'Toprak', 'Şerit katodu gösterir; akım anottan katoda akar.'),
  QQ('diyot2', 'Diyot', 'Sağlam silisyum diyot, kırmızı prob anotta iken ne okunur?', '≈0,6 V', '0,000 V ve bip', 'OL', '5 V', 'İleri yönde eşik gerilimi okunur.'),
  QQ('diyot3', 'Diyot', 'Röle bobinine paralel diyot nasıl bağlanır?', 'Katot artıya (ters yönde)', 'Anot artıya', 'Bobine seri', 'Yönü önemsiz', 'Bobin kapanırken oluşan ters gerilimi söndürür.'),
  QQ('diyot4', 'Diyot', 'LED’in uzun bacağı genellikle hangisidir?', 'Anot (+)', 'Katot (−)', 'Toprak', 'Fark etmez', 'Uzun bacak anottur.'),
  QQ('olc1', 'Ölçüm', 'Direnç ölçerken hangisi doğrudur?', 'Enerji kesilir', 'Devre enerjili olmalı', 'Akım kademesi seçilir', 'Siyah prob 10A girişine takılır', 'Ohmmetre kendi gerilimini uygular.'),
  QQ('olc2', 'Ölçüm', 'Akım ölçmek için multimetre nasıl bağlanır?', 'Devreye seri', 'Yüke paralel', 'Kaynağa paralel', 'Tek probla', 'Ampermetre paralel bağlanırsa kısa devre yapar.'),
  QQ('olc3', 'Ölçüm', 'Kondansatör ölçmeden önce ilk iş?', 'Deşarj etmek', 'Şarj etmek', 'Isıtmak', 'Ters bağlamak', 'Yüklü kondansatör hem çarpar hem ölçü aletine zarar verir.'),
  QQ('ariza1', 'Arıza tespiti', 'Seri devrede bir direncin üzerinde besleme geriliminin tamamı okunuyor. Neden?', 'Direnç kopuk', 'Direnç kısa devre', 'Kaynak bozuk', 'Devre normal', 'Akım akmayınca gerilimin tamamı açık noktada görülür.'),
  QQ('ariza2', 'Arıza tespiti', 'Üstü şişmiş elektrolitik kondansatör için ne yapılır?', 'Değiştirilir', 'Düzleştirilir', 'Görmezden gelinir', 'Ters çevrilir', 'Şişme bozulma işaretidir.'),
  QQ('ariza3', 'Arıza tespiti', '7805 girişinde 12 V, çıkışında 0 V ve OUT–GND kısa. İlk şüphe?', 'Çıkış hattında kısa devre', 'Giriş diyodu kopuk', 'Pil bitik', 'LED ters', 'Regülatör kısa devre korumasıyla çıkışı düşürür; kısa olan parçayı bul.')
];
const INTERVALS = [6e4, 864e5, 3 * 864e5, 7 * 864e5, 21 * 864e5];
const Quiz = {
  cur: null, last: null, picked: null, order: [],
  data: () => Store.get('srs', {}),
  pick() {
    const s = this.data(), now = Date.now();
    const pool = QUESTIONS.filter(q => q.id !== this.last);
    const due = pool.filter(q => s[q.id] && s[q.id].due <= now).sort((a, b) => s[a.id].box - s[b.id].box || s[a.id].due - s[b.id].due);
    const fresh = pool.filter(q => !s[q.id]);
    if (due.length) return due[0];
    if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
    return pool.sort((a, b) => s[a.id].due - s[b.id].due)[0];
  },
  next() {
    this.cur = this.pick(); this.last = this.cur.id; this.picked = null;
    this.order = this.cur.sec.map((_, i) => i).sort(() => Math.random() - 0.5);
  },
  render(box) {
    if (!this.cur) this.next();
    const q = this.cur, s = this.data(), vals = Object.values(s);
    const right = vals.reduce((n, v) => n + v.right, 0), wrong = vals.reduce((n, v) => n + v.wrong, 0);
    const pending = vals.filter(v => v.box === 0).length;
    box.innerHTML = `<div class="card"><p class="muted">${q.kat} · Doğru ${right} · Yanlış ${wrong} · Tekrar bekleyen ${pending} · Öğrenilen ${vals.filter(v => v.box >= 3).length}/${QUESTIONS.length}</p>
      <h3>${q.soru}</h3>${q.bands ? `<div class="bands">${q.bands.map(c => `<i style="background:${c}"></i>`).join('')}</div>` : ''}
      ${this.order.map(i => `<button class="btn opt ${this.picked === null ? '' : i === 0 ? 'right' : i === this.picked ? 'wrong' : ''}" data-o="${i}">${q.sec[i]}</button>`).join('')}
      ${this.picked === null ? '' : `<p class="alert ${this.picked === 0 ? 'ok' : 'bad'}">${this.picked === 0 ? '✓ Doğru.' : '✗ Yanlış, bu soru tekrar gelecek.'}</p><p>${q.acik}</p><button class="btn primary" id="qNext">Sonraki soru →</button>`}
      <div class="row"><button class="btn" id="qReset">İlerlemeyi sıfırla</button></div></div>`;
    $$('[data-o]', box).forEach(b => b.onclick = () => {
      if (this.picked !== null) return;
      this.picked = +b.dataset.o;
      const d = this.data(), r = d[q.id] || { box: 0, right: 0, wrong: 0 };
      if (this.picked === 0) { r.box = Math.min(4, r.box + 1); r.right++; } else { r.box = 0; r.wrong++; }
      r.due = Date.now() + INTERVALS[r.box];
      d[q.id] = r; Store.set('srs', d); this.render(box);
    });
    const n = $('#qNext', box); if (n) n.onclick = () => { this.next(); this.render(box); };
    $('#qReset', box).onclick = () => { if (confirm('Quiz ilerlemesi silinsin mi?')) { Store.del('srs'); this.next(); this.render(box); } };
  }
};

/* ---- Yedekleme ---- */
const Backup = {
  KEYS: ['srs', 'hunt', 'arch', 'mentor', 'settings', 'cache'],
  export() {
    const data = {};
    this.KEYS.forEach(k => { const v = Store.get(k, null); if (v !== null) data[k] = v; });
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'elektronik-pro-lab', version: 1, data }, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `elektronik-lab-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },
  valid(k, v) {
    const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
    if (k === 'arch') return Array.isArray(v) && v.every(x => obj(x) && typeof x.id === 'string' && typeof x.q === 'string' && typeof x.a === 'string' && typeof x.t === 'number');
    if (k === 'cache') return Array.isArray(v) && v.every(x => obj(x) && ['s', 'k', 'q', 'a'].every(f => typeof x[f] === 'string'));
    if (k === 'mentor') return Array.isArray(v) && v.every((x, i) => obj(x) && x.role === (i % 2 ? 'model' : 'user') && typeof x.text === 'string');
    if (k === 'srs') return obj(v) && Object.values(v).every(x => obj(x) && ['box', 'due', 'right', 'wrong'].every(f => Number.isFinite(x[f])) && x.box >= 0 && x.box <= 4);
    return obj(v);
  },
  async import(file) {
    try {
      const j = JSON.parse(await file.text());
      if (j.app !== 'elektronik-pro-lab' || !j.data) throw new Error('Bu dosya bu uygulamanın yedeği değil');
      const keys = this.KEYS.filter(k => k in j.data);
      if (!keys.every(k => this.valid(k, j.data[k]))) throw new Error('Yedek dosyası bozuk');
      if (!confirm('Mevcut arşiv ve ilerleme yedektekiyle değiştirilsin mi?')) return;
      if (!keys.every(k => Store.set(k, j.data[k]))) throw new Error('Depolama dolu');
      location.reload();
    } catch (e) { toast('İçe aktarılamadı: ' + e.message); }
  }
};

/* ---- Uygulama: sekmeler, komut paleti, ayarlar ---- */
const App = {
  TABS: { lab: 'Laboratuvar', parts: 'Komponent Ansiklopedisi', meter: 'Ölçü Aleti', schem: 'Devre Şemaları', fault: 'Arıza & Quiz', vision: 'Görsel Analiz', mentor: 'Akıl Hocası' },
  sel: 0, results: [],
  go(tab) {
    if (!this.TABS[tab]) tab = 'lab';
    $$('.page').forEach(p => p.classList.toggle('on', p.id === 'page-' + tab));
    $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (tab === 'mentor') this.keyHint();
  },
  keyHint() { $('#keyHint').textContent = Gemini.key() ? 'Model: ' + Gemini.models().join(' → yedek: ') : 'Soru sormak için ⚙️ Ayarlar’dan kendi Gemini API anahtarını ekle (aistudio.google.com).'; },
  index() {
    return [
      ...Object.entries(this.TABS).map(([k, v]) => ({ t: v, k: 'Sekme', h: v, go: () => this.go(k) })),
      ...SCHEMATICS.map(s => ({ t: s.ad, k: 'Devre', h: s.ad + ' ' + s.tags, go: () => { this.go('schem'); $('#schemSearch').value = ''; Schem.list(SCHEMATICS); Schem.open(s.id); } })),
      ...COMPONENTS.map(c => ({ t: c.ad, k: 'Parça', h: c.ad + ' ' + c.tags + ' olcum', go: () => { this.go('parts'); $('#partSearch').value = ''; Parts.show(c.id); } })),
      ...SHORTCUTS.map(g => ({ t: g.ad, k: 'Ölçüm', h: g.ad + ' ' + g.alias, go: () => { this.go('meter'); $('#meterAnswer').innerHTML = ''; Meter.show(g); } })),
      ...WIZARD.map(w => ({ t: w.ad, k: 'Arıza', h: w.ad + ' ariza', go: () => { this.go('fault'); Fault.start(w.id); } })),
      ...HUNTS.map((h, i) => ({ t: h.ad, k: 'Senaryo', h: h.ad + ' senaryo oyun', go: () => { this.go('fault'); Fault.openHunt(i); } })),
      { t: 'Quiz & Tekrar', k: 'Quiz', h: 'quiz tekrar renk kodu ohm', go: () => { this.go('fault'); Fault.setMode('quiz'); } },
      ...Archive.all().map(a => ({ t: String(a.q).slice(0, 60), k: 'Arşiv', h: a.q + ' ' + a.a, go: () => { this.go('mentor'); $('#archSearch').value = ''; Archive.render(); const d = $$('#archive details').find(x => x.dataset.id === a.id); if (d) { d.open = true; d.scrollIntoView(); } } }))
    ];
  },
  openPalette() { $('#palette').hidden = false; const i = $('#palInput'); i.value = ''; this.search(''); i.focus(); },
  closePalette() { $('#palette').hidden = true; },
  search(q) {
    const words = trLower(q).split(/\s+/).filter(Boolean);
    const hits = this.index().map(x => ({ x, h: trLower(x.h), t: trLower(x.t) })).filter(o => words.every(w => o.h.includes(w)));
    hits.sort((a, b) => words.filter(w => b.t.includes(w)).length - words.filter(w => a.t.includes(w)).length);
    this.results = hits.slice(0, 30).map(o => o.x); this.sel = 0; this.paintPalette();
  },
  paintPalette() {
    const ul = $('#palList');
    ul.innerHTML = this.results.map((r, i) => `<li data-i="${i}" class="${i === this.sel ? 'on' : ''}"><span>${esc(r.t)}</span><small class="muted">${r.k}</small></li>`).join('') || '<li>Sonuç yok</li>';
    $$('li[data-i]', ul).forEach(li => li.onclick = () => this.choose(+li.dataset.i));
    const on = $('li.on', ul); if (on) on.scrollIntoView({ block: 'nearest' });
  },
  choose(i) { const r = this.results[i]; if (!r) return; this.closePalette(); r.go(); },
  settings() {
    $('#settings').hidden = false; // aşağıda bir hata olsa bile pencere açılır
    const s = Store.get('settings', {});
    $('#apiKey').value = Gemini.key();
    $('#model1').value = s.model1 || DEFAULT_MODELS[0];
    $('#model2').value = s.model2 || DEFAULT_MODELS[1];
    // Eski bir ai.js yüklüyse `Cache` tarayıcının yerleşik nesnesidir ve all() içermez.
    const kayit = typeof Cache !== 'undefined' && typeof Cache.all === 'function' ? Cache.all() : Store.get('cache', []);
    $('#cacheCount').textContent = (Array.isArray(kayit) ? kayit.length : 0) + ' kayıtlı yanıt';
  },
  init() {
    Sim.init(); Parts.init(); Schem.init(); Fault.init(); Vision.init(); Mentor.init(); Meter.init();
    $$('#tabs button').forEach(b => b.onclick = () => this.go(b.dataset.tab));
    window.addEventListener('hashchange', () => this.go(location.hash.slice(1)));
    this.go(location.hash.slice(1));
    $('#openPalette').onclick = () => this.openPalette();
    $('#palInput').addEventListener('input', e => this.search(e.target.value));
    $('#palInput').addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = this.results.length || 1;
        this.sel = (this.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; this.paintPalette();
      } else if (e.key === 'Enter') { e.preventDefault(); this.choose(this.sel); }
    });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#settings').hidden = true; this.openPalette(); }
      else if (e.key === 'Escape') { this.closePalette(); $('#settings').hidden = true; }
    });
    ['palette', 'settings'].forEach(id => $('#' + id).addEventListener('click', e => { if (e.target.id === id) e.target.hidden = true; }));
    $('#openSettings').onclick = () => this.settings();
    $('#closeSettings').onclick = () => { $('#settings').hidden = true; };
    $('#saveSettings').onclick = () => {
      const ok = Store.set('apiKey', $('#apiKey').value.trim()) && Store.set('settings', { model1: $('#model1').value.trim(), model2: $('#model2').value.trim() });
      toast(ok ? 'Ayarlar kaydedildi' : 'Tarayıcı depolaması kapalı: kaydedilemedi');
      $('#settings').hidden = true; this.keyHint();
    };
    $('#delKey').onclick = () => { Store.del('apiKey'); $('#apiKey').value = ''; this.keyHint(); toast('Anahtar silindi'); };
    $('#clearCache').onclick = () => { if (confirm('Kayıtlı AI yanıtları silinsin mi?')) { Store.del('cache'); $('#cacheCount').textContent = '0 kayıtlı yanıt'; } };
    $('#exportBtn').onclick = () => Backup.export();
    $('#importInput').addEventListener('change', e => { if (e.target.files[0]) Backup.import(e.target.files[0]); e.target.value = ''; });
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }
};
App.init();
